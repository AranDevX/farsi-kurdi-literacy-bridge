import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioStudioModal } from './components/AudioStudioModal';
import { CertificateModal } from './components/CertificateModal';
import { LetterLab } from './components/LetterLab';
import { MetalPointer } from './components/MetalPointer';
import { SideDrawer } from './components/SideDrawer';
import { BLACK_CONSONANTS, PAGE_TITLES, RED_VOWELS, TOTAL_PAGES } from './data/curriculum';
import {
  Page1Welcome,
  Page2ColorRules,
  Page3LetterPicker,
  StoryPage,
} from './pages/Pages1To6';
import {
  Page10FindGame,
  Page11CardWorkspace,
  Page11PointerConnect,
  Page12Workbook,
  Page7AutoDemo,
  Page8BlackRedTable,
  Page9RedBlackTable,
  type SyncedPointerArgs,
} from './pages/Pages7To13';
import type {
  LangMode,
  LetterPreset,
  PointerSpeed,
  PointerSplitPoints,
  PointerState,
  QuizAnswerPayload,
  QuizResults,
  ToastMessage,
  ToastType,
} from './types';
import { loadAllSavedAudio, persistAudioClip, removeAudioClip } from './utils/audioStorage';
import {
  playCorrectChime,
  playPageTurnSound,
  playTapChime,
  playWinChime,
  playWrongChime,
} from './utils/chimes';
import { fireConfetti } from './utils/confetti';
import { toPersianDigits } from './utils/digits';
import { resolveAudioClip } from './utils/ttsPrompts';

const PROGRESS_KEY = 'yarWizardProg_v1';

interface SavedProgress {
  stars?: number;
  name?: string;
  lang?: LangMode;
  quiz?: QuizResults;
}

function loadSavedProgress(): SavedProgress {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}') as SavedProgress;
  } catch {
    return {};
  }
}

function getInitialPage(): number {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 2;
    const raw = Number(params.get('page'));
    if (Number.isInteger(raw) && raw >= 1 && raw <= TOTAL_PAGES) return raw;
  } catch {
    // ignore URL errors
  }
  return 1;
}

export default function App() {
  const initialProgress = loadSavedProgress();

  const [page, setPage] = useState<number>(getInitialPage);
  const [lang, setLang] = useState<LangMode>(
    initialProgress.lang && ['both', 'fa', 'ku'].includes(initialProgress.lang)
      ? initialProgress.lang
      : 'both'
  );
  const [chimesEnabled, setChimesEnabled] = useState<boolean>(true);
  const [pointerSpeed, setPointerSpeed] = useState<PointerSpeed>('slow');
  const [stars, setStars] = useState<number>(
    typeof initialProgress.stars === 'number' ? initialProgress.stars : 0
  );
  const [quizResults, setQuizResults] = useState<QuizResults>(
    initialProgress.quiz && typeof initialProgress.quiz === 'object' ? initialProgress.quiz : {}
  );
  const awardedRef = useRef<Set<string>>(
    new Set(
      Object.entries(
        initialProgress.quiz && typeof initialProgress.quiz === 'object' ? initialProgress.quiz : {}
      )
        .filter(([, result]) => result.starAwarded)
        .map(([key]) => key)
    )
  );
  const [studentName, setStudentName] = useState<string>(
    typeof initialProgress.name === 'string' ? initialProgress.name : ''
  );

  // Progressive Letter Picker defaults: only آ ا and بـ ب selected on first launch
  const [activeReds, setActiveReds] = useState<number[]>([0]);
  const [activeBlacks, setActiveBlacks] = useState<number[]>([0]);

  // Story theater scenes (3 stories) + fullscreen cinema mode
  const [storyScenes, setStoryScenes] = useState<[number, number, number]>([0, 0, 0]);
  const [storyFullscreen, setStoryFullscreen] = useState<boolean>(false);

  // Overlays
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [certOpen, setCertOpen] = useState<boolean>(false);
  const [studioOpen, setStudioOpen] = useState<boolean>(false);
  const [labOpen, setLabOpen] = useState<boolean>(false);
  const [labLessonId, setLabLessonId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Audio map & pointer split settings
  const [audioMap, setAudioMap] = useState<Record<string, string>>({});
  const [splitPoints, setSplitPoints] = useState<PointerSplitPoints>(
    () => window.POINTER_SPLIT_POINTS || { p1: 35, p2: 70 }
  );
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  // Global metal pointer state
  const [pointer, setPointer] = useState<PointerState>({
    visible: false,
    x: 0,
    y: 0,
    tapping: false,
  });

  const hideStudio = Boolean(window.HIDE_STUDIO_FOR_STUDENTS);

  // Refs for cancellation & fresh values inside async choreography
  const runIdRef = useRef<number>(0);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioMapRef = useRef<Record<string, string>>(audioMap);
  const langRef = useRef<LangMode>(lang);
  const splitPointsRef = useRef<PointerSplitPoints>(splitPoints);
  const chimesRef = useRef<boolean>(chimesEnabled);
  const speedRef = useRef<PointerSpeed>(pointerSpeed);
  const toastTimerRef = useRef<number | null>(null);

  audioMapRef.current = audioMap;
  langRef.current = lang;
  splitPointsRef.current = splitPoints;
  chimesRef.current = chimesEnabled;
  speedRef.current = pointerSpeed;

  // Sync body[data-lang] for CSS bilingual visibility rules
  useEffect(() => {
    document.body.setAttribute('data-lang', lang);
  }, [lang]);

  // Close story cinema on Escape key
  useEffect(() => {
    if (!storyFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStoryFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [storyFullscreen]);

  // Load persisted audio clips (localStorage + IndexedDB + embedded) on mount
  useEffect(() => {
    void loadAllSavedAudio().then((loaded) => {
      setAudioMap({ ...loaded });
    });
  }, []);

  // Persist user progress whenever stars, name, language, or quiz results change
  useEffect(() => {
    try {
      localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify({ stars, name: studentName, lang, quiz: quizResults })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [stars, studentName, lang, quizResults]);

  const showToast = useCallback((text: string, type: ToastType = 'info') => {
    setToast({ text, type });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const clearAllTableHighlights = useCallback(() => {
    document
      .querySelectorAll('.ptr-header-active, .ptr-row-beam, .ptr-col-beam, .ptr-cell-active')
      .forEach((el) =>
        el.classList.remove('ptr-header-active', 'ptr-row-beam', 'ptr-col-beam', 'ptr-cell-active')
      );
  }, []);

  const cancelPointerChoreography = useCallback(() => {
    runIdRef.current += 1;
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      activeAudioRef.current = null;
    }
    setSpeakingKey(null);
    clearAllTableHighlights();
  }, [clearAllTableHighlights]);

  const hideMetalPointer = useCallback(() => {
    setPointer((prev) => ({ ...prev, visible: false, tapping: false }));
  }, []);

  const moveMetalPointerToPoint = useCallback((x: number, y: number, tapping = false) => {
    setPointer({ visible: true, x, y, tapping });
  }, []);

  const moveMetalPointerTo = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = rect.left + rect.width * 0.57;
    const y = rect.top + rect.height * 0.68;
    setPointer({ visible: true, x, y, tapping: true });
    window.setTimeout(() => {
      setPointer((prev) => ({ ...prev, tapping: false }));
    }, 200);
    playTapChime(chimesRef.current);
  }, []);

  const waitMs = (ms: number, runId: number): Promise<boolean> =>
    new Promise((resolve) => {
      window.setTimeout(() => resolve(runId === runIdRef.current), ms);
    });

  const playAudioAsync = (dataUrl: string | undefined, runId: number): Promise<boolean> =>
    new Promise((resolve) => {
      if (!dataUrl || runId !== runIdRef.current) {
        resolve(false);
        return;
      }
      const audio = new Audio(dataUrl);
      activeAudioRef.current = audio;
      const finish = () => {
        if (activeAudioRef.current === audio) activeAudioRef.current = null;
        resolve(runId === runIdRef.current);
      };
      audio.onended = finish;
      audio.onerror = finish;
      audio.play().catch(finish);
    });

  /**
   * Audio-Synced Metal Pointer Choreography Engine with Row + Column Intersection Beams
   */
  const runSyncedPointerCombo = useCallback(
    async ({
      h1El,
      h2El,
      cellEl,
      rowCells,
      colCells,
      key1,
      key2,
      comboKey,
      onResult,
    }: SyncedPointerArgs) => {
      cancelPointerChoreography();
      const runId = runIdRef.current;

      const clips = audioMapRef.current;
      const activeLang = langRef.current;
      const audio1 = resolveAudioClip(clips, key1, activeLang);
      const audio2 = resolveAudioClip(clips, key2, activeLang);
      const audioCombo = resolveAudioClip(clips, comboKey, activeLang);

      const step1 = () => {
        clearAllTableHighlights();
        h1El?.classList.add('ptr-header-active');
        rowCells?.forEach((c) => c.classList.add('ptr-row-beam'));
        moveMetalPointerTo(h1El);
      };
      const step2 = () => {
        h2El?.classList.add('ptr-header-active');
        colCells?.forEach((c) => c.classList.add('ptr-col-beam'));
        moveMetalPointerTo(h2El);
      };
      const step3 = () => {
        cellEl?.classList.add('ptr-cell-active');
        moveMetalPointerTo(cellEl);
        onResult?.();
      };

      if (audio1 && audio2 && audioCombo) {
        step1();
        if (!(await playAudioAsync(audio1, runId))) return;
        step2();
        if (!(await playAudioAsync(audio2, runId))) return;
        step3();
        await playAudioAsync(audioCombo, runId);
        return;
      }

      if (audioCombo) {
        const splits = splitPointsRef.current;
        const t1 = (splits.p1 || 35) / 100;
        const t2 = (splits.p2 || 70) / 100;
        let phase = 0;

        await new Promise<void>((resolve) => {
          const audio = new Audio(audioCombo);
          activeAudioRef.current = audio;
          step1();
          phase = 1;

          audio.ontimeupdate = () => {
            if (runId !== runIdRef.current || !audio.duration) return;
            const ratio = audio.currentTime / audio.duration;
            if (phase === 1 && ratio >= t1) {
              phase = 2;
              step2();
            } else if (phase === 2 && ratio >= t2) {
              phase = 3;
              step3();
            }
          };
          const done = () => {
            if (runId === runIdRef.current && phase < 3) step3();
            if (activeAudioRef.current === audio) activeAudioRef.current = null;
            resolve();
          };
          audio.onended = done;
          audio.onerror = done;
          audio.play().catch(done);
        });
        return;
      }

      const stepDelay = speedRef.current === 'slow' ? 1200 : 750;
      const finalDelay = speedRef.current === 'slow' ? 1450 : 1000;

      step1();
      if (!(await waitMs(stepDelay, runId))) return;
      step2();
      if (!(await waitMs(stepDelay, runId))) return;
      step3();
      playCorrectChime(chimesRef.current);
      await waitMs(finalDelay, runId);
    },
    [cancelPointerChoreography, clearAllTableHighlights, moveMetalPointerTo]
  );

  const playSimpleAudio = useCallback(
    (key: string, opts?: { silentIfMissing?: boolean }) => {
      cancelPointerChoreography();
      const dataUrl = resolveAudioClip(audioMapRef.current, key, langRef.current);
      if (!dataUrl) {
        if (opts?.silentIfMissing) return;
        playTapChime(chimesRef.current);
        if (!hideStudio && key) {
          showToast(
            `صدای «${key}» در دسترس نیست؛ از منوی ☰ > استودیو صداگذاری آن را ضبط یا بارگذاری کنید.`,
            'info'
          );
        }
        return;
      }
      setSpeakingKey(key);
      const audio = new Audio(dataUrl);
      activeAudioRef.current = audio;
      const done = () => {
        setSpeakingKey((prev) => (prev === key ? null : prev));
        if (activeAudioRef.current === audio) activeAudioRef.current = null;
      };
      audio.onended = done;
      audio.onerror = done;
      audio.play().catch(done);
    },
    [cancelPointerChoreography, hideStudio, showToast]
  );

  const playSimpleAudioAsync = useCallback(
    (key: string): Promise<boolean> =>
      new Promise((resolve) => {
        const dataUrl = resolveAudioClip(audioMapRef.current, key, langRef.current);
        if (!dataUrl) {
          resolve(false);
          return;
        }
        cancelPointerChoreography();
        const runId = runIdRef.current;
        setSpeakingKey(key);
        const audio = new Audio(dataUrl);
        activeAudioRef.current = audio;
        const done = () => {
          setSpeakingKey((prev) => (prev === key ? null : prev));
          if (activeAudioRef.current === audio) activeAudioRef.current = null;
          resolve(runId === runIdRef.current);
        };
        audio.onended = done;
        audio.onerror = done;
        audio.play().catch(done);
      }),
    [cancelPointerChoreography]
  );

  const playExactClip = useCallback(
    (exactKey: string) => {
      cancelPointerChoreography();
      const dataUrl = exactKey ? audioMapRef.current[exactKey] : undefined;
      if (!dataUrl) return;
      setSpeakingKey(exactKey);
      const audio = new Audio(dataUrl);
      activeAudioRef.current = audio;
      const done = () => {
        setSpeakingKey((prev) => (prev === exactKey ? null : prev));
        if (activeAudioRef.current === audio) activeAudioRef.current = null;
      };
      audio.onended = done;
      audio.onerror = done;
      audio.play().catch(done);
    },
    [cancelPointerChoreography]
  );

  /**
   * Records one settled quiz answer. Stars are awarded only the first time a
   * question is answered correctly, so repeating a game cannot farm stars.
   */
  const handleQuizResult = useCallback(
    (payload: QuizAnswerPayload) => {
      const fullKey = `p${payload.page}:${payload.questionKey}`;
      const firstCorrect = payload.correct && !awardedRef.current.has(fullKey);

      if (firstCorrect) {
        awardedRef.current.add(fullKey);
        const starsForAnswer = Math.max(1, payload.stars);
        setStars((prev) => prev + starsForAnswer);
        showToast(`⭐ آفرین! ${payload.label} (+${toPersianDigits(starsForAnswer)} ستاره)`, 'success');
      } else if (!payload.correct) {
        showToast(`این سؤال را یک بار دیگر تمرین کن: ${payload.label}`, 'error');
      }

      setQuizResults((prev) => {
        const previous = prev[fullKey];
        if (previous?.correct && previous.starAwarded && payload.correct) return prev;
        return {
          ...prev,
          [fullKey]: {
            ...payload,
            correct: Boolean(previous?.correct) || payload.correct,
            wrongCount: Math.max(previous?.wrongCount ?? 0, payload.wrongCount),
            starAwarded: Boolean(previous?.starAwarded) || firstCorrect,
            answeredAt: Date.now(),
          },
        };
      });
    },
    [showToast]
  );

  const goToPage = useCallback(
    (num: number) => {
      if (num < 1 || num > TOTAL_PAGES) return;
      cancelPointerChoreography();
      hideMetalPointer();
      setStoryFullscreen(false);
      setPage(num);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [cancelPointerChoreography, hideMetalPointer]
  );

  const applyLetterPreset = (preset: LetterPreset) => {
    playTapChime(chimesEnabled);
    if (preset === 'lesson1') {
      setActiveReds([0]);
      setActiveBlacks([0]);
    } else if (preset === 'toDal') {
      setActiveReds([0, 1]);
      setActiveBlacks([0, 1]);
    } else if (preset === 'toSin') {
      setActiveReds([0, 1]);
      setActiveBlacks([0, 1, 2, 3]);
    } else if (preset === 'toTe') {
      setActiveReds([0, 1, 2]);
      setActiveBlacks([0, 1, 2, 3, 4]);
    } else if (preset === 'toNun') {
      setActiveReds([0, 1, 2]);
      setActiveBlacks([0, 1, 2, 3, 4, 5, 6]);
    } else if (preset === 'toZe') {
      setActiveReds([0, 1, 2, 3]);
      setActiveBlacks([0, 1, 2, 3, 4, 5, 6, 7]);
    } else if (preset === 'all') {
      setActiveReds(RED_VOWELS.map((r) => r.id));
      setActiveBlacks(BLACK_CONSONANTS.map((b) => b.id));
    }
  };

  const toggleRed = (id: number) => {
    playTapChime(chimesEnabled);
    if (activeReds.includes(id)) {
      if (activeReds.length <= 1) {
        showToast('حداقل یک نشانه قرمز لازم است!', 'error');
        return;
      }
      setActiveReds((prev) => prev.filter((x) => x !== id));
    } else {
      setActiveReds((prev) => [...prev, id].sort((a, b) => a - b));
    }
  };

  const toggleBlack = (id: number) => {
    playTapChime(chimesEnabled);
    if (activeBlacks.includes(id)) {
      if (activeBlacks.length <= 1) {
        showToast('حداقل یک نشانه سیاه لازم است!', 'error');
        return;
      }
      setActiveBlacks((prev) => prev.filter((x) => x !== id));
    } else {
      setActiveBlacks((prev) => [...prev, id].sort((a, b) => a - b));
    }
  };

  const toggleStoryFullscreen = () => {
    setStoryFullscreen((prev) => !prev);
  };

  const handleSaveAudioClip = async (key: string, dataUrl: string) => {
    await persistAudioClip(key, dataUrl);
    setAudioMap((prev) => ({ ...prev, [key]: dataUrl }));
  };

  const handleDeleteAudioClip = async (key: string) => {
    await removeAudioClip(key);
    setAudioMap((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleUpdateSplitPoints = (next: PointerSplitPoints) => {
    window.POINTER_SPLIT_POINTS = next;
    setSplitPoints(next);
  };

  const handleStoryMiniQuiz = (
    pageNo: number,
    isCorrect: boolean,
    questionKey: string,
    label: string
  ) => {
    if (isCorrect) {
      playCorrectChime(chimesEnabled);
      fireConfetti();
    } else {
      playWrongChime(chimesEnabled);
    }
    handleQuizResult({
      page: pageNo,
      questionKey,
      label,
      correct: isCorrect,
      wrongCount: isCorrect ? 0 : 1,
      stars: 1,
    });
  };

  return (
    <>
      {/* بوم جشن و کنفتی */}
      <canvas id="confettiCanvas" />

      {/* پوینتر فلزی تلسکوپی سراسری */}
      <MetalPointer pointer={pointer} />

      {/* نوار بالای مینیمال (فقط ۳ آیتم) */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-[#fffdf7]/95 backdrop-blur-md border-b border-amber-200/70 shadow-sm">
        <div className="max-w-3xl mx-auto px-3 h-16 flex items-center justify-between gap-2">
          {/* ۱. دکمه منوی کشویی */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="w-11 h-11 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200/70 text-slate-800 font-black text-xl flex items-center justify-center shrink-0"
            aria-label="منو و استودیو"
          >
            ☰
          </button>

          {/* ۲. عنوان صفحه + شماره صفحه + نوار پیشرفت باریک */}
          <div className="flex-1 min-w-0 text-center px-1">
            <div className="flex items-center justify-center gap-2 text-xs sm:text-sm">
              <span className="font-extrabold text-blue-700 shrink-0 whitespace-nowrap tabular-nums">
                صفحه {toPersianDigits(page)} از {toPersianDigits(TOTAL_PAGES)}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <h1 className="font-black text-slate-800 truncate">{PAGE_TITLES[page - 1]}</h1>
            </div>
            <div className="w-full max-w-xs mx-auto h-1.5 bg-amber-100 rounded-full overflow-hidden mt-1.5">
              <div
                className="h-full bg-gradient-to-l from-blue-600 to-sky-400 rounded-full transition-all duration-300"
                style={{ width: `${(page / TOTAL_PAGES) * 100}%` }}
              />
            </div>
          </div>

          {/* ۳. نشان ستاره (باز کردن کارنامه) */}
          <button
            type="button"
            onClick={() => setCertOpen(true)}
            className="h-11 px-3 rounded-2xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 font-black text-sm flex items-center gap-1 shrink-0 tabular-nums"
            aria-label="کارنامه ستاره‌دار"
          >
            <span>⭐</span>
            <span>{toPersianDigits(stars)}</span>
          </button>
        </div>
      </header>

      {/* منوی کشویی (Drawer) */}
      <SideDrawer
        open={drawerOpen}
        currentPage={page}
        lang={lang}
        chimesEnabled={chimesEnabled}
        hideStudio={hideStudio}
        onClose={() => setDrawerOpen(false)}
        onSetLang={setLang}
        onToggleChimes={() => setChimesEnabled((v) => !v)}
        onOpenStudio={() => setStudioOpen(true)}
        onOpenLab={() => {
          playTapChime(chimesEnabled);
          setLabLessonId(null);
          setLabOpen(true);
        }}
        onSelectPage={goToPage}
      />

      {/* محتوای اصلی ۱۳ صفحه (هر بار فقط ۱ صفحه) */}
      <main className="max-w-3xl mx-auto px-3 sm:px-4 py-4">
        {page === 1 && (
          <Page1Welcome
            lang={lang}
            onSetLang={setLang}
            onStart={() => {
              playPageTurnSound(chimesEnabled);
              goToPage(2);
            }}
          />
        )}
        {page === 2 && <Page2ColorRules onPlaySample={playSimpleAudio} />}
        {page === 3 && (
          <Page3LetterPicker
            activeReds={activeReds}
            activeBlacks={activeBlacks}
            onApplyPreset={applyLetterPreset}
            onToggleRed={toggleRed}
            onToggleBlack={toggleBlack}
            onOpenLab={(lessonId) => {
              playTapChime(chimesEnabled);
              setLabLessonId(lessonId ?? null);
              setLabOpen(true);
            }}
          />
        )}
        {(page === 4 || page === 5 || page === 6) && (
          <StoryPage
            storyIdx={page - 4}
            sceneIdx={storyScenes[page - 4]}
            fullscreen={storyFullscreen}
            speakingKey={speakingKey}
            onSetScene={(idx) => {
              cancelPointerChoreography();
              playTapChime(chimesEnabled);
              setStoryScenes((prev) => {
                const copy: [number, number, number] = [...prev] as [number, number, number];
                copy[page - 4] = idx;
                return copy;
              });
            }}
            onToggleFullscreen={toggleStoryFullscreen}
            onPlayAudio={playSimpleAudio}
            onMiniQuiz={(isCorrect, questionKey, label) =>
              handleStoryMiniQuiz(page, isCorrect, questionKey, label)
            }
          />
        )}
        {page === 7 && (
          <Page7AutoDemo
            activeReds={activeReds}
            activeBlacks={activeBlacks}
            pointerSpeed={pointerSpeed}
            speakingKey={speakingKey}
            onChangePointerSpeed={setPointerSpeed}
            runSyncedPointerCombo={runSyncedPointerCombo}
            cancelPointer={cancelPointerChoreography}
            hidePointer={hideMetalPointer}
            movePointerTo={moveMetalPointerTo}
            playSimpleAudio={playSimpleAudio}
            playSimpleAudioAsync={playSimpleAudioAsync}
            fireConfetti={fireConfetti}
          />
        )}
        {page === 8 && (
          <Page8BlackRedTable
            activeReds={activeReds}
            activeBlacks={activeBlacks}
            runSyncedPointerCombo={runSyncedPointerCombo}
            clearHighlights={clearAllTableHighlights}
            movePointerTo={moveMetalPointerTo}
          />
        )}
        {page === 9 && (
          <Page9RedBlackTable
            activeReds={activeReds}
            activeBlacks={activeBlacks}
            runSyncedPointerCombo={runSyncedPointerCombo}
            clearHighlights={clearAllTableHighlights}
            movePointerTo={moveMetalPointerTo}
          />
        )}
        {page === 10 && (
          <Page10FindGame
            activeReds={activeReds}
            activeBlacks={activeBlacks}
            speakingKey={speakingKey}
            playSimpleAudio={playSimpleAudio}
            movePointerTo={moveMetalPointerTo}
            onCorrect={() => {
              playCorrectChime(chimesEnabled);
              fireConfetti();
            }}
            onWrong={() => playWrongChime(chimesEnabled)}
            onResult={handleQuizResult}
            onNextPage={() => goToPage(11)}
            onOpenResults={() => goToPage(13)}
          />
        )}
        {page === 11 && (
          <Page11PointerConnect
            activeReds={activeReds}
            activeBlacks={activeBlacks}
            speakingKey={speakingKey}
            playSimpleAudio={playSimpleAudio}
            movePointerTo={moveMetalPointerTo}
            movePointerToPoint={moveMetalPointerToPoint}
            runSyncedPointerCombo={runSyncedPointerCombo}
            onCorrect={() => {
              playCorrectChime(chimesEnabled);
              fireConfetti();
            }}
            onWrong={() => playWrongChime(chimesEnabled)}
            onResult={handleQuizResult}
            onNextPage={() => goToPage(12)}
            onOpenResults={() => goToPage(13)}
          />
        )}
        {page === 12 && (
          <Page11CardWorkspace
            activeReds={activeReds}
            activeBlacks={activeBlacks}
            speakingKey={speakingKey}
            playTap={() => playTapChime(chimesEnabled)}
            playSimpleAudio={playSimpleAudio}
            onWinWord={() => {
              playWinChime(chimesEnabled);
              fireConfetti();
            }}
            onWrong={() => playWrongChime(chimesEnabled)}
            onToast={showToast}
            onResult={handleQuizResult}
            onNextPage={() => goToPage(13)}
            onOpenResults={() => goToPage(13)}
          />
        )}
        {page === 13 && (
          <Page12Workbook
            activeReds={activeReds}
            activeBlacks={activeBlacks}
            playTap={() => playTapChime(chimesEnabled)}
            playCorrect={() => playCorrectChime(chimesEnabled)}
            playWrong={() => playWrongChime(chimesEnabled)}
            onCompleteWorksheet={(wrongCount) => {
              fireConfetti();
              playWinChime(chimesEnabled);
              handleQuizResult({
                page: 13,
                questionKey: `worksheet:${activeBlacks.join('-')}_${activeReds.join('-')}`,
                label: 'کاربرگ نگارش',
                correct: true,
                wrongCount,
                stars: 3,
              });
            }}
            onOpenCertificate={() => setCertOpen(true)}
            onToast={showToast}
            quizResults={quizResults}
            onGoToPage={goToPage}
          />
        )}
      </main>

      {/* نوار پایین مینیمال (فقط ۲ دکمه بزرگ) */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 bg-[#fffdf7]/95 backdrop-blur-md border-t border-amber-200/70 shadow-[0_-4px_16px_rgba(120,88,42,0.06)]">
        <div className="max-w-3xl mx-auto px-3 py-2.5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => {
              playPageTurnSound(chimesEnabled);
              if (page > 1) goToPage(page - 1);
            }}
            className={`btn-3d bg-stone-100 hover:bg-stone-200 border-stone-300 text-slate-800 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-1.5 ${
              page === 1 ? 'opacity-40' : ''
            }`}
          >
            <span>➡️</span>
            <span className="lang-fa">قبلی</span>
            <span className="lang-fa lang-ku text-slate-400">|</span>
            <span className="lang-ku">پێشوو</span>
          </button>
          <button
            type="button"
            disabled={page === TOTAL_PAGES}
            onClick={() => {
              playPageTurnSound(chimesEnabled);
              if (page < TOTAL_PAGES) goToPage(page + 1);
            }}
            className={`btn-3d bg-blue-600 hover:bg-blue-700 border-blue-800 text-white rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-1.5 ${
              page === TOTAL_PAGES ? 'opacity-40' : ''
            }`}
          >
            <span className="lang-fa">بعدی</span>
            <span className="lang-fa lang-ku text-blue-200">|</span>
            <span className="lang-ku">داهاتوو</span>
            <span>⬅️</span>
          </button>
        </div>
      </footer>

      {/* مودال کارنامه ستاره‌دار */}
      <CertificateModal
        open={certOpen}
        stars={stars}
        studentName={studentName}
        onChangeName={setStudentName}
        onClose={() => setCertOpen(false)}
        onCelebrate={() => {
          fireConfetti();
          playWinChime(chimesEnabled);
        }}
      />

      {/* مودال استودیو صداگذاری معلم */}
      <AudioStudioModal
        open={studioOpen}
        activeReds={activeReds}
        activeBlacks={activeBlacks}
        audioMap={audioMap}
        splitPoints={splitPoints}
        speakingKey={speakingKey}
        onClose={() => {
          cancelPointerChoreography();
          setStudioOpen(false);
        }}
        onUpdateSplitPoints={handleUpdateSplitPoints}
        onSaveClip={handleSaveAudioClip}
        onDeleteClip={handleDeleteAudioClip}
        onPlayExactClip={playExactClip}
        onToast={showToast}
        onExportSuccess={() => {
          fireConfetti();
          playWinChime(chimesEnabled);
        }}
      />

      {/* کلاس ۳۷ نشانه */}
      <LetterLab
        open={labOpen}
        lang={lang}
        speakingKey={speakingKey}
        initialLessonId={labLessonId}
        onClose={() => {
          cancelPointerChoreography();
          setLabOpen(false);
          setLabLessonId(null);
        }}
        onPlay={playSimpleAudio}
        onPlayAsync={playSimpleAudioAsync}
      />

      {/* پیام شناور کوتاه */}
      {toast && (
        <div
          role="status"
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-[95] px-5 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm shadow-xl border-2 text-center max-w-[90vw] ${
            toast.type === 'success'
              ? 'bg-emerald-500 text-white border-emerald-300'
              : toast.type === 'error'
                ? 'bg-rose-500 text-white border-rose-300'
                : 'bg-indigo-600 text-white border-indigo-300'
          }`}
        >
          {toast.text}
        </div>
      )}
    </>
  );
}
