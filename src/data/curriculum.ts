import type {
  BlackConsonant,
  ComboDirection,
  MeaningfulVC,
  ParentTip,
  RedVowel,
  StoryData,
  WordItem,
} from '../types';

export const TOTAL_PAGES = 13;

export const PAGE_TITLES: string[] = [
  'خوش‌آمدگویی و زبان',
  'راز رنگ‌ها',
  'انتخاب نشانه‌های درس',
  'داستان ۱: مسابقه «آ»',
  'داستان ۲: دست‌های «بْ»',
  'داستان ۳: «با» و «آب»',
  'نمایش خودکار جدول',
  'جدول سیاه + قرمز (با)',
  'جدول قرمز + سیاه (آب)',
  'بازی پیدا کن!',
  'با پوینتر بساز!',
  'میز کلمه‌سازی با کارت‌ها',
  'کاربرگ نگارش و کارنامه',
];

export const TABLE_INTRO_SCRIPT = {
  key: 'table_intro',
  title: 'توضیح جدول ترکیبات (این جدول چیست و چطور کار می‌کند؟)',
  fa: 'سلام بچه‌ها! این جدولِ جادوییِ ترکیبات است. در ستونِ سمتِ راست، نشانه‌های سیاه نشسته‌اند و در ردیفِ بالا، نشانه‌های قرمز! وقتی پوینترِ فلزی از یک نشانه سیاه به طرفِ یک نشانه قرمز می‌رود، در خانه‌ی روبه‌روی هم به هم می‌رسند و یک ترکیبِ آبیِ قشنگ می‌سازند؛ مثلِ «بـ» با «ا» که می‌شود «با»! با این جدول خیلی راحت خواندنِ فارسی را یاد می‌گیریم.',
  ku: 'سڵاو منداڵینە! ئەمە خشتەی جادوویی لێکدراوەکانە. لە ستوونی لای ڕاست پیتە ڕەشەکان دانیشتوون و لە ڕیزی سەرەوە پیتە سوورەکان! کاتێک نیشاندەرە کانزاییەکە لە پیتێکی ڕەشەوە دەچێت بۆ لای پیتێکی سوور، لە خانەی ناوەڕاستدا یەک دەگرن و لێکدراوێکی شینی جوان دروست دەکەن؛ وەک «بـ» لەگەڵ «ا» کە دەبێتە «با»! بەم خشتەیە زۆر بە ئاسانی خوێندنەوەی فارسی فێر دەبین.',
};

export const PARENT_GUIDES: ParentTip[] = [
  {
    fa: 'اگر خواندن فارسی برایتان سخت است، حالت «دوزبانه» یا «کوردی» را انتخاب کنید تا همه راهنماها را راحت بخوانید.',
    ku: 'ئەگەر خوێندنەوەی فارسی بۆتان سەختە، باری «دوزبانه» یان «کوردی» هەڵبژێرن تا هەموو ڕێنماییەکان بە ئاسانی بخوێننەوە.',
  },
  {
    fa: 'به کودک نگویید «مصوت» یا «صامت»؛ همیشه بگویید «نشانه قرمز»، «نشانه سیاه» و «ترکیب آبی». روی هر کارت بزنید تا صدایش را بشنود.',
    ku: 'بە منداڵ مەڵێن «بزوێن/نەبزوێن»؛ هەمیشە بڵێن «پیتی سوور»، «پیتی ڕەش» و «لێکدراوی شین». دەست بنێن بە کارتەکاندا تا دەنگیان ببیستن.',
  },
  {
    fa: 'فقط نشانه‌هایی را روشن کنید که معلم طبق کتاب فارسی اول تا امروز درس داده است (درس ۱ فقط «آ ا» و «بـ ب» است).',
    ku: 'تەنها ئەو پیتانە هەڵبژێرن کە مامۆستا بەپێی کتێبی فارسی پۆلی یەکەم تا ئەمڕۆ وانەی وتووەتەوە (وانەی ١ تەنها «آ ا» و «بـ ب»یە).',
  },
  {
    fa: 'داستان را با لحن شاد بخوانید یا صدایش را پخش کنید و از کودک بخواهید کلاه قشنگ «آ اول» را (مثل نگارش صفحه ۲۵) نشان دهد.',
    ku: 'چیرۆکەکە بە خۆشی بخوێننەوە یان دەنگەکەی لێبدەن و داوا لە منداڵ بکەن کڵاوە جوانەکەی «آ اول» بە پەنجە پیشان بدات.',
  },
  {
    fa: 'مهم: صدای «بـ ب» را کوتاه و ساکن بگویید («بْ... بْ...»)، نه «بِ»! این رازِ درست‌خوانی کلاس اول است.',
    ku: 'گرنگ: دەنگی «بـ ب» کورت و بێ‌جووڵە بڵێن («بْ... بْ...»)، نەک «بِ»! ئەمە نهێنیی خوێندنەوەی دروستی پۆلی یەکەمە.',
  },
  {
    fa: 'تفاوت «بـ + ا = با ✅» و «ب + آ ❌» را با لبخند توضیح دهید و سپس دوستی «آ + ب = آب (ئاو)» را تمرین کنید.',
    ku: 'جیاوازی نێوان «بـ + ا = با ✅» و «ب + آ ❌» بە زەردەخەنەوە ڕوون بکەنەوە، پاشان «آ + ب = آب (ئاو)» ڕاهێنان بکەن.',
  },
  {
    fa: 'ابتدا دکمه «🔊 توضیح جدول» را بزنید تا کودک بفهمد جدول برای چیست؛ بعد نمایش آهسته پوینتر را ببینید و با صدای بلند بخوانید.',
    ku: 'سەرەتا دوگمەی «🔊 ڕوونکردنەوەی خشتە» داگرن تا منداڵ تێبگات خشتەکە بۆ چییە؛ پاشان پیشاندانی هێواشی نیشاندەرەکە ببینن.',
  },
  {
    fa: 'اول از کودک بخواهید روی نشانه سیاه (ستون راست) بزند، بعد روی نشانه قرمز (ردیف بالا) تا ترکیب آبی ساخته شود.',
    ku: 'سەرەتا داوا لە منداڵ بکەن دەست بنێت بە پیتی ڕەش (ڕاست) و پاشان پیتی سوور (سەرەوە) تا لێکدراوە شینەکە دروست بێت.',
  },
  {
    fa: 'در این صفحه نشانه قرمز جلو می‌آید! اول «آ» و بعد «ب» تا کودک بفهمد کلمه «آب (ئاو)» چطور ساخته می‌شود.',
    ku: 'لەم لاپەڕەیەدا پیتی سوور لە پێشە! سەرەتا «آ» و پاشان «ب» تا منداڵ تێبگات وشەی «آب (ئاو)» چۆن دروست دەبێت.',
  },
  {
    fa: 'وقتی کودک راحت پیدا کرد، حالت «🎧 فقط با صدا» را روشن کنید تا بدون دیدن نوشته، فقط با شنیدن صدا آن را پیدا کند!',
    ku: 'کاتێک منداڵ بە ئاسانی دۆزییەوە، باری «🎧 تەنها بە دەنگ» دابگیرسێنن تا تەنها بە بیستنی دەنگ بیدۆزێتەوە!',
  },
  {
    fa: 'در این تمرین، از کودک بپرسید مثلاً «با» چطور ساخته می‌شود؟ او باید با پوینتر، اول «بـ» و بعد «ا» را به هم وصل کند!',
    ku: 'لەم ڕاهێنانەدا لە منداڵ بپرسن «با» چۆن دروست دەبێت؟ دەبێت بە نیشاندەرەکە، سەرەتا «بـ» و پاشان «ا» پێکەوە ببەستێت!',
  },
  {
    fa: 'بگذارید کودک کارت‌ها را با انگشت بکشد و کلمه‌های کتاب درسی مثل «آب» و «بابا» را بسازد؛ در «میز آزاد» می‌تواند کلمه‌های جدید بسازد.',
    ku: 'با منداڵ کارتەکان بە پەنجە ڕابکێشێت و وشەکانی کتێبی وانە وەک «آب» و «بابا» دروست بکات؛ لە «مێزی ئازاد»دا وشەی نوێ دروست دەکات.',
  },
  {
    fa: 'پس از پر کردن جدول، کارنامه ستاره‌دار را باز کنید، نام کودک را بنویسید و اسکرین‌شات را در گروه شاد برای معلم بفرستید.',
    ku: 'دوای پڕکردنەوەی خشتەکە، کارنامەی ئەستێرەدار بکەنەوە، ناوی منداڵ بنووسن و وێنەی شاشە لە گرووپی «شاد» بۆ مامۆستا بنێرن.',
  },
];

export const RED_VOWELS: RedVowel[] = [
  { id: 0, code: 'a', label: 'آ ا', initial: 'آ', nonInit: 'ا', suffix: 'ا', speech: 'آآآ' },
  { id: 1, code: 'ae', label: 'اَ ـَ', initial: 'اَ', nonInit: 'ـَ', suffix: '\u064E', speech: 'اَ' },
  { id: 2, code: 'oo', label: 'او و', initial: 'او', nonInit: 'و', suffix: 'و', speech: 'او' },
  { id: 3, code: 'ee', label: 'ایـ یـ ی ای', initial: 'ای', nonInit: 'ی', suffix: 'ی', speech: 'ای' },
  { id: 4, code: 'eh', label: 'اِ ـِ (ـه) ه', initial: 'اِ', nonInit: 'ـِ', final: 'ـه', suffix: '\u0650', speech: 'اِ' },
  { id: 5, code: 'oh', label: 'اُ ـُ', initial: 'اُ', nonInit: 'ـُ', suffix: '\u064F', speech: 'اُ' },
];

export const BLACK_CONSONANTS: BlackConsonant[] = [
  { id: 0, code: 'b', char: 'ب', nonFinal: 'بـ', final: 'ب', display: 'بـ ب', pure: 'بْ' },
  { id: 1, code: 'd', char: 'د', nonFinal: 'د', final: 'د', display: 'د', pure: 'دْ' },
  { id: 2, code: 'm', char: 'م', nonFinal: 'مـ', final: 'م', display: 'مـ م', pure: 'مْ' },
  { id: 3, code: 's', char: 'س', nonFinal: 'سـ', final: 'س', display: 'سـ س', pure: 'سْ' },
  { id: 4, code: 't', char: 'ت', nonFinal: 'تـ', final: 'ت', display: 'تـ ت', pure: 'تْ' },
  { id: 5, code: 'r', char: 'ر', nonFinal: 'ر', final: 'ر', display: 'ر', pure: 'رْ' },
  { id: 6, code: 'n', char: 'ن', nonFinal: 'نـ', final: 'ن', display: 'نـ ن', pure: 'نْ' },
  { id: 7, code: 'z', char: 'ز', nonFinal: 'ز', final: 'ز', display: 'ز', pure: 'زْ' },
  { id: 8, code: 'sh', char: 'ش', nonFinal: 'شـ', final: 'ش', display: 'شـ ش', pure: 'شْ' },
  { id: 9, code: 'y', char: 'ی', nonFinal: 'یـ', final: 'ی', display: 'یـ ی', pure: 'یْ' },
  { id: 10, code: 'k', char: 'ک', nonFinal: 'کـ', final: 'ک', display: 'کـ ک', pure: 'کْ' },
  { id: 11, code: 'v', char: 'و', nonFinal: 'و', final: 'و', display: 'و', pure: 'وْ' },
  { id: 12, code: 'p', char: 'پ', nonFinal: 'پـ', final: 'پ', display: 'پـ پ', pure: 'پْ' },
  { id: 13, code: 'g', char: 'گ', nonFinal: 'گـ', final: 'گ', display: 'گـ گ', pure: 'گْ' },
  { id: 14, code: 'f', char: 'ف', nonFinal: 'فـ', final: 'ف', display: 'فـ ف', pure: 'فْ' },
  { id: 15, code: 'kh', char: 'خ', nonFinal: 'خـ', final: 'خ', display: 'خـ خ', pure: 'خْ' },
  { id: 16, code: 'q', char: 'ق', nonFinal: 'قـ', final: 'ق', display: 'قـ ق', pure: 'قْ' },
  { id: 17, code: 'l', char: 'ل', nonFinal: 'لـ', final: 'ل', display: 'لـ ل', pure: 'لْ' },
  { id: 18, code: 'j', char: 'ج', nonFinal: 'جـ', final: 'ج', display: 'جـ ج', pure: 'جْ' },
  { id: 19, code: 'h', char: 'ه', nonFinal: 'هـ', final: 'ه', display: 'هـ ـهـ ـه ه', pure: 'هْ', isHe: true },
  // کتاب فارسی اول، درس ۱۴: «هـ ـهـ ـه ه» و «چـ چ» با هم؛ درس ۱۵: «ژ»
  { id: 20, code: 'ch', char: 'چ', nonFinal: 'چـ', final: 'چ', display: 'چـ چ', pure: 'چْ' },
  { id: 21, code: 'zh', char: 'ژ', nonFinal: 'ژ', final: 'ژ', display: 'ژ', pure: 'ژْ' },
  { id: 22, code: 'sd', char: 'ص', nonFinal: 'صـ', final: 'ص', display: 'صـ ص', pure: 'صْ' },
  { id: 23, code: 'zl', char: 'ذ', nonFinal: 'ذ', final: 'ذ', display: 'ذ', pure: 'ذْ' },
  { id: 24, code: 'ey', char: 'ع', nonFinal: 'عـ', final: 'ع', display: 'عـ ـعـ ـع ع', pure: 'عْ' },
  { id: 25, code: 'se', char: 'ث', nonFinal: 'ثـ', final: 'ث', display: 'ثـ ث', pure: 'ثْ' },
  { id: 26, code: 'he', char: 'ح', nonFinal: 'حـ', final: 'ح', display: 'حـ ح', pure: 'حْ' },
  { id: 27, code: 'zd', char: 'ض', nonFinal: 'ضـ', final: 'ض', display: 'ضـ ض', pure: 'ضْ' },
  { id: 28, code: 'ta', char: 'ط', nonFinal: 'ط', final: 'ط', display: 'ط', pure: 'طْ' },
  { id: 29, code: 'gh', char: 'غ', nonFinal: 'غـ', final: 'غ', display: 'غـ ـغـ ـغ غ', pure: 'غْ' },
  { id: 30, code: 'za', char: 'ظ', nonFinal: 'ظ', final: 'ظ', display: 'ظ', pure: 'ظْ' },
];

/**
 * Official Iranian 1st-Grade Textbook Words (فارسی اول دبستان ۱۰۳ و نگارش ۱۰۴)
 * Strictly decodable based on the lessons unlocked so far!
 */
export const WORD_BANK: WordItem[] = [
  // درس ۱: آ ا، بـ ب
  { key: 'word_ab', word: 'آب', emoji: '💧', ku: 'ئاو', parts: ['آ', 'ب'], reqB: [0], reqR: [0] },
  { key: 'word_baba', word: 'بابا', emoji: '👨', ku: 'باوک', parts: ['با', 'با'], reqB: [0], reqR: [0] },
  // درس ۲: اَ ـَ، د
  { key: 'word_bad', word: 'باد', emoji: '🌬️', ku: 'با', parts: ['با', 'د'], reqB: [0, 1], reqR: [0] },
  { key: 'word_dad', word: 'داد', emoji: '🤲', ku: 'دای', parts: ['دا', 'د'], reqB: [1], reqR: [0] },
  // درس ۳: مـ م، سـ س
  { key: 'word_bam', word: 'بام', emoji: '🏠', ku: 'سەربان', parts: ['با', 'م'], reqB: [0, 2], reqR: [0] },
  { key: 'word_badam', word: 'بادام', emoji: '🌰', ku: 'بایەم', parts: ['با', 'دا', 'م'], reqB: [0, 1, 2], reqR: [0] },
  { key: 'word_asb', word: 'اَسب', emoji: '🐴', ku: 'ئەسپ', parts: ['اَ', 'سـ', 'ب'], reqB: [0, 3], reqR: [1] },
  { key: 'word_sabad', word: 'سَبَد', emoji: '🧺', ku: 'سەبەتە', parts: ['سَـ', 'بَـ', 'د'], reqB: [0, 1, 3], reqR: [1] },
  { key: 'word_adam', word: 'آدَم', emoji: '🧑', ku: 'مرۆڤ', parts: ['آ', 'دَ', 'م'], reqB: [1, 2], reqR: [0, 1] },
  // درس ۴: او و، تـ ت
  { key: 'word_toot', word: 'توت', emoji: '🍇', ku: 'توو', parts: ['تو', 'ت'], reqB: [4], reqR: [2] },
  { key: 'word_tab', word: 'تاب', emoji: '🎠', ku: 'جۆلانێ', parts: ['تا', 'ب'], reqB: [0, 4], reqR: [0] },
  { key: 'word_dast', word: 'دَست', emoji: '✋', ku: 'دەست', parts: ['دَ', 'سـ', 'ت'], reqB: [1, 3, 4], reqR: [1] },
  { key: 'word_doost', word: 'دوست', emoji: '🤝', ku: 'هاوڕێ', parts: ['دو', 'سـ', 'ت'], reqB: [1, 3, 4], reqR: [2] },
  { key: 'word_moo', word: 'مو', emoji: '💇', ku: 'قژ', parts: ['مو'], reqB: [2], reqR: [2] },
  { key: 'word_dood', word: 'دود', emoji: '💨', ku: 'دووکەڵ', parts: ['دو', 'د'], reqB: [1], reqR: [2] },
  // درس ۵: ر، نـ ن
  { key: 'word_madar', word: 'مادَر', emoji: '👩', ku: 'دایک', parts: ['ما', 'دَ', 'ر'], reqB: [1, 2, 5], reqR: [0, 1] },
  { key: 'word_abr', word: 'اَبر', emoji: '☁️', ku: 'هەور', parts: ['اَ', 'بـ', 'ر'], reqB: [0, 5], reqR: [1] },
  { key: 'word_anar', word: 'اَنار', emoji: '🍎', ku: 'هەنار', parts: ['اَ', 'نا', 'ر'], reqB: [5, 6], reqR: [0, 1] },
  { key: 'word_nan', word: 'نان', emoji: '🍞', ku: 'نان', parts: ['نا', 'ن'], reqB: [6], reqR: [0] },
  { key: 'word_baran', word: 'باران', emoji: '🌧️', ku: 'باران', parts: ['با', 'را', 'ن'], reqB: [0, 5, 6], reqR: [0] },
  { key: 'word_an', word: 'آن', emoji: '👈', ku: 'ئەو', parts: ['آ', 'ن'], reqB: [6], reqR: [0] },
  // درس ۶: ایـ یـ ی ای، ز
  { key: 'word_abi', word: 'آبی', emoji: '🔵', ku: 'شین', parts: ['آ', 'بی'], reqB: [0], reqR: [0, 3] },
  { key: 'word_sib', word: 'سیب', emoji: '🍏', ku: 'سێو', parts: ['سی', 'ب'], reqB: [0, 3], reqR: [3] },
  { key: 'word_iran', word: 'ایران', emoji: '🇮🇷', ku: 'ئێران', parts: ['ای', 'را', 'ن'], reqB: [5, 6], reqR: [0, 3] },
  { key: 'word_zard', word: 'زَرد', emoji: '🟡', ku: 'زەرد', parts: ['زَ', 'ر', 'د'], reqB: [1, 5, 7], reqR: [1] },
  { key: 'word_in', word: 'این', emoji: '👇', ku: 'ئەمە', parts: ['ای', 'ن'], reqB: [6], reqR: [3] },
  // درس ۷ به بعد: ش، اِ، اُ، هـ
  { key: 'word_ash', word: 'آش', emoji: '🍲', ku: 'ئاش', parts: ['آ', 'ش'], reqB: [8], reqR: [0] },
  { key: 'word_atash', word: 'آتَش', emoji: '🔥', ku: 'ئاگر', parts: ['آ', 'تَـ', 'ش'], reqB: [4, 8], reqR: [0, 1] },
  { key: 'word_shir', word: 'شیر', emoji: '🦁', ku: 'شێر', parts: ['شی', 'ر'], reqB: [5, 8], reqR: [3] },
  { key: 'word_boz', word: 'بُز', emoji: '🐐', ku: 'بزن', parts: ['بُـ', 'ز'], reqB: [0, 7], reqR: [5] },
  { key: 'word_ahoo', word: 'آهو', emoji: '🦌', ku: 'ئاسک', parts: ['آ', 'هو'], reqB: [19], reqR: [0, 2] },
];

export const MEANINGFUL_VC: Record<string, MeaningfulVC> = {
  آب: { emoji: '💧', ku: 'ئاو' },
  آن: { emoji: '👈', ku: 'ئەو' },
  این: { emoji: '👇', ku: 'ئەمە' },
  'اَز': { emoji: '➡️', ku: 'لە' },
  آش: { emoji: '🍲', ku: 'ئاش' },
  آس: { emoji: '⭐', ku: 'ئاس' },
  آه: { emoji: '😮‍💨', ku: 'ئاهـ' },
};

/**
 * Generates orthographically accurate Persian 1st-grade combinations matching
 * «نگارش فارسی اول دبستان» (e.g. بـ + ـَ = بَـ, د + ـَ = دَ, بـ + ا = با, آ + ب = آب).
 */
export function makeCombo(bIdx: number, rIdx: number, dir: ComboDirection = 'cv'): string {
  const b = BLACK_CONSONANTS[bIdx];
  const r = RED_VOWELS[rIdx];
  if (dir === 'vc') {
    if (rIdx === 3) return 'ای' + b.final;
    return r.initial + b.final;
  }
  const isShortVowel = rIdx === 1 || rIdx === 4 || rIdx === 5;
  const isConnecting = b.nonFinal.endsWith('ـ');
  if (isShortVowel && isConnecting) {
    // Attach diacritic directly to base consonant, then extend connecting tail (e.g. بَـ, مَـ, سِـ, هَـ)
    return b.char + r.suffix + 'ـ';
  }
  return b.char + r.suffix;
}

export function getComboKey(bIdx: number, rIdx: number, dir: ComboDirection = 'cv'): string {
  const b = BLACK_CONSONANTS[bIdx];
  const r = RED_VOWELS[rIdx];
  // The underscore separator is essential: without it some pairs collide
  // (e.g. red «اَ» + black «ی» and red «آ» + black «ع» both produced
  // "comb_aey"), which made two different combos share one audio clip.
  return dir === 'vc' ? `comb_${r.code}_${b.code}` : `comb_${b.code}_${r.code}`;
}

/**
 * Header text for a red-vowel column. When the vowel comes after the
 * consonant (cv), the final textbook form (if any, e.g. «ـه» for اِ) is shown
 * next to the connecting form, just like the lesson strip in کتاب فارسی.
 */
export function getRedHeaderLabel(rIdx: number, dir: ComboDirection = 'cv'): string {
  const r = RED_VOWELS[rIdx];
  if (dir === 'vc') return r.initial;
  return r.final ? `${r.nonInit} (${r.final})` : r.nonInit;
}

export function getFilteredWordsForSelection(
  activeBlacks: number[],
  activeReds: number[]
): WordItem[] {
  const bSet = new Set(activeBlacks);
  const rSet = new Set(activeReds);
  const list = WORD_BANK.filter(
    (w) => w.reqB.every((x) => bSet.has(x)) && w.reqR.every((x) => rSet.has(x))
  );
  return list.length ? list : [WORD_BANK[0], WORD_BANK[1]];
}

export const STORIES: StoryData[] = [
  {
    id: 0,
    title: 'داستان ۱: مسابقه دو برادرِ «آ»',
    borderClass: 'border-rose-200',
    scenes: [
      {
        key: 'story_a_1',
        fa: 'در شهر قشنگ نشانه‌ها، دو برادر دوقلو به نام «ا» و «ا» زندگی می‌کردند که هر دو صدای بلند «آآآ» داشتند.',
        ku: 'لە شاری پیتەکان دوو برای دووانە دەژیان: «ا» و «ا» کە هەردووکیان دەنگی «آآآ»یان هەبوو.',
      },
      {
        key: 'story_a_2',
        fa: 'یک روز مسابقه دویدن گذاشتند! هر کس اول می‌شد یک کلاه زیبای قهرمانی جایزه می‌گرفت.',
        ku: 'ڕۆژێک پێشبڕکێی ڕاکردنیان کرد! هەرکەس یەکەم بوایە کڵاوێکی جوانی خەڵات وەردەگرت.',
      },
      {
        key: 'story_a_3',
        fa: 'سوت زده شد! یک، دو، سه... بدو! برادر اول تندتر دوید و جلو افتاد!',
        ku: 'فیکە لێدرا! یەک، دوو، سێ... ڕابکەن! برا یەکەمەکە زۆر خێراتر ڕایکرد!',
      },
      {
        key: 'story_a_4',
        fa: 'برادر اول قهرمان شد و کلاه جایزه روی سرش نشست! اسمش شد «آ اول»!',
        ku: 'برا یەکەمەکە بووە پاڵەوان و کڵاوەکە لەسەر سەری دانیشت! ناوی بوو بە «آ اول»!',
      },
      {
        key: 'story_a_5',
        fa: '«آ اول» همیشه فقط اول کلمه‌ها می‌ایستد، مثل «آب» (ئاو) و «آهو» (ئاسک)!',
        ku: '«آ اول» هەمیشە تەنها لە سەرەتای وشە دەوەستێت، وەک «آب» (ئاو) و «آهو» (ئاسک)!',
      },
      {
        key: 'story_a_6',
        fa: 'برادر دوم شد «ا غیراول»؛ او بی‌کلاه است و وسط یا آخر کلمه می‌آید، مثل «بابا» (باوک)!',
        ku: 'برا دووەمەکە بوو بە «ا غیر اول»؛ لە ناوەڕاست یان کۆتایی وشە دێت، وەک «بابا» (باوک)!',
      },
      {
        key: 'story_a_7',
        fa: 'آفرین! حالا روی «آ اول» (باکلاه) بزن و ستاره بگیر!',
        ku: 'ئافەرین! ئێستا دەست بنێ بە «آ اول»دا و ئەستێرە وەربگرە!',
      },
    ],
  },
  {
    id: 1,
    title: 'داستان ۲: راز دست‌های «بْ»',
    borderClass: 'border-amber-200',
    scenes: [
      {
        key: 'story_b_1',
        fa: 'حالا با نشانه سیاه «بـ ب» آشنا شویم! صدای خالی و ساکنش این است: «بْ... بْ... بْ...»!',
        ku: 'ئێستا پیتی ڕەشی «بـ ب» دەناسین! دەنگی کورت و بێ‌جووڵەکەی ئەمەیە: «بْ... بْ...»!',
      },
      {
        key: 'story_b_2',
        fa: '«بـ غیرآخر» فقط یک شاخه دارد و دستش را دراز کرده تا دست دوستانش را بگیرد!',
        ku: '«بـ غیر آخر» تەنها یەک لقی هەیە و دەستی درێژ کردووە بۆ هاوڕێیەتی!',
      },
      {
        key: 'story_b_3',
        fa: 'اما «ب آخر» دو شاخه دارد و دستش بسته است؛ او همیشه آخر کلمه می‌نشیند، مثل آخرِ «آب»!',
        ku: 'بەڵام «ب آخر» دوو لقی هەیە و هەمیشە لە کۆتایی وشە دادەنیشێت، وەک «آب»!',
      },
      {
        key: 'story_b_4',
        fa: 'ببین هر دو کنار هم: «بـ غیرآخر» دست‌دار است، اما «ب آخر» دو شاخه دارد!',
        ku: 'هەردووکیان لە تەنیشت یەک: «بـ» دەستدارە، بەڵام «ب» دوو لقی هەیە!',
      },
      {
        key: 'story_b_5',
        fa: 'در «بابا» دو تا «بـ غیرآخر» آمده و در «آب» یک «ب آخر» نشسته است!',
        ku: 'لە «بابا»دا دوو «بـ» هەیە و لە «آب»دا «ب آخر» هاتووە!',
      },
      {
        key: 'story_b_6',
        fa: 'حالا روی «بـ غیرآخر» (یک شاخه و دست‌دار) بزن و ستاره بگیر!',
        ku: 'ئێستا دەست بنێ بە «بـ غیر آخر»دا و ئەستێرە وەربگرە!',
      },
    ],
  },
  {
    id: 2,
    title: 'داستان ۳: جشن دوستی «با» و «آب»',
    borderClass: 'border-sky-200',
    scenes: [
      {
        key: 'story_mix_1',
        fa: '«بـ غیرآخر» تنها بود و فقط صدای ساکن «بْ... بْ...» داشت. او دنبال یک دوست قرمز می‌گشت!',
        ku: '«بـ» بە تەنیا بوو و تەنها دەنگی کورتی «بْ...»ی هەبوو. بەدوای هاوڕێیەکی سووردا دەگەڕا!',
      },
      {
        key: 'story_mix_2',
        fa: 'مراقب باش! «ب آخر» و «آ اول» نمی‌توانند دست هم را بگیرند (❌)! اما «بـ غیرآخر» و «ا غیراول» خیلی راحت دوست می‌شوند (✅)!',
        ku: 'ئاگاداربە! «ب + آ ❌» هەڵەیە! بەڵام «بـ + ا ✅» ڕاستە و دەبنە «با»!',
      },
      {
        key: 'story_mix_3',
        fa: '«بـ» و «ا» به هم نزدیک می‌شوند: «بْ... آ...» و یک‌دفعه به رنگ آبی می‌شوند: «با»!',
        ku: '«بـ» و «ا» نزیک دەبنەوە و پێکەوە بە ڕەنگی شین دەبنە: «با»!',
      },
      {
        key: 'story_mix_4',
        fa: 'حالا اگر «آ اول» جلو باشد و «ب آخر» کنارش بیاید چه می‌شود؟ «آ + ب ⟶ آب 💧» (ئاو)!',
        ku: 'ئێستا ئەگەر «آ اول» لە پێش بێت و «ب آخر» لە دواوەی بێت دەبێتە: «آب 💧» (ئاو)!',
      },
      {
        key: 'story_mix_5',
        fa: 'اگر دو تا کارت آبی «با» را کنار هم بگذاریم چه می‌شود؟ «با + با ⟶ بابا 👨» (باوک)!',
        ku: 'ئەگەر دوو کارتی شینی «با» بخەینە تەنیشت یەک دەبێتە: «بابا 👨» (باوک)!',
      },
      {
        key: 'story_mix_6',
        fa: 'آفرین! حالا آماده‌ایم که با پوینتر فلزی روی جدول ترکیبات تمرین کنیم!',
        ku: 'ئافەرین! ئێستا ئامادەین بە نیشاندەرە کانزاییەکە لەسەر خشتەکە ڕاهێنان بکەین!',
      },
    ],
  },
];
