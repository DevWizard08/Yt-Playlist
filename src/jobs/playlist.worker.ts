import { Worker } from 'bullmq';
import IORedis from 'ioredis';

import { fetchTranscript } from '../services/transcript.service';
import { chunkText } from '../services/chunk.service';
import { summarizeText } from '../services/summarizer.service';

import { PlaylistModel } from '../models/playlist.model';
import { VideoModel } from '../models/video.model';
import { connectToDB } from '../db/mongo'; // Import your MongoDB connection

const connection = new IORedis({
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
  maxRetriesPerRequest: null,
});

async function startWorker() {
  // ✅ CONNECT TO MONGODB FIRST
  console.log('🔌 Connecting to MongoDB...');
  await connectToDB();
  console.log('✅ Worker MongoDB connection ready');

  const pLimit = (await import('p-limit')).default;
  const limit = pLimit(2);

  const worker = new Worker(
    'playlist-queue',
    async job => {
      const workerId = worker.id;
      const { playlistId, videoIds } = job.data;
      
      console.log("processId", playlistId);
      console.log("videoIds received:", videoIds);
      console.log("videoIds type:", typeof videoIds);
      console.log("videoIds is array?", Array.isArray(videoIds));
      console.log("videoIds length:", videoIds?.length);

      console.log(`\n🧵 Worker ${workerId} PICKED playlist ${playlistId}`);
      console.log(`📊 Total videos to process: ${videoIds.length}`);

      console.log('💾 Updating playlist status to IN_PROGRESS...');
      try {
        await PlaylistModel.updateOne(
          { playlistId },
          { status: 'IN_PROGRESS' }
        );
        console.log('✅ Playlist status updated');
      } catch (err: any) {
        console.error('❌ Failed to update playlist status:', err.message);
        throw err;
      }

      console.log('🔍 About to create tasks...');

      const tasks = videoIds.map((videoId: string, index: number) => {
        console.log(`📝 Creating task ${index + 1} for video: ${videoId}`);
        
        return limit(async () => {
          console.log(`\n🎬 [${videoId}] START processing`);

          try {
            await VideoModel.updateOne(
              { playlistId, videoId },
              { status: 'PROCESSING' }
            );

            // -------------------------------
            // Transcript
            // -------------------------------
            console.time(`⏱ [${videoId}] transcript`);
            const transcript = await fetchTranscript(videoId);
            console.timeEnd(`⏱ [${videoId}] transcript`);

            if (!transcript) {
              console.warn(`⚠️ [${videoId}] No transcript found, SKIPPING`);
              await VideoModel.updateOne(
                { playlistId, videoId },
                { status: 'SKIPPED' }
              );
              return;
            }

            // -------------------------------
            // Chunking
            // -------------------------------
            const chunks = chunkText(transcript);
            console.log(`✂️ [${videoId}] ${chunks.length} chunks`);

            if (chunks.length === 0) {
              await VideoModel.updateOne(
                { playlistId, videoId },
                { status: 'SKIPPED' }
              );
              return;
            }

            // -------------------------------
            // Chunk summaries
            // -------------------------------
            const chunkSummaries: string[] = [];

            for (let i = 0; i < chunks.length; i++) {
              console.log(`🧠 [${videoId}] Chunk ${i + 1}/${chunks.length}`);
              const summary = await summarizeText(chunks[i]);
              chunkSummaries.push(summary);
            }

            // -------------------------------
            // Final summary
            // -------------------------------
            const finalSummary = await summarizeText(
              chunkSummaries.join('\n')
            );

            // -------------------------------
            // Save
            // -------------------------------
            await VideoModel.updateOne(
              { playlistId, videoId },
              { status: 'DONE', summary: finalSummary }
            );

            await PlaylistModel.updateOne(
              { playlistId },
              { $inc: { processedVideos: 1 } }
            );

            console.log(`✅ [${videoId}] COMPLETED`);
          } catch (err: any) {
            console.error(`🔴 [${videoId}] FAILED`, err.message);
            console.error(`🔴 [${videoId}] Stack:`, err.stack);

            await VideoModel.updateOne(
              { playlistId, videoId },
              { status: 'FAILED', error: err.message }
            );
          } finally {
            console.log(`🔚 [${videoId}] Task ended`);
          }
        });
      });

      console.log(`📦 Created ${tasks.length} tasks`);
      console.log('🚀 About to execute Promise.all...');

      // Wait for ALL tasks to complete
      try {
        await Promise.all(tasks);
        console.log(`✨ All ${tasks.length} tasks completed`);
      } catch (error) {
        console.error(`❌ Error processing tasks:`, error);
        throw error;
      }

      await PlaylistModel.updateOne(
        { playlistId },
        { status: 'COMPLETED' }
      );

      console.log(`\n🏁 PLAYLIST ${playlistId} COMPLETED`);
    },
    { connection }
  );

  console.log(`🟢 Worker started and waiting for jobs. Worker ID: ${worker.id}`);

  // ========================================
  // GRACEFUL SHUTDOWN LOGIC
  // ========================================
  let isShuttingDown = false;

  const gracefulShutdown = async (signal: string) => {
    if (isShuttingDown) {
      console.log('⏳ Shutdown already in progress...');
      return;
    }

    isShuttingDown = true;
    console.log(`\n⚠️  ${signal} received - Starting graceful shutdown...`);

    try {
      console.log('🛑 Pausing worker (no new jobs will be picked up)...');
      await worker.pause();

      console.log('⏰ Waiting for active jobs to complete (max 60s)...');
      const closePromise = worker.close();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Shutdown timeout')), 60000)
      );

      await Promise.race([closePromise, timeoutPromise]);
      console.log('✅ Worker closed gracefully');

      console.log('🔌 Closing Redis connection...');
      await connection.quit();
      console.log('✅ Redis connection closed');

      console.log('👋 Shutdown complete');
      process.exit(0);
    } catch (error) {
      console.error('❌ Error during shutdown:', error);
      await connection.quit().catch(() => {});
      process.exit(1);
    }
  };

  // Listen for shutdown signals
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  
  // Handle uncaught errors
  process.on('uncaughtException', async (error) => {
    console.error('💥 Uncaught Exception:', error);
    await gracefulShutdown('UNCAUGHT_EXCEPTION');
  });

  process.on('unhandledRejection', async (reason, promise) => {
    console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
    await gracefulShutdown('UNHANDLED_REJECTION');
  });

  return worker;
}

startWorker().catch(err => {
  console.error('❌ Worker failed to start', err);
  process.exit(1);
});