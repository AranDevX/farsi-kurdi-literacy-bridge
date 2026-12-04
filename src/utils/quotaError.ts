export interface ParsedQuotaError {
  isRateLimited: boolean;
  quotaType: 'daily' | 'rpm' | 'unknown';
  retryAfterSec: number | null;
  rawSummary: string;
}

/**
 * Classifies Gemini API 429 / RESOURCE_EXHAUSTED errors cleanly so we distinguish
 * short per-minute (RPM) rate limits from exhausted daily quotas and never clamp
 * multi-hour daily retry delays into an infinite 90-second wait loop.
 */
export function parseGeminiQuotaError(message: string): ParsedQuotaError {
  const isRateLimited =
    message.includes('429') ||
    message.includes('RESOURCE_EXHAUSTED') ||
    /quota/i.test(message);

  if (!isRateLimited) {
    return {
      isRateLimited: false,
      quotaType: 'unknown',
      retryAfterSec: null,
      rawSummary: message.slice(0, 220),
    };
  }

  const retryMatch =
    message.match(/retryDelay["']?\s*:\s*["']?(\d+(?:\.\d+)?)s/i) ||
    message.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
  const parsedDelaySec = retryMatch ? Math.ceil(Number(retryMatch[1])) : null;

  const isExplicitDaily =
    /PerDay/i.test(message) ||
    /requests per day/i.test(message) ||
    /daily/i.test(message) ||
    /limit:\s*0\b/i.test(message) ||
    /"quotaValue"\s*:\s*"0"/i.test(message) ||
    (parsedDelaySec !== null && parsedDelaySec > 180);

  if (isExplicitDaily) {
    return {
      isRateLimited: true,
      quotaType: 'daily',
      retryAfterSec: null,
      rawSummary: 'daily_quota_exhausted',
    };
  }

  const isExplicitRpm =
    /PerMinute/i.test(message) ||
    /requests per minute/i.test(message) ||
    (parsedDelaySec !== null && parsedDelaySec <= 180);

  if (isExplicitRpm) {
    return {
      isRateLimited: true,
      quotaType: 'rpm',
      retryAfterSec: parsedDelaySec ? Math.min(120, parsedDelaySec + 2) : 62,
      rawSummary: 'rpm_quota_exhausted',
    };
  }

  // If Google returned 429 without a short retryDelay, treat as daily/plan exhausted so client never loops forever
  return {
    isRateLimited: true,
    quotaType: 'daily',
    retryAfterSec: null,
    rawSummary: 'quota_exhausted',
  };
}
