import mongoose from "mongoose";

const MAX_RETRIES = 5;
const INITIAL_DELAY = 2000;

let isConnecting = false; 
export async function connectToDB(
  retries = MAX_RETRIES,
  delay = INITIAL_DELAY
): Promise<void> {
  if (isConnecting) return;

  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) {
    throw new Error("MONGO_URL is not defined");
  }

  try {
    isConnecting = true;
    await mongoose.connect(mongoUrl);
    console.log("✅ MongoDB connected");
  } catch (error) {
    console.error("❌ MongoDB connection failed");

    if (retries <= 0) {
      console.error("🚨 Max retries reached. Exiting...");
      process.exit(1);
    }

    console.log(`🔁 Retrying in ${delay / 1000}s...`);

    await new Promise((res) => setTimeout(res, delay));
    isConnecting = false;

    return connectToDB(retries - 1, delay * 2);
  } finally {
    isConnecting = false;
  }
}



mongoose.connection.on("connected", () => {
  console.log("🟢 MongoDB connection established");
});

mongoose.connection.on("disconnected", () => {
  console.warn("⚠️ MongoDB disconnected. Reconnecting...");
  connectToDB(); 
});

mongoose.connection.on("error", (err) => {
  console.error("❌ MongoDB connection error:", err);
});
