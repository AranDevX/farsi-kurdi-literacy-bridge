import type { PointerState } from '../types';

interface MetalPointerProps {
  pointer: PointerState;
}

export function MetalPointer({ pointer }: MetalPointerProps) {
  return (
    <div
      id="globalMetalPointer"
      aria-hidden="true"
      className={`metal-pointer ${pointer.visible ? 'ptr-show' : ''} ${
        pointer.tapping ? 'ptr-tap' : ''
      }`}
      style={{ left: `${pointer.x}px`, top: `${pointer.y}px` }}
    >
      <svg viewBox="0 0 160 48" width="150" height="46" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="shaftGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="35%" stopColor="#cbd5e1" />
            <stop offset="68%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
          <linearGradient id="gripGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#991b1b" />
          </linearGradient>
          <radialGradient id="haloGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="12" cy="24" r="11" fill="url(#haloGrad)" className="tip-halo" />
        <circle cx="12" cy="24" r="5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
        <rect
          x="16"
          y="21.5"
          width="38"
          height="5"
          rx="2"
          fill="url(#shaftGrad)"
          stroke="#475569"
          strokeWidth="0.6"
        />
        <rect
          x="52"
          y="20"
          width="36"
          height="8"
          rx="2.5"
          fill="url(#shaftGrad)"
          stroke="#475569"
          strokeWidth="0.7"
        />
        <rect
          x="86"
          y="18.5"
          width="24"
          height="11"
          rx="3"
          fill="url(#shaftGrad)"
          stroke="#334155"
          strokeWidth="0.8"
        />
        <rect
          x="108"
          y="16"
          width="46"
          height="16"
          rx="7"
          fill="url(#gripGrad)"
          stroke="#7f1d1d"
          strokeWidth="1.2"
        />
        <line x1="118" y1="17" x2="118" y2="31" stroke="#fca5a5" strokeWidth="1.3" opacity="0.6" />
        <line x1="127" y1="17" x2="127" y2="31" stroke="#fca5a5" strokeWidth="1.3" opacity="0.6" />
        <line x1="136" y1="17" x2="136" y2="31" stroke="#fca5a5" strokeWidth="1.3" opacity="0.6" />
      </svg>
    </div>
  );
}
