import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  buildVoiceStylePrompt,
  getLocaleSpeechLanguage,
  VOICE_PROFILES,
  type AnySpeakerId,
  type VoiceContext,
} from './src/game/characterIdentity';
import type { Locale, Mood } from './src/game/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Dedicated v1beta audio client for Gemini TTS (never exposed to browser)
const rawGeminiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
const hasGeminiKey = rawGeminiKey.length > 0 && rawGeminiKey !== 'MY_GEMINI_API_KEY';
const audioAi = hasGeminiKey
  ? new GoogleGenAI({
      apiKey: rawGeminiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const TTS_MODEL = 'gemini-3.8-flash-lite-tts';

const VALID_CONTEXTS = new Set<VoiceContext>([
  'normal',
  'friends',
  'family',
  'argument',
  'whisper',
  'calling_out',
  'shop',
]);

const VALID_MOODS = new Set<Mood>([
  'calm',
  'happy',
  'stressed',
  'annoyed',
  'emotional',
  'proud',
  'teasing',
  'embarrassed',
  'thoughtful',
]);

const VALID_LOCALES = new Set<Locale>(['en', 'hi', 'mr', 'hinglish']);

// Bounded in-memory LRU cache so repeated lines & replays are instant
const ttsCache = new Map<string, { data: string; voice: string; mimeType: string; usedFallbackVoice: boolean }>();
const MAX_CACHE_ENTRIES = 160;

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/tts/status', (_req, res) => {
  res.json({
    configured: Boolean(audioAi),
    model: TTS_MODEL,
  });
});

app.get('/api/tts/voices', (_req, res) => {
  res.json({
    model: TTS_MODEL,
    supportedLocales: ['en', 'hi', 'mr', 'hinglish'],
    voices: Object.values(VOICE_PROFILES).map((p) => ({
      profileId: p.profileId,
      speakerId: p.speakerId,
      displayName: p.displayName,
      genderPresentation: p.genderPresentation,
      age: p.age,
      ageGroup: p.ageGroup,
      geminiVoice: p.geminiVoice,
      fallbackGeminiVoice: p.fallbackGeminiVoice ?? null,
      verifiedLive: p.verifiedLive,
    })),
  });
});

app.post('/api/tts', async (req, res) => {
  const {
    text,
    speaker = 'shru',
    locale = 'en',
    mood = 'calm',
    context = 'normal',
  } = req.body ?? {};

  if (typeof text !== 'string' || text.trim().length === 0) {
    res.status(400).json({ error: 'Missing dialogue text.' });
    return;
  }

  const cleanText = text.trim().slice(0, 600);
  const safeSpeaker: AnySpeakerId =
    typeof speaker === 'string' && speaker in VOICE_PROFILES ? (speaker as AnySpeakerId) : 'shru';
  const safeLocale: Locale =
    typeof locale === 'string' && VALID_LOCALES.has(locale as Locale) ? (locale as Locale) : 'en';
  const safeMood: Mood =
    typeof mood === 'string' && VALID_MOODS.has(mood as Mood) ? (mood as Mood) : 'calm';
  const safeContext: VoiceContext =
    typeof context === 'string' && VALID_CONTEXTS.has(context as VoiceContext)
      ? (context as VoiceContext)
      : 'normal';

  const profile = VOICE_PROFILES[safeSpeaker];

  if (!audioAi) {
    res.status(503).json({
      error: 'Gemini voice synthesis is not configured on the server.',
      code: 'KEY_MISSING',
      profileId: profile.profileId,
      voice: profile.geminiVoice,
    });
    return;
  }

  const cacheKey = `${profile.profileId}|${safeLocale}|${safeMood}|${safeContext}|${cleanText}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    ttsCache.delete(cacheKey);
    ttsCache.set(cacheKey, cached);
    res.json({
      audioBase64: cached.data,
      mimeType: cached.mimeType,
      voice: cached.voice,
      profileId: profile.profileId,
      usedFallbackVoice: cached.usedFallbackVoice,
      model: TTS_MODEL,
      cached: true,
    });
    return;
  }

  const lang = getLocaleSpeechLanguage(safeLocale);
  const style = buildVoiceStylePrompt(profile, safeLocale, safeMood, safeContext);

  const synthesizeWithVoice = async (voiceName: string) =>
    audioAi.interactions.create({
      model: TTS_MODEL,
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: lang.code,
            voice: voiceName,
          },
        ],
      },
      store: false,
    });

  try {
    let usedVoice = profile.geminiVoice;
    let usedFallbackVoice = false;
    let interaction;
    try {
      interaction = await synthesizeWithVoice(usedVoice);
    } catch (firstErr: unknown) {
      const msg = firstErr instanceof Error ? firstErr.message : '';
      const isVoiceRejected = /voice|INVALID_ARGUMENT|not supported/i.test(msg);
      if (isVoiceRejected && profile.fallbackGeminiVoice) {
        usedVoice = profile.fallbackGeminiVoice;
        usedFallbackVoice = true;
        interaction = await synthesizeWithVoice(usedVoice);
      } else {
        throw firstErr;
      }
    }

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'TTS model returned no audio data.' });
      return;
    }

    const mimeType = audio.mime_type || 'audio/wav';
    if (ttsCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = ttsCache.keys().next().value;
      if (oldest) ttsCache.delete(oldest);
    }
    ttsCache.set(cacheKey, { data: audio.data, voice: usedVoice, mimeType, usedFallbackVoice });

    res.json({
      audioBase64: audio.data,
      mimeType,
      voice: usedVoice,
      profileId: profile.profileId,
      usedFallbackVoice,
      model: TTS_MODEL,
      cached: false,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown TTS error';
    console.error('[TTS error]', profile.profileId, message);
    res.status(502).json({ error: message, profileId: profile.profileId });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        // Vite 8 decouples server.ws from server.hmr: without attaching to our
        // HTTP server, middlewareMode opens an unproxied standalone WS server on
        // port 24678 and injects hmrPort=24678 into /@vite/client.
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Abhi Baaqi Hai server running on http://localhost:${PORT} (Gemini TTS: ${audioAi ? 'ready' : 'unconfigured'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
