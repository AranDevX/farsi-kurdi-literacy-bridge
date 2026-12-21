export type LangMode = 'both' | 'fa' | 'ku';

export type ComboDirection = 'cv' | 'vc';

export type LetterPreset = 'lesson1' | 'toDal' | 'toSin' | 'toTe' | 'toNun' | 'toZe' | 'all';

export type FindMode = 'seq' | 'rand';

export type WorkspaceMode = 'quiz' | 'free';

export type StudioTab = 'stories' | 'letters' | 'combos' | 'words';

export type ToastType = 'info' | 'success' | 'error';

export type PointerSpeed = 'normal' | 'slow';

export type TtsLangScope = 'fa' | 'ku' | 'both';

export interface RedVowel {
  id: number;
  code: string;
  label: string;
  initial: string;
  nonInit: string;
  /** Optional final form shown in the textbook's lesson strip (e.g. «ـه» for اِ). */
  final?: string;
  suffix: string;
  speech: string;
}

export interface BlackConsonant {
  id: number;
  code: string;
  char: string;
  nonFinal: string;
  final: string;
  display: string;
  pure: string;
  isHe?: boolean;
}

export interface WordItem {
  key: string;
  word: string;
  emoji: string;
  ku: string;
  parts: string[];
  reqB: number[];
  reqR: number[];
}

export interface MeaningfulVC {
  emoji: string;
  ku: string;
}

export interface StoryScene {
  key: string;
  fa: string;
  ku: string;
}

export interface StoryData {
  id: number;
  title: string;
  borderClass: string;
  scenes: StoryScene[];
}

export interface ParentTip {
  fa: string;
  ku: string;
}

export interface PointerSplitPoints {
  p1: number;
  p2: number;
}

export interface PointerState {
  visible: boolean;
  x: number;
  y: number;
  tapping: boolean;
}

export interface LetterLessonForm {
  label: string;
  value: string;
}

export interface LetterLessonWord {
  fa: string;
  ku: string;
  emoji: string;
  key?: string;
  /** Sorani-friendly spelling used only for Kurdish TTS, e.g. «داست» for دست. */
  kuSay?: string;
}

export interface LetterLesson {
  id: string;
  tone: 'red' | 'black';
  code: string;
  glyph: string;
  display: string;
  sound: string;
  soundLabel: string;
  forms: LetterLessonForm[];
  word: LetterLessonWord;
  letterKey: string;
  comboKey: string;
  comboLabel: string;
  lessonKey: string;
  sentenceFa: string;
  sentenceKu: string;
  /** Kurdish sentence with TTS-only phonetic spellings; falls back to sentenceKu. */
  sentenceKuTts?: string;
}

export interface StudioItem {
  key: string;
  title: string;
  script: string;
  faScript: string;
  kuScript?: string;
  recommendHumanRecording?: boolean;
}

export interface ToastMessage {
  text: string;
  type: ToastType;
}

/** A settled answer sent from a quiz/game page to the app-level report. */
export interface QuizAnswerPayload {
  page: number;
  questionKey: string;
  label: string;
  correct: boolean;
  wrongCount: number;
  stars: number;
}

export interface QuizQuestionResult extends QuizAnswerPayload {
  /** True once this question has ever been answered correctly. */
  correct: boolean;
  /** True once a star has been given for this question (prevents farming stars). */
  starAwarded: boolean;
  answeredAt: number;
}

export type QuizResults = Record<string, QuizQuestionResult>;

export interface QuizResultReporter {
  reportQuizResult: (payload: QuizAnswerPayload) => void;
  goToNextPage: () => void;
  goToResults: () => void;
}

declare global {
  interface Window {
    EMBEDDED_AUDIO?: Record<string, string>;
    HIDE_STUDIO_FOR_STUDENTS?: boolean;
    POINTER_SPLIT_POINTS?: PointerSplitPoints;
  }
}
