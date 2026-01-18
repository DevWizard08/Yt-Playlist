import { extractPlaylistId } from '../utils/extractPlaylistId';
import { fetchVideoIds } from './youtube.service';
import { playlistQueue } from '../jobs/queue';
import { PlaylistModel } from '../models/playlist.model';
import { VideoModel } from '../models/video.model';

export async function createPlaylistJob(
  playlistUrl: string
): Promise<string> {
  const playlistId = extractPlaylistId(playlistUrl);
  if (!playlistId) throw new Error('Invalid playlist URL');

  const videoIds = await fetchVideoIds(playlistId);

  await PlaylistModel.create({
    playlistId,
    status: 'PENDING',
    totalVideos: videoIds.length,
    processedVideos: 0
  });

  await VideoModel.insertMany(
    videoIds.map(videoId => ({
      playlistId,
      videoId,
      status: 'PENDING'
    }))
  );

  await playlistQueue.add('process-playlist', {
    playlistId,
    videoIds
  });

  return playlistId;
}
