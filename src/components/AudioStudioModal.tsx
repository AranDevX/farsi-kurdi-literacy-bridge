import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BLACK_CONSONANTS,
  RED_VOWELS,
  STORIES,
  TABLE_INTRO_SCRIPT,
  WORD_BANK,
  getComboKey,
  makeCombo,
} from '../data/curriculum';
import type {
  PointerSplitPoints,
  StudioItem,
  StudioTab,
  ToastType,
  TtsLangScope,
  TtsVoiceName,
} from '../types';
import { readFileAsDataUrl } from '../utils/audioStorage';
import { exportShadOfflineHtml } from '../utils/exportShadHtml';
import {
  VOICE_OPTIONS,
  buildTtsPayload,
  getScopedAudioKey,
  isPureConsonantClip,
} from '../utils/ttsPrompts';

interface AudioStudioModalProps {
  open: boolean;
  activeReds: number[];
  activeBlacks: number[];
  audioMap: Record<string, string>;
  splitPoints: PointerSplitPoints;
  speakingKey: string | null;
  onClose: () => void;
  onUpdateSplitPoints: (next: PointerSplitPoints) => void;
  onSaveClip: (key: string, dataUrl: string) => Promise<void>;
  onDeleteClip: (key: string) => Promise<void>;
  onPlayExactClip: (exactKey: string) => void;
  onToast: (msg: string, type?: ToastType) => void;
  onExportSuccess: () => void;
}

const SCOPE_LABELS: Record<TtsLangScope, string> = {
  fa: 'فارسی',
  ku: 'کوردی',
  both: 'دوزبانه',
};

export function AudioStudioModal({
  open,
  activeReds,
  activeBlacks,
  audioMap,
  splitPoints,
  speakingKey,
  onClose,
  onUpdateSplitPoints,
  onSaveClip,
  onDeleteClip,
  onPlayExactClip,
  onToast,
  onExportSuccess,
}: AudioStudioModalProps) {
  const [tab, setTab] = useState<StudioTab>('stories');
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // AI Voice Generator state
  const [ttsAvailable, setTtsAvailable] = useState<boolean | null>(null);
  const [voiceName, setVoiceName] = useState<TtsVoiceName>('Kore');
  const [ttsLangScope, setTtsLangScope] = useState<TtsLangScope>('fa');
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState<number>(0);
  const [dailyQuotaHit, setDailyQuotaHit] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
    label: string;
  } | null>(null);
  const [useAllLetters, setUseAllLetters] = useState(false);

  const cancelBatchRef = useRef(false);
  const dailyQuotaRef = useRef(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const batchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/tts/status')
      .then((res) => (res.ok ? res.json() : { available: false }))
      .then((data: { available?: boolean }) => {
        if (active) setTtsAvailable(Boolean(data.available));
      })
      .catch(() => {
        if (active) setTtsAvailable(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const studioReds = useMemo(
    () => (useAllLetters ? RED_VOWELS.map((v) => v.id) : activeReds),
    [useAllLetters, activeReds]
  );
  const studioBlacks = useMemo(
    () => (useAllLetters ? BLACK_CONSONANTS.map((c) => c.id) : activeBlacks),
    [useAllLetters, activeBlacks]
  );

  const getItemsByTab = (
    targetTab: StudioTab,
    reds: number[] = studioReds,
    blacks: number[] = studioBlacks
  ): StudioItem[] => {
    const items: StudioItem[] = [];
    if (targetTab === 'stories') {
      items.push({
        key: TABLE_INTRO_SCRIPT.key,
        title: `📊 ${TABLE_INTRO_SCRIPT.title}`,
        script: `${TABLE_INTRO_SCRIPT.fa}\n${TABLE_INTRO_SCRIPT.ku}`,
        faScript: TABLE_INTRO_SCRIPT.fa,
        kuScript: TABLE_INTRO_SCRIPT.ku,
      });
      STORIES.forEach((st) =>
        st.scenes.forEach((sc, i) =>
          items.push({
            key: sc.key,
            title: `${st.title} - صحنه ${i + 1}`,
            script: `${sc.fa}\n${sc.ku}`,
            faScript: sc.fa,
            kuScript: sc.ku,
          })
        )
      );
    } else if (targetTab === 'letters') {
      reds.forEach((rId) => {
        const r = RED_VOWELS[rId];
        items.push({
          key: `vow_${r.code}`,
          title: `نشانه قرمز «${r.label}»`,
          script: `${r.speech}\nپیتی سووری ${r.speech}`,
          faScript: r.speech,
          kuScript: `پیتی سووری ${r.speech}`,
        });
      });
      blacks.forEach((bId) => {
        const b = BLACK_CONSONANTS[bId];
        items.push({
          key: `cons_${b.code}`,
          title: `نشانه سیاه «${b.display}»`,
          script: `${b.pure}\nدەنگی پیتی ڕەشی ${b.pure}`,
          faScript: b.pure,
          kuScript: b.pure,
          recommendHumanRecording: true,
        });
      });
    } else if (targetTab === 'combos') {
      blacks.forEach((bId) => {
        reds.forEach((rId) => {
          const b = BLACK_CONSONANTS[bId];
          const r = RED_VOWELS[rId];
          const cv = makeCombo(bId, rId, 'cv');
          const vc = makeCombo(bId, rId, 'vc');
          const cvFa = `${b.pure} با ${r.speech} می‌شه: ${cv}!`;
          const cvKu = `${b.pure} لەگەڵ ${r.speech} دەبێتە: ${cv}!`;
          const vcFa = `${r.speech} با ${b.pure} می‌شه: ${vc}!`;
          const vcKu = `${r.speech} لەگەڵ ${b.pure} دەبێتە: ${vc}!`;
          items.push({
            key: getComboKey(bId, rId, 'cv'),
            title: `ترکیب «${cv}»`,
            script: `${cvFa}\n${cvKu}`,
            faScript: cvFa,
            kuScript: cvKu,
          });
          items.push({
            key: getComboKey(bId, rId, 'vc'),
            title: `ترکیب «${vc}»`,
            script: `${vcFa}\n${vcKu}`,
            faScript: vcFa,
            kuScript: vcKu,
          });
        });
      });
    } else if (targetTab === 'words') {
      WORD_BANK.forEach((w) =>
        items.push({
          key: w.key,
          title: `کلمه «${w.word}» ${w.emoji}`,
          script: `${w.word} — کوردی: ${w.ku}`,
          faScript: `${w.word}`,
          kuScript: `${w.word}، بە کوردی دەبێتە ${w.ku}`,
        })
      );
    }
    return items;
  };

  const currentItems = useMemo(
    () => getItemsByTab(tab),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tab, studioReds, studioBlacks]
  );

  const allBookItems = useMemo(
    () => [
      ...getItemsByTab('stories'),
      ...getItemsByTab('letters'),
      ...getItemsByTab('combos'),
      ...getItemsByTab('words'),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [studioReds, studioBlacks]
  );

  if (!open) return null;

  const totalLoaded = Object.keys(audioMap).length;
  const missingInTab = currentItems.filter(
    (it) => !audioMap[getScopedAudioKey(it.key, ttsLangScope)]
  );
  const missingInBook = allBookItems.filter(
    (it) => !audioMap[getScopedAudioKey(it.key, ttsLangScope)]
  );

  const waitForCooldown = async (seconds: number): Promise<boolean> => {
    for (let s = seconds; s > 0; s--) {
      if (cancelBatchRef.current) {
        setCooldownSec(0);
        return false;
      }
      setCooldownSec(s);
      await new Promise<void>((r) => window.setTimeout(r, 1000));
    }
    setCooldownSec(0);
    return !cancelBatchRef.current;
  };

  const generateSingleAiClip = async (
    item: StudioItem,
    opts?: { silentSuccess?: boolean; autoRetryOnRpm?: boolean }
  ): Promise<boolean> => {
    const exactKey = getScopedAudioKey(item.key, ttsLangScope);
    setGeneratingKey(item.key);
    try {
      const payload = buildTtsPayload(item, voiceName, ttsLangScope);
      let retriedRpm = false;

      while (true) {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          dataUrl?: string;
          error?: string;
          rateLimited?: boolean;
          quotaType?: 'daily' | 'rpm' | 'unknown';
          retryAfterSec?: number | null;
        };

        if (res.status === 429) {
          const isTrueShortRpm =
            data.quotaType === 'rpm' &&
            typeof data.retryAfterSec === 'number' &&
            data.retryAfterSec > 0 &&
            data.retryAfterSec <= 90;

          if (isTrueShortRpm && (opts?.autoRetryOnRpm ?? true) && !retriedRpm) {
            retriedRpm = true;
            const waitSec = data.retryAfterSec as number;
            onToast(
              `⏳ محدودیت لحظه‌ای جمینی — تلاش مجدد خودکار تا ${waitSec} ثانیه دیگر...`,
              'info'
            );
            const resumed = await waitForCooldown(waitSec);
            if (!resumed) return false;
            continue;
          }

          // Daily quota exhausted or second consecutive 429 — stop immediately (never loop!)
          setDailyQuotaHit(true);
          setCooldownSec(0);
          onToast(
            'سهمیه رایگان روزانه هوش مصنوعی جمینی تمام شد. صداهای ساخته‌شده ذخیره شده‌اند.',
            'error'
          );
          return false;
        }

        if (!res.ok || !data.dataUrl) {
          onToast(data.error || 'خطا در تولید صدا با هوش مصنوعی.', 'error');
          return false;
        }

        setDailyQuotaHit(false);
        await onSaveClip(exactKey, data.dataUrl);
        if (!opts?.silentSuccess) {
          onToast(
            `✨ صدای «${item.title}» (${SCOPE_LABELS[ttsLangScope]} · ${voiceName}) ساخته شد!`,
            'success'
          );
        }
        return true;
      }
    } catch {
      onToast('سرور تولید صدا در دسترس نیست (فقط در محیط AI Studio فعال است).', 'error');
      return false;
    } finally {
      setGeneratingKey((prev) => (prev === item.key ? null : prev));
    }
  };

  const runBatchGenerate = async (targets: StudioItem[], label: string) => {
    if (!targets.length) {
      onToast(`همه صداهای ${SCOPE_LABELS[ttsLangScope]} این بخش قبلاً ساخته شده‌اند!`, 'info');
      return;
    }
    cancelBatchRef.current = false;
    setDailyQuotaHit(false);
    setBatchProgress({ current: 0, total: targets.length, label });
    let generated = 0;

    for (let i = 0; i < targets.length; i++) {
      if (cancelBatchRef.current) break;
      setBatchProgress({ current: i + 1, total: targets.length, label });
      const ok = await generateSingleAiClip(targets[i], {
        silentSuccess: true,
        autoRetryOnRpm: true,
      });
      if (!ok) break;
      generated++;
    }

    setBatchProgress(null);
    setCooldownSec(0);
    if (generated > 0) {
      onToast(
        `🎉 ${generated} فایل صوتی (${SCOPE_LABELS[ttsLangScope]}) با هوش مصنوعی ساخته و ذخیره شد!`,
        'success'
      );
    }
  };

  const copyScript = async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('fallback');
      }
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    onToast('📋 متن کپی شد!', 'success');
  };

  const handleSingleUpload = async (exactKey: string, file?: File) => {
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    await onSaveClip(exactKey, dataUrl);
    onToast(`✅ ${exactKey} ذخیره شد!`, 'success');
  };

  const handleBatchUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    let count = 0;
    for (const f of Array.from(files)) {
      const base = f.name.replace(/\.[^/.]+$/, '').trim().toLowerCase();
      const dataUrl = await readFileAsDataUrl(f);
      await onSaveClip(base, dataUrl);
      count++;
    }
    if (batchInputRef.current) batchInputRef.current.value = '';
    onToast(`🎉 ${count} فایل MP3 با موفقیت بارگذاری شد!`, 'success');
  };

  const toggleDirectRecord = async (exactKey: string) => {
    if (recorderRef.current && recordingKey === exactKey) {
      recorderRef.current.stop();
      return;
    }
    if (recorderRef.current) {
      recorderRef.current.stop();
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      onToast('میکروفون در دسترس نیست.', 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      setRecordingKey(exactKey);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const dataUrl = await readFileAsDataUrl(blob);
        await onSaveClip(exactKey, dataUrl);
        recorderRef.current = null;
        setRecordingKey(null);
        onToast('✅ صدای شما ضبط و ذخیره شد!', 'success');
      };
      recorder.start();
    } catch {
      onToast('اجازه میکروفون داده نشد.', 'error');
    }
  };

  const downloadAllScriptsTxt = () => {
    let txt = '=== فهرست متن‌های صوتی (نام فایل MP3 داخل کروشه) ===\n\n';
    (['stories', 'letters', 'combos', 'words'] as StudioTab[]).forEach((t) => {
      getItemsByTab(t).forEach((it) => {
        txt += `[${it.key}.mp3] ${it.title}\n${it.script}\n---\n`;
      });
    });
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'matn-sedaha.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportHtml = async () => {
    setExporting(true);
    const ok = await exportShadOfflineHtml(audioMap, splitPoints);
    setExporting(false);
    if (ok) {
      onExportSuccess();
      onToast('📦 فایل نهایی صدادار برای شاد دانلود شد!', 'success');
    } else {
      onToast('خطا در ساخت فایل آفلاین شاد.', 'error');
    }
  };

  const tabs: { id: StudioTab; label: string }[] = [
    { id: 'stories', label: '۱. داستان‌ها و جدول (۲۰)' },
    { id: 'letters', label: '۲. نشانه‌ها' },
    { id: 'combos', label: '۳. ترکیبات' },
    { id: 'words', label: '۴. کلمات و همگام‌سازی' },
  ];

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-900/75 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="استودیو صداگذاری معلم"
    >
      <div className="bg-white rounded-[28px] max-w-3xl w-full max-h-[92vh] flex flex-col border-4 border-rose-200 shadow-2xl overflow-hidden">
        <div className="shrink-0 p-4 bg-gradient-to-l from-rose-600 to-pink-600 text-white flex items-center justify-between">
          <div>
            <h3 className="text-base sm:text-lg font-black">
              🎧 استودیو صداگذاری معلم (هوش مصنوعی فارسی و کوردی + ضبط)
            </h3>
            <p className="text-xs text-rose-100 font-semibold">
              همه ۵ گوینده برای فارسی، کوردی سۆرانی و دوزبانه فعال هستند و خودکار در فایل شاد ذخیره می‌شوند.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              cancelBatchRef.current = true;
              setCooldownSec(0);
              onClose();
            }}
            className="w-9 h-9 rounded-full bg-white/20 text-white font-black shrink-0"
            aria-label="بستن استودیو"
          >
            ✕
          </button>
        </div>

        {/* ۴ تب استودیو */}
        <div className="shrink-0 px-4 pt-3 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={
                tab === t.id
                  ? 'px-3 py-2 rounded-t-xl text-xs font-black bg-white border-t-2 border-x-2 border-rose-200 text-rose-700 whitespace-nowrap'
                  : 'px-3 py-2 rounded-t-xl text-xs font-bold text-slate-600 whitespace-nowrap'
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {/* پنل تولید خودکار صدا با هوش مصنوعی */}
          <div className="bg-indigo-50/85 border-2 border-indigo-200 rounded-2xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-indigo-950">
                ✨ تولید خودکار صدا با هوش مصنوعی (۵ گوینده + فارسی و کوردی سۆرانی)
              </span>
              {ttsAvailable === false && (
                <span className="text-[11px] font-bold text-amber-800">
                  در حالت آفلاین غیرفعال است
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1 font-bold text-slate-700">
                <span>انتخاب صدای گوینده (۵ صدا):</span>
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value as TtsVoiceName)}
                  className="w-full bg-white border border-indigo-200 rounded-xl px-2.5 py-2 font-extrabold text-slate-800"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.labelFa}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 font-bold text-slate-700">
                <span>زبان تولید و ذخیره صدا:</span>
                <select
                  value={ttsLangScope}
                  onChange={(e) => setTtsLangScope(e.target.value as TtsLangScope)}
                  className="w-full bg-white border border-indigo-200 rounded-xl px-2.5 py-2 font-extrabold text-slate-800"
                >
                  <option value="fa">🇮🇷 فقط فارسی (ذخیره برای حالت فارسی)</option>
                  <option value="ku">☀️ تەنها کوردی سۆرانی (ذخیره برای حالت کوردی)</option>
                  <option value="both">🇮🇷☀️ دوزبانه: فارسی + کوردی (ذخیره برای دوزبانه)</option>
                </select>
              </label>
            </div>

            {cooldownSec > 0 && (
              <div className="bg-amber-100 border border-amber-300 text-amber-950 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs font-extrabold">
                <span>
                  ⏳ مکث کوتاه برای محدودیت لحظه‌ای جمینی — تلاش مجدد تا{' '}
                  <strong className="tabular-nums">{cooldownSec}</strong> ثانیه دیگر...
                </span>
                <button
                  type="button"
                  onClick={() => {
                    cancelBatchRef.current = true;
                    setCooldownSec(0);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-black shrink-0"
                >
                  توقف
                </button>
              </div>
            )}

            {dailyQuotaHit && (
              <div
                role="alert"
                className="bg-rose-50 border-2 border-rose-300 text-rose-950 rounded-xl p-3 space-y-1.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-black text-rose-900">
                    ⚠️ سهمیه رایگان روزانه هوش مصنوعی جمینی تمام شد
                  </p>
                  <button
                    type="button"
                    onClick={() => setDailyQuotaHit(false)}
                    className="text-rose-700 font-black px-1.5 shrink-0"
                    aria-label="بستن پیام سهمیه"
                  >
                    ✕
                  </button>
                </div>
                <p className="font-bold text-rose-900/90 leading-relaxed">
                  همه صداهایی که تا الان ساخته‌اید با امنیت ذخیره شده‌اند و تولید خودکار فوراً متوقف شد تا در حلقه انتظار ۹۰ ثانیه‌ای گیر نکند.
                </p>
                <p className="text-[11px] font-bold text-slate-700 leading-relaxed">
                  برای ساخت صدای بیشتر همین الان، در AI Studio از بخش{' '}
                  <strong dir="ltr">Settings &gt; Secrets</strong> یک کلید API متصل به صورت‌حساب (Billing) انتخاب کنید؛ یا رایگان با{' '}
                  <strong>🎙️ ضبط مستقیم</strong> و <strong>📂 فایل MP3</strong> ادامه دهید.
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {batchProgress ? (
                <div className="flex items-center gap-2 w-full">
                  <div className="flex-1 bg-white rounded-full h-2.5 overflow-hidden border border-indigo-200">
                    <div
                      className="h-full bg-indigo-600 transition-all duration-300"
                      style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-black text-indigo-800 tabular-nums whitespace-nowrap">
                    {batchProgress.label}: {batchProgress.current} از {batchProgress.total}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      cancelBatchRef.current = true;
                      setCooldownSec(0);
                    }}
                    className="px-3 py-1 rounded-xl bg-rose-100 text-rose-800 text-xs font-black"
                  >
                    توقف
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={Boolean(generatingKey) || ttsAvailable === false || !missingInTab.length}
                    onClick={() => void runBatchGenerate(missingInTab, 'این بخش')}
                    className="btn-3d bg-indigo-600 hover:bg-indigo-700 border-indigo-900 text-white px-4 py-2 rounded-2xl text-xs font-black disabled:opacity-50"
                  >
                    ✨ تولید این بخش ({missingInTab.length} · {SCOPE_LABELS[ttsLangScope]})
                  </button>
                  <button
                    type="button"
                    disabled={
                      Boolean(generatingKey) || ttsAvailable === false || !missingInBook.length
                    }
                    onClick={() => void runBatchGenerate(missingInBook, 'کل کتاب')}
                    className="btn-3d bg-emerald-600 hover:bg-emerald-700 border-emerald-900 text-white px-4 py-2 rounded-2xl text-xs font-black disabled:opacity-50"
                  >
                    🌟 تولید کل کتاب ({missingInBook.length})
                  </button>
                </>
              )}
            </div>
            <p className="text-[11px] font-bold text-slate-600 leading-relaxed">
              💡 سیستم به‌طور خودکار از هر دو مدل صوتی جمینی استفاده می‌کند تا بیشترین ظرفیت رایگان را داشته باشید؛ در صورت اتمام سهمیه روزانه، تولید فوراً متوقف می‌شود و صداهای ساخته‌شده ذخیره می‌مانند.
            </p>
          </div>

          {/* نوار ابزار دسته‌ای */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-slate-700 tabular-nums">
              کل صداهای ذخیره‌شده: {totalLoaded} فایل
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadAllScriptsTxt}
                className="px-3 py-1.5 rounded-xl bg-sky-100 text-sky-900 text-xs font-extrabold"
              >
                📄 دانلود کل متن‌ها (.txt)
              </button>
              <label className="px-3 py-1.5 rounded-xl bg-slate-800 text-white text-xs font-extrabold cursor-pointer">
                📁 بارگذاری دسته‌ای MP3
                <input
                  ref={batchInputRef}
                  type="file"
                  accept="audio/*"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleBatchUpload(e.target.files)}
                />
              </label>
            </div>
          </div>

          {/* تنظیمات اسلایدر زمان‌بندی پوینتر (در تب ۴) */}
          {tab === 'words' && (
            <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-3.5 space-y-3">
              <p className="text-xs font-black text-amber-900">
                ⏱️ تنظیم زمان‌بندی حرکت پوینتر (برای حالت تک‌فایل MP3 ترکیب):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-bold">
                <div>
                  <label className="block text-slate-700 mb-1">
                    حرکت پوینتر به نشانه دوم:{' '}
                    <strong className="text-blue-700 tabular-nums">{splitPoints.p1}%</strong>
                  </label>
                  <input
                    type="range"
                    min={15}
                    max={55}
                    value={splitPoints.p1}
                    onChange={(e) => {
                      const p1 = parseInt(e.target.value, 10);
                      onUpdateSplitPoints({ p1, p2: Math.max(p1 + 10, splitPoints.p2) });
                    }}
                    className="w-full accent-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1">
                    حرکت پوینتر به خانه نتیجه:{' '}
                    <strong className="text-emerald-700 tabular-nums">{splitPoints.p2}%</strong>
                  </label>
                  <input
                    type="range"
                    min={50}
                    max={90}
                    value={splitPoints.p2}
                    onChange={(e) => {
                      const p2 = parseInt(e.target.value, 10);
                      onUpdateSplitPoints({
                        p1: splitPoints.p1,
                        p2: Math.max(splitPoints.p1 + 10, p2),
                      });
                    }}
                    className="w-full accent-emerald-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* لیست آیتم‌های صوتی */}
          <div className="space-y-2">
            {currentItems.map((item) => {
              const exactKey = getScopedAudioKey(item.key, ttsLangScope);
              const hasCurrent = Boolean(audioMap[exactKey]);
              const hasFa = Boolean(audioMap[item.key]);
              const hasKu = Boolean(audioMap[`${item.key}__ku`]);
              const hasBoth = Boolean(audioMap[`${item.key}__both`]);
              const isRec = recordingKey === exactKey;
              const isPlaying = speakingKey === exactKey;
              const isGen = generatingKey === item.key;
              const preferMic = isPureConsonantClip(item.key);

              return (
                <div
                  key={item.key}
                  className={`rounded-2xl p-3 border-2 space-y-2 ${
                    hasCurrent ? 'bg-emerald-50/70 border-emerald-300' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-800">
                      {item.title}{' '}
                      <code className="bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded" dir="ltr">
                        {exactKey}.mp3
                      </code>
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px] font-black">
                      {hasFa && (
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800">
                          فارسی ✓
                        </span>
                      )}
                      {hasKu && (
                        <span className="px-2 py-0.5 rounded-lg bg-teal-100 text-teal-800">
                          کوردی ✓
                        </span>
                      )}
                      {hasBoth && (
                        <span className="px-2 py-0.5 rounded-lg bg-blue-100 text-blue-800">
                          دوزبانه ✓
                        </span>
                      )}
                      {!hasFa && !hasKu && !hasBoth && (
                        <span className="text-slate-400">⏳ بدون صدا</span>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-xl whitespace-pre-line">
                    {ttsLangScope === 'ku'
                      ? item.kuScript || item.faScript
                      : ttsLangScope === 'fa'
                        ? item.faScript
                        : item.script}
                  </p>
                  {preferMic && (
                    <p className="text-[11px] font-bold text-amber-800">
                      💡 پیشنهاد: صدای ساکن «{item.faScript}» را می‌توانید هم با هوش مصنوعی بسازید و هم با میکروفون ضبط کنید.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={Boolean(generatingKey) || ttsAvailable === false}
                      onClick={() => {
                        cancelBatchRef.current = false;
                        void generateSingleAiClip(item);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold disabled:opacity-50"
                    >
                      {isGen
                        ? '⏳ در حال ساخت...'
                        : `✨ ساخت ${SCOPE_LABELS[ttsLangScope]}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleDirectRecord(exactKey)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold ${
                        isRec
                          ? 'bg-rose-600 text-white animate-pulse'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isRec ? '⏹ توقف ضبط' : '🎙️ ضبط مستقیم'}
                    </button>
                    <label className="px-2.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold cursor-pointer">
                      📂 فایل MP3
                      <input
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={(e) => {
                          void handleSingleUpload(exactKey, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => void copyScript(item.script)}
                      className="px-2.5 py-1.5 rounded-xl bg-amber-100 text-amber-950 text-xs font-extrabold"
                    >
                      📋 کپی
                    </button>
                    {hasCurrent && (
                      <>
                        <button
                          type="button"
                          onClick={() => onPlayExactClip(exactKey)}
                          className={`px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold ${
                            isPlaying ? 'speaking-wave' : ''
                          }`}
                        >
                          ▶️ پخش
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteClip(exactKey)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-200 text-slate-700 text-xs font-extrabold"
                          aria-label={`حذف صدای ${item.title}`}
                        >
                          🗑️
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportHtml()}
            className="btn-3d w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 border-emerald-900 text-white px-5 py-2.5 rounded-2xl font-black text-sm shadow disabled:opacity-60"
          >
            {exporting
              ? '⏳ در حال آماده‌سازی فایل...'
              : '📦 دانلود فایل نهایی صدادار برای شاد (HTML)'}
          </button>
        </div>
      </div>
    </div>
  );
}
