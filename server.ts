import 'dotenv/config';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseGeminiQuotaError, type ParsedQuotaError } from './src/utils/quotaError.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_VOICES = new Set(['Kore', 'Charon', 'Puck', 'Zephyr', 'Fenrir']);
const TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;

// Track per-model cooldowns so we skip models that just hit daily/minute limits
const modelCooldownUntil = new Map<string, { until: number; type: 'rpm' | 'daily' }>();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}



/**
 * Compresses a 24kHz mono WAV buffer to a tiny 48kbps mono MP3 buffer using ffmpeg
 * so exported Shad offline HTML files remain lightweight on mobile data.
 */
function compressWavToMp3(wavBuffer: Buffer): Promise<{ buffer: Buffer; mimeType: string }> {
  return new Promise((resolve) => {
    try {
      const ff = spawn('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-f',
        'wav',
        '-i',
        'pipe:0',
        '-codec:a',
        'libmp3lame',
        '-b:a',
        '48k',
        '-ac',
        '1',
        '-ar',
        '24000',
        '-f',
        'mp3',
        'pipe:1',
      ]);

      const chunks: Buffer[] = [];
      ff.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
      ff.on('error', () => resolve({ buffer: wavBuffer, mimeType: 'audio/wav' }));
      ff.on('close', (code) => {
        if (code === 0 && chunks.length > 0) {
          resolve({ buffer: Buffer.concat(chunks), mimeType: 'audio/mpeg' });
        } else {
          resolve({ buffer: wavBuffer, mimeType: 'audio/wav' });
        }
      });

      ff.stdin.on('error', () => {
        // ignore broken pipe errors
      });
      ff.stdin.end(wavBuffer);
    } catch {
      resolve({ buffer: wavBuffer, mimeType: 'audio/wav' });
    }
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/tts/status', (_req, res) => {
    const now = Date.now();
    const activeModels = TTS_MODELS.filter((m) => {
      const cd = modelCooldownUntil.get(m);
      return !cd || cd.until <= now;
    });
    res.json({
      available: Boolean(process.env.GEMINI_API_KEY),
      models: TTS_MODELS,
      activeModels,
    });
  });

  app.post('/api/tts', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'کلید API جمینی تنظیم نشده است. لطفاً در تنظیمات AI Studio (Settings > Secrets) کلید را بررسی کنید.',
      });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const rawStyle = typeof req.body?.style === 'string' ? req.body.style.trim() : '';
    const rawVoice = typeof req.body?.voiceName === 'string' ? req.body.voiceName.trim() : 'Kore';

    if (!rawText || rawText.length > 1200) {
      res.status(400).json({ error: 'متن معتبر برای تولید صدا ارسال نشده است.' });
      return;
    }

    const voiceName = ALLOWED_VOICES.has(rawVoice) ? rawVoice : 'Kore';
    const style =
      rawStyle ||
      'Warm, gentle, clear Iranian first-grade elementary school teacher speaking slowly and lovingly to a 6-year-old child';

    const now = Date.now();
    // Try models that are NOT currently marked daily-exhausted first; if all are marked, try once anyway in case quota reset
    const candidates = TTS_MODELS.filter((m) => {
      const cd = modelCooldownUntil.get(m);
      return !cd || cd.type !== 'daily' || cd.until <= now;
    });
    const modelsToTry = candidates.length > 0 ? candidates : [...TTS_MODELS];

    let lastQuota: ParsedQuotaError | null = null;
    let shortestRpmRetry: number | null = null;
    let lastNonQuotaError: string | null = null;
    let lastStatus = 500;

    for (const model of modelsToTry) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: rawText,
                  speechMetadata: { style },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          lastNonQuotaError = 'پاسخ صوتی از مدل دریافت نشد. دوباره تلاش کنید.';
          lastStatus = 502;
          continue;
        }

        // Success! Clear any prior cooldown on this model
        modelCooldownUntil.delete(model);

        const wavBuffer = Buffer.from(base64Audio, 'base64');
        const { buffer, mimeType } = await compressWavToMp3(wavBuffer);
        const dataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;

        res.json({
          dataUrl,
          mimeType,
          bytes: buffer.length,
          voiceName,
          modelUsed: model,
        });
        return;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'خطا در تولید صدا';
        const parsed = parseGeminiQuotaError(message);

        if (parsed.isRateLimited) {
          lastQuota = parsed;
          if (parsed.quotaType === 'daily') {
            // Remember daily exhaustion for 10 minutes so we don't keep hammering it
            modelCooldownUntil.set(model, { until: Date.now() + 10 * 60 * 1000, type: 'daily' });
          } else if (parsed.quotaType === 'rpm' && parsed.retryAfterSec !== null) {
            modelCooldownUntil.set(model, {
              until: Date.now() + parsed.retryAfterSec * 1000,
              type: 'rpm',
            });
            shortestRpmRetry =
              shortestRpmRetry === null
                ? parsed.retryAfterSec
                : Math.min(shortestRpmRetry, parsed.retryAfterSec);
          }
          // Try the fallback TTS model before giving up!
          continue;
        }

        lastNonQuotaError = message;
        lastStatus =
          message.includes('403') || message.includes('PERMISSION_DENIED') ? 403 : 500;
        if (lastStatus === 403) break;
      }
    }

    // All attempted models failed
    if (shortestRpmRetry !== null) {
      res.status(429).json({
        rateLimited: true,
        quotaType: 'rpm',
        retryAfterSec: shortestRpmRetry,
        error: `محدودیت سرعت لحظه‌ای جمینی. ادامه خودکار تا ${shortestRpmRetry} ثانیه دیگر...`,
      });
      return;
    }

    if (lastQuota) {
      res.status(429).json({
        rateLimited: true,
        quotaType: 'daily',
        retryAfterSec: null,
        error:
          'سهمیه رایگان روزانه تولید صدای هوش مصنوعی جمینی تمام شده است. برای تولید صداهای بیشتر، در بخش Settings > Secrets کلید API دارای صورتحساب (Paid) انتخاب کنید، یا از دکمه «ضبط مستقیم» و «فایل MP3» استفاده نمایید.',
      });
      return;
    }

    res.status(lastStatus).json({
      error: lastNonQuotaError || 'خطا در تولید صدا با هوش مصنوعی.',
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Interactive Persian-Kurdish Literacy App running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
