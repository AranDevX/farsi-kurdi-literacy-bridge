import { PAGE_TITLES, PARENT_GUIDES } from '../data/curriculum';
import type { LangMode } from '../types';
import { toPersianDigits } from '../utils/digits';

interface SideDrawerProps {
  open: boolean;
  currentPage: number;
  lang: LangMode;
  chimesEnabled: boolean;
  hideStudio: boolean;
  onClose: () => void;
  onSetLang: (mode: LangMode) => void;
  onToggleChimes: () => void;
  onOpenStudio: () => void;
  onOpenLab: () => void;
  onSelectPage: (page: number) => void;
}

export function SideDrawer({
  open,
  currentPage,
  lang,
  chimesEnabled,
  hideStudio,
  onClose,
  onSetLang,
  onToggleChimes,
  onOpenStudio,
  onOpenLab,
  onSelectPage,
}: SideDrawerProps) {
  const currentTip = PARENT_GUIDES[currentPage - 1] ?? PARENT_GUIDES[0];

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm"
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed top-0 right-0 bottom-0 z-50 w-76 max-w-[86vw] bg-[#fffdf9] shadow-2xl transform transition-transform duration-300 flex flex-col ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="فهرست کتاب تعاملی"
      >
        <div className="p-4 bg-gradient-to-l from-blue-600 to-indigo-600 text-white flex items-center justify-between">
          <div>
            <h2 className="font-black text-base">فهرست کتاب تعاملی</h2>
            <p className="lang-ku text-xs text-blue-100 font-bold">پێڕستی کتێبی کارلێکی</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/20 text-white font-black"
            aria-label="بستن منو"
          >
            ✕
          </button>
        </div>

        <div className="p-3.5 overflow-y-auto flex-1 space-y-4">
          {/* راهنمای والدین ویژه صفحه فعلی */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 space-y-1.5">
            <p className="text-xs font-black text-amber-900">
              💡 راهنمای والدین (صفحه {currentPage}) | ڕێنمایی دایک و باوک
            </p>
            <p className="lang-fa text-xs text-slate-700 font-semibold leading-relaxed">
              {currentTip.fa}
            </p>
            <p className="lang-ku text-xs text-emerald-900 font-semibold leading-relaxed">
              {currentTip.ku}
            </p>
          </div>

          {/* تغییر زبان سه‌حالته */}
          <div className="space-y-1.5">
            <p className="text-xs font-extrabold text-slate-500">زبان راهنما / زمانی ڕێنمایی:</p>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-2xl">
              {(['both', 'fa', 'ku'] as LangMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSetLang(m)}
                  className={
                    lang === m
                      ? 'py-1.5 rounded-xl text-[11px] font-black bg-white text-blue-700 shadow-sm'
                      : 'py-1.5 rounded-xl text-[11px] font-bold text-slate-600'
                  }
                >
                  {m === 'both' ? 'دوزبانه' : m === 'fa' ? 'فارسی' : 'کوردی'}
                </button>
              ))}
            </div>
          </div>

          {/* قطع/وصل افکت‌های صوتی */}
          <button
            type="button"
            onClick={onToggleChimes}
            className="w-full py-2 px-3 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-extrabold flex items-center justify-between"
          >
            <span>🔔 صدای افکت‌ها و تشویق</span>
            <span>{chimesEnabled ? 'روشن' : 'خاموش'}</span>
          </button>

          {/* کلاس ۳۷ نشانه */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLab();
            }}
            className="btn-3d w-full bg-emerald-600 hover:bg-emerald-700 border-emerald-800 text-white py-2.5 px-3 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow"
          >
            <span>🏫</span>
            <span>کلاس ۳۷ نشانه (صدا و شکل)</span>
          </button>

          {/* دکمه استودیو صداگذاری معلم */}
          {!hideStudio && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStudio();
              }}
              className="btn-3d w-full bg-rose-600 hover:bg-rose-700 border-rose-800 text-white py-2.5 px-3 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow"
            >
              <span>🎧</span>
              <span>استودیو صداگذاری و کتابخانه صدا</span>
            </button>
          )}

          {/* فهرست پرش سریع به ۱۲ صفحه */}
          <div className="space-y-1">
            <p className="text-xs font-extrabold text-slate-500 mb-1">رفتن سریع به صفحه:</p>
            <div className="space-y-1">
              {PAGE_TITLES.map((title, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectPage(p);
                    }}
                    className={`w-full text-right px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 ${
                      currentPage === p
                        ? 'bg-blue-100 text-blue-800'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white border text-[10px] flex items-center justify-center shrink-0 tabular-nums">
                      {toPersianDigits(p)}
                    </span>
                    <span className="truncate">{title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
