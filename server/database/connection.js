import mongoose from "mongoose";
import { config } from "../config/env.js";

export async function connectToDatabase() {
  if (!config.mongoUri) return false;

  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 7000 });
  return true;
}

export { mongoose };
