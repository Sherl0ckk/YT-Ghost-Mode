import mongoose, { Schema, type Document } from 'mongoose';
import type { PlatformId } from '@ghostwatch/shared';

export interface GhostLinkDoc extends Document {
  slug: string;
  platform: PlatformId;
  targetCleanUrl: string;
  title?: string;
  opensCount: number;
  expiresAt: Date | null;
  createdAt: Date;
}

const GhostLinkSchema = new Schema<GhostLinkDoc>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    platform: { type: String, enum: ['youtube', 'x', 'instagram'], required: true },
    targetCleanUrl: { type: String, required: true },
    title: { type: String },
    opensCount: { type: Number, default: 0 },
    expiresAt: { type: Date, default: null, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const GhostLinkModel =
  mongoose.models.GhostLink || mongoose.model<GhostLinkDoc>('GhostLink', GhostLinkSchema);
