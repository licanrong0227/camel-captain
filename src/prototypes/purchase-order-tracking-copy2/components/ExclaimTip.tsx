import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export const WAYBILL_RULE_TIP =
  `按采购数量比例：按各商品采购数量占比自动分摊，尾差并入分摊额最大的一行。
按商品成本金额比例：按各商品成本金额占比自动分摊，尾差并入分摊额最大的一行。
手工指定：逐行填写分摊金额，合计须等于运费池净额。`;
export const SHIPPING_FEE_COLUMN_TIP =
  '仅分摊采购侧运费（不含国际运费）；按运单分摊到商品行与订单，同月退费直接冲减原运单分摊，次月退费记入发生月并回溯关联原采购记录';
export const FREIGHT_ADJUST_COLUMN_TIP =
  '次月发生的退费 / 退运费按分摊流水记入发生月，并回溯关联原采购记录，负数红字展示';
export const GOODS_REFUND_COLUMN_TIP =
  '商品退款按采购单退款记录归集：指定商品退款直接冲减对应商品成本；整单退款按商品成本金额比例分摊，尾差计入成本金额最大行；同月退款冲减原商品成本，跨月退款记入发生月并回溯关联原采购单（报表中列示在原采购单行），负数红字展示';
export const RETURN_SHIPPING_COLUMN_TIP =
  '退货退款时填写的退货运费，按退款分摊口径摊入对应商品成本（指定商品退款摊入该商品；整单退款按商品成本金额比例分摊、尾差计入成本金额最大行），不区分同月 / 跨月';

function TipIcon({ text, symbol, className = '' }: { text: string; symbol: string; className?: string }) {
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
        {symbol}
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

export function ExclaimTip({ text, className = '' }: { text: string; className?: string }) {
  return <TipIcon text={text} symbol="!" className={className} />;
}

export function QuestionTip({ text, className = '' }: { text: string; className?: string }) {
  return <TipIcon text={text} symbol="?" className={className} />;
}
