import { Request, Response } from 'express';
import { createPlaylistJob } from '../services/playlist.service';

export async function processPlaylist(req: Request, res: Response) {
  const { playlistUrl } = req.body;

  if (!playlistUrl) {
    return res.status(400).json({ error: 'playlistUrl required' });
  }

  const playlistId = await createPlaylistJob(playlistUrl);

  return res.json({
    message: 'Playlist processing started',
    playlistId
  });
}
