import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DraggableCard } from '../components/DraggableCard';
import { QuizResultsPanel } from '../components/QuizResultsPanel';
import {
  BLACK_CONSONANTS,
  MEANINGFUL_VC,
  RED_VOWELS,
  TABLE_INTRO_SCRIPT,
  WORD_BANK,
  getComboKey,
  getFilteredWordsForSelection,
  makeCombo,
} from '../data/curriculum';
import type {
  ComboDirection,
  FindMode,
  PointerSpeed,
  QuizAnswerPayload,
  QuizResults,
  ToastType,
  WordItem,
  WorkspaceMode,
} from '../types';
import { toKurdishDigits, toPersianDigits } from '../utils/digits';

const QUIZ_ROUND_SIZE = 6;
const MAX_ATTEMPTS = 3;

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface SyncedPointerArgs {
  h1El: HTMLElement | null;
  h2El: HTMLElement | null;
  cellEl: HTMLElement | null;
  rowCells?: HTMLElement[];
  colCells?: HTMLElement[];
  key1: string;
  key2: string;
  comboKey: string;
  onResult?: () => void;
}

function collectRowAndColCells(
  prefix: 'p7' | 'p8' | 'p9' | 'p11c',
  bId: number,
  rId: number,
  blacks: number[],
  reds: number[]
): { rowCells: HTMLElement[]; colCells: HTMLElement[] } {
  const rowCells: HTMLElement[] = [];
  const colCells: HTMLElement[] = [];
  reds.forEach((r) => {
    const el = document.getElementById(`${prefix}-c-${bId}-${r}`);
    if (el) rowCells.push(el);
  });
  blacks.forEach((b) => {
    const el = document.getElementById(`${prefix}-c-${b}-${rId}`);
    if (el) colCells.push(el);
  });
  return { rowCells, colCells };
}

/* ==================== صفحه ۷: توضیح جدول + نمایش آهسته و دقیق با پوینتر فلزی ==================== */
interface Page7Props {
  activeReds: number[];
  activeBlacks: number[];
  pointerSpeed: PointerSpeed;
  speakingKey: string | null;
  onChangePointerSpeed: (speed: PointerSpeed) => void;
  runSyncedPointerCombo: (args: SyncedPointerArgs) => Promise<void>;
  cancelPointer: () => void;
  hidePointer: () => void;
  movePointerTo: (el: HTMLElement | null) => void;
  playSimpleAudio: (key: string, opts?: { silentIfMissing?: boolean }) => void;
  playSimpleAudioAsync: (key: string) => Promise<boolean>;
  fireConfetti: () => void;
}

interface DemoBanner {
  part1: string;
  part1Color: 'black' | 'red' | 'blue';
  part2: string;
  part2Color: 'black' | 'red' | 'blue';
  result: string;
  note?: string;
}

export function Page7AutoDemo({
  activeReds,
  activeBlacks,
  pointerSpeed,
  speakingKey,
  onChangePointerSpeed,
  runSyncedPointerCombo,
  cancelPointer,
  hidePointer,
  movePointerTo,
  playSimpleAudio,
  playSimpleAudioAsync,
  fireConfetti,
}: Page7Props) {
  const [demoRunning, setDemoRunning] = useState(false);
  const [showIntroBox, setShowIntroBox] = useState(true);
  const [introHighlight, setIntroHighlight] = useState<'none' | 'black' | 'red' | 'blue'>('none');
  const [banner, setBanner] = useState<DemoBanner | null>(null);
  const [activeTableMode, setActiveTableMode] = useState<ComboDirection>('cv');
  const runningRef = useRef(false);

  const reds = useMemo(
    () => (activeReds.includes(0) ? activeReds : [0, ...activeReds]),
    [activeReds]
  );
  const blacks = useMemo(
    () => (activeBlacks.includes(0) ? activeBlacks : [0, ...activeBlacks]),
    [activeBlacks]
  );

  // Curated accurate sequence of combinations based on currently active consonants & vowels
  const demoPairs = useMemo(() => {
    const pairs: { bId: number; rId: number }[] = [];
    const sampleBlacks = blacks.slice(0, 3);
    const sampleReds = reds.slice(0, 2);
    sampleBlacks.forEach((bId) => {
      sampleReds.forEach((rId) => {
        if (pairs.length < 5) pairs.push({ bId, rId });
      });
    });
    return pairs.length ? pairs : [{ bId: 0, rId: 0 }];
  }, [blacks, reds]);

  useEffect(() => {
    return () => {
      runningRef.current = false;
    };
  }, []);

  const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

  const playTableExplanation = async () => {
    setShowIntroBox(true);
    setIntroHighlight('black');
    const firstBlack = document.getElementById(`p7-b-${blacks[0]}`);
    const firstRed = document.getElementById(`p7-r-${reds[0]}`);
    const firstCell = document.getElementById(`p7-c-${blacks[0]}-${reds[0]}`);

    // Start playing Persian/Kurdish table explanation audio
    const audioPromise = playSimpleAudioAsync(TABLE_INTRO_SCRIPT.key);

    // Visual tour of the table while explaining what it is for
    movePointerTo(firstBlack);
    await sleep(1100);
    if (!runningRef.current) {
      setIntroHighlight('none');
      return;
    }
    setIntroHighlight('red');
    movePointerTo(firstRed);
    await sleep(1100);
    if (!runningRef.current) {
      setIntroHighlight('none');
      return;
    }
    setIntroHighlight('blue');
    movePointerTo(firstCell);

    const playedAudio = await audioPromise;
    if (!playedAudio) {
      await sleep(1200);
    }
    setIntroHighlight('none');
  };

  const handleExplainOnly = () => {
    playSimpleAudio(TABLE_INTRO_SCRIPT.key);
    setShowIntroBox(true);
    setIntroHighlight('black');
    window.setTimeout(() => setIntroHighlight('red'), 1400);
    window.setTimeout(() => setIntroHighlight('blue'), 2800);
    window.setTimeout(() => setIntroHighlight('none'), 4400);
  };

  const toggleDemo = async () => {
    if (runningRef.current) {
      runningRef.current = false;
      setDemoRunning(false);
      setBanner(null);
      setIntroHighlight('none');
      cancelPointer();
      hidePointer();
      return;
    }

    runningRef.current = true;
    setDemoRunning(true);
    setActiveTableMode('cv');

    // Step 0: Explain what the table is for (with audio + visual highlight of columns/rows)
    await playTableExplanation();
    if (!runningRef.current) return;

    // Step 1..N: Slowly glide across active Black + Red combinations with exact orthography
    for (const pair of demoPairs) {
      if (!runningRef.current) return;
      const b = BLACK_CONSONANTS[pair.bId];
      const r = RED_VOWELS[pair.rId];
      const comboText = makeCombo(pair.bId, pair.rId, 'cv');

      setBanner({
        part1: b.nonFinal,
        part1Color: 'black',
        part2: r.nonInit,
        part2Color: 'red',
        result: comboText,
        note: 'سیاه + قرمز',
      });

      const bEl = document.getElementById(`p7-b-${pair.bId}`);
      const rEl = document.getElementById(`p7-r-${pair.rId}`);
      const cEl = document.getElementById(`p7-c-${pair.bId}-${pair.rId}`);
      const { rowCells, colCells } = collectRowAndColCells('p7', pair.bId, pair.rId, blacks, reds);

      await runSyncedPointerCombo({
        h1El: bEl,
        h2El: rEl,
        cellEl: cEl,
        rowCells,
        colCells,
        key1: `cons_${b.code}`,
        key2: `vow_${r.code}`,
        comboKey: getComboKey(pair.bId, pair.rId, 'cv'),
      });
      if (!runningRef.current) return;
      await sleep(pointerSpeed === 'slow' ? 650 : 350);
    }

    // Bonus step: Show با + با = بابا
    if (!runningRef.current) return;
    setBanner({
      part1: 'با',
      part1Color: 'blue',
      part2: 'با',
      part2Color: 'blue',
      result: 'بابا 👨',
      note: 'کلمه کتاب درسی',
    });
    playSimpleAudio('word_baba', { silentIfMissing: true });
    fireConfetti();
    await sleep(pointerSpeed === 'slow' ? 2300 : 1700);
    if (!runningRef.current) return;

    // Switch table cleanly to Red + Black (آ + ب = آب) so headers & cells match 100%!
    setActiveTableMode('vc');
    await sleep(220);
    if (!runningRef.current) return;

    setBanner({
      part1: 'آ',
      part1Color: 'red',
      part2: 'ب',
      part2Color: 'black',
      result: 'آب 💧',
      note: 'قرمز + سیاه (ئاو)',
    });

    const r0El = document.getElementById('p7-r-0');
    const b0El = document.getElementById('p7-b-0');
    const c0El = document.getElementById('p7-c-0-0');
    const { rowCells, colCells } = collectRowAndColCells('p7', 0, 0, blacks, reds);

    await runSyncedPointerCombo({
      h1El: r0El,
      h2El: b0El,
      cellEl: c0El,
      rowCells: colCells,
      colCells: rowCells,
      key1: 'vow_a',
      key2: 'cons_b',
      comboKey: 'comb_a_b',
    });

    runningRef.current = false;
    setDemoRunning(false);
  };

  const partToneClass = (c: 'black' | 'red' | 'blue') =>
    c === 'red' ? 'text-red-600' : c === 'blue' ? 'text-blue-700' : 'text-slate-900';

  return (
    <section className="book-page-enter space-y-4">
      <div className="notebook-paper rounded-3xl p-4 border-2 border-amber-200 shadow-sm text-center space-y-3">
        {/* دکمه‌های کنترل اصلی: توضیح صوتی جدول + شروع نمایش + سرعت */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleExplainOnly}
            className={`btn-3d bg-indigo-600 hover:bg-indigo-700 border-indigo-900 text-white px-4 py-2 rounded-2xl font-black text-xs sm:text-sm shadow ${
              speakingKey === TABLE_INTRO_SCRIPT.key ? 'speaking-wave' : ''
            }`}
          >
            🔊 توضیح جدول (این جدول چیست؟)
          </button>

          <button
            type="button"
            onClick={() => void toggleDemo()}
            className="btn-3d bg-gradient-to-l from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 border-orange-700 text-white px-5 py-2 rounded-2xl font-black text-xs sm:text-sm shadow-md"
          >
            {demoRunning ? '⏹ توقف نمایش' : '🎬 شروع حرکت پوینتر روی جدول'}
          </button>

          <div className="inline-flex bg-amber-50 border border-amber-200 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => onChangePointerSpeed('slow')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap ${
                pointerSpeed === 'slow'
                  ? 'bg-white text-amber-900 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              🐢 آهسته
            </button>
            <button
              type="button"
              onClick={() => onChangePointerSpeed('normal')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap ${
                pointerSpeed === 'normal'
                  ? 'bg-white text-blue-800 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              ⚡ معمولی
            </button>
          </div>
        </div>

        {/* کارت راهنمای آموزشی جدول */}
        {showIntroBox && (
          <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-3 text-right space-y-1">
            <p className="lang-fa text-xs sm:text-sm font-bold text-slate-800 leading-relaxed">
              💡 <strong>این جدول برای چیست؟</strong> ستونِ راست نشانه‌های{' '}
              <span className="text-slate-900 font-black">سیاه</span> و ردیفِ بالا نشانه‌های{' '}
              <span className="text-red-600 font-black">قرمز</span> هستند. هر جا به هم می‌رسند، یک{' '}
              <span className="text-blue-700 font-black">ترکیب آبی</span> ساخته می‌شود!
            </p>
            <p className="lang-ku text-xs font-bold text-emerald-800 leading-relaxed">
              💡 <strong>ئەم خشتەیە بۆ چییە؟</strong> ستوونی ڕاست پیتە{' '}
              <span className="text-slate-900 font-black">ڕەشەکان</span> و ڕیزی سەرەوە پیتە{' '}
              <span className="text-red-600 font-black">سوورەکانن</span>. لە خاڵی یەکتربڕیندا{' '}
              <span className="text-blue-700 font-black">لێکدراوی شین</span> دروست دەبێت!
            </p>
          </div>
        )}

        {/* نمایش معادله زنده ترکیب فعلی */}
        {banner && (
          <div
            key={`${banner.part1}-${banner.part2}-${banner.result}`}
            className="bg-blue-50 border-2 border-blue-300 rounded-2xl p-3 flex flex-wrap items-center justify-center gap-3 text-2xl sm:text-4xl font-black text-blue-800 anim-pop"
          >
            <span className={partToneClass(banner.part1Color)}>{banner.part1}</span>
            <span className="text-slate-400 text-xl">+</span>
            <span className={partToneClass(banner.part2Color)}>{banner.part2}</span>
            <span className="text-slate-400 text-xl">⟵</span>
            <span className="text-blue-700 baseline-text">{banner.result}</span>
            {banner.note && (
              <span className="text-xs font-extrabold bg-white px-2.5 py-1 rounded-xl border border-blue-200 text-blue-700">
                {banner.note}
              </span>
            )}
          </div>
        )}
      </div>

      {/* سوییچر جهت جدول برای مشاهده شفاف */}
      <div className="flex justify-center">
        <div className="inline-flex bg-white p-1 rounded-2xl border border-amber-200 shadow-sm gap-1 text-xs font-black">
          <button
            type="button"
            onClick={() => setActiveTableMode('cv')}
            className={`px-3 py-1.5 rounded-xl ${
              activeTableMode === 'cv' ? 'bg-blue-600 text-white' : 'text-slate-600'
            }`}
          >
            سیاه + قرمز (مثل با)
          </button>
          <button
            type="button"
            onClick={() => setActiveTableMode('vc')}
            className={`px-3 py-1.5 rounded-xl ${
              activeTableMode === 'vc' ? 'bg-teal-600 text-white' : 'text-slate-600'
            }`}
          >
            قرمز + سیاه (مثل آب)
          </button>
        </div>
      </div>

      <div className="table-scroll">
        <table className="syllable-table" id="p7Table">
          <thead>
            <tr>
              <th className="corner-cell text-xs">
                {activeTableMode === 'cv' ? 'سیاه + قرمز' : 'قرمز + سیاه'}
              </th>
              {reds.map((rId) => (
                <th
                  key={rId}
                  id={`p7-r-${rId}`}
                  className={`text-lg ${introHighlight === 'red' ? 'ptr-header-active' : ''}`}
                >
                  {activeTableMode === 'cv' ? RED_VOWELS[rId].nonInit : RED_VOWELS[rId].initial}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {blacks.map((bId) => (
              <tr key={bId}>
                <th
                  id={`p7-b-${bId}`}
                  className={`black-cell text-lg ${
                    introHighlight === 'black' ? 'ptr-header-active' : ''
                  }`}
                >
                  {activeTableMode === 'cv'
                    ? BLACK_CONSONANTS[bId].nonFinal
                    : BLACK_CONSONANTS[bId].final}
                </th>
                {reds.map((rId) => {
                  const combo = makeCombo(bId, rId, activeTableMode);
                  const meaning = activeTableMode === 'vc' ? MEANINGFUL_VC[combo] : undefined;
                  return (
                    <td
                      key={rId}
                      id={`p7-c-${bId}-${rId}`}
                      className={`syllable-cell ${
                        introHighlight === 'blue' ? 'ptr-cell-active' : ''
                      }`}
                    >
                      <span className="baseline-text">{combo}</span>
                      {meaning && (
                        <div className="text-xs font-extrabold text-emerald-700 mt-0.5">
                          {meaning.emoji} {meaning.ku}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ==================== صفحه ۸: جدول ترکیبات سیاه + قرمز مثل «با» ==================== */
interface Page8Props {
  activeReds: number[];
  activeBlacks: number[];
  runSyncedPointerCombo: (args: SyncedPointerArgs) => Promise<void>;
  clearHighlights: () => void;
  movePointerTo: (el: HTMLElement | null) => void;
}

export function Page8BlackRedTable({
  activeReds,
  activeBlacks,
  runSyncedPointerCombo,
  clearHighlights,
  movePointerTo,
}: Page8Props) {
  const [pickedBlack, setPickedBlack] = useState<number | null>(null);
  const [active, setActive] = useState<{ bIdx: number; rIdx: number }>({
    bIdx: activeBlacks[0] ?? 0,
    rIdx: activeReds[0] ?? 0,
  });
  const [pulseCount, setPulseCount] = useState(0);

  const safeB = activeBlacks.includes(active.bIdx) ? active.bIdx : activeBlacks[0] ?? 0;
  const safeR = activeReds.includes(active.rIdx) ? active.rIdx : activeReds[0] ?? 0;

  const triggerCombo = (bId: number, rId: number) => {
    setActive({ bIdx: bId, rIdx: rId });
    setPulseCount((c) => c + 1);
    const b = BLACK_CONSONANTS[bId];
    const r = RED_VOWELS[rId];
    const { rowCells, colCells } = collectRowAndColCells('p8', bId, rId, activeBlacks, activeReds);
    void runSyncedPointerCombo({
      h1El: document.getElementById(`p8-b-${bId}`),
      h2El: document.getElementById(`p8-r-${rId}`),
      cellEl: document.getElementById(`p8-c-${bId}-${rId}`),
      rowCells,
      colCells,
      key1: `cons_${b.code}`,
      key2: `vow_${r.code}`,
      comboKey: getComboKey(bId, rId, 'cv'),
    });
  };

  const handleBlackClick = (bId: number) => {
    setPickedBlack(bId);
    clearHighlights();
    const el = document.getElementById(`p8-b-${bId}`);
    el?.classList.add('ptr-header-active');
    activeReds.forEach((r) => {
      document.getElementById(`p8-c-${bId}-${r}`)?.classList.add('ptr-row-beam');
    });
    movePointerTo(el);
  };

  const handleRedClick = (rId: number) => {
    const bId =
      pickedBlack !== null && activeBlacks.includes(pickedBlack) ? pickedBlack : activeBlacks[0];
    setPickedBlack(null);
    triggerCombo(bId, rId);
  };

  return (
    <section className="book-page-enter space-y-3.5">
      <div
        key={pulseCount}
        className="notebook-paper rounded-3xl p-3.5 border-2 border-blue-200 shadow-sm flex flex-wrap items-center justify-between gap-3 anim-merge"
      >
        <div className="flex items-center gap-2 text-2xl sm:text-3xl font-black">
          <span className="text-slate-900 bg-stone-100 px-3 py-1 rounded-xl">
            {BLACK_CONSONANTS[safeB].nonFinal}
          </span>
          <span className="text-slate-400 text-lg">+</span>
          <span className="text-red-600 bg-rose-50 px-3 py-1 rounded-xl">
            {RED_VOWELS[safeR].nonInit}
          </span>
          <span className="text-slate-400 text-lg">=</span>
          <span className="text-blue-700 bg-blue-50 px-4 py-1.5 pb-2 rounded-2xl border-2 border-blue-300 baseline-text">
            {makeCombo(safeB, safeR, 'cv')}
          </span>
        </div>
        <button
          type="button"
          onClick={() => triggerCombo(safeB, safeR)}
          className="btn-3d bg-blue-600 hover:bg-blue-700 border-blue-800 text-white px-4 py-1.5 rounded-2xl font-extrabold text-xs sm:text-sm"
        >
          🔊 پخش دوباره
        </button>
      </div>

      <p className="text-center text-xs font-bold text-slate-500">
        <span className="lang-fa">
          روی هر ترکیب بزن، یا اول نشانه سیاه (راست) و بعد قرمز (بالا) را بزن!
        </span>
        <span className="lang-ku block text-emerald-700">
          دەست بنێ بە هەر لێکدانێکدا، یان سەرەتا ڕەش و پاشان سوور هەڵبژێرە!
        </span>
      </p>

      <div className="table-scroll">
        <table className="syllable-table" id="p8Table">
          <thead>
            <tr>
              <th className="corner-cell text-xs">سیاه + قرمز</th>
              {activeReds.map((rId) => (
                <th
                  key={rId}
                  id={`p8-r-${rId}`}
                  onClick={() => handleRedClick(rId)}
                  className="text-base"
                >
                  {RED_VOWELS[rId].nonInit}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activeBlacks.map((bId) => (
              <tr key={bId}>
                <th
                  id={`p8-b-${bId}`}
                  onClick={() => handleBlackClick(bId)}
                  className="black-cell text-lg"
                >
                  {BLACK_CONSONANTS[bId].nonFinal}
                </th>
                {activeReds.map((rId) => (
                  <td
                    key={rId}
                    id={`p8-c-${bId}-${rId}`}
                    onClick={() => triggerCombo(bId, rId)}
                    className="syllable-cell"
                  >
                    <span className="baseline-text">{makeCombo(bId, rId, 'cv')}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ==================== صفحه ۹: جدول ترکیبات قرمز + سیاه مثل «آب» ==================== */
export function Page9RedBlackTable({
  activeReds,
  activeBlacks,
  runSyncedPointerCombo,
  clearHighlights,
  movePointerTo,
}: Page8Props) {
  const [pickedRed, setPickedRed] = useState<number | null>(null);
  const [active, setActive] = useState<{ bIdx: number; rIdx: number }>({
    bIdx: activeBlacks[0] ?? 0,
    rIdx: activeReds[0] ?? 0,
  });
  const [pulseCount, setPulseCount] = useState(0);

  const safeB = activeBlacks.includes(active.bIdx) ? active.bIdx : activeBlacks[0] ?? 0;
  const safeR = activeReds.includes(active.rIdx) ? active.rIdx : activeReds[0] ?? 0;
  const activeCombo = makeCombo(safeB, safeR, 'vc');
  const activeMeaning = MEANINGFUL_VC[activeCombo];

  const triggerCombo = (bId: number, rId: number) => {
    setActive({ bIdx: bId, rIdx: rId });
    setPulseCount((c) => c + 1);
    const b = BLACK_CONSONANTS[bId];
    const r = RED_VOWELS[rId];
    const { rowCells, colCells } = collectRowAndColCells('p9', bId, rId, activeBlacks, activeReds);
    void runSyncedPointerCombo({
      h1El: document.getElementById(`p9-r-${rId}`),
      h2El: document.getElementById(`p9-b-${bId}`),
      cellEl: document.getElementById(`p9-c-${bId}-${rId}`),
      rowCells: colCells,
      colCells: rowCells,
      key1: `vow_${r.code}`,
      key2: `cons_${b.code}`,
      comboKey: getComboKey(bId, rId, 'vc'),
    });
  };

  const handleRedClick = (rId: number) => {
    setPickedRed(rId);
    clearHighlights();
    const el = document.getElementById(`p9-r-${rId}`);
    el?.classList.add('ptr-header-active');
    activeBlacks.forEach((b) => {
      document.getElementById(`p9-c-${b}-${rId}`)?.classList.add('ptr-col-beam');
    });
    movePointerTo(el);
  };

  const handleBlackClick = (bId: number) => {
    const rId = pickedRed !== null && activeReds.includes(pickedRed) ? pickedRed : activeReds[0];
    setPickedRed(null);
    triggerCombo(bId, rId);
  };

  return (
    <section className="book-page-enter space-y-3.5">
      <div
        key={pulseCount}
        className="notebook-paper rounded-3xl p-3.5 border-2 border-teal-200 shadow-sm flex flex-wrap items-center justify-between gap-3 anim-merge"
      >
        <div className="flex items-center gap-2 text-2xl sm:text-3xl font-black flex-wrap">
          <span className="text-red-600 bg-rose-50 px-3 py-1 rounded-xl">
            {RED_VOWELS[safeR].initial}
          </span>
          <span className="text-slate-400 text-lg">+</span>
          <span className="text-slate-900 bg-stone-100 px-3 py-1 rounded-xl">
            {BLACK_CONSONANTS[safeB].final}
          </span>
          <span className="text-slate-400 text-lg">=</span>
          <span className="text-blue-700 bg-blue-50 px-4 py-1.5 pb-2 rounded-2xl border-2 border-blue-300 baseline-text">
            {activeCombo}
          </span>
          {activeMeaning && (
            <span className="text-sm font-black bg-emerald-100 text-emerald-800 px-3 py-1 rounded-xl">
              {activeMeaning.emoji} {activeMeaning.ku}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => triggerCombo(safeB, safeR)}
          className="btn-3d bg-teal-600 hover:bg-teal-700 border-teal-800 text-white px-4 py-1.5 rounded-2xl font-extrabold text-xs sm:text-sm"
        >
          🔊 پخش دوباره
        </button>
      </div>

      <p className="text-center text-xs font-bold text-slate-500">
        <span className="lang-fa">
          روی هر خانه بزن، یا اول قرمز (بالا) و بعد سیاه (راست) را بزن!
        </span>
        <span className="lang-ku block text-emerald-700">
          دەست بنێ بە هەر خانەیەکدا، یان سەرەتا سوور و پاشان ڕەش هەڵبژێرە!
        </span>
      </p>

      <div className="table-scroll">
        <table className="syllable-table" id="p9Table">
          <thead>
            <tr>
              <th className="corner-cell text-xs">قرمز + سیاه</th>
              {activeReds.map((rId) => (
                <th
                  key={rId}
                  id={`p9-r-${rId}`}
                  onClick={() => handleRedClick(rId)}
                  className="text-base"
                >
                  {RED_VOWELS[rId].initial}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activeBlacks.map((bId) => (
              <tr key={bId}>
                <th
                  id={`p9-b-${bId}`}
                  onClick={() => handleBlackClick(bId)}
                  className="black-cell text-lg"
                >
                  {BLACK_CONSONANTS[bId].final}
                </th>
                {activeReds.map((rId) => {
                  const txt = makeCombo(bId, rId, 'vc');
                  const meaning = MEANINGFUL_VC[txt];
                  return (
                    <td
                      key={rId}
                      id={`p9-c-${bId}-${rId}`}
                      onClick={() => triggerCombo(bId, rId)}
                      className="syllable-cell"
                    >
                      <span className="baseline-text">{txt}</span>
                      {meaning && (
                        <div className="text-xs font-extrabold text-emerald-700">
                          {meaning.emoji} {meaning.ku}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ==================== صفحه ۱۰: بازی پیدا کن! (+ چالش فقط با صدا) ==================== */
interface Page10Props {
  activeReds: number[];
  activeBlacks: number[];
  speakingKey: string | null;
  playSimpleAudio: (key: string, opts?: { silentIfMissing?: boolean }) => void;
  movePointerTo: (el: HTMLElement | null) => void;
  onCorrect: (msg: string) => void;
  onWrong: () => void;
  onResult: (payload: QuizAnswerPayload) => void;
  onNextPage: () => void;
  onOpenResults: () => void;
}

interface FindPair {
  bId: number;
  rId: number;
  txt: string;
}

export function Page10FindGame({
  activeReds,
  activeBlacks,
  speakingKey,
  playSimpleAudio,
  movePointerTo,
  onCorrect,
  onWrong,
  onResult,
  onNextPage,
  onOpenResults,
}: Page10Props) {
  const [mode, setMode] = useState<FindMode>('rand');
  const [audioOnly, setAudioOnly] = useState<boolean>(false);
  const [peeking, setPeeking] = useState<boolean>(false);
  const [correctCell, setCorrectCell] = useState<string | null>(null);
  const [wrongCell, setWrongCell] = useState<string | null>(null);
  const [roundSeed, setRoundSeed] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [roundDone, setRoundDone] = useState(false);
  const [roundScore, setRoundScore] = useState({ correct: 0, wrong: 0 });
  const timerRef = useRef<number | null>(null);

  const pairs = useMemo<FindPair[]>(() => {
    const list: FindPair[] = [];
    activeBlacks.forEach((bId) => {
      activeReds.forEach((rId) => {
        list.push({ bId, rId, txt: makeCombo(bId, rId, 'cv') });
      });
    });
    return list;
  }, [activeBlacks, activeReds]);

  // Each round is a finite, non-repeating set of questions.
  const roundPairs = useMemo<FindPair[]>(() => {
    const ordered = mode === 'seq' ? [...pairs] : shuffle(pairs);
    return ordered.slice(0, Math.min(QUIZ_ROUND_SIZE, ordered.length));
  }, [pairs, mode, roundSeed]);

  const target = roundPairs[roundIdx] ?? null;
  const targetAudioKey = target ? getComboKey(target.bId, target.rId, 'cv') : '';

  useEffect(() => {
    setRoundIdx(0);
    setRoundDone(false);
    setAttempts(0);
    setRevealed(false);
    setCorrectCell(null);
    setWrongCell(null);
    setRoundScore({ correct: 0, wrong: 0 });
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [pairs, mode]);

  useEffect(() => {
    setAttempts(0);
    setRevealed(false);
    setCorrectCell(null);
    setWrongCell(null);
    setPeeking(false);
    if (target) {
      playSimpleAudio(getComboKey(target.bId, target.rId, 'cv'), { silentIfMissing: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.bId, target?.rId, playSimpleAudio]);

  const settleQuestion = useCallback(
    (correct: boolean, wrongCount: number) => {
      if (!target) return;
      const key = `${target.bId}-${target.rId}`;
      setRevealed(true);
      setCorrectCell(key);
      setRoundScore((prev) => ({
        correct: prev.correct + (correct ? 1 : 0),
        wrong: prev.wrong + (correct ? 0 : 1),
      }));
      onResult({
        page: 10,
        questionKey: key,
        label: `ترکیب «${target.txt}»`,
        correct,
        wrongCount,
        stars: 1,
      });
      if (correct) onCorrect(`آفرین! «${target.txt}» را پیدا کردی!`);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        if (roundIdx + 1 >= roundPairs.length) {
          setRoundDone(true);
        } else {
          setRoundIdx((i) => i + 1);
        }
      }, correct ? 1000 : 1600);
    },
    [onCorrect, onResult, roundIdx, roundPairs.length, target]
  );

  const goToNextQuestion = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setAttempts(0);
    setRevealed(false);
    setCorrectCell(null);
    setWrongCell(null);
    if (roundIdx + 1 >= roundPairs.length) {
      setRoundDone(true);
    } else {
      setRoundIdx((i) => i + 1);
    }
  };

  const startNewRound = () => {
    setRoundSeed((s) => s + 1);
    setRoundIdx(0);
    setRoundDone(false);
    setAttempts(0);
    setRevealed(false);
    setCorrectCell(null);
    setWrongCell(null);
    setRoundScore({ correct: 0, wrong: 0 });
  };

  const handleCellTap = (bId: number, rId: number, el: HTMLTableCellElement) => {
    if (!target || revealed || roundDone) return;
    const key = `${bId}-${rId}`;
    if (bId === target.bId && rId === target.rId) {
      setPeeking(true);
      movePointerTo(el);
      settleQuestion(true, attempts);
    } else {
      setWrongCell(key);
      onWrong();
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      if (nextAttempts >= MAX_ATTEMPTS) {
        settleQuestion(false, nextAttempts);
      } else {
        window.setTimeout(() => setWrongCell((prev) => (prev === key ? null : prev)), 450);
      }
    }
  };

  if (roundDone) {
    return (
      <section className="book-page-enter space-y-4">
        <div className="notebook-paper rounded-3xl p-5 border-2 border-purple-300 shadow-sm text-center space-y-3">
          <div className="text-4xl">🎉</div>
          <h3 className="text-lg font-black text-slate-800">دور بازی تمام شد!</h3>
          <div className="flex items-center justify-center gap-2 text-xs font-black">
            <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full px-3 py-1">
              ✅ درست: {toPersianDigits(roundScore.correct)}
            </span>
            <span className="bg-rose-100 text-rose-700 border border-rose-200 rounded-full px-3 py-1">
              ❌ اشتباه: {toPersianDigits(roundScore.wrong)}
            </span>
          </div>
          <p className="text-xs font-bold text-slate-500">
            سؤال‌های این دور تکرار نشدند. حالا می‌توانی دور تازه‌ای شروع کنی یا به صفحهٔ بعد بروی.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={startNewRound}
              className="btn-3d px-4 py-2 rounded-2xl bg-purple-600 text-white border-purple-800 text-xs font-black"
            >
              🔁 دور جدید
            </button>
            <button
              type="button"
              onClick={onNextPage}
              className="btn-3d px-4 py-2 rounded-2xl bg-blue-600 text-white border-blue-800 text-xs font-black"
            >
              صفحهٔ بعد ⬅️
            </button>
            <button
              type="button"
              onClick={onOpenResults}
              className="px-4 py-2 rounded-2xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black"
            >
              📊 دیدن نتیجه‌ها
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="book-page-enter space-y-4">
      <div className="notebook-paper rounded-3xl p-4 border-2 border-purple-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex bg-slate-100 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setMode('seq')}
              className={
                mode === 'seq'
                  ? 'px-3 py-1.5 rounded-xl text-xs font-black bg-purple-600 text-white'
                  : 'px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600'
              }
            >
              ترتیبی
            </button>
            <button
              type="button"
              onClick={() => setMode('rand')}
              className={
                mode === 'rand'
                  ? 'px-3 py-1.5 rounded-xl text-xs font-black bg-purple-600 text-white'
                  : 'px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600'
              }
            >
              تصادفی 🎲
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAudioOnly((v) => !v);
                setPeeking(false);
              }}
              aria-pressed={audioOnly}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border whitespace-nowrap ${
                audioOnly
                  ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                  : 'bg-amber-50 text-amber-900 border-amber-200'
              }`}
            >
              🎧 فقط با صدا
            </button>
            <button
              type="button"
              onClick={goToNextQuestion}
              className="text-xs font-extrabold text-purple-700 bg-purple-50 px-3 py-1.5 rounded-xl border border-purple-200 whitespace-nowrap"
            >
              سوال بعدی ⬅️
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-black">
          <span className="bg-white/80 border border-purple-200 text-purple-800 rounded-full px-3 py-1">
            سؤال {toPersianDigits(Math.min(roundIdx + 1, roundPairs.length))} از{' '}
            {toPersianDigits(roundPairs.length)}
          </span>
          <span className="bg-white/80 border border-amber-200 text-amber-900 rounded-full px-3 py-1">
            فرصت باقی‌مانده: {toPersianDigits(Math.max(0, MAX_ATTEMPTS - attempts))}
          </span>
          {revealed && (
            <span className="bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-full px-3 py-1">
              پاسخ درست: {target?.txt ?? '—'}
            </span>
          )}
        </div>

        <div className="bg-purple-50 rounded-2xl p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => target && playSimpleAudio(targetAudioKey)}
              className={`btn-3d w-14 h-14 rounded-2xl bg-purple-600 hover:bg-purple-700 border-purple-800 text-white text-2xl flex items-center justify-center shrink-0 ${
                speakingKey === targetAudioKey ? 'speaking-wave' : ''
              }`}
              aria-label="پخش صدا"
            >
              🔊
            </button>
            <div>
              <p className="lang-fa text-xs font-extrabold text-purple-800">
                {audioOnly
                  ? 'گوش بده و ترکیب درست را در جدول پیدا کن:'
                  : 'این ترکیب را در جدول پیدا کن:'}
              </p>
              <p className="lang-ku text-xs font-bold text-emerald-800">
                {audioOnly
                  ? 'گوێ بگرە و لە خشتەکەدا بیدۆزەرەوە:'
                  : 'ئەمە لە خشتەکەدا بدۆزەرەوە:'}
              </p>
              {audioOnly && !peeking ? (
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center justify-center w-12 h-10 rounded-xl bg-white border-2 border-dashed border-purple-400 text-2xl font-black text-purple-600">
                    ؟
                  </span>
                  <button
                    type="button"
                    onClick={() => setPeeking(true)}
                    className="text-xs font-extrabold text-purple-700 underline"
                  >
                    👁️ راهنما
                  </button>
                </div>
              ) : (
                <div className="text-3xl font-black text-blue-700 mt-0.5 baseline-text">
                  {target?.txt ?? 'با'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="table-scroll">
        <table className="syllable-table" id="p10Table">
          <thead>
            <tr>
              <th className="corner-cell text-xs">پیدا کن</th>
              {activeReds.map((rId) => (
                <th key={rId} className="text-base">
                  {RED_VOWELS[rId].nonInit}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activeBlacks.map((bId) => (
              <tr key={bId}>
                <th className="black-cell text-lg">{BLACK_CONSONANTS[bId].nonFinal}</th>
                {activeReds.map((rId) => {
                  const key = `${bId}-${rId}`;
                  const txt = makeCombo(bId, rId, 'cv');
                  return (
                    <td
                      key={rId}
                      id={`p10-c-${bId}-${rId}`}
                      onClick={(e) => handleCellTap(bId, rId, e.currentTarget)}
                      className={`syllable-cell ${correctCell === key ? 'cell-correct' : ''} ${
                        wrongCell === key ? 'cell-wrong' : ''
                      }`}
                    >
                      <span className="baseline-text">{txt}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ==================== صفحه ۱۱ (جدید): با پوینتر بساز! (وصل کردن نشانه‌ها با پوینتر) ==================== */
interface Page11PointerConnectProps {
  activeReds: number[];
  activeBlacks: number[];
  speakingKey: string | null;
  playSimpleAudio: (key: string, opts?: { silentIfMissing?: boolean }) => void;
  movePointerTo: (el: HTMLElement | null) => void;
  movePointerToPoint: (x: number, y: number, tapping?: boolean) => void;
  runSyncedPointerCombo: (args: SyncedPointerArgs) => Promise<void>;
  onCorrect: (msg: string) => void;
  onWrong: () => void;
  onResult: (payload: QuizAnswerPayload) => void;
  onNextPage: () => void;
  onOpenResults: () => void;
}

interface ConnectChallenge {
  bId: number;
  rId: number;
  dir: ComboDirection;
  txt: string;
  firstLabel: string;
  secondLabel: string;
}

export function Page11PointerConnect({
  activeReds,
  activeBlacks,
  speakingKey,
  playSimpleAudio,
  movePointerTo,
  movePointerToPoint,
  runSyncedPointerCombo,
  onCorrect,
  onWrong,
  onResult,
  onNextPage,
  onOpenResults,
}: Page11PointerConnectProps) {
  const [challengeDirFilter, setChallengeDirFilter] = useState<'both' | 'cv'>('both');
  const [challengeIdx, setChallengeIdx] = useState<number>(0);
  const [roundSeed, setRoundSeed] = useState<number>(0);
  const [attempts, setAttempts] = useState<number>(0);
  const [roundDone, setRoundDone] = useState<boolean>(false);
  const [roundScore, setRoundScore] = useState({ correct: 0, wrong: 0 });
  const [pickedFirst, setPickedFirst] = useState<{ kind: 'black' | 'red'; id: number } | null>(
    null
  );
  const [revealedCell, setRevealedCell] = useState<string | null>(null);
  const [coachMsg, setCoachMsg] = useState<{ fa: string; ku: string } | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [dragLine, setDragLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const draggingRef = useRef<{ kind: 'black' | 'red'; id: number; moved: boolean } | null>(null);
  const nextTimerRef = useRef<number | null>(null);

  const challenges = useMemo<ConnectChallenge[]>(() => {
    const list: ConnectChallenge[] = [];
    // Prioritize core combinations: cv pairs first, plus meaningful vc pairs like آب / آن / این
    activeBlacks.forEach((bId) => {
      activeReds.forEach((rId) => {
        const b = BLACK_CONSONANTS[bId];
        const r = RED_VOWELS[rId];
        list.push({
          bId,
          rId,
          dir: 'cv',
          txt: makeCombo(bId, rId, 'cv'),
          firstLabel: b.nonFinal,
          secondLabel: r.nonInit,
        });
        if (challengeDirFilter === 'both') {
          const vcTxt = makeCombo(bId, rId, 'vc');
          if (MEANINGFUL_VC[vcTxt] || (bId === 0 && rId === 0)) {
            list.push({
              bId,
              rId,
              dir: 'vc',
              txt: vcTxt,
              firstLabel: r.initial,
              secondLabel: b.final,
            });
          }
        }
      });
    });
    return list.length
      ? list
      : [
          {
            bId: 0,
            rId: 0,
            dir: 'cv',
            txt: 'با',
            firstLabel: 'بـ',
            secondLabel: 'ا',
          },
        ];
  }, [activeBlacks, activeReds, challengeDirFilter]);

  const roundChallenges = useMemo<ConnectChallenge[]>(
    () => shuffle(challenges).slice(0, Math.min(QUIZ_ROUND_SIZE, challenges.length)),
    [challenges, roundSeed]
  );

  const current = roundChallenges[challengeIdx] ?? challenges[0];
  const expectedFirstKind: 'black' | 'red' = current.dir === 'cv' ? 'black' : 'red';
  const expectedFirstId = current.dir === 'cv' ? current.bId : current.rId;
  const expectedSecondId = current.dir === 'cv' ? current.rId : current.bId;
  const currentAudioKey = getComboKey(current.bId, current.rId, current.dir);

  useEffect(() => {
    setChallengeIdx(0);
    setRoundDone(false);
    setAttempts(0);
    setRoundScore({ correct: 0, wrong: 0 });
    setPickedFirst(null);
    setRevealedCell(null);
    setCoachMsg(null);
    setShowHint(false);
    return () => {
      if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    };
  }, [challenges]);

  useEffect(() => {
    setPickedFirst(null);
    setRevealedCell(null);
    setCoachMsg(null);
    setShowHint(false);
    setAttempts(0);
  }, [challengeIdx, roundChallenges]);

  const advanceChallenge = useCallback(() => {
    if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    setPickedFirst(null);
    setRevealedCell(null);
    setCoachMsg(null);
    setShowHint(false);
    setAttempts(0);
    if (challengeIdx + 1 >= roundChallenges.length) {
      setRoundDone(true);
    } else {
      setChallengeIdx((i) => i + 1);
    }
  }, [challengeIdx, roundChallenges.length]);

  const settleChallenge = useCallback(
    (correct: boolean, wrongCount: number) => {
      if (!current) return;
      const key = `${current.bId}-${current.rId}-${current.dir}`;
      setRevealedCell(`${current.bId}-${current.rId}`);
      setRoundScore((prev) => ({
        correct: prev.correct + (correct ? 1 : 0),
        wrong: prev.wrong + (correct ? 0 : 1),
      }));
      onResult({
        page: 11,
        questionKey: key,
        label: `ساخت «${current.txt}»`,
        correct,
        wrongCount,
        stars: 2,
      });
      if (correct) {
        onCorrect(`آفرین! با پوینتر «${current.txt}» را ساختی!`);
      } else {
        setCoachMsg({
          fa: `پاسخ درست: «${current.firstLabel}» + «${current.secondLabel}» = «${current.txt}». حالا سؤال بعدی!`,
          ku: `وەڵامی دروست: «${current.firstLabel}» + «${current.secondLabel}» = «${current.txt}». ئێستا پرسیاری داهاتوو!`,
        });
      }
      if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = window.setTimeout(() => advanceChallenge(), correct ? 1100 : 1900);
    },
    [advanceChallenge, current, onCorrect, onResult]
  );

  // After three wrong tries, reveal the answer and move on instead of looping forever.
  useEffect(() => {
    if (attempts >= MAX_ATTEMPTS && !revealedCell) {
      settleChallenge(false, attempts);
    }
  }, [attempts, revealedCell, settleChallenge]);

  const registerWrong = useCallback(() => {
    onWrong();
    setAttempts((n) => n + 1);
  }, [onWrong]);

  const startNewRound = () => {
    setRoundSeed((s) => s + 1);
    setChallengeIdx(0);
    setRoundDone(false);
    setAttempts(0);
    setRoundScore({ correct: 0, wrong: 0 });
    setPickedFirst(null);
    setRevealedCell(null);
    setCoachMsg(null);
    setShowHint(false);
  };

  const completeConnection = useCallback(
    async (bId: number, rId: number) => {
      const b = BLACK_CONSONANTS[bId];
      const r = RED_VOWELS[rId];
      const h1El =
        current.dir === 'cv'
          ? document.getElementById(`p11c-b-${bId}`)
          : document.getElementById(`p11c-r-${rId}`);
      const h2El =
        current.dir === 'cv'
          ? document.getElementById(`p11c-r-${rId}`)
          : document.getElementById(`p11c-b-${bId}`);
      const cellEl = document.getElementById(`p11c-c-${bId}-${rId}`);
      const { rowCells, colCells } = collectRowAndColCells(
        'p11c',
        bId,
        rId,
        activeBlacks,
        activeReds
      );

      setRevealedCell(`${bId}-${rId}`);
      setCoachMsg({
        fa: `آفرین! ${current.firstLabel} + ${current.secondLabel} = ${current.txt} ⭐`,
        ku: `ئافەرین! ${current.firstLabel} + ${current.secondLabel} = ${current.txt} ⭐`,
      });

      await runSyncedPointerCombo({
        h1El,
        h2El,
        cellEl,
        rowCells: current.dir === 'cv' ? rowCells : colCells,
        colCells: current.dir === 'cv' ? colCells : rowCells,
        key1: current.dir === 'cv' ? `cons_${b.code}` : `vow_${r.code}`,
        key2: current.dir === 'cv' ? `vow_${r.code}` : `cons_${b.code}`,
        comboKey: currentAudioKey,
      });

      settleChallenge(true, attempts);
    },
    [
      activeBlacks,
      activeReds,
      attempts,
      current,
      currentAudioKey,
      runSyncedPointerCombo,
      settleChallenge,
    ]
  );

  const handleHeaderAction = useCallback(
    (kind: 'black' | 'red', id: number, el: HTMLElement | null) => {
      if (revealedCell) return;

      // Step 1: Choosing the starting letter
      if (!pickedFirst) {
        if (kind !== expectedFirstKind) {
          registerWrong();
          setCoachMsg(
            expectedFirstKind === 'black'
              ? {
                  fa: `برای ساختن «${current.txt}»، اول باید نشانه سیاه (ستون راست) را با پوینتر بزنی!`,
                  ku: `بۆ دروستکردنی «${current.txt}»، سەرەتا پیتی ڕەش (ستوونی ڕاست) هەڵبژێرە!`,
                }
              : {
                  fa: `برای ساختن «${current.txt}»، اول باید نشانه قرمز (ردیف بالا) را با پوینتر بزنی!`,
                  ku: `بۆ دروستکردنی «${current.txt}»، سەرەتا پیتی سوور (ڕیزی سەرەوە) هەڵبژێرە!`,
                }
          );
          return;
        }
        if (id !== expectedFirstId) {
          registerWrong();
          setCoachMsg({
            fa: `دقت کن! برای «${current.txt}» این نشانه نیست؛ دوباره تلاش کن!`,
            ku: `سەرنج بدە! بۆ «${current.txt}» ئەم پیتە نییە؛ دووبارە هەوڵ بدەوە!`,
          });
          return;
        }

        setPickedFirst({ kind, id });
        setCoachMsg({
          fa: `عالی! حالا با پوینتر وصلش کن به نشانه دوم (${
            expectedFirstKind === 'black' ? 'قرمز بالا' : 'سیاه راست'
          })!`,
          ku: `زۆر باشە! ئێستا بە نیشاندەرەکە بیبەستە بە پیتی دووەمەوە!`,
        });
        movePointerTo(el);
        return;
      }

      // If tapping the same side again, switch or keep selection
      if (kind === pickedFirst.kind) {
        if (id === expectedFirstId) {
          movePointerTo(el);
          return;
        }
        setPickedFirst(null);
        registerWrong();
        return;
      }

      // Step 2: Connecting to the second letter!
      if (id === expectedSecondId) {
        const bId = current.dir === 'cv' ? pickedFirst.id : id;
        const rId = current.dir === 'cv' ? id : pickedFirst.id;
        void completeConnection(bId, rId);
      } else {
        registerWrong();
        setCoachMsg({
          fa: `نزدیک بود! نشانه دوم برای «${current.txt}» یکی دیگر است؛ دوباره امتحان کن!`,
          ku: `نزیک بوو! پیتی دووەم بۆ «${current.txt}» یەکێکی ترە؛ دووبارە هەوڵ بدەوە!`,
        });
      }
    },
    [
      completeConnection,
      current,
      expectedFirstId,
      expectedFirstKind,
      expectedSecondId,
      movePointerTo,
      pickedFirst,
      registerWrong,
      revealedCell,
    ]
  );

  // Drag-with-pointer support: press on Header 1 and drag the real metal pointer to Header 2!
  const handleHeaderPointerDown = (
    e: React.PointerEvent<HTMLTableCellElement>,
    kind: 'black' | 'red',
    id: number
  ) => {
    if (revealedCell) return;
    const startEl = e.currentTarget;
    const rect = startEl.getBoundingClientRect();
    const startX = rect.left + rect.width / 2;
    const startY = rect.top + rect.height / 2;
    draggingRef.current = { kind, id, moved: false };

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (dist > 14) {
        draggingRef.current.moved = true;
        // Auto-select start header if valid
        if (!pickedFirst && kind === expectedFirstKind && id === expectedFirstId) {
          setPickedFirst({ kind, id });
        }
        setDragLine({ x1: startX, y1: startY, x2: ev.clientX, y2: ev.clientY });
        movePointerToPoint(ev.clientX, ev.clientY, true);
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      const dragInfo = draggingRef.current;
      draggingRef.current = null;
      setDragLine(null);

      if (!dragInfo) return;

      if (!dragInfo.moved) {
        // Regular click/tap
        handleHeaderAction(kind, id, startEl);
        return;
      }

      // Check which header the child dropped the pointer onto!
      const dropTarget = document.elementFromPoint(ev.clientX, ev.clientY);
      const headerEl = dropTarget?.closest('[data-connect-kind]') as HTMLElement | null;
      if (headerEl?.dataset.connectKind && headerEl?.dataset.connectId !== undefined) {
        const dropKind = headerEl.dataset.connectKind as 'black' | 'red';
        const dropId = parseInt(headerEl.dataset.connectId, 10);
        if (
          dragInfo.kind === expectedFirstKind &&
          dragInfo.id === expectedFirstId &&
          dropKind !== dragInfo.kind &&
          dropId === expectedSecondId
        ) {
          void completeConnection(current.bId, current.rId);
          return;
        }
        registerWrong();
        setCoachMsg({
          fa: `دوباره امتحان کن! برای «${current.txt}»، پوینتر را از «${current.firstLabel}» بکش به «${current.secondLabel}»!`,
          ku: `دووبارە هەوڵ بدەوە! بۆ «${current.txt}»، نیشاندەرەکە لە «${current.firstLabel}» ڕابکێشە بۆ «${current.secondLabel}»!`,
        });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const meaning = current.dir === 'vc' ? MEANINGFUL_VC[current.txt] : undefined;

  if (roundDone) {
    return (
      <section className="book-page-enter space-y-4">
        <div className="notebook-paper rounded-3xl p-5 border-2 border-amber-300 shadow-sm text-center space-y-3">
          <div className="text-4xl">🎉</div>
          <h3 className="text-lg font-black text-slate-800">دور ساخت‌وساز تمام شد!</h3>
          <div className="flex items-center justify-center gap-2 text-xs font-black">
            <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full px-3 py-1">
              ✅ درست: {toPersianDigits(roundScore.correct)}
            </span>
            <span className="bg-rose-100 text-rose-700 border border-rose-200 rounded-full px-3 py-1">
              ❌ اشتباه: {toPersianDigits(roundScore.wrong)}
            </span>
          </div>
          <p className="text-xs font-bold text-slate-500">
            سؤال‌های این دور بدون تکرار بودند. می‌توانی دور تازه‌ای شروع کنی یا به صفحهٔ بعد بروی.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={startNewRound}
              className="btn-3d px-4 py-2 rounded-2xl bg-amber-500 text-white border-orange-700 text-xs font-black"
            >
              🔁 دور جدید
            </button>
            <button
              type="button"
              onClick={onNextPage}
              className="btn-3d px-4 py-2 rounded-2xl bg-blue-600 text-white border-blue-800 text-xs font-black"
            >
              صفحهٔ بعد ⬅️
            </button>
            <button
              type="button"
              onClick={onOpenResults}
              className="px-4 py-2 rounded-2xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-black"
            >
              📊 دیدن نتیجه‌ها
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="book-page-enter space-y-4">
      {/* خط اتصال طلایی زنده هنگام کشیدن پوینتر */}
      {dragLine && (
        <svg
          className="fixed inset-0 z-[9990] pointer-events-none w-full h-full"
          aria-hidden="true"
        >
          <line
            x1={dragLine.x1}
            y1={dragLine.y1}
            x2={dragLine.x2}
            y2={dragLine.y2}
            stroke="#f59e0b"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray="10 6"
          />
          <circle cx={dragLine.x1} cy={dragLine.y1} r="8" fill="#f59e0b" />
          <circle cx={dragLine.x2} cy={dragLine.y2} r="8" fill="#2563eb" />
        </svg>
      )}

      {/* کارت پرسش: چطور «با» را بسازیم؟ */}
      <div className="notebook-paper rounded-3xl p-4 border-2 border-amber-300 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex bg-amber-50 border border-amber-200 p-1 rounded-2xl text-xs font-black">
            <button
              type="button"
              onClick={() => setChallengeDirFilter('both')}
              className={`px-3 py-1 rounded-xl ${
                challengeDirFilter === 'both' ? 'bg-amber-500 text-white' : 'text-slate-600'
              }`}
            >
              هر دو جهت (با و آب)
            </button>
            <button
              type="button"
              onClick={() => setChallengeDirFilter('cv')}
              className={`px-3 py-1 rounded-xl ${
                challengeDirFilter === 'cv' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              فقط سیاه + قرمز
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-950 border border-amber-300 text-xs font-extrabold"
            >
              💡 راهنما
            </button>
            <button
              type="button"
              onClick={advanceChallenge}
              className="px-3 py-1.5 rounded-xl bg-sky-100 text-sky-900 border border-sky-200 text-xs font-extrabold"
            >
              سوال بعدی ⬅️
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-black">
          <span className="bg-white/80 border border-amber-200 text-amber-900 rounded-full px-3 py-1">
            سؤال {toPersianDigits(Math.min(challengeIdx + 1, roundChallenges.length))} از{' '}
            {toPersianDigits(roundChallenges.length)}
            <span className="lang-ku mr-1 text-emerald-700">
              (پرسیار {toKurdishDigits(Math.min(challengeIdx + 1, roundChallenges.length))} لە{' '}
              {toKurdishDigits(roundChallenges.length)})
            </span>
          </span>
          <span className="bg-white/80 border border-rose-200 text-rose-800 rounded-full px-3 py-1">
            فرصت باقی‌مانده: {toPersianDigits(Math.max(0, MAX_ATTEMPTS - attempts))}
          </span>
          {revealedCell && (
            <span className="bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-full px-3 py-1">
              پاسخ درست: {current.txt}
            </span>
          )}
        </div>

        <div className="bg-gradient-to-l from-amber-50 to-sky-50 border-2 border-amber-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => playSimpleAudio(currentAudioKey)}
              className={`btn-3d w-14 h-14 rounded-2xl bg-amber-500 hover:bg-amber-600 border-orange-700 text-white text-2xl flex items-center justify-center shrink-0 ${
                speakingKey === currentAudioKey ? 'speaking-wave' : ''
              }`}
              aria-label="پخش صدای ترکیب هدف"
            >
              🔊
            </button>
            <div className="space-y-0.5">
              <p className="lang-fa text-sm sm:text-base font-black text-slate-800">
                چطور <span className="text-blue-700 text-xl mx-0.5">«{current.txt}»</span> را
                بسازیم؟
              </p>
              <p className="lang-ku text-xs sm:text-sm font-bold text-emerald-800">
                چۆن <span className="text-blue-700 text-base mx-0.5">«{current.txt}»</span> دروست
                بکەین؟
              </p>
              <p className="lang-fa text-[11px] font-bold text-slate-600">
                با پوینتر، دو نشانه درست را به ترتیب بزن (یا از اولی بکش به دومی)!
              </p>
              <p className="lang-ku text-[11px] font-bold text-emerald-700">
                بە نیشاندەرەکە، دوو پیتە دروستەکە بە ڕیز ببەستە پێکەوە!
              </p>
            </div>
          </div>

          {/* پیش‌نمایش معادله ساخته‌شده توسط کودک */}
          <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-2xl border-2 border-blue-200 shadow-sm text-2xl font-black mx-auto sm:mx-0">
            <span
              className={`min-w-[40px] h-11 px-2 rounded-xl flex items-center justify-center border-2 ${
                pickedFirst
                  ? expectedFirstKind === 'black'
                    ? 'bg-stone-100 border-slate-700 text-slate-900'
                    : 'bg-rose-50 border-rose-500 text-red-600'
                  : 'bg-slate-50 border-dashed border-slate-300 text-slate-400'
              }`}
            >
              {pickedFirst ? current.firstLabel : '؟'}
            </span>
            <span className="text-slate-400 text-base">+</span>
            <span
              className={`min-w-[40px] h-11 px-2 rounded-xl flex items-center justify-center border-2 ${
                revealedCell
                  ? expectedFirstKind === 'black'
                    ? 'bg-rose-50 border-rose-500 text-red-600'
                    : 'bg-stone-100 border-slate-700 text-slate-900'
                  : 'bg-slate-50 border-dashed border-slate-300 text-slate-400'
              }`}
            >
              {revealedCell ? current.secondLabel : '؟'}
            </span>
            <span className="text-slate-400 text-base">=</span>
            <span className="text-blue-700 baseline-text px-1">
              {current.txt}
              {meaning ? ` ${meaning.emoji}` : ''}
            </span>
          </div>
        </div>

        {coachMsg && (
          <div className="bg-white border border-blue-200 rounded-2xl px-3.5 py-2 text-center space-y-0.5">
            <p className="lang-fa text-xs font-extrabold text-blue-900">{coachMsg.fa}</p>
            <p className="lang-ku text-xs font-bold text-emerald-800">{coachMsg.ku}</p>
          </div>
        )}
      </div>

      {/* جدول تعاملی وصل کردن با پوینتر */}
      <div className="table-scroll">
        <table className="syllable-table" id="p11ConnectTable">
          <thead>
            <tr>
              <th className="corner-cell text-xs">
                {current.dir === 'cv' ? '۱) سیاه ← ۲) قرمز' : '۱) قرمز ← ۲) سیاه'}
              </th>
              {activeReds.map((rId) => {
                const isPicked = pickedFirst?.kind === 'red' && pickedFirst.id === rId;
                const isHintFirst =
                  showHint && !pickedFirst && expectedFirstKind === 'red' && expectedFirstId === rId;
                const isHintSecond =
                  showHint && pickedFirst && expectedFirstKind === 'black' && expectedSecondId === rId;
                return (
                  <th
                    key={rId}
                    id={`p11c-r-${rId}`}
                    data-connect-kind="red"
                    data-connect-id={rId}
                    onPointerDown={(e) => handleHeaderPointerDown(e, 'red', rId)}
                    className={`text-xl touch-none select-none ${
                      isPicked ? 'ptr-header-active' : ''
                    } ${isHintFirst || isHintSecond ? 'connect-hint-pulse' : ''}`}
                  >
                    {current.dir === 'cv' ? RED_VOWELS[rId].nonInit : RED_VOWELS[rId].initial}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {activeBlacks.map((bId) => {
              const isPicked = pickedFirst?.kind === 'black' && pickedFirst.id === bId;
              const isHintFirst =
                showHint && !pickedFirst && expectedFirstKind === 'black' && expectedFirstId === bId;
              const isHintSecond =
                showHint && pickedFirst && expectedFirstKind === 'red' && expectedSecondId === bId;
              return (
                <tr key={bId}>
                  <th
                    id={`p11c-b-${bId}`}
                    data-connect-kind="black"
                    data-connect-id={bId}
                    onPointerDown={(e) => handleHeaderPointerDown(e, 'black', bId)}
                    className={`black-cell text-xl touch-none select-none ${
                      isPicked ? 'ptr-header-active' : ''
                    } ${isHintFirst || isHintSecond ? 'connect-hint-pulse' : ''}`}
                  >
                    {current.dir === 'cv'
                      ? BLACK_CONSONANTS[bId].nonFinal
                      : BLACK_CONSONANTS[bId].final}
                  </th>
                  {activeReds.map((rId) => {
                    const cellKey = `${bId}-${rId}`;
                    const isRevealed = revealedCell === cellKey;
                    const txt = makeCombo(bId, rId, current.dir);
                    return (
                      <td
                        key={rId}
                        id={`p11c-c-${bId}-${rId}`}
                        className={`syllable-cell ${
                          isRevealed ? 'cell-correct anim-pop' : 'bg-stone-50/70'
                        }`}
                      >
                        {isRevealed ? (
                          <span className="baseline-text">{txt}</span>
                        ) : (
                          <span className="inline-flex w-11 h-10 rounded-xl border-2 border-dashed border-slate-300 items-center justify-center text-slate-300 text-lg font-black">
                            ؟
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ==================== صفحه ۱۲: میز کلمه‌سازی با کارت‌ها ==================== */
interface Page11Props {
  activeReds: number[];
  activeBlacks: number[];
  speakingKey: string | null;
  playTap: () => void;
  playSimpleAudio: (key: string, opts?: { silentIfMissing?: boolean }) => void;
  onWinWord: (word: string) => void;
  onWrong: () => void;
  onToast: (msg: string, type?: ToastType) => void;
  onResult: (payload: QuizAnswerPayload) => void;
  onNextPage: () => void;
  onOpenResults: () => void;
}

interface PoolCard {
  id: string;
  text: string;
  used: boolean;
}

export function Page11CardWorkspace({
  activeReds,
  activeBlacks,
  speakingKey,
  playTap,
  playSimpleAudio,
  onWinWord,
  onWrong,
  onToast,
  onResult,
  onNextPage,
  onOpenResults,
}: Page11Props) {
  const [mode, setMode] = useState<WorkspaceMode>('quiz');
  const [slots, setSlots] = useState<(PoolCard | null)[]>([]);
  const [pool, setPool] = useState<PoolCard[]>([]);
  const [freeCards, setFreeCards] = useState<string[]>([]);
  const [roundSeed, setRoundSeed] = useState(0);
  const [wordIdx, setWordIdx] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [roundDone, setRoundDone] = useState(false);
  const [roundScore, setRoundScore] = useState({ correct: 0, wrong: 0 });
  const [locked, setLocked] = useState(false);
  const nextTimerRef = useRef<number | null>(null);

  const filteredWords = useMemo(
    () => getFilteredWordsForSelection(activeBlacks, activeReds),
    [activeBlacks, activeReds]
  );

  // A round uses each word at most once.
  const roundWords = useMemo(
    () => shuffle(filteredWords).slice(0, Math.min(QUIZ_ROUND_SIZE, filteredWords.length)),
    [filteredWords, roundSeed]
  );
  const quizWord: WordItem | null = roundWords[wordIdx] ?? null;

  const buildPool = useCallback((word: WordItem): PoolCard[] => {
    const nextPool: PoolCard[] = word.parts.map((t, i) => ({
      id: `w-${i}-${Math.random()}`,
      text: t,
      used: false,
    }));
    ['آ', 'ب', 'با', 'دا'].forEach((t, i) => {
      if (!word.parts.includes(t) && nextPool.length < 5) {
        nextPool.push({ id: `d-${i}-${Math.random()}`, text: t, used: false });
      }
    });
    return shuffle(nextPool);
  }, []);

  useEffect(() => {
    setWordIdx(0);
    setRoundDone(false);
    setAttempts(0);
    setRoundScore({ correct: 0, wrong: 0 });
    return () => {
      if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    };
  }, [filteredWords]);

  useEffect(() => {
    if (!quizWord) {
      setSlots([]);
      setPool([]);
      return;
    }
    setSlots(new Array(quizWord.parts.length).fill(null));
    setPool(buildPool(quizWord));
    setAttempts(0);
    setShowAnswer(false);
    setLocked(false);
    playSimpleAudio(quizWord.key, { silentIfMissing: true });
  }, [buildPool, playSimpleAudio, quizWord]);

  const advanceWord = useCallback(() => {
    if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
    setAttempts(0);
    setShowAnswer(false);
    setLocked(false);
    if (wordIdx + 1 >= roundWords.length) {
      setRoundDone(true);
    } else {
      setWordIdx((i) => i + 1);
    }
  }, [roundWords.length, wordIdx]);

  const settleWord = useCallback(
    (correct: boolean, wrongCount: number) => {
      if (!quizWord) return;
      setLocked(true);
      setRoundScore((prev) => ({
        correct: prev.correct + (correct ? 1 : 0),
        wrong: prev.wrong + (correct ? 0 : 1),
      }));
      onResult({
        page: 12,
        questionKey: `${quizWord.key}:${quizWord.word}`,
        label: `کلمه «${quizWord.word}»`,
        correct,
        wrongCount,
        stars: 2,
      });
      if (correct) {
        onWinWord(quizWord.word);
      } else {
        onWrong();
        setShowAnswer(true);
        setSlots(
          quizWord.parts.map((text, i) => ({ id: `answer-${i}`, text, used: true }))
        );
        setPool((prev) => prev.map((c) => ({ ...c, used: true })));
      }
      if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = window.setTimeout(() => advanceWord(), correct ? 1200 : 2100);
    },
    [advanceWord, onResult, onWinWord, onWrong, quizWord]
  );

  const clearSlots = () => {
    if (!quizWord || locked) return;
    setSlots(new Array(quizWord.parts.length).fill(null));
    setPool((prev) => prev.map((c) => ({ ...c, used: false })));
  };

  const placeCard = (card: PoolCard, slotIdx: number) => {
    if (!quizWord || showAnswer || locked) return;
    playTap();
    const replaced = slots[slotIdx];
    const nextSlots = [...slots];
    nextSlots[slotIdx] = { ...card, used: true };

    const nextPool = pool.map((c) => {
      if (c.id === card.id) return { ...c, used: true };
      if (replaced && c.id === replaced.id) return { ...c, used: false };
      return c;
    });

    setSlots(nextSlots);
    setPool(nextPool);

    if (nextSlots.every((v) => v !== null)) {
      const matches = nextSlots.every((v, i) => v?.text === quizWord.parts[i]);
      if (matches) {
        settleWord(true, attempts);
      } else {
        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        if (nextAttempts >= MAX_ATTEMPTS) {
          onToast('پاسخ درست نشان داده می‌شود؛ بعد به کلمهٔ بعدی می‌رویم.', 'error');
          settleWord(false, nextAttempts);
        } else {
          onWrong();
          onToast('دوباره امتحان کن 😊', 'error');
          if (nextTimerRef.current) window.clearTimeout(nextTimerRef.current);
          nextTimerRef.current = window.setTimeout(() => {
            setSlots(new Array(quizWord.parts.length).fill(null));
            setPool((prev) => prev.map((c) => ({ ...c, used: false })));
          }, 800);
        }
      }
    }
  };

  const startNewRound = () => {
    setRoundSeed((s) => s + 1);
    setWordIdx(0);
    setRoundDone(false);
    setAttempts(0);
    setShowAnswer(false);
    setLocked(false);
    setRoundScore({ correct: 0, wrong: 0 });
  };

  const removeFromSlot = (slotIdx: number) => {
    const card = slots[slotIdx];
    if (!card || locked) return;
    const nextSlots = [...slots];
    nextSlots[slotIdx] = null;
    setSlots(nextSlots);
    setPool((prev) => prev.map((c) => (c.id === card.id ? { ...c, used: false } : c)));
  };

  const freePoolItems = useMemo(() => {
    const list: { key: string; text: string; kind: 'red' | 'black' | 'blue' }[] = [];
    activeReds.forEach((rId) =>
      list.push({ key: `r-${rId}`, text: RED_VOWELS[rId].initial, kind: 'red' })
    );
    activeBlacks.forEach((bId) => {
      list.push({ key: `b-${bId}`, text: BLACK_CONSONANTS[bId].final, kind: 'black' });
      activeReds.forEach((rId) =>
        list.push({ key: `c-${bId}-${rId}`, text: makeCombo(bId, rId, 'cv'), kind: 'blue' })
      );
    });
    return list;
  }, [activeReds, activeBlacks]);

  const readFreeWord = () => {
    const w = freeCards.join('');
    const found = WORD_BANK.find((x) => x.word === w);
    playSimpleAudio(found ? found.key : '');
  };

  if (mode === 'quiz' && roundDone) {
    return (
      <section className="book-page-enter space-y-4">
        <div className="notebook-paper rounded-3xl p-5 border-2 border-orange-300 shadow-sm text-center space-y-3">
          <div className="text-4xl">🎉</div>
          <h3 className="text-lg font-black text-slate-800">دور کلمه‌سازی تمام شد!</h3>
          <div className="flex items-center justify-center gap-2 text-xs font-black">
            <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full px-3 py-1">
              ✅ درست: {toPersianDigits(roundScore.correct)}
            </span>
            <span className="bg-rose-100 text-rose-700 border border-rose-200 rounded-full px-3 py-1">
              ❌ اشتباه: {toPersianDigits(roundScore.wrong)}
            </span>
          </div>
          <p className="text-xs font-bold text-slate-500">
            هر کلمه فقط یک بار در این دور آمد. حالا دور تازه یا صفحهٔ بعد!
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={startNewRound}
              className="btn-3d px-4 py-2 rounded-2xl bg-orange-500 text-white border-orange-700 text-xs font-black"
            >
              🔁 دور جدید
            </button>
            <button
              type="button"
              onClick={onNextPage}
              className="btn-3d px-4 py-2 rounded-2xl bg-blue-600 text-white border-blue-800 text-xs font-black"
            >
              صفحهٔ بعد ⬅️
            </button>
            <button
              type="button"
              onClick={onOpenResults}
              className="px-4 py-2 rounded-2xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-black"
            >
              📊 دیدن نتیجه‌ها
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="book-page-enter space-y-4">
      <div className="flex justify-center">
        <div className="inline-flex bg-white p-1.5 rounded-2xl border-2 border-orange-200 shadow-sm gap-1">
          <button
            type="button"
            onClick={() => setMode('quiz')}
            className={
              mode === 'quiz'
                ? 'px-4 py-1.5 rounded-xl text-xs sm:text-sm font-black bg-orange-500 text-white'
                : 'px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold text-slate-600'
            }
          >
            🏆 مسابقه کلمه‌سازی
          </button>
          <button
            type="button"
            onClick={() => setMode('free')}
            className={
              mode === 'free'
                ? 'px-4 py-1.5 rounded-xl text-xs sm:text-sm font-black bg-emerald-600 text-white'
                : 'px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold text-slate-600'
            }
          >
            🖍️ میز آزاد
          </button>
        </div>
      </div>

      {mode === 'quiz' ? (
        <div className="space-y-3.5">
          <div className="notebook-paper rounded-3xl p-4 border-2 border-orange-200 shadow-sm text-center space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-black">
              <span className="bg-white/80 border border-orange-200 text-orange-900 rounded-full px-3 py-1">
                کلمه {toPersianDigits(Math.min(wordIdx + 1, roundWords.length))} از{' '}
                {toPersianDigits(roundWords.length)}
              </span>
              <span className="bg-white/80 border border-rose-200 text-rose-800 rounded-full px-3 py-1">
                فرصت باقی‌مانده: {toPersianDigits(Math.max(0, MAX_ATTEMPTS - attempts))}
              </span>
            </div>

            <div className="flex items-center justify-center gap-4">
              <span className="text-6xl">{quizWord?.emoji ?? '💧'}</span>
              <div className="text-right space-y-1">
                <p className="text-sm font-black text-emerald-800 bg-emerald-50 px-3 py-0.5 rounded-xl inline-block">
                  کوردی: {quizWord?.ku ?? 'ئاو'}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={() => quizWord && playSimpleAudio(quizWord.key)}
                    className={`btn-3d bg-orange-500 border-orange-700 text-white px-4 py-1.5 rounded-2xl text-sm font-black ${
                      quizWord && speakingKey === quizWord.key ? 'speaking-wave' : ''
                    }`}
                  >
                    🔊 گوش بده
                  </button>
                </div>
              </div>
            </div>

            <div className="min-h-[82px] bg-orange-50/70 border-2 border-dashed border-orange-300 rounded-2xl p-3 flex flex-wrap items-center justify-center gap-2.5">
              {slots.map((cObj, sIdx) =>
                cObj ? (
                  <button
                    key={sIdx}
                    type="button"
                    data-drop-type="p11-slot"
                    data-slot-idx={sIdx}
                    onClick={() => removeFromSlot(sIdx)}
                    className="flashcard px-5 py-2 text-3xl font-black flex items-center justify-center border-orange-400 cursor-pointer"
                  >
                    <span className="baseline-text">{cObj.text}</span>
                  </button>
                ) : (
                  <div
                    key={sIdx}
                    data-drop-type="p11-slot"
                    data-slot-idx={sIdx}
                    className="w-20 h-16 rounded-2xl border-2 border-dashed border-orange-400 bg-white flex items-center justify-center text-orange-300 font-black text-xl tabular-nums"
                  >
                    {toPersianDigits(sIdx + 1)}
                  </div>
                )
              )}
            </div>

            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={clearSlots}
                className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-extrabold"
              >
                پاک کن ↺
              </button>
              <button
                type="button"
                onClick={advanceWord}
                className="px-3.5 py-1.5 rounded-xl bg-sky-100 text-sky-800 text-xs font-extrabold"
              >
                کلمه بعدی ⬅️
              </button>
            </div>
            {showAnswer && quizWord && (
              <p className="text-xs font-black text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5">
                پاسخ درست: «{quizWord.word}» — حالا کلمهٔ بعدی را بساز.
              </p>
            )}
          </div>

          <div className="bg-white rounded-3xl p-4 border-2 border-blue-100 shadow-sm">
            <div className="flex flex-wrap items-center justify-center gap-3">
              {pool
                .filter((card) => !card.used)
                .map((card) => (
                  <DraggableCard
                    key={card.id}
                    label={card.text}
                    onTap={() => {
                      const idx = slots.findIndex((v) => v === null);
                      if (idx !== -1) placeCard(card, idx);
                    }}
                    onDrop={(hit) => {
                      const slotEl = hit.closest('[data-drop-type="p11-slot"]') as HTMLElement | null;
                      if (slotEl?.dataset.slotIdx !== undefined) {
                        placeCard(card, parseInt(slotEl.dataset.slotIdx, 10));
                      }
                    }}
                  />
                ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="notebook-paper rounded-3xl p-4 border-2 border-emerald-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-black text-emerald-900">
                تخته کلمه‌سازی آزاد (لمس کن یا بکش)
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={readFreeWord}
                  className="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-extrabold"
                >
                  🔊 بخوان
                </button>
                <button
                  type="button"
                  onClick={() => setFreeCards([])}
                  className="px-3 py-1 rounded-xl bg-rose-100 text-rose-700 text-xs font-extrabold"
                >
                  🗑️ پاک کن
                </button>
              </div>
            </div>
            <div
              id="p11FreeZone"
              className="min-h-[96px] bg-emerald-50/50 border-2 border-dashed border-emerald-300 rounded-2xl p-3 flex flex-wrap items-center justify-center gap-2"
            >
              {!freeCards.length ? (
                <span className="text-slate-400 text-xs font-bold">
                  کارت‌ها را لمس کن یا بکش اینجا...
                </span>
              ) : (
                freeCards.map((t, i) => (
                  <button
                    key={`${t}-${i}`}
                    type="button"
                    onClick={() => setFreeCards((prev) => prev.filter((_, idx) => idx !== i))}
                    className="flashcard px-4 py-1.5 text-3xl font-black cursor-pointer relative border-emerald-400"
                  >
                    <span className="baseline-text">{t}</span>
                    <span className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center">
                      ✕
                    </span>
                  </button>
                ))
              )}
            </div>
            <div className="text-center text-3xl font-black text-blue-800">
              {freeCards.length ? freeCards.join('') : '---'}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 border-2 border-blue-100 shadow-sm">
            <div className="flex flex-wrap items-center justify-center gap-2.5 max-h-[38vh] overflow-y-auto">
              {freePoolItems.map((item) => {
                const kindCls =
                  item.kind === 'red'
                    ? '!text-red-600 !border-red-300'
                    : item.kind === 'black'
                      ? '!text-slate-900 !border-slate-300'
                      : '';
                return (
                  <DraggableCard
                    key={item.key}
                    label={item.text}
                    className={`flashcard px-4 py-1.5 text-2xl font-black flex items-center justify-center ${kindCls}`}
                    onTap={() => {
                      playTap();
                      setFreeCards((prev) => [...prev, item.text]);
                    }}
                    onDrop={(hit) => {
                      if (hit.id === 'p11FreeZone' || hit.closest('#p11FreeZone')) {
                        playTap();
                        setFreeCards((prev) => [...prev, item.text]);
                      }
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ==================== صفحه ۱۳: کاربرگ نگارش و کارنامه ستاره‌دار ==================== */
interface Page12Props {
  activeReds: number[];
  activeBlacks: number[];
  playTap: () => void;
  playCorrect: () => void;
  playWrong: () => void;
  onCompleteWorksheet: (wrongCount: number) => void;
  onOpenCertificate: () => void;
  onToast: (msg: string, type?: ToastType) => void;
  quizResults: QuizResults;
  onGoToPage: (page: number) => void;
}

interface WorkbookCard {
  bId: number;
  rId: number;
  key: string;
  txt: string;
}

export function Page12Workbook({
  activeReds,
  activeBlacks,
  playTap,
  playCorrect,
  playWrong,
  onCompleteWorksheet,
  onOpenCertificate,
  onToast,
  quizResults,
  onGoToPage,
}: Page12Props) {
  const blacks = useMemo(() => activeBlacks.slice(0, 4), [activeBlacks]);
  const [filled, setFilled] = useState<Record<string, boolean>>({});
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [wrongCount, setWrongCount] = useState(0);
  const [deck, setDeck] = useState<WorkbookCard[]>([]);

  const initDeck = useCallback(() => {
    const cards: WorkbookCard[] = [];
    blacks.forEach((bId) => {
      activeReds.forEach((rId) => {
        cards.push({ bId, rId, key: `${bId}-${rId}`, txt: makeCombo(bId, rId, 'cv') });
      });
    });
    cards.sort(() => Math.random() - 0.5);
    setFilled({});
    setSelectedKey(null);
    setWrongKey(null);
    setWrongCount(0);
    setDeck(cards);
  }, [blacks, activeReds]);

  useEffect(() => {
    initDeck();
  }, [initDeck]);

  const placeCard = (card: WorkbookCard, tb: number, tr: number) => {
    if (card.bId === tb && card.rId === tr) {
      const nextFilled = { ...filled, [card.key]: true };
      setFilled(nextFilled);
      setSelectedKey(null);
      playCorrect();
      const total = blacks.length * activeReds.length;
      if (Object.keys(nextFilled).length === total) {
        onCompleteWorksheet(wrongCount);
      }
    } else {
      playWrong();
      setWrongCount((n) => n + 1);
      const targetKey = `${tb}-${tr}`;
      setWrongKey(targetKey);
      window.setTimeout(() => setWrongKey((prev) => (prev === targetKey ? null : prev)), 450);
    }
  };

  const remaining = deck.filter((c) => !filled[c.key]);

  return (
    <section className="book-page-enter space-y-4">
      <div className="flex items-center justify-between bg-white rounded-2xl p-3 border-2 border-teal-100 shadow-sm gap-2">
        <span className="text-xs sm:text-sm font-black text-teal-900">
          📝 کاربرگ پرکردنی (کارت آبی را بکش داخل خانه خالی)
        </span>
        <button
          type="button"
          onClick={initDeck}
          className="text-xs font-extrabold bg-teal-50 text-teal-800 px-3 py-1.5 rounded-xl border border-teal-200 whitespace-nowrap shrink-0"
        >
          ↺ دوباره
        </button>
      </div>

      <div className="table-scroll">
        <table className="syllable-table" id="p12Table">
          <thead>
            <tr>
              <th className="corner-cell text-xs">کاربرگ من</th>
              {activeReds.map((rId) => (
                <th key={rId} className="text-base">
                  {RED_VOWELS[rId].nonInit}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {blacks.map((bId) => (
              <tr key={bId}>
                <th className="black-cell text-lg">{BLACK_CONSONANTS[bId].nonFinal}</th>
                {activeReds.map((rId) => {
                  const key = `${bId}-${rId}`;
                  const txt = makeCombo(bId, rId, 'cv');
                  if (filled[key]) {
                    return (
                      <td key={rId} className="syllable-cell cell-correct">
                        <span className="baseline-text">{txt}</span>
                      </td>
                    );
                  }
                  return (
                    <td
                      key={rId}
                      data-drop-type="p12-cell"
                      data-b={bId}
                      data-r={rId}
                      onClick={() => {
                        const selected = remaining.find((c) => c.key === selectedKey);
                        if (!selected) {
                          onToast('اول یک کارت آبی پایین را انتخاب کن!', 'info');
                          return;
                        }
                        placeCard(selected, bId, rId);
                      }}
                      className={`bg-stone-50 cursor-pointer ${wrongKey === key ? 'cell-wrong' : ''}`}
                    >
                      <div className="w-12 h-11 mx-auto rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-300 font-bold">
                        ؟
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-3xl p-4 border-2 border-teal-200 shadow-sm">
        <div className="flex flex-wrap items-center justify-center gap-2.5 min-h-[68px]">
          {!remaining.length ? (
            <div className="text-emerald-700 font-black">🎉 آفرین! کل کاربرگ را کامل کردی!</div>
          ) : (
            remaining.map((card) => (
              <DraggableCard
                key={card.key}
                label={card.txt}
                className={`flashcard px-4 py-1.5 text-2xl font-black flex items-center justify-center ${
                  selectedKey === card.key ? 'selected-card' : ''
                }`}
                onTap={() => {
                  playTap();
                  setSelectedKey(card.key);
                }}
                onDrop={(hit) => {
                  const cell = hit.closest('[data-drop-type="p12-cell"]') as HTMLElement | null;
                  if (cell?.dataset.b !== undefined && cell?.dataset.r !== undefined) {
                    placeCard(card, parseInt(cell.dataset.b, 10), parseInt(cell.dataset.r, 10));
                  }
                }}
              />
            ))
          )}
        </div>
      </div>

      <QuizResultsPanel results={quizResults} onGoToPage={onGoToPage} />

      <button
        type="button"
        onClick={onOpenCertificate}
        className="btn-3d w-full bg-gradient-to-l from-amber-400 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 border-amber-700 text-amber-950 py-3.5 rounded-2xl font-black text-base shadow-lg"
      >
        ⭐ مشاهده کارنامه ستاره‌دار برای شاد
      </button>
    </section>
  );
}
