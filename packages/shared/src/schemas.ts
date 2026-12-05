import { z } from 'zod';

export const platformIdSchema = z.enum(['youtube', 'x', 'instagram']);

export const spoofResponseKindSchema = z.enum([
  'empty_204',
  'empty_json',
  'yt_empty_context',
  'ig_ok',
  'ig_checksum',
]);

export const createGhostLinkSchema = z.object({
  targetUrl: z.string().url(),
  title: z.string().max(200).optional(),
  ttlHours: z.number().int().min(1).max(24 * 30).default(72),
});

export const telemetryPatternSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().min(1).max(120),
  urlPattern: z.string().min(2).max(200),
  dnrUrlFilter: z.string().max(240).optional(),
  responseKind: spoofResponseKindSchema,
  category: z.enum(['playback', 'watchtime', 'engagement', 'impression', 'beacon']),
});
