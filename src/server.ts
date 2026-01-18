import dotenv from 'dotenv';
import app from "./app"
import { connectToDB } from './db/mongo';

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectToDB(); 

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}

startServer();