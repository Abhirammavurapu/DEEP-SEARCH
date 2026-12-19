import mongoose from "mongoose";

export async function connectDB() {
  if (!process.env.MONGO_URI) {
    console.warn("MONGO_URI missing: database features will not work.");
    return false;
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
  return true;
}
