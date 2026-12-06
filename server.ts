import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB Telegram Bot API limit
  },
});

const TELEGRAM_TOKEN_REGEX = /^[0-9]{5,16}:[A-Za-z0-9_-]{20,90}$/;
const TELEGRAM_CHAT_ID_REGEX = /^(@[A-Za-z0-9_]{3,64}|-?[0-9]{5,24})$/;

function resolveTelegramCredentials(body: Record<string, unknown>): {
  token: string;
  chatId: string;
} | null {
  const rawToken =
    (typeof body?.botToken === 'string' && body.botToken.trim()) ||
    process.env.TELEGRAM_BOT_TOKEN?.trim() ||
    '';
  const rawChatId =
    (typeof body?.chatId === 'string' && body.chatId.trim()) ||
    process.env.TELEGRAM_CHAT_ID?.trim() ||
    '';

  if (!rawToken || !rawChatId) return null;
  if (!TELEGRAM_TOKEN_REGEX.test(rawToken)) return null;
  if (!TELEGRAM_CHAT_ID_REGEX.test(rawChatId)) return null;

  return { token: rawToken, chatId: rawChatId };
}

function buildSafeTelegramCaption(params: {
  title?: string;
  caption?: string;
  hashtags?: string;
}): string {
  const rawCaption = (params.caption || '').trim();
  const rawTitle = (params.title || '').trim();
  const rawTags = (params.hashtags || '').trim();

  if (rawCaption && !rawTitle && !rawTags) {
    return rawCaption.slice(0, 1024);
  }

  const titleLine = rawTitle ? `🎬 ${rawTitle}\n\n` : '';
  const tagsLine = rawTags ? `\n\n${rawTags}` : '';
  const combined = `${titleLine}${rawCaption}${tagsLine}`.trim();
  if (combined.length <= 1024) return combined;

  const maxBody = Math.max(80, 1024 - titleLine.length - tagsLine.length - 4);
  return `${titleLine}${rawCaption.slice(0, maxBody).trim()}...${tagsLine}`.slice(
    0,
    1024
  );
}

// Standard module-scope Gemini client (text, structured JSON, Google Search grounding)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || 'MISSING_KEY',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated module-scope v1beta client required for speechMetadata and speechConfig on Gemini 3.8 TTS
export const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || 'MISSING_KEY',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function assertGeminiKeyConfigured(): void {
  if (!process.env.GEMINI_API_KEY?.trim()) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in the Settings > Secrets panel.'
    );
  }
}

function stripTimestampsForTts(rawVoiceover: string): string {
  return rawVoiceover
    .replace(/\[[0-9]{2}:[0-9]{2}\s*-\s*[0-9]{2}:[0-9]{2}s?\]/gi, '')
    .replace(/\[[0-9]+s?\s*-\s*[0-9]+s?\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '2mb' }));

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
        service: 'Google Gemini API + Gemini 3.8 TTS (Server-Side)',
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

  // 2. R9VE [R9] Viral Hinglish Esports Script Generator (Instagram Reels & YouTube Shorts)
  app.post('/api/scripts/generate', async (req: Request, res: Response) => {
    try {
      assertGeminiKeyConfigured();

      const {
        topic,
        gameCategory = 'Mobile',
        gameTitle = 'BGMI',
        platform = 'Instagram Reel',
        durationSeconds = 30,
        angle = 'Viral Pro Scene Breakdown & Clutch Hype',
      } = req.body || {};

      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        res.status(400).json({ error: 'Please provide a script topic or match event.' });
        return;
      }

      const dur = Number(durationSeconds);
      const validDuration = [15, 30, 45, 60].includes(dur) ? dur : 30;

      const systemInstruction = `You are the Lead Viral Content Creator for Indian esports organization "R9VE" (Clan Tag: [R9]), covering all competitive games including BGMI, Valorant, CS2, Free Fire, Dota 2, and Global Esports.
Your job is to write ultra-engaging, high-retention ${validDuration}-second ${platform} scripts.

MANDATORY R9VE [R9] HINGLISH & BRAND RULES:
1. Write strictly in punchy, high-energy HINGLISH (conversational Hindi written in a natural Devanagari/Hinglish mix with real English gaming terms like "clutch", "roster leak", "insane upset", "BGMI", "Valorant", "CS2", "LAN", "nerf", "pro scene", "IGL", "zone rotation", "third-party") tailored for Indian Reels & Shorts.
2. NO boring or formal news-anchor Hindi. Sound like a hyped, knowledgeable Indian esports insider talking directly to gamers ("भाई...", "सोचो...", "ये insane upset देखो...").
3. ALWAYS end the voiceover AND caption with an R9VE branded outro CTA: "Follow R9VE for daily esports updates!" (or "R9VE को अभी follow करो — Follow R9VE for daily esports updates!").
4. Never invent fake tournament statistics or fake scores. Focus on real storylines, meta shifts, roster hype, and tactical breakdowns.
5. Pace the spoken Hinglish voiceover accurately for a ${validDuration}-second format (~${Math.round(validDuration * 2.5)} words) with timestamped segments (e.g., [00:00 - 00:03], [00:03 - 00:15], etc.).`;

      const prompt = `Create a ${validDuration}-second viral Hinglish ${platform} script for R9VE [R9].
Game Category: ${gameCategory}
Game Title: ${gameTitle}
Content Angle: ${angle}
Breaking Story / Brief: ${topic.trim()}

Return a JSON object containing:
- title: Punchy R9VE production title prefixed with [R9] (max 120 chars)
- hook: High-impact 0-3s opening hook in viral Hinglish (max 450 chars)
- voiceover: Complete ${validDuration}-second punchy Hinglish voiceover script using English gaming terms ("clutch", "LAN", "pro scene", "insane upset", etc.) and ending with "Follow R9VE for daily esports updates!" (max 3500 chars)
- sceneDirections: Second-by-second visual and editing cues for the R9VE video editor (max 2500 chars)
- caption: Engaging Hinglish social media caption ending with "Follow R9VE for daily esports updates!" (max 1800 chars)
- hashtags: Relevant R9VE and Indian esports hashtags separated by spaces including #R9VE #R9Esports (max 400 chars)`;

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
                description: 'Production title of the script prefixed with [R9].',
              },
              hook: {
                type: Type.STRING,
                description: 'Opening 3-second hook in punchy Hinglish.',
              },
              voiceover: {
                type: Type.STRING,
                description:
                  'Full punchy Hinglish voiceover keeping gaming terms in English and ending with Follow R9VE for daily esports updates!',
              },
              sceneDirections: {
                type: Type.STRING,
                description: 'Timestamped visual and audio cues for the video editor.',
              },
              caption: {
                type: Type.STRING,
                description: 'Social media caption in punchy Hinglish with R9VE CTA.',
              },
              hashtags: {
                type: Type.STRING,
                description: 'Space-separated hashtags including #R9VE #R9Esports.',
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
      const rawTitle = String(parsed.title || topic).trim();
      const brandedTitle = rawTitle.startsWith('[R9]') ? rawTitle : `[R9] ${rawTitle}`;
      let voiceoverText = String(parsed.voiceover || '').trim();
      if (!voiceoverText.toLowerCase().includes('r9ve')) {
        voiceoverText += ' Follow R9VE for daily esports updates!';
      }

      res.json({
        script: {
          title: brandedTitle.slice(0, 160),
          gameCategory,
          gameTitle: String(gameTitle).slice(0, 80),
          platform,
          durationSeconds: validDuration,
          hook: String(parsed.hook || '').slice(0, 600),
          voiceover: voiceoverText.slice(0, 4000),
          sceneDirections: String(parsed.sceneDirections || '').slice(0, 3000),
          caption: String(parsed.caption || '').slice(0, 2200),
          hashtags: String(parsed.hashtags || '#R9VE #R9Esports #IndianEsports').slice(0, 500),
        },
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to generate R9VE Hinglish script.';
      res.status(500).json({ error: message });
    }
  });

  // 3. Real Free AI Hinglish Voiceover Generator using Gemini 3.8 TTS (gemini-3.8-flash-tts)
  app.post('/api/audio/generate', async (req: Request, res: Response) => {
    try {
      assertGeminiKeyConfigured();

      const {
        voiceover,
        voiceName = 'Fenrir',
      } = req.body || {};

      if (!voiceover || typeof voiceover !== 'string' || !voiceover.trim()) {
        res.status(400).json({ error: 'Voiceover script text is required to generate audio.' });
        return;
      }

      const allowedVoices = ['Fenrir', 'Puck', 'Charon', 'Kore', 'Zephyr'];
      const selectedVoice = allowedVoices.includes(voiceName) ? voiceName : 'Fenrir';
      const spokenText = stripTimestampsForTts(voiceover);

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: spokenText,
                speechMetadata: {
                  style:
                    'High-energy, fast-paced, punchy male Indian esports caster and Hinglish Reels creator for R9VE',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice },
            },
          },
        },
      });

      // Unary default: complete WAV file (audio/wav, RIFF header, 24kHz mono 16-bit)
      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({
          error: 'Gemini TTS did not return an audio payload. Please try again.',
        });
        return;
      }

      res.json({
        audioDataUrl: `data:audio/wav;base64,${base64Audio}`,
        mimeType: 'audio/wav',
        voiceName: selectedVoice,
        spokenText,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to generate Hinglish WAV voiceover.';
      res.status(500).json({ error: message });
    }
  });

  // 4. Verified Esports News Research with Google Search Grounding
  app.post('/api/news/search', async (req: Request, res: Response) => {
    try {
      assertGeminiKeyConfigured();

      const { category = 'All', customQuery = '', gameFocus = '' } = req.body || {};

      const targetFocus =
        gameFocus && gameFocus !== 'All Competitive Games'
          ? `${gameFocus} competitive esports pro scene, tournaments, LAN updates, and roster news`
          : category === 'Mobile'
          ? 'BGMI (Battlegrounds Mobile India), Krafton India Esports, BMPS, BGIS, and Free Fire pro scene'
          : category === 'PC'
          ? 'Valorant Challengers South Asia, VCT, Counter-Strike 2 (CS2) tournaments, Dota 2 pro scene, Global Esports'
          : category === 'Console'
          ? 'EA Sports FC pro tournaments, Tekken 8 pro circuit, and international esports'
          : 'Indian and global esports news across BGMI, Valorant, CS2, Free Fire, Dota 2, and Global Esports';

      const userQuery =
        typeof customQuery === 'string' && customQuery.trim()
          ? `${customQuery.trim()} (${targetFocus})`
          : `Today's biggest trending esports news, tournament updates, roster moves, and pro scene storylines in ${targetFocus}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Find real, verified news topics and factual updates for: ${userQuery}.
STRICT FACTUAL RULE: Never invent news, scores, roster moves, or statistics.
Start your response with a single line prefixed "TOP_STORY: " summarizing the single biggest trending headline in one punchy sentence, followed by the full factual briefing and R9VE [R9] Hinglish Reel angles.`,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const fullText = response.text || 'No verified summary returned.';
      const topStoryMatch = fullText.match(/TOP_STORY:\s*(.+)/i);
      const topHeadline = topStoryMatch?.[1]?.trim() || fullText.split('\n')[0].slice(0, 140);

      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

      const sources = groundingChunks
        .map((chunk: { web?: { uri?: string; title?: string } }) => ({
          title: chunk.web?.title || 'Verified Web Source',
          url: chunk.web?.uri || '',
        }))
        .filter((s: { url: string }) => Boolean(s.url));

      res.json({
        summary: fullText,
        topHeadline,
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

  // 5. Official Publishing Dispatch (Never simulates successful publishing)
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

  // 6. Free Telegram Bot Connection Test (1-Click Verification)
  app.post('/api/publishing/telegram/test', async (req: Request, res: Response) => {
    try {
      const creds = resolveTelegramCredentials(req.body || {});
      if (!creds) {
        res.status(200).json({
          connected: false,
          error:
            'Valid TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are required. Configure them in Settings > Secrets or enter local-session test credentials.',
        });
        return;
      }

      const tgResponse = await fetch(
        `https://api.telegram.org/bot${creds.token}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: creds.chatId,
            text: '⚡ R9VE Command Center [R9] Connected! Ready to deliver 9:16 Hinglish Esports Reels straight to your phone.',
          }),
        }
      );

      const tgData = (await tgResponse.json()) as {
        ok?: boolean;
        description?: string;
        result?: { message_id?: number; chat?: { title?: string; username?: string } };
      };

      if (!tgResponse.ok || !tgData.ok) {
        res.status(200).json({
          connected: false,
          error:
            tgData.description ||
            'Telegram Bot API rejected the test message. Check your Bot Token and Chat ID.',
        });
        return;
      }

      res.json({
        connected: true,
        messageId: tgData.result?.message_id || null,
        chatLabel:
          tgData.result?.chat?.title ||
          tgData.result?.chat?.username ||
          creds.chatId,
      });
    } catch {
      res.status(200).json({
        connected: false,
        error: 'Failed to contact Telegram Bot API. Please verify network or credentials.',
      });
    }
  });

  // 7. Free Telegram Bot 9:16 Reel Video Dispatcher (Multipart up to 50MB)
  app.post(
    '/api/publishing/telegram',
    upload.single('video'),
    async (req: Request, res: Response) => {
      try {
        const creds = resolveTelegramCredentials(req.body || {});
        if (!creds) {
          res.status(200).json({
            delivered: false,
            error:
              'Telegram credentials not configured. Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in Settings > Secrets (or in Publishing Manager local session inputs).',
          });
          return;
        }

        if (!req.file || !req.file.buffer) {
          res.status(400).json({
            delivered: false,
            error: 'No rendered video file was attached to the upload request.',
          });
          return;
        }

        const safeCaption = buildSafeTelegramCaption({
          title: typeof req.body?.title === 'string' ? req.body.title : undefined,
          caption: typeof req.body?.caption === 'string' ? req.body.caption : undefined,
          hashtags: typeof req.body?.hashtags === 'string' ? req.body.hashtags : undefined,
        });

        const fileName =
          req.file.originalname ||
          (req.file.mimetype?.includes('mp4')
            ? 'R9VE_9x16_Reel.mp4'
            : 'R9VE_9x16_Reel.webm');

        const form = new FormData();
        form.append('chat_id', creds.chatId);
        form.append('caption', safeCaption);
        form.append('supports_streaming', 'true');
        const videoBlob = new Blob([new Uint8Array(req.file.buffer)], {
          type: req.file.mimetype || 'video/mp4',
        });
        form.append('video', videoBlob, fileName);

        const tgResponse = await fetch(
          `https://api.telegram.org/bot${creds.token}/sendVideo`,
          {
            method: 'POST',
            body: form,
          }
        );

        const tgData = (await tgResponse.json()) as {
          ok?: boolean;
          description?: string;
          result?: { message_id?: number };
        };

        if (!tgResponse.ok || !tgData.ok) {
          res.status(200).json({
            delivered: false,
            error:
              tgData.description ||
              'Telegram Bot API rejected the video upload. Check your Bot Token, Chat ID, and video format.',
          });
          return;
        }

        res.json({
          delivered: true,
          messageId: tgData.result?.message_id || null,
          captionLength: safeCaption.length,
        });
      } catch {
        res.status(500).json({
          delivered: false,
          error: 'Server error while dispatching Reel to Telegram Bot API.',
        });
      }
    }
  );

  // 8. Real YouTube Shorts Multipart Upload Hook (YouTube Data API v3)
  app.post(
    '/api/publishing/youtube',
    upload.single('video'),
    async (req: Request, res: Response) => {
      try {
        const ytToken = process.env.YOUTUBE_OAUTH_ACCESS_TOKEN?.trim();
        if (!ytToken) {
          res.status(200).json({
            published: false,
            status: 'Awaiting API Credentials',
            error:
              'Official YouTube Data API v3 credentials (YOUTUBE_OAUTH_ACCESS_TOKEN) are not configured in server secrets. Publishing was NOT simulated.',
          });
          return;
        }

        if (!req.file || !req.file.buffer) {
          res.status(400).json({
            published: false,
            status: 'Failed',
            error: 'A rendered 9:16 video file is required for YouTube Shorts multipart upload.',
          });
          return;
        }

        const rawTitle =
          typeof req.body?.title === 'string' && req.body.title.trim()
            ? req.body.title.trim()
            : '[R9] R9VE Esports Reel';
        const shortsTitle = rawTitle.toLowerCase().includes('#shorts')
          ? rawTitle.slice(0, 100)
          : `${rawTitle.slice(0, 90)} #Shorts`;

        const rawDescription =
          typeof req.body?.caption === 'string' ? req.body.caption.trim() : '';
        const rawHashtags =
          typeof req.body?.hashtags === 'string'
            ? req.body.hashtags.trim()
            : '#R9VE #R9Esports #Shorts';
        const fullDescription = `${rawDescription}\n\n${rawHashtags} #Shorts`.trim();

        const metadata = {
          snippet: {
            title: shortsTitle,
            description: fullDescription,
            categoryId: '20', // Gaming
          },
          status: {
            privacyStatus: 'public',
            selfDeclaredMadeForKids: false,
          },
        };

        const boundary = `r9ve_yt_boundary_${Date.now()}`;
        const delimiter = `--${boundary}\r\n`;
        const closeDelimiter = `\r\n--${boundary}--`;

        const metaPart = Buffer.from(
          `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
            metadata
          )}\r\n${delimiter}Content-Type: ${
            req.file.mimetype || 'video/mp4'
          }\r\n\r\n`,
          'utf-8'
        );
        const closePart = Buffer.from(closeDelimiter, 'utf-8');
        const multipartBody = Buffer.concat([metaPart, req.file.buffer, closePart]);

        const ytResponse = await fetch(
          'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${ytToken}`,
              'Content-Type': `multipart/related; boundary=${boundary}`,
              'Content-Length': String(multipartBody.length),
            },
            body: multipartBody,
          }
        );

        const ytData = (await ytResponse.json()) as {
          id?: string;
          error?: { message?: string };
        };

        if (!ytResponse.ok || !ytData.id) {
          res.status(200).json({
            published: false,
            status: 'Failed',
            error:
              ytData.error?.message ||
              'YouTube Data API v3 rejected the Shorts upload.',
          });
          return;
        }

        res.json({
          published: true,
          status: 'Published',
          videoId: ytData.id,
          shortsUrl: `https://www.youtube.com/shorts/${ytData.id}`,
        });
      } catch {
        res.status(500).json({
          published: false,
          status: 'Failed',
          error: 'Server error while uploading to YouTube Data API v3.',
        });
      }
    }
  );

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
    console.log(`R9VE Command Center [R9] server listening on http://localhost:${PORT}`);
  });
}

startServer();
