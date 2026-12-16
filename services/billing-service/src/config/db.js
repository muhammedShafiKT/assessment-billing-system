import mongoose from "mongoose";

/**
 * Connect to MongoDB Atlas and exit on failure so startup errors surface immediately.
 */
async function connectDatabase() {
  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) {
    console.error("Database connection failed: MONGO_URL environment variable is not set");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUrl, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log("billing-service: MongoDB Atlas connected");
  } catch (error) {
    console.error("billing-service: Database connection failed:", error.message);
    process.exit(1);
  }
}

export default connectDatabase;
