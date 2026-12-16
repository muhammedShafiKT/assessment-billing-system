import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/auth.model.js";
import generateAccesstoken from "../utils/generateAccesstoken.js";
import generateRefreshtoken from "../utils/generateRefreshtoken.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ACCESS_TOKEN_MAX_AGE = 15 * 60 * 1000;
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const isValidEmail = (email) => EMAIL_REGEX.test(email);

const getCookieOptions = (maxAge) => {
  const isProd = process.env.NODE_ENV === "production";
  const options = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
  };
  if (maxAge !== undefined) {
    options.maxAge = maxAge;
  }
  return options;
};

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie("accesstoken", accessToken, getCookieOptions(ACCESS_TOKEN_MAX_AGE));
  if (refreshToken) {
    res.cookie("refreshtoken", refreshToken, getCookieOptions(REFRESH_TOKEN_MAX_AGE));
  }
};

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const authService = {
  register: async (req, res) => {
    const { name, email, password } = req.body || {};
    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanEmail = normalizeEmail(email);

    if (!cleanName) {
      throw createError("Name is required", 400);
    }
    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      throw createError("A valid email is required", 400);
    }
    if (typeof password !== "string" || password.length < 6) {
      throw createError("Password must be at least 6 characters", 400);
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      throw createError("User already exists, try logging in", 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const createdUser = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
    });

    const accessToken = generateAccesstoken(createdUser);
    const refreshToken = generateRefreshtoken(createdUser);
    createdUser.refreshToken = refreshToken;
    await createdUser.save();

    setAuthCookies(res, accessToken, refreshToken);

    return {
      message: "Registration successful",
      accessToken,
      user: formatUser(createdUser),
    };
  },

  login: async (req, res) => {
    const { email, password } = req.body || {};
    const cleanEmail = normalizeEmail(email);

    if (!cleanEmail || !isValidEmail(cleanEmail)) {
      throw createError("A valid email is required", 400);
    }
    if (typeof password !== "string" || !password) {
      throw createError("Password is required", 400);
    }

    const user = await User.findOne({ email: cleanEmail });
    if (!user || !user.password) {
      throw createError("Invalid email or password", 401);
    }

    if (user.isBlocked) {
      throw createError("Account is blocked", 403);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw createError("Invalid email or password", 401);
    }

    const accessToken = generateAccesstoken(user);
    const refreshToken = generateRefreshtoken(user);

    user.refreshToken = refreshToken;
    await user.save();

    setAuthCookies(res, accessToken, refreshToken);

    return {
      message: "Login successful",
      accessToken,
      user: formatUser(user),
    };
  },

  refreshlogin: async (req, res) => {
    const refreshToken = req.cookies?.refreshtoken || req.body?.refreshToken;
    if (!refreshToken) {
      throw createError("Refresh token required", 401);
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      throw createError("Invalid or expired refresh token", 401);
    }

    const user = await User.findById(decoded.userId);
    if (!user || refreshToken !== user.refreshToken) {
      throw createError("Invalid refresh token", 401);
    }

    const accessToken = generateAccesstoken(user);
    setAuthCookies(res, accessToken);

    return {
      message: "Access token refreshed",
      accessToken,
    };
  },

  getme: async (req) => {
    const user = await User.findById(req.user.userId).select("-password -refreshToken");
    if (!user) {
      throw createError("User not found", 404);
    }
    return { user };
  },

  updateName: async (req) => {
    const { name } = req.body || {};
    const cleanName = typeof name === "string" ? name.trim() : "";

    if (!cleanName) {
      throw createError("Name is required", 400);
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      throw createError("User not found", 404);
    }

    user.name = cleanName;
    await user.save();

    return {
      message: "Name updated successfully",
      user: formatUser(user),
    };
  },

  logout: async (req, res) => {
    const refreshToken = req.cookies?.refreshtoken;
    if (refreshToken) {
      const user = await User.findOne({ refreshToken });
      if (user) {
        user.refreshToken = null;
        await user.save();
      }
    }

    const clearOpts = getCookieOptions();
    res.clearCookie("accesstoken", clearOpts);
    res.clearCookie("refreshtoken", clearOpts);

    return { message: "Logout successful" };
  },
};

export default authService;
