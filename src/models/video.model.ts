import mongoose, { Schema, Document } from 'mongoose';

export interface VideoDocument extends Document {
  playlistId: string;
  videoId: string;
  status: {
  type: String,
  enum: ['PENDING', 'PROCESSING', 'DONE', 'SKIPPED', 'FAILED'],
  required: true
},
  summary?: string;
}

const VideoSchema = new Schema(
  {
    playlistId: String,
    videoId: String,
    status: String,
    summary: String
  },
  { timestamps: true }
);

VideoSchema.index({ playlistId: 1, videoId: 1 }, { unique: true });

export const VideoModel = mongoose.model<VideoDocument>('Video', VideoSchema);
