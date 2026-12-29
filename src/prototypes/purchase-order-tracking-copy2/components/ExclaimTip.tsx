import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export const SHIPPING_FEE_COLUMN_TIP =
  '仅分摊采购侧运费（不含国际运费）；按运单分摊到商品行与订单，过对账日的调整记入下期冲抵';
export const FREIGHT_ADJUST_COLUMN_TIP =
  '对账日后发生的退款 / 退运费 / 商品成本调整，按分摊流水记入下期冲抵';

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
