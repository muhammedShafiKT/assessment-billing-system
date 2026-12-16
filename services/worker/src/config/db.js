import mongoose from "mongoose";

/**
 * Connect to MongoDB Atlas and exit on failure.
 */
async function connectDatabase() {
  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) {
    console.error("worker: Database connection failed: MONGO_URL is not set");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUrl, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log("worker: MongoDB Atlas connected");
  } catch (error) {
    console.error("worker: Database connection failed:", error.message);
    process.exit(1);
  }
}

export default connectDatabase;
