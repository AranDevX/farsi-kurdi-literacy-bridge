import { useEffect, useMemo, useRef, useState } from 'react';
import { BLACK_CONSONANTS, RED_VOWELS } from '../data/curriculum';
import type {
  PointerSplitPoints,
  StudioItem,
  StudioTab,
  ToastType,
  TtsLangScope,
} from '../types';
import { readFileAsDataUrl } from '../utils/audioStorage';
import { exportShadOfflineHtml } from '../utils/exportShadHtml';
import { getStudioItemsByTab } from '../utils/studioItems';
import {
  AUDIO_SCOPES,
  SCOPE_LABELS,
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

const ALL_REDS = RED_VOWELS.map((v) => v.id);
const ALL_BLACKS = BLACK_CONSONANTS.map((c) => c.id);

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
  const [ttsLangScope, setTtsLangScope] = useState<TtsLangScope>('fa');
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [useAllLetters, setUseAllLetters] = useState(false);

  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const batchInputRef = useRef<HTMLInputElement | null>(null);

  const [backupBusy, setBackupBusy] = useState(false);

  const studioReds = useMemo(
    () => (useAllLetters ? ALL_REDS : activeReds),
    [useAllLetters, activeReds]
  );
  const studioBlacks = useMemo(
    () => (useAllLetters ? ALL_BLACKS : activeBlacks),
    [useAllLetters, activeBlacks]
  );

  const currentItems = useMemo(
    () => getStudioItemsByTab(tab, studioReds, studioBlacks),
    [tab, studioReds, studioBlacks]
  );

  const allBookItems = useMemo(
    () => [
      ...getStudioItemsByTab('stories', ALL_REDS, ALL_BLACKS),
      ...getStudioItemsByTab('letters', ALL_REDS, ALL_BLACKS),
      ...getStudioItemsByTab('combos', ALL_REDS, ALL_BLACKS),
      ...getStudioItemsByTab('words', ALL_REDS, ALL_BLACKS),
    ],
    []
  );

  useEffect(() => {
    if (!open) return;
    const stopRecording = () => {
      if (recorderRef.current) recorderRef.current.stop();
    };
    return stopRecording;
  }, [open]);

  if (!open) return null;

  const totalLoaded = Object.keys(audioMap).length;
  const missingInTab = currentItems.filter(
    (it) => !audioMap[getScopedAudioKey(it.key, ttsLangScope)]
  );

  const scopeCounts = AUDIO_SCOPES.map((scope) => ({
    scope,
    have: allBookItems.filter((it) => audioMap[getScopedAudioKey(it.key, scope)]).length,
    total: allBookItems.length,
  }));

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
      getStudioItemsByTab(t, ALL_REDS, ALL_BLACKS).forEach((it) => {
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

  const downloadBackup = () => {
    const clips: Record<string, string> = {};
    Object.entries(audioMap).forEach(([key, value]) => {
      if (value.startsWith('data:')) clips[key] = value;
    });
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      note: 'Teacher voice recordings and uploads (bundled clips are already inside the app).',
      clips,
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    onToast(`💾 پشتیبان ${Object.keys(clips).length} صدای ضبط‌شده دانلود شد.`, 'success');
  };

  const restoreBackup = async (file?: File) => {
    if (!file) return;
    setBackupBusy(true);
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as { clips?: Record<string, string> };
      const clips = parsed.clips || {};
      const keys = Object.keys(clips).filter((k) => typeof clips[k] === 'string');
      for (const key of keys) {
        await onSaveClip(key, clips[key]);
      }
      onToast(`♻️ ${keys.length} صدا از پشتیبان بازیابی شد!`, 'success');
    } catch {
      onToast('فایل پشتیبان معتبر نیست.', 'error');
    } finally {
      setBackupBusy(false);
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  const handleExportHtml = async () => {
    setExporting(true);
    setExportProgress('در حال آماده‌سازی صداها...');
    const ok = await exportShadOfflineHtml(audioMap, splitPoints, (done, total) => {
      setExportProgress(`آماده‌سازی صداها: ${done} از ${total}`);
    });
    setExporting(false);
    setExportProgress('');
    if (ok) {
      onExportSuccess();
      onToast('📦 فایل نهایی صدادار برای شاد دانلود شد!', 'success');
    } else {
      onToast('خطا در ساخت فایل آفلاین شاد.', 'error');
    }
  };

  const tabs: { id: StudioTab; label: string }[] = [
    { id: 'stories', label: '۱. داستان‌ها و جدول (۲۰)' },
    {
      id: 'letters',
      label: `۲. نشانه‌ها (${getStudioItemsByTab('letters', studioReds, studioBlacks).length})`,
    },
    {
      id: 'combos',
      label: `۳. ترکیبات (${getStudioItemsByTab('combos', studioReds, studioBlacks).length})`,
    },
    { id: 'words', label: `۴. کلمات (${getStudioItemsByTab('words', ALL_REDS, ALL_BLACKS).length})` },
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
              🎧 استودیو صداگذاری معلم (کتابخانه آماده + ضبط)
            </h3>
            <p className="text-xs text-rose-100 font-semibold">
              همه متن‌های سایت از قبل با صداهای فارسی و کوردی سۆرانی ساخته شده‌اند و داخل خود سایت ذخیره‌اند.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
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
          {/* پنل کتابخانه صوتی آماده */}
          <div className="bg-emerald-50/85 border-2 border-emerald-200 rounded-2xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-emerald-950">
                ✅ کتابخانه صوتی آماده — بدون نیاز به کلید API
              </span>
              <span className="text-[11px] font-bold text-emerald-800">
                کل صداهای ذخیره‌شده: {totalLoaded} فایل
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {scopeCounts.map(({ scope, have, total }) => (
                <div
                  key={scope}
                  className="bg-white rounded-xl border border-emerald-200 px-2 py-1.5 text-center"
                >
                  <div className="text-[11px] font-black text-slate-700">{SCOPE_LABELS[scope]}</div>
                  <div className="text-xs font-black text-emerald-700 tabular-nums">
                    {have} / {total}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] font-bold text-slate-700 leading-relaxed">
              👇 برای شنیدن هر متن روی «پخش» بزنید. اگر خواستید صدای بهتری با میکروفون خودتان ضبط کنید یا فایل MP3
              بارگذاری کنید، همان صدا جای صدای پیش‌فرض را می‌گیرد. فایل خروجی شاد همه صداها را داخل خودش دارد.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1 font-bold text-slate-700">
                <span>زبان نمایش و ذخیره صدا:</span>
                <select
                  value={ttsLangScope}
                  onChange={(e) => setTtsLangScope(e.target.value as TtsLangScope)}
                  className="w-full bg-white border border-emerald-200 rounded-xl px-2.5 py-2 font-extrabold text-slate-800"
                >
                  <option value="fa">🇮🇷 فارسی</option>
                  <option value="ku">☀️ کوردی سۆرانی</option>
                  <option value="both">🇮🇷☀️ دوزبانه: فارسی + کوردی</option>
                </select>
              </label>
              <label className="flex items-end gap-2 pb-1.5 font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={useAllLetters}
                  onChange={(e) => setUseAllLetters(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span>نمایش همه ۶ نشانه قرمز و ۳۱ نشانه سیاه</span>
              </label>
            </div>
          </div>

          {/* نوار ابزار دسته‌ای */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-slate-700 tabular-nums">
              صداهای ناقص این بخش ({SCOPE_LABELS[ttsLangScope]}): {missingInTab.length}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadAllScriptsTxt}
                className="px-3 py-1.5 rounded-xl bg-sky-100 text-sky-900 text-xs font-extrabold"
              >
                📄 دانلود کل متن‌ها (.txt)
              </button>
              <button
                type="button"
                onClick={downloadBackup}
                className="px-3 py-1.5 rounded-xl bg-violet-100 text-violet-900 text-xs font-extrabold"
              >
                💾 پشتیبان‌گیری صداهای ضبط‌شده
              </button>
              <button
                type="button"
                disabled={backupBusy}
                onClick={() => restoreInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-950 text-xs font-extrabold disabled:opacity-50"
              >
                ♻️ بازیابی پشتیبان
              </button>
              <input
                ref={restoreInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => void restoreBackup(e.target.files?.[0])}
              />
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
                      💡 صدای ساکن «{item.faScript}» کوتاه است؛ می‌توانید آن را با میکروفون خودتان هم ضبط کنید.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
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

        <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          {exporting ? (
            <span className="text-[11px] font-bold text-slate-600 tabular-nums">{exportProgress}</span>
          ) : (
            <span className="text-[11px] font-bold text-slate-500">
              خروجی شامل همه صداهای فارسی، کوردی و دوزبانه است.
            </span>
          )}
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportHtml()}
            className="btn-3d w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 border-emerald-900 text-white px-5 py-2.5 rounded-2xl font-black text-sm shadow disabled:opacity-60"
          >
            {exporting ? '⏳ در حال آماده‌سازی فایل...' : '📦 دانلود فایل نهایی صدادار برای شاد (HTML)'}
          </button>
        </div>
      </div>
    </div>
  );
}
