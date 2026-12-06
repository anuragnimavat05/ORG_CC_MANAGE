import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  // 1. Official Social Media API Connection & Analytics Status
  app.get('/api/integrations/status', (_req: Request, res: Response) => {
    const igAccountId = Boolean(process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID?.trim());
    const igToken = Boolean(process.env.INSTAGRAM_ACCESS_TOKEN?.trim());
    const ytChannelId = Boolean(process.env.YOUTUBE_CHANNEL_ID?.trim());
    const ytToken = Boolean(process.env.YOUTUBE_OAUTH_ACCESS_TOKEN?.trim());
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());

    res.json({
      gemini: {
        connected: geminiConfigured,
        service: 'Google Gemini API (Server-Side)',
      },
      instagram: {
        connected: igAccountId && igToken,
        service: 'Meta Instagram Graph API v21.0',
        missingSecrets: [
          ...(!igAccountId ? ['INSTAGRAM_BUSINESS_ACCOUNT_ID'] : []),
          ...(!igToken ? ['INSTAGRAM_ACCESS_TOKEN'] : []),
        ],
      },
      youtube: {
        connected: ytChannelId && ytToken,
        service: 'YouTube Data API v3',
        missingSecrets: [
          ...(!ytChannelId ? ['YOUTUBE_CHANNEL_ID'] : []),
          ...(!ytToken ? ['YOUTUBE_OAUTH_ACCESS_TOKEN'] : []),
        ],
      },
    });
  });

  // 2. AI Hindi Esports Script Generator (Instagram Reels & YouTube Shorts)
  app.post('/api/scripts/generate', async (req: Request, res: Response) => {
    try {
      const {
        topic,
        gameCategory = 'Mobile',
        gameTitle = 'BGMI',
        platform = 'Instagram Reel',
        durationSeconds = 30,
        angle = 'Match Breakdown & Clutch Hype',
      } = req.body || {};

      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        res.status(400).json({ error: 'Please provide a script topic or match event.' });
        return;
      }

      const dur = Number(durationSeconds);
      const validDuration = [15, 30, 45, 60].includes(dur) ? dur : 30;

      const ai = getGeminiClient();

      const systemInstruction = `You are the Head Creative Producer for a premier Indian esports organization covering Mobile (BGMI, Free Fire MAX), PC (Valorant, Counter-Strike 2), and Console (EA Sports FC 26, Tekken 8).
Your job is to write high-retention short-form video scripts for ${platform} with an exact target duration of ${validDuration} seconds.

MANDATORY LANGUAGE RULES:
1. All spoken voiceover, hooks, and captions MUST default to natural conversational Hindi (written in clear conversational Hindi / Hinglish + Devanagari script support so Indian voice actors can read it effortlessly).
2. Keep game titles (e.g., ${gameTitle}), pro player IGNs, tournament names, and core gaming terminology (e.g., clutch, IGL, zone rotation, third-party, spike plant, eco round, 1v4, frame trap, crosshair placement, utilities, LAN stage) in English where natural.
3. Never invent fake tournament statistics, fake prize pools, or fake match scores. Focus on tactical breakdown, storyline hype, and creator authenticity.
4. Pace the voiceover word count accurately for a ${validDuration}-second format (~${Math.round(validDuration * 2.5)} words of spoken Hindi voiceover) with timestamped scene directions (e.g., [00:00 - 00:03], [00:03 - 00:15], etc.).`;

      const prompt = `Create a ${validDuration}-second ${platform} script for our Indian esports team channel.
Game Category: ${gameCategory}
Game Title: ${gameTitle}
Content Angle: ${angle}
Topic / Brief: ${topic.trim()}

Return a JSON object containing:
- title: Concise production title (max 120 chars)
- hook: High-impact 0-3s opening hook in conversational Hindi (max 450 chars)
- voiceover: Complete ${validDuration}-second conversational Hindi voiceover script keeping gaming terms in English (max 3500 chars)
- sceneDirections: Second-by-second visual and editing cues for the video editor (max 2500 chars)
- caption: Engaging Hindi/Hinglish social media caption with call-to-action (max 1800 chars)
- hashtags: Relevant Indian esports hashtags separated by spaces (max 400 chars)`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Production title of the script.',
              },
              hook: {
                type: Type.STRING,
                description: 'Opening 3-second hook in conversational Hindi.',
              },
              voiceover: {
                type: Type.STRING,
                description: 'Full conversational Hindi voiceover keeping gaming terms in English.',
              },
              sceneDirections: {
                type: Type.STRING,
                description: 'Timestamped visual and audio cues for the video editor.',
              },
              caption: {
                type: Type.STRING,
                description: 'Social media caption in conversational Hindi.',
              },
              hashtags: {
                type: Type.STRING,
                description: 'Space-separated hashtags for Indian esports.',
              },
            },
            required: ['title', 'hook', 'voiceover', 'sceneDirections', 'caption', 'hashtags'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        script: {
          title: String(parsed.title || topic).slice(0, 160),
          gameCategory,
          gameTitle: String(gameTitle).slice(0, 80),
          platform,
          durationSeconds: validDuration,
          hook: String(parsed.hook || '').slice(0, 600),
          voiceover: String(parsed.voiceover || '').slice(0, 4000),
          sceneDirections: String(parsed.sceneDirections || '').slice(0, 3000),
          caption: String(parsed.caption || '').slice(0, 2200),
          hashtags: String(parsed.hashtags || '').slice(0, 500),
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to generate Hindi script.';
      res.status(500).json({ error: message });
    }
  });

  // 3. Verified Indian Esports News Research with Google Search Grounding
  app.post('/api/news/search', async (req: Request, res: Response) => {
    try {
      const { category = 'All', customQuery = '' } = req.body || {};
      const ai = getGeminiClient();

      const categoryFocus =
        category === 'Mobile'
          ? 'BGMI (Battlegrounds Mobile India), Krafton India Esports, BMPS, BGIS, and Free Fire MAX in India'
          : category === 'PC'
          ? 'Valorant Challengers South Asia, Indian Counter-Strike 2 tournaments, Skyesports PC events'
          : category === 'Console'
          ? 'EA Sports FC pro tournaments in India, Tekken 8 Indian fighting game community, Asian Games esports India'
          : 'Indian esports news across BGMI, Valorant South Asia, Counter-Strike 2 India, EA Sports FC, and Tekken 8';

      const userQuery =
        typeof customQuery === 'string' && customQuery.trim()
          ? `${customQuery.trim()} (Indian esports ${categoryFocus})`
          : `Latest verified news, tournament announcements, and official updates in ${categoryFocus}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Find real, verified news topics and factual updates for: ${userQuery}.
STRICT FACTUAL RULE: Never invent news, scores, roster moves, or statistics. Summarize only facts verified by the search results, and clearly mention the Hindi content angle our esports media team can create from each verified story.`,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

      const sources = groundingChunks
        .map((chunk: { web?: { uri?: string; title?: string } }) => ({
          title: chunk.web?.title || 'Verified Web Source',
          url: chunk.web?.uri || '',
        }))
        .filter((s: { url: string }) => Boolean(s.url));

      res.json({
        summary: response.text || 'No verified summary returned.',
        sources,
        category,
        queriedAt: new Date().toISOString(),
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to fetch verified esports news.';
      res.status(500).json({ error: message });
    }
  });

  // 4. Official Publishing Dispatch (Never simulates successful publishing)
  app.post('/api/publishing/dispatch', async (req: Request, res: Response) => {
    const { platform, title, videoUrl } = req.body || {};

    if (platform === 'Instagram Reel') {
      const igAccountId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID?.trim();
      const igToken = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();

      if (!igAccountId || !igToken) {
        res.status(200).json({
          published: false,
          status: 'Awaiting API Credentials',
          error:
            'Official Meta Instagram Graph API credentials (INSTAGRAM_BUSINESS_ACCOUNT_ID and INSTAGRAM_ACCESS_TOKEN) are not configured in server secrets. Publishing was NOT simulated.',
        });
        return;
      }

      if (!videoUrl || !String(videoUrl).startsWith('https://')) {
        res.status(200).json({
          published: false,
          status: 'Failed',
          error:
            'Instagram Graph API requires a publicly reachable HTTPS video URL to create a Reels media container.',
        });
        return;
      }
    }

    if (platform === 'YouTube Shorts') {
      const ytChannelId = process.env.YOUTUBE_CHANNEL_ID?.trim();
      const ytToken = process.env.YOUTUBE_OAUTH_ACCESS_TOKEN?.trim();

      if (!ytChannelId || !ytToken) {
        res.status(200).json({
          published: false,
          status: 'Awaiting API Credentials',
          error:
            'Official YouTube Data API v3 credentials (YOUTUBE_CHANNEL_ID and YOUTUBE_OAUTH_ACCESS_TOKEN) are not configured in server secrets. Publishing was NOT simulated.',
        });
        return;
      }
    }

    res.status(200).json({
      published: false,
      status: 'Awaiting API Credentials',
      error: `Live publishing for "${title || 'Post'}" requires verified platform OAuth tokens in Settings > Secrets.`,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Esports Command Center server listening on http://localhost:${PORT}`);
  });
}

startServer();
