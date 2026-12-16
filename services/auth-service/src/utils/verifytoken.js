import jwt from "jsonwebtoken";

/**
 * Extract and verify the JWT access token from Authorization header or cookie.
 */
const verifytoken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

  const token = bearerToken || req.cookies?.accesstoken;

  if (!token) {
    return res.status(401).json({ message: "Unauthorized: access token required" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired access token" });
  }
};

export default verifytoken;
