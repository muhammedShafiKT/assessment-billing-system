/**
 * Wrap async route handlers and forward thrown errors as consistent JSON responses.
 */
export const asyncWrapper = (fn) => {
  return async (req, res, next) => {
    try {
      await fn(req, res, next);
    } catch (error) {
      if (error.name === "CastError") {
        return res.status(400).json({ message: "Invalid ID format" });
      }
      if (error.code === 11000) {
        return res.status(409).json({ message: "Duplicate record already exists" });
      }
      return res.status(error.statusCode || 500).json({
        message: error.message || "Internal Server Error",
      });
    }
  };
};
