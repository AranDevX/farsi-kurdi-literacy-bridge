import { PAGE_TITLES } from '../data/curriculum';
import type { QuizQuestionResult, QuizResults } from '../types';
import { toPersianDigits } from '../utils/digits';

interface QuizResultsPanelProps {
  results: QuizResults;
  onGoToPage: (page: number) => void;
}

function groupByPage(results: QuizResults): Map<number, QuizQuestionResult[]> {
  const grouped = new Map<number, QuizQuestionResult[]>();
  Object.values(results).forEach((item) => {
    const list = grouped.get(item.page) ?? [];
    list.push(item);
    grouped.set(item.page, list);
  });
  grouped.forEach((list) => list.sort((a, b) => a.answeredAt - b.answeredAt));
  return grouped;
}

export function QuizResultsPanel({ results, onGoToPage }: QuizResultsPanelProps) {
  const grouped = groupByPage(results);
  const pages = [...grouped.keys()].sort((a, b) => a - b);
  const totalCorrect = Object.values(results).filter((r) => r.correct).length;
  const totalWrong = Object.values(results).filter((r) => !r.correct).length;

  return (
    <div className="notebook-paper rounded-3xl p-4 border-2 border-indigo-200 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm sm:text-base font-black text-slate-800">
          📊 کارنامهٔ پاسخ‌ها | ئەنجامی وەڵامەکان
        </h3>
        <div className="flex items-center gap-1.5 text-[11px] font-black">
          <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full px-2.5 py-1">
            ✅ درست: {toPersianDigits(totalCorrect)}
          </span>
          <span className="bg-rose-100 text-rose-700 border border-rose-200 rounded-full px-2.5 py-1">
            ❌ اشتباه: {toPersianDigits(totalWrong)}
          </span>
        </div>
      </div>

      {!pages.length ? (
        <p className="text-xs font-bold text-slate-500 bg-white/70 rounded-2xl p-3 text-center">
          هنوز به هیچ سؤالی جواب نداده‌ای. بازی‌های صفحه‌های ۱۰ تا ۱۳ را انجام بده تا نتیجه‌ها اینجا
          نشان داده شوند. | هێشتا وەڵامی هیچ پرسیارێکت نەداوە.
        </p>
      ) : (
        <div className="space-y-2.5">
          {pages.map((page) => {
            const items = grouped.get(page) ?? [];
            const correct = items.filter((i) => i.correct).length;
            const wrong = items.length - correct;
            return (
              <div
                key={page}
                className="bg-white/85 rounded-2xl border border-slate-200 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-black text-slate-800 truncate">
                      صفحه {toPersianDigits(page)}: {PAGE_TITLES[page - 1] ?? ''}
                    </p>
                    <p className="text-[10px] font-bold text-slate-500">
                      ✅ {toPersianDigits(correct)} | ❌ {toPersianDigits(wrong)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onGoToPage(page)}
                    className="shrink-0 px-2.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-black"
                  >
                    تمرین دوباره ↩️
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {items.map((item) => (
                    <div
                      key={`${item.page}:${item.questionKey}`}
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 border text-[11px] font-extrabold ${
                        item.correct
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                          : 'bg-rose-50 text-rose-900 border-rose-200'
                      }`}
                    >
                      <span className="truncate">
                        {item.correct ? '✅' : '❌'} {item.label}
                      </span>
                      {item.wrongCount > 0 && (
                        <span className="shrink-0 text-[10px] opacity-80">
                          {toPersianDigits(item.wrongCount)} اشتباه
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
