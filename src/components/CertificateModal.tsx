import { useState } from 'react';

import certTrophy from '../assets/images/certificate_trophy_badge_1796084222297.jpg';
import { toPersianDigits } from '../utils/digits';

const CERT_TROPHY_SRC = certTrophy;

interface CertificateModalProps {
  open: boolean;
  stars: number;
  studentName: string;
  onChangeName: (name: string) => void;
  onClose: () => void;
  onCelebrate: () => void;
}

export function CertificateModal({
  open,
  stars,
  studentName,
  onChangeName,
  onClose,
  onCelebrate,
}: CertificateModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="کارنامه ستاره‌دار قهرمان"
    >
      <div className="bg-gradient-to-b from-amber-50 via-[#fffdf7] to-sky-50 rounded-[30px] max-w-md w-full p-6 border-4 border-amber-300 shadow-2xl text-center space-y-4 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white text-slate-600 font-black shadow-sm"
          aria-label="بستن"
        >
          ✕
        </button>

        <div className="w-40 h-28 mx-auto rounded-2xl overflow-hidden border-2 border-amber-200 bg-amber-50 flex items-center justify-center shadow-sm">
          {!imgFailed ? (
            <img
              src={CERT_TROPHY_SRC}
              alt="نشان قهرمانی ستاره طلایی"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-5xl">🏆</span>
          )}
        </div>

        <h3 className="text-xl font-black text-amber-900">کارنامه ستاره‌دار قهرمان</h3>
        <input
          type="text"
          value={studentName}
          placeholder="نام قشنگت را بنویس / ناوت بنووسە..."
          onChange={(e) => onChangeName(e.target.value)}
          className="text-center font-extrabold text-slate-800 bg-white border-2 border-amber-300 rounded-2xl px-4 py-2 text-sm outline-none w-64 max-w-full"
        />
        <div className="bg-white rounded-2xl p-4 border-2 border-amber-200 shadow-sm">
          <div className="text-4xl font-black text-amber-500 tabular-nums">
            ⭐ {toPersianDigits(stars)}
          </div>
          <div className="text-xs font-bold text-slate-500 mt-1">ستاره‌های من | ئەستێرەکانم</div>
        </div>
        <p className="bg-sky-100 text-sky-900 text-xs font-extrabold p-3 rounded-2xl">
          📸 از این کارنامه اسکرین‌شات بگیر و برای معلم مهربانت در گروه «شاد» بفرست!
        </p>
        <button
          type="button"
          onClick={onCelebrate}
          className="btn-3d bg-amber-400 border-amber-600 text-amber-950 px-6 py-2 rounded-2xl font-black text-sm"
        >
          🎉 جشن بگیر!
        </button>
      </div>
    </div>
  );
}
