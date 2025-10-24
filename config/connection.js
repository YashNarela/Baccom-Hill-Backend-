import mongoose from "mongoose";

import dotenv from "dotenv"
dotenv.config()
export const connectDb = async () => {
  try {
    const mongoUri =process.env.MONGODB_URI;

    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("✅ MongoDB connected");

    mongoose.connection.on("error", (err) => {
      console.error("MongoDB connection error:", err);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("MongoDB disconnected!");
    });
  } catch (error) {
    console.error("❌ Error connecting to MongoDB:", error);

    throw error;
  }
};

process.on("SIGINT", async () => {
  await mongoose.connection.close();
  console.log("MongoDB connection closed due to app termination");
  process.exit(0);
});
