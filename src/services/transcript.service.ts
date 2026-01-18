import { YoutubeTranscript } from 'youtube-transcript';
import { withTimeout } from '../utils/timeout';

// Add a simple delay function
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function fetchTranscript(
  videoId: string
): Promise<string | null> {
  try {
    console.log(`🔍 [${videoId}] Fetching transcript...`);
    
    // Add a random delay to avoid rate limiting
    await delay(Math.random() * 2000 + 1000); // 1-3 seconds
    
    const transcript = await withTimeout(
      YoutubeTranscript.fetchTranscript(videoId),
      20_000,
      `Transcript ${videoId}`
    );

    console.log(`✅ [${videoId}] Got ${transcript.length} segments`);
    
    return transcript.map(t => t.text).join(' ');
  } catch (err: any) {
    console.error(`❌ [${videoId}] Error:`, err.message);
    return null;
  }
}