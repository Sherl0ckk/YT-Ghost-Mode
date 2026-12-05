import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { nanoid } from 'nanoid';
import {
  DEFAULT_MANIFESTS,
  createGhostLinkSchema,
  sanitizeMediaUrl,
  type GhostLink,
} from '@ghostwatch/shared';
import { GhostLinkModel } from './models/GhostLink.model.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

let dbConnected = false;
const memoryLinks = new Map<string, GhostLink>();

async function connectDatabase() {
  if (!MONGODB_URI) {
    console.log('[GhostWatch API] MONGODB_URI not set — running with in-memory dev store');
    return;
  }
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
    dbConnected = true;
    console.log('[GhostWatch API] Connected to MongoDB');
  } catch (err) {
    console.warn('[GhostWatch API] MongoDB unreachable — falling back to in-memory dev store:', err);
  }
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, dbConnected, service: 'ghostwatch-api', zeroTrace: true });
});

// 1. CWS-Safe OTA Live Shield Registry — pure declarative JSON config (finite responseKind enum)
app.get('/api/v1/manifests', (_req, res) => {
  res.json({
    version: 2,
    manifests: DEFAULT_MANIFESTS,
    servedAt: new Date().toISOString(),
  });
});

// 2. Ghost Links (/api/v1/links) — Shareable algorithm-safe links with MongoDB TTL expiry
app.post('/api/v1/links', async (req, res) => {
  const parsed = createGhostLinkSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const sanitized = sanitizeMediaUrl(parsed.data.targetUrl, false);
  if (!sanitized.platform) {
    return res.status(400).json({ error: 'Unsupported platform URL (YouTube, X, or Instagram expected)' });
  }

  const slug = nanoid(8);
  const expiresAt = new Date(Date.now() + parsed.data.ttlHours * 60 * 60 * 1000);

  if (dbConnected) {
    const doc = await GhostLinkModel.create({
      slug,
      platform: sanitized.platform,
      targetCleanUrl: sanitized.cleanUrl,
      title: parsed.data.title,
      expiresAt,
    });
    return res.status(201).json({
      link: {
        slug: doc.slug,
        platform: doc.platform,
        targetCleanUrl: doc.targetCleanUrl,
        title: doc.title,
        opensCount: doc.opensCount,
        expiresAt: doc.expiresAt ? doc.expiresAt.toISOString() : null,
        createdAt: doc.createdAt.toISOString(),
      },
    });
  }

  const link: GhostLink = {
    slug,
    platform: sanitized.platform,
    targetCleanUrl: sanitized.cleanUrl,
    title: parsed.data.title,
    opensCount: 0,
    expiresAt: expiresAt.toISOString(),
    createdAt: new Date().toISOString(),
  };
  memoryLinks.set(slug, link);
  return res.status(201).json({ link });
});

app.get('/api/v1/links/:slug', async (req, res) => {
  const { slug } = req.params;
  if (dbConnected) {
    const doc = await GhostLinkModel.findOneAndUpdate(
      { slug },
      { $inc: { opensCount: 1 } },
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: 'Ghost Link expired or not found' });
    return res.json({ link: doc });
  }

  const link = memoryLinks.get(slug);
  if (!link) return res.status(404).json({ error: 'Ghost Link expired or not found' });
  link.opensCount += 1;
  return res.json({ link });
});

connectDatabase().finally(() => {
  app.listen(PORT, () => {
    console.log(`[GhostWatch API] Listening on http://localhost:${PORT}`);
  });
});
