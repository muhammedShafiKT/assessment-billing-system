import mongoose from "mongoose";

/**
 * Connect to MongoDB using MONGO_URL and exit on failure so startup errors are never hidden.
 */
async function databaseconnecting() {
  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) {
    console.error("Database connection failed: MONGO_URL environment variable is not set");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUrl, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log("MongoDB Atlas connected");
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
}

export default databaseconnecting;
