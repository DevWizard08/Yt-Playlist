import mongoose, { Schema, Document } from 'mongoose';

export interface PlaylistDocument extends Document {
  playlistId: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  totalVideos: number;
  processedVideos: number;
}

const PlaylistSchema = new Schema(
  {
    playlistId: { type: String, unique: true },
    status: { type: String },
    totalVideos: Number,
    processedVideos: Number
  },
  { timestamps: true }
);

export const PlaylistModel = mongoose.model<PlaylistDocument>(
  'Playlist',
  PlaylistSchema
);
