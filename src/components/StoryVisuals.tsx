import { useState } from 'react';

import meadowBackdrop from '../assets/images/story_meadow_backdrop_1796084222559.jpg';

const MEADOW_BACKDROP_SRC = meadowBackdrop;

interface StoryVisualsProps {
  sceneKey: string;
  onMiniQuiz: (isCorrect: boolean, questionKey: string) => void;
}

/**
 * Authentic Persian Naskh calligraphic Alif Maddah («کلاه آ») matching «نگارش فارسی اول دبستان صفحه ۲۵–۲۷»:
 * Smooth single ribbon-wave starting higher on the right, dipping gently in the center, and lifting subtly on the left,
 * drawn right-to-left like Persian handwriting.
 */
function AlifMaddahSvg({
  size = 'md',
  animateDraw = true,
  showGuideArrow = false,
  color = '#dc2626',
}: {
  size?: 'md' | 'lg';
  animateDraw?: boolean;
  showGuideArrow?: boolean;
  color?: string;
}) {
  const width = size === 'lg' ? 116 : 70;
  const height = size === 'lg' ? 42 : 24;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 100 34"
      fill="none"
      aria-hidden="true"
      className="overflow-visible"
    >
      {/* Sleek, authentic Persian Naskh calligraphic maddah (قلم نی — tapered gentle wave matching نگارش ص ۲۵) */}
      <path
        d="M 88 9 C 80 18, 67 21, 52 16 C 37 11, 22 11, 10 18"
        stroke={color}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={animateDraw ? 'anim-draw-maddah' : ''}
      />
      {/* Calligraphic tapered inner contour for authentic reed-pen Persian look */}
      <path
        d="M 86 10 C 78 17, 66 20, 52 15.5 C 38 11, 23 11.5, 13 17"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.9"
        className={animateDraw ? 'anim-draw-maddah' : ''}
      />
      {/* Right-to-left writing guide arrow matching نگارش صفحه ۲۵ */}
      {showGuideArrow && (
        <g opacity="0.85">
          <path
            d="M 78 29 L 22 29"
            stroke="#0284c7"
            strokeWidth="2.2"
            strokeDasharray="4 3"
            strokeLinecap="round"
          />
          <path
            d="M 28 25.5 L 20 29 L 28 32.5"
            stroke="#0284c7"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}

/**
 * Expressive Living Letter Character with cute eyes, rosy cheeks, and authentic Persian calligraphy
 */
function LivingLetterCard({
  letter,
  tone,
  crown = false,
  reachingHand = false,
  badge,
  className = '',
}: {
  letter: string;
  tone: 'red' | 'black' | 'blue';
  crown?: boolean;
  reachingHand?: boolean;
  badge?: string;
  className?: string;
}) {
  const palette =
    tone === 'red'
      ? {
          bg: 'bg-white/95',
          border: 'border-rose-400',
          text: 'text-red-600',
          cheek: '#fda4af',
          badgeBg: 'bg-rose-100 text-rose-800',
        }
      : tone === 'black'
        ? {
            bg: 'bg-white/95',
            border: 'border-slate-700',
            text: 'text-slate-900',
            cheek: '#fcd34d',
            badgeBg: 'bg-slate-200 text-slate-800',
          }
        : {
            bg: 'bg-blue-50/95',
            border: 'border-blue-500',
            text: 'text-blue-700',
            cheek: '#93c5fd',
            badgeBg: 'bg-blue-100 text-blue-800',
          };

  return (
    <div
      className={`relative inline-flex flex-col items-center min-w-[124px] ${palette.bg} border-4 ${palette.border} px-6 pt-3.5 pb-3 rounded-[28px] shadow-lg ${className}`}
    >
      {/* Expressive tiny eyes + smile */}
      <svg width="46" height="16" viewBox="0 0 46 16" className="mb-1" aria-hidden="true">
        <circle cx="14" cy="6" r="3" fill="#1e293b" />
        <circle cx="15" cy="5" r="1" fill="#ffffff" />
        <circle cx="32" cy="6" r="3" fill="#1e293b" />
        <circle cx="33" cy="5" r="1" fill="#ffffff" />
        <ellipse cx="8" cy="10" rx="3.5" ry="2" fill={palette.cheek} opacity="0.7" />
        <ellipse cx="38" cy="10" rx="3.5" ry="2" fill={palette.cheek} opacity="0.7" />
        <path
          d="M19 10 Q23 14.5 27 10"
          fill="none"
          stroke="#334155"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {crown ? (
        <div className="flex flex-col items-center">
          <div className="anim-hat -mb-2.5 flex flex-col items-center">
            <AlifMaddahSvg size="md" animateDraw color="#dc2626" />
          </div>
          <div className={`text-6xl sm:text-7xl font-black leading-none ${palette.text} baseline-text`}>
            ا
          </div>
        </div>
      ) : (
        <div className={`text-6xl sm:text-7xl font-black leading-none ${palette.text} baseline-text`}>
          {letter}
        </div>
      )}

      {reachingHand && (
        <span
          className="anim-wave absolute -left-5 top-1/2 -translate-y-1/2 text-2xl select-none"
          aria-hidden="true"
        >
          🤝
        </span>
      )}

      {badge && (
        <span className={`mt-2 text-[11px] font-black px-2.5 py-0.5 rounded-xl ${palette.badgeBg}`}>
          {badge}
        </span>
      )}
    </div>
  );
}

export function StoryStageFrame({
  children,
  cinema = false,
}: {
  children: React.ReactNode;
  cinema?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative rounded-3xl overflow-hidden border-2 border-amber-200/80 shadow-inner flex items-center justify-center p-4 sm:p-5 bg-gradient-to-b from-sky-100 via-amber-50/70 to-emerald-50 ${
        cinema ? 'min-h-[210px] h-full w-full' : 'min-h-[225px]'
      }`}
    >
      {!imgFailed && (
        <img
          src={MEADOW_BACKDROP_SRC}
          alt="منظره بهاری کتاب داستان"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-white/20 to-amber-50/55 pointer-events-none" />
      <div className="relative z-10 w-full flex items-center justify-center">{children}</div>
    </div>
  );
}

export function StoryVisuals({ sceneKey, onMiniQuiz }: StoryVisualsProps) {
  const [quizFeedback, setQuizFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [answered, setAnswered] = useState(false);

  const triggerQuiz = (isCorrect: boolean) => {
    if (answered) return;
    setAnswered(true);
    setQuizFeedback(isCorrect ? 'correct' : 'wrong');
    onMiniQuiz(isCorrect, sceneKey);
  };

  switch (sceneKey) {
    // --- Story 1: Race of the Two "A" Brothers ---
    case 'story_a_1':
      return (
        <div className="flex items-center justify-center gap-5 sm:gap-10">
          <LivingLetterCard letter="ا" tone="red" className="anim-float" />
          <div className="bg-white/90 border-2 border-amber-200 rounded-2xl px-3 py-2 shadow text-center">
            <div className="text-3xl">🏡</div>
            <div className="text-[11px] font-black text-amber-900 mt-0.5">شهر نشانه‌ها</div>
          </div>
          <LivingLetterCard letter="ا" tone="red" className="anim-float" />
        </div>
      );
    case 'story_a_2':
      return (
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-3 bg-white/95 px-4 py-2 rounded-2xl border-2 border-amber-200 shadow-sm">
            <span className="text-2xl">🏁</span>
            <span className="text-xs font-black text-amber-900">کلاه قهرمانی «آ» (از راست به چپ)</span>
            <span className="text-2xl">🏆</span>
          </div>
          <div className="bg-amber-50/95 px-7 py-4 rounded-3xl border-4 border-amber-400 shadow-lg anim-float flex flex-col items-center">
            <AlifMaddahSvg size="lg" animateDraw showGuideArrow color="#dc2626" />
          </div>
        </div>
      );
    case 'story_a_3':
      return (
        <div
          key="run-scene"
          className="w-full max-w-sm mx-auto bg-amber-100/90 border-2 border-amber-300 rounded-3xl p-4 space-y-3 text-right overflow-hidden shadow-md relative"
        >
          <div className="absolute left-3 top-2 bottom-2 w-2 rounded-full border-r-2 border-dashed border-rose-500" />
          <div className="anim-run-win inline-flex items-center gap-2 bg-white px-3 py-1 rounded-2xl border-2 border-rose-400 shadow">
            <span className="text-3xl font-black text-red-600">ا</span>
            <span className="text-xs font-black text-amber-700">💨 تندتر!</span>
          </div>
          <div className="block" />
          <div className="anim-run-sec inline-flex items-center gap-2 bg-white/90 px-3 py-1 rounded-2xl border-2 border-rose-200 shadow-sm">
            <span className="text-3xl font-black text-red-400">ا</span>
            <span className="text-xs font-bold text-slate-500">بدو!</span>
          </div>
        </div>
      );
    case 'story_a_4':
      return (
        <div key="hat-scene" className="flex items-center justify-center gap-5 flex-wrap pt-2">
          <LivingLetterCard letter="ا" tone="red" crown badge="آ اول (با کلاه)" />
          <div className="bg-white/95 border-2 border-sky-200 rounded-2xl px-4 py-3 shadow-sm text-center space-y-1">
            <div className="text-[11px] font-black text-sky-800">نگارش درست «آ»</div>
            <div className="flex flex-col items-center">
              <AlifMaddahSvg size="md" animateDraw showGuideArrow color="#dc2626" />
              <div className="flex items-center gap-1 -mt-1">
                <span className="text-xs font-black text-sky-600">↓</span>
                <span className="text-4xl font-black text-red-600 leading-none">ا</span>
              </div>
            </div>
          </div>
        </div>
      );
    case 'story_a_5':
      return (
        <div className="flex justify-center gap-4 flex-wrap">
          <div className="bg-white/95 border-[3px] border-sky-300 px-5 py-3 rounded-3xl shadow-md text-center anim-pop">
            <div className="text-4xl">💧</div>
            <div className="text-3xl font-black mt-1 baseline-text">
              <span className="text-red-600">آ</span>
              <span className="text-slate-900">ب</span>
            </div>
            <div className="text-xs font-black text-emerald-700 mt-1">ئاو</div>
          </div>
          <div className="bg-white/95 border-[3px] border-amber-300 px-5 py-3 rounded-3xl shadow-md text-center anim-pop">
            <div className="text-4xl">🦌</div>
            <div className="text-3xl font-black mt-1 baseline-text">
              <span className="text-red-600">آ</span>
              <span className="text-slate-900">هو</span>
            </div>
            <div className="text-xs font-black text-emerald-700 mt-1">ئاسک</div>
          </div>
        </div>
      );
    case 'story_a_6':
      return (
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <LivingLetterCard letter="ا" tone="red" badge="ا غیراول" />
          <div className="bg-white/95 border-[3px] border-blue-300 px-6 py-4 rounded-3xl shadow-md text-center">
            <div className="text-4xl">👨</div>
            <div className="text-4xl font-black mt-1 baseline-text">
              <span className="text-slate-900">ب</span>
              <span className="text-red-600">ا</span>
              <span className="text-slate-900">ب</span>
              <span className="text-red-600">ا</span>
            </div>
            <div className="text-xs font-black text-emerald-700 mt-1">باوک</div>
          </div>
        </div>
      );
    case 'story_a_7':
      return (
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs sm:text-sm font-black text-slate-700 bg-white/90 border border-amber-200 rounded-xl px-3 py-1">
            کدام «آ» در اول کلمه می‌آید؟
          </p>
          <div className="flex justify-center gap-6">
            <button
              type="button"
              disabled={answered}
              onClick={() => triggerQuiz(true)}
              className={`btn-3d bg-white/95 border-rose-400 text-red-600 text-6xl font-black px-8 py-3 rounded-3xl shadow-lg ${
                quizFeedback === 'correct' ? 'cell-correct' : ''
              } ${answered ? 'opacity-70' : ''}`}
              aria-label="آ اول با کلاه"
            >
              آ
            </button>
            <button
              type="button"
              disabled={answered}
              onClick={() => triggerQuiz(false)}
              className={`btn-3d bg-white/95 border-rose-200 text-red-400 text-6xl font-black px-8 py-3 rounded-3xl shadow-lg ${
                quizFeedback === 'wrong' ? 'cell-wrong' : ''
              } ${answered ? 'opacity-70' : ''}`}
              aria-label="ا غیراول بی‌کلاه"
            >
              ا
            </button>
          </div>
          {answered && (
            <p
              className={`text-[11px] font-black rounded-xl px-3 py-1 ${
                quizFeedback === 'correct'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {quizFeedback === 'correct'
                ? '✅ آفرین! «آ» با کلاه در اول کلمه می‌آید.'
                : '❌ پاسخ درست «آ» با کلاه است. یک بار دیگر در صفحهٔ بعد تمرین کن.'}
            </p>
          )}
        </div>
      );

    // --- Story 2: Secret of "B" Hands ---
    case 'story_b_1':
      return (
        <LivingLetterCard
          letter="بـ ب"
          tone="black"
          badge="صدای ساکن: بْ ... بْ"
          className="anim-float"
        />
      );
    case 'story_b_2':
      return (
        <LivingLetterCard
          letter="بـ"
          tone="black"
          reachingHand
          badge="بـ غیرآخر (دست‌دار)"
          className="anim-float"
        />
      );
    case 'story_b_3':
      return (
        <LivingLetterCard letter="ب" tone="black" badge="ب آخر (دوشاخه)" className="anim-float" />
      );
    case 'story_b_4':
      return (
        <div className="flex justify-center gap-5 flex-wrap">
          <LivingLetterCard letter="بـ" tone="black" reachingHand badge="غیرآخر" />
          <LivingLetterCard letter="ب" tone="black" badge="آخر" />
        </div>
      );
    case 'story_b_5':
      return (
        <div className="flex justify-center gap-4 text-3xl font-black flex-wrap">
          <span className="bg-white/95 border-[3px] border-blue-300 px-5 py-3 rounded-3xl shadow-md">
            👨 <span className="baseline-text text-blue-700">بابا</span>
          </span>
          <span className="bg-white/95 border-[3px] border-sky-300 px-5 py-3 rounded-3xl shadow-md">
            💧 <span className="baseline-text text-blue-700">آب</span>
          </span>
        </div>
      );
    case 'story_b_6':
      return (
        <div className="flex flex-col items-center gap-2">
          <p className="text-xs sm:text-sm font-black text-slate-700 bg-white/90 border border-sky-200 rounded-xl px-3 py-1">
            کدام «ب» به حرف بعدی دست می‌دهد؟
          </p>
          <div className="flex justify-center gap-6">
            <button
              type="button"
              disabled={answered}
              onClick={() => triggerQuiz(true)}
              className={`btn-3d bg-white/95 border-slate-800 text-slate-900 text-6xl font-black px-8 py-3 rounded-3xl shadow-lg ${
                quizFeedback === 'correct' ? 'cell-correct' : ''
              } ${answered ? 'opacity-70' : ''}`}
              aria-label="بـ غیرآخر"
            >
              بـ
            </button>
            <button
              type="button"
              disabled={answered}
              onClick={() => triggerQuiz(false)}
              className={`btn-3d bg-white/95 border-slate-300 text-slate-700 text-6xl font-black px-8 py-3 rounded-3xl shadow-lg ${
                quizFeedback === 'wrong' ? 'cell-wrong' : ''
              } ${answered ? 'opacity-70' : ''}`}
              aria-label="ب آخر"
            >
              ب
            </button>
          </div>
          {answered && (
            <p
              className={`text-[11px] font-black rounded-xl px-3 py-1 ${
                quizFeedback === 'correct'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {quizFeedback === 'correct'
                ? '✅ آفرین! «بـ» در اول و میان کلمه به حرف بعدی دست می‌دهد.'
                : '❌ پاسخ درست «بـ» است؛ «ب» فقط در آخر کلمه می‌آید.'}
            </p>
          )}
        </div>
      );

    // --- Story 3: Friendship Celebration ("با" & "آب") ---
    case 'story_mix_1':
      return (
        <LivingLetterCard
          letter="بـ"
          tone="black"
          reachingHand
          badge="دنبال دوست قرمز!"
          className="anim-float"
        />
      );
    case 'story_mix_2':
      return (
        <div className="grid grid-cols-2 gap-3.5 max-w-md mx-auto w-full">
          <div className="bg-rose-50/95 border-[3px] border-rose-300 p-4 rounded-3xl shadow text-center">
            <div className="text-base font-black text-rose-600">❌ اشتباه</div>
            <div className="text-4xl font-black anim-reject mt-1">
              <span className="text-slate-900">ب</span> + <span className="text-red-600">آ</span>
            </div>
          </div>
          <div className="bg-emerald-50/95 border-[3px] border-emerald-400 p-4 rounded-3xl shadow text-center">
            <div className="text-base font-black text-emerald-700">✅ درست</div>
            <div className="text-4xl font-black mt-1">
              <span className="text-slate-900">بـ</span> + <span className="text-red-600">ا</span>
            </div>
          </div>
        </div>
      );
    case 'story_mix_3':
      return (
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <span className="bg-white/95 border-2 border-slate-300 px-4 py-2 rounded-2xl text-4xl font-black text-slate-900 shadow">
            بـ
          </span>
          <span className="text-2xl font-black text-rose-500 anim-sparkle">💛</span>
          <span className="bg-white/95 border-2 border-rose-300 px-4 py-2 rounded-2xl text-4xl font-black text-red-600 shadow">
            ا
          </span>
          <span className="text-2xl font-black text-slate-600">=</span>
          <LivingLetterCard letter="با" tone="blue" badge="ترکیب آبی" className="anim-pop" />
        </div>
      );
    case 'story_mix_4':
      return (
        <div className="flex flex-col items-center gap-2.5">
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <span className="bg-white/95 border-2 border-rose-300 px-4 py-2 rounded-2xl text-4xl font-black text-red-600 shadow">
              آ
            </span>
            <span className="text-2xl font-black text-sky-500">💧</span>
            <span className="bg-white/95 border-2 border-slate-300 px-4 py-2 rounded-2xl text-4xl font-black text-slate-900 shadow">
              ب
            </span>
            <span className="text-2xl font-black text-slate-600">=</span>
            <LivingLetterCard letter="آب" tone="blue" badge="💧 ئاو" className="anim-pop" />
          </div>
        </div>
      );
    case 'story_mix_5':
      return (
        <div className="flex items-center justify-center gap-2.5 text-4xl font-black flex-wrap">
          <span className="text-blue-700 bg-white/95 border-2 border-blue-300 px-4 py-2 rounded-2xl shadow">
            با
          </span>
          <span className="text-amber-600">+</span>
          <span className="text-blue-700 bg-white/95 border-2 border-blue-300 px-4 py-2 rounded-2xl shadow">
            با
          </span>
          <span className="text-slate-600">=</span>
          <span className="text-blue-800 bg-amber-100/95 px-5 py-2 rounded-3xl border-[3px] border-amber-400 shadow-lg anim-pop">
            بابا 👨
          </span>
        </div>
      );
    case 'story_mix_6':
    default:
      return (
        <div className="bg-white/95 border-[3px] border-amber-300 rounded-3xl px-8 py-5 shadow-lg text-center anim-pop">
          <div className="text-6xl">🎉⭐🪄</div>
          <p className="text-sm font-black text-amber-900 mt-2">آماده جدول جادویی!</p>
        </div>
      );
  }
}
