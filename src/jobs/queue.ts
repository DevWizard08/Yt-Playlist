import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import dotenv from 'dotenv';


dotenv.config();

export const playlistQueue = new Queue('playlist-queue', {
    
  connection: new IORedis({
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT)
  })
});
