import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export const SHIPPING_FEE_COLUMN_TIP = '所有采购运费已按照运单号合并去重后计算';

export function ExclaimTip({ text, className = '' }: { text: string; className?: string }) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<{ left: number; top: number } | null>(null);
  const showTip = () => {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const half = 160;
    const left = Math.min(Math.max(rect.left + rect.width / 2, half), window.innerWidth - half);
    setTip({ left, top: rect.top - 8 });
  };
  const hideTip = () => setTip(null);
  return (
    <>
      <span
        ref={anchorRef}
        className={`pt-exclaim-tip-icon${className ? ` ${className}` : ''}`}
        role="img"
        aria-label={text}
        tabIndex={0}
        onMouseEnter={showTip}
        onMouseLeave={hideTip}
        onFocus={showTip}
        onBlur={hideTip}
        onClick={(event) => event.stopPropagation()}
      >
        !
      </span>
      {tip
        ? createPortal(
            <span className="pt-exclaim-tip" role="tooltip" style={{ left: tip.left, top: tip.top }}>
              {text}
            </span>,
            document.body,
          )
        : null}
    </>
  );
}
