import React, { useRef } from 'react';

interface DraggableCardProps {
  label: string;
  className?: string;
  onTap?: () => void;
  onDrop?: (hitElement: Element) => void;
}

export function DraggableCard({
  label,
  className = 'flashcard px-5 py-2 text-3xl font-black flex items-center justify-center',
  onTap,
  onDrop,
}: DraggableCardProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    sx: number;
    sy: number;
    dragging: boolean;
    ghost: HTMLDivElement | null;
  }>({ sx: 0, sy: 0, dragging: false, ghost: null });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const el = elRef.current;
    if (!el) return;
    dragStateRef.current.sx = e.clientX;
    dragStateRef.current.sy = e.clientY;
    dragStateRef.current.dragging = false;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = elRef.current;
    if (!el || !el.hasPointerCapture(e.pointerId)) return;
    const st = dragStateRef.current;
    if (!st.dragging && (Math.abs(e.clientX - st.sx) > 8 || Math.abs(e.clientY - st.sy) > 8)) {
      st.dragging = true;
      const ghost = document.createElement('div');
      ghost.className = 'flashcard drag-ghost px-5 py-2 text-3xl font-black text-center';
      const span = document.createElement('span');
      span.className = 'baseline-text';
      span.textContent = label;
      ghost.appendChild(span);
      document.body.appendChild(ghost);
      st.ghost = ghost;
      el.style.opacity = '0.35';
    }
    if (st.dragging && st.ghost) {
      st.ghost.style.left = `${e.clientX}px`;
      st.ghost.style.top = `${e.clientY}px`;
    }
  };

  const finish = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = elRef.current;
    if (!el || !el.hasPointerCapture(e.pointerId)) return;
    try {
      el.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const st = dragStateRef.current;
    if (st.ghost) {
      st.ghost.remove();
      st.ghost = null;
    }
    el.style.opacity = '1';
    if (!st.dragging) {
      onTap?.();
    } else {
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      if (hit) onDrop?.(hit);
    }
    st.dragging = false;
  };

  return (
    <div
      ref={elRef}
      role="button"
      tabIndex={0}
      className={className}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onTap?.();
        }
      }}
    >
      <span className="baseline-text">{label}</span>
    </div>
  );
}
