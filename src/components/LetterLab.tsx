import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LETTER_LESSONS, LETTER_LESSONS_BY_ID } from '../data/letterLessons';
import type { LangMode, LetterLesson } from '../types';
import { toPersianDigits } from '../utils/digits';

const HEARD_KEY = 'yarWizardLetterLab_v1';

function readHeard(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(HEARD_KEY) || '[]') as unknown;
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
}

function writeHeard(heard: Set<string>): void {
  try {
    localStorage.setItem(HEARD_KEY, JSON.stringify([...heard]));
  } catch {
    // ignore storage errors
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

interface LetterLabProps {
  open: boolean;
  lang: LangMode;
  speakingKey: string | null;
  /** Optional lesson to open immediately (used by the Page 3 lesson strip). */
  initialLessonId?: string | null;
  onClose: () => void;
  onPlay: (key: string) => void;
  onPlayAsync: (key: string) => Promise<boolean>;
}

type LabFilter = 'all' | 'red' | 'black';

export function LetterLab({
  open,
  lang,
  speakingKey,
  initialLessonId = null,
  onClose,
  onPlay,
  onPlayAsync,
}: LetterLabProps) {
  const [view, setView] = useState<'grid' | 'lesson'>('grid');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<LabFilter>('all');
  const [heard, setHeard] = useState<Set<string>>(readHeard);
  const [isPlaying, setIsPlaying] = useState(false);
  const [stageNonce, setStageNonce] = useState(0);
  const seqRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const selected = selectedId ? LETTER_LESSONS_BY_ID[selectedId] : null;

  const filtered = useMemo(
    () =>
      LETTER_LESSONS.filter((lesson) =>
        filter === 'all' ? true : filter === 'red' ? lesson.tone === 'red' : lesson.tone === 'black'
      ),
    [filter]
  );

  const stopSequence = useCallback(() => {
    seqRef.current += 1;
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopSequence();
      setView('grid');
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, stopSequence]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [open, view, selectedId]);

  // Deep-link from Page 3: open the requested letter lesson straight away.
  useEffect(() => {
    if (!open) return;
    if (initialLessonId && LETTER_LESSONS_BY_ID[initialLessonId]) {
      stopSequence();
      setSelectedId(initialLessonId);
      setView('lesson');
      setStageNonce((n) => n + 1);
    } else {
      setView('grid');
    }
  }, [open, initialLessonId, stopSequence]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (view === 'lesson') {
          stopSequence();
          setView('grid');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, view, onClose, stopSequence]);

  const markHeard = useCallback((id: string) => {
    setHeard((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      writeHeard(next);
      return next;
    });
  }, []);

  const openLesson = (lesson: LetterLesson) => {
    stopSequence();
    setSelectedId(lesson.id);
    setView('lesson');
    setStageNonce((n) => n + 1);
  };

  const playSequence = async (lesson: LetterLesson) => {
    const token = seqRef.current + 1;
    seqRef.current = token;
    setIsPlaying(true);

    const stillCurrent = () => token === seqRef.current;

    let playedFullLesson = false;
    if (lesson.lessonKey) {
      const ok = await onPlayAsync(lesson.lessonKey);
      if (!stillCurrent()) return;
      playedFullLesson = ok;
    }

    if (!playedFullLesson) {
      const fallbackKeys = [lesson.letterKey, lesson.comboKey, lesson.word.key].filter(
        (key): key is string => Boolean(key)
      );
      for (const key of fallbackKeys) {
        if (!stillCurrent()) return;
        const ok = await onPlayAsync(key);
        if (!stillCurrent()) return;
        if (ok) await sleep(340);
        if (!stillCurrent()) return;
      }
    }

    if (!stillCurrent()) return;
    setIsPlaying(false);
    markHeard(lesson.id);
  };

  const playChip = (key: string) => {
    stopSequence();
    onPlay(key);
  };

  const goRelative = (step: number) => {
    if (!selected) return;
    const index = LETTER_LESSONS.findIndex((lesson) => lesson.id === selected.id);
    const next = LETTER_LESSONS[(index + step + LETTER_LESSONS.length) % LETTER_LESSONS.length];
    openLesson(next);
  };

  if (!open) return null;

  const heardCount = heard.size;
  const progressPct = Math.round((heardCount / LETTER_LESSONS.length) * 100);

  const grid = (
    <div className="space-y-4">
      <div className="text-center space-y-1.5">
        <p className="lang-fa text-sm sm:text-base font-black text-slate-700">
          روی هر نشانه بزن تا صدایش را بشنوی، شکل‌هایش را ببینی و با یک کلمه یاد بگیری.
        </p>
        <p className="lang-ku text-xs sm:text-sm font-bold text-emerald-800">
          دەست بنێ بە هەر پیتێکدا تا دەنگی ببیستی، شێوەکانی ببینی و بە وشەیەک فێری ببی.
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 bg-white/80 border border-amber-200 rounded-2xl p-1">
          {(
            [
              { id: 'all', label: 'همه ۳۷ نشانه' },
              { id: 'red', label: '۶ قرمز' },
              { id: 'black', label: '۳۱ سیاه' },
            ] as { id: LabFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              aria-pressed={filter === tab.id}
              className={`px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-black transition ${
                filter === tab.id
                  ? tab.id === 'red'
                    ? 'bg-rose-600 text-white shadow'
                    : tab.id === 'black'
                      ? 'bg-slate-900 text-white shadow'
                      : 'bg-amber-500 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 min-w-[150px]">
          <div className="h-2.5 flex-1 rounded-full bg-amber-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-lime-400 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span
            dir="ltr"
            className="text-[11px] font-black text-emerald-800 tabular-nums whitespace-nowrap inline-block"
          >
            {toPersianDigits(heardCount)} / {toPersianDigits(LETTER_LESSONS.length)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
        {filtered.map((lesson, index) => {
          const isHeard = heard.has(lesson.id);
          const red = lesson.tone === 'red';
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => openLesson(lesson)}
              style={{
                animationDelay: `${Math.min(index * 18, 420)}ms`,
                animationFillMode: 'both',
              }}
              className={`anim-pop relative flex flex-col items-center justify-center rounded-2xl border-2 px-2 py-2.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                red
                  ? 'bg-rose-50 border-rose-200 hover:bg-rose-100/80'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
              aria-label={`درس نشانه ${lesson.glyph}`}
            >
              {isHeard && (
                <span className="absolute top-1 left-1 text-[10px] w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center font-black">
                  ✓
                </span>
              )}
              <span
                className={`text-3xl sm:text-4xl font-black leading-none baseline-text ${
                  red ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {lesson.glyph}
              </span>
              <span className="mt-1 text-[10px] sm:text-[11px] font-extrabold text-slate-500 truncate max-w-full">
                {lesson.display}
              </span>
              <span className="text-base leading-none mt-0.5" aria-hidden="true">
                {lesson.word.emoji}
              </span>
            </button>
          );
        })}
      </div>

      <p className="lang-fa text-center text-[11px] font-bold text-slate-500">
        هر نشانه را که گوش کنی، ✓ می‌گیرد؛ همه ۳۷ نشانه را کامل کن! 🌟
      </p>
      <p className="lang-ku text-center text-[11px] font-bold text-emerald-800">
        هەر پیتێک کە گوێی لێ بگریت ✓ وەردەگرێت؛ هەموو ٣٧ پیتەکە تەواو بکە! 🌟
      </p>
    </div>
  );

  const lessonView = selected ? (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            stopSequence();
            setView('grid');
          }}
          className="px-3 py-2 rounded-xl bg-white border border-amber-200 text-amber-900 text-xs font-black shadow-sm"
        >
          ↩ همه نشانه‌ها
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => goRelative(-1)}
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-700 font-black"
            aria-label="نشانه قبلی"
          >
            ›
          </button>
          <span
            dir="ltr"
            className="text-[11px] font-black text-slate-500 tabular-nums inline-block"
          >
            {toPersianDigits(LETTER_LESSONS.findIndex((item) => item.id === selected.id) + 1)} /{' '}
            {toPersianDigits(LETTER_LESSONS.length)}
          </span>
          <button
            type="button"
            onClick={() => goRelative(1)}
            className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-700 font-black"
            aria-label="نشانه بعدی"
          >
            ‹
          </button>
        </div>
      </div>

      {/* صحنه زنده: نشانه با انیمیشن نوشتن، ستاره‌ها و مداد */}
      <div
        key={`${selected.id}-${stageNonce}`}
        className={`relative overflow-hidden rounded-[28px] border-2 shadow-lg px-4 py-5 bg-gradient-to-b ${
          selected.tone === 'red'
            ? 'from-rose-50 via-white to-amber-50 border-rose-200'
            : 'from-slate-50 via-white to-sky-50 border-slate-200'
        }`}
      >
        <span className="absolute top-3 right-4 text-2xl anim-sparkle" aria-hidden="true">
          ✨
        </span>
        <span
          className="absolute bottom-4 left-4 text-xl anim-sparkle"
          style={{ animationDelay: '0.4s' }}
          aria-hidden="true"
        >
          ⭐
        </span>
        <span
          className="absolute top-5 left-6 text-lg anim-sparkle"
          style={{ animationDelay: '0.8s' }}
          aria-hidden="true"
        >
          ✨
        </span>

        <div className="relative flex flex-col items-center justify-center min-h-[160px] sm:min-h-[190px]">
          <div className="relative px-10 py-2">
            <span
              className={`anim-write block text-[6.5rem] sm:text-[8rem] leading-none font-black baseline-text ${
                selected.tone === 'red' ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {selected.glyph}
            </span>
            <span
              className="anim-trace absolute top-0 text-2xl select-none"
              aria-hidden="true"
            >
              ✏️
            </span>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <span
              className={`text-xs sm:text-sm font-black px-3 py-1 rounded-full border ${
                selected.tone === 'red'
                  ? 'bg-rose-100 text-rose-800 border-rose-200'
                  : 'bg-slate-200 text-slate-800 border-slate-300'
              }`}
            >
              {selected.tone === 'red' ? 'نشانه قرمز' : 'نشانه سیاه'}
            </span>
            <span className="text-xs font-black text-slate-500">
              صدای آن: <strong className="text-base text-slate-800">{selected.sound}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* دکمه‌های صدا: درس کامل + نشانه + ترکیب + کلمه */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => void playSequence(selected)}
          className={`btn-3d w-full py-3 rounded-2xl text-white font-black text-sm sm:text-base shadow-lg ${
            isPlaying
              ? 'bg-emerald-600 border-emerald-800 speaking-wave'
              : 'bg-gradient-to-l from-blue-600 to-indigo-600 border-indigo-800'
          }`}
        >
          {isPlaying ? '🎧 در حال پخش درس…' : '🔊 گوش کن و یاد بگیر'}
        </button>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => playChip(selected.letterKey)}
            className={`btn-3d py-2 px-2 rounded-xl border text-[11px] sm:text-xs font-black ${
              speakingKey === selected.letterKey
                ? 'bg-amber-500 text-white border-amber-700'
                : 'bg-white text-amber-900 border-amber-200'
            }`}
          >
            🔉 صدای نشانه
            <span className="block text-[10px] font-extrabold opacity-70">{selected.sound}</span>
          </button>

          <button
            type="button"
            onClick={() => playChip(selected.comboKey)}
            className={`btn-3d py-2 px-2 rounded-xl border text-[11px] sm:text-xs font-black ${
              speakingKey === selected.comboKey
                ? 'bg-sky-500 text-white border-sky-700'
                : 'bg-white text-sky-900 border-sky-200'
            }`}
          >
            🔗 {selected.comboLabel}
          </button>

          {selected.word.key ? (
            <button
              type="button"
              onClick={() => selected.word.key && playChip(selected.word.key)}
              className={`btn-3d py-2 px-2 rounded-xl border text-[11px] sm:text-xs font-black ${
                speakingKey === selected.word.key
                  ? 'bg-emerald-500 text-white border-emerald-700'
                  : 'bg-white text-emerald-900 border-emerald-200'
              }`}
            >
              💬 کلمهٔ {selected.word.fa}
            </button>
          ) : (
            <div className="py-2 px-2 rounded-xl border border-dashed border-slate-200 text-[10px] font-bold text-slate-400 flex items-center justify-center text-center">
              کلمه در درس کامل
            </div>
          )}

          <div className="py-2 px-2 rounded-xl border border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-500 flex items-center justify-center text-center">
            {selected.tone === 'red'
              ? 'صدای بلند و کشیده'
              : 'صدا را کوتاه و ساکن بگو'}
          </div>
        </div>
      </div>

      {/* شکل‌های نشانه در جای‌های مختلف کلمه */}
      <div className="bg-white/90 rounded-2xl border border-amber-200 p-3 space-y-2">
        <p className="text-[11px] sm:text-xs font-black text-slate-700 text-center">
          شکل نشانه در جای‌های کلمه | شێوەی پیت لە وشەدا
        </p>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {selected.forms.map((form) => (
            <div
              key={`${form.label}-${form.value}`}
              className="flex flex-col items-center rounded-2xl border-2 border-amber-200 bg-amber-50/70 px-4 py-2 min-w-[72px]"
            >
              <span
                className={`text-3xl font-black leading-none baseline-text ${
                  selected.tone === 'red' ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {form.value}
              </span>
              <span className="mt-1 text-[10px] font-extrabold text-amber-900">{form.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* کلمه نمونه + ترجمه کردی */}
      <div className="flex items-center gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/80 p-3">
        <div className="text-4xl sm:text-5xl shrink-0" aria-hidden="true">
          {selected.word.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 baseline-text">
              {selected.word.fa}
            </span>
            {selected.word.ku !== selected.word.fa && (
              <span className="text-base sm:text-lg font-black text-emerald-800">
                <span className="text-[10px] font-extrabold text-emerald-600 ml-0.5">کوردی: </span>
                {selected.word.ku}
              </span>
            )}
          </div>
          <p className="text-[11px] font-bold text-emerald-900">
            کلمه نمونه با نشانهٔ «{selected.glyph}» | وشەی نموونە
          </p>
        </div>
        {selected.word.key && (
          <button
            type="button"
            onClick={() => selected.word.key && playChip(selected.word.key)}
            className="w-11 h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xl font-black shadow shrink-0"
            aria-label={`پخش کلمه ${selected.word.fa}`}
          >
            ▶
          </button>
        )}
      </div>

      {/* جمله‌های آموزشی */}
      <div className="notebook-paper rounded-2xl border-2 border-amber-200 p-3.5 space-y-2">
        <p className="lang-fa text-sm font-bold text-slate-800 leading-relaxed">
          {selected.sentenceFa}
        </p>
        <p className="lang-ku text-xs sm:text-sm font-bold text-emerald-800 leading-relaxed">
          {selected.sentenceKu}
        </p>
      </div>
    </div>
  ) : null;

  return createPortal(
    <div
      ref={scrollRef}
      className="fixed inset-0 z-[85] bg-gradient-to-b from-[#fffdf7] via-[#f7fbff] to-[#fff8ec] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="کلاس ۳۷ نشانه"
      dir="rtl"
    >
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-amber-200/80 shadow-sm">
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-2.5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              stopSequence();
              onClose();
            }}
            className="w-10 h-10 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 font-black text-lg shrink-0"
            aria-label="بستن کلاس نشانه‌ها"
          >
            ✕
          </button>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm sm:text-base font-black text-slate-800 truncate">
              🏫 کلاس ۳۷ نشانه
              <span className="lang-ku text-emerald-700"> | پۆلی ٣٧ پیت</span>
            </h2>
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 truncate">
              {lang === 'ku' ? 'فێربوونی دەنگ و شێوەی هەموو پیتەکانی فارسی' : 'صدا، شکل و کلمهٔ همه نشانه‌های فارسی'}
            </p>
          </div>
          <div className="text-left shrink-0">
            <div className="text-[10px] font-bold text-slate-500">گوش داده‌شده</div>
            <div className="text-sm font-black text-emerald-700 tabular-nums">
              <span dir="ltr" className="inline-block">
                {toPersianDigits(heardCount)} / {toPersianDigits(LETTER_LESSONS.length)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-3 sm:px-4 py-4 pb-10">
        {view === 'grid' ? grid : lessonView}
      </div>
    </div>,
    document.body
  );
}
