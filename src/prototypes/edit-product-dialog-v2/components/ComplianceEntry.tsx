import React, { useState } from 'react';
import { HelpCircle, ShieldAlert, ShieldCheck } from 'lucide-react';
import CreditTip from './CreditTip';
import { fmtTime, summarize, type ComplianceItemRun } from '../lib/compliance';

interface Props {
  checking: boolean;
  checkingBadge?: boolean;
  hasRecord: boolean;
  passed: boolean;
  items: ComplianceItemRun[];
  onDetect: () => void;
  onViewRecords: () => void;
}

const DetectIcon = () => (
  <svg className="ep-c-detect__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ep-c-wand-grad" x1="2" y1="22" x2="22" y2="2" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#2B96FF" />
        <stop offset="38%" stopColor="#B149FF" />
        <stop offset="100%" stopColor="#FF3AB0" />
      </linearGradient>
    </defs>
    <g stroke="url(#ep-c-wand-grad)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72" />
      <path d="m14 7 3 3" />
      <path d="M5 6v4" />
      <path d="M19 14v4" />
      <path d="M10 2v2" />
      <path d="M7 8H3" />
      <path d="M21 16h-4" />
      <path d="M11 3H9" />
    </g>
  </svg>
);

export default function ComplianceEntry({
  checking,
  checkingBadge = false,
  hasRecord,
  passed,
  items,
  onDetect,
  onViewRecords,
}: Props) {
  const [tip, setTip] = useState<{ right: number; top: number } | null>(null);
  const summary = summarize(items);
  const checkedAt = items.reduce((max, item) => Math.max(max, item.at), 0);
  const showRecords = hasRecord || checkingBadge;
  const showTip = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    setTip({ right: window.innerWidth - rect.right, top: rect.top - 8 });
  };
  return (
    <div className="ep-c-entry">
      {showRecords && (
        <button
          type="button"
          className="ep-c-records-btn"
          data-annotation-id="compliance-records"
          aria-label="检测记录"
          onClick={onViewRecords}
        >
          <span>检测记录</span>
          <span
            className={`ep-c-records-badge ${
              checkingBadge ? 'is-checking' : passed ? 'is-pass' : 'is-issue'
            }`}
            onMouseEnter={(e) => showTip(e.currentTarget)}
            onMouseLeave={() => setTip(null)}
          >
            {checkingBadge ? (
              <span className="ep-c-spin" aria-hidden="true">
                {Array.from({ length: 12 }).map((_, index) => (
                  <span
                    key={index}
                    style={{ transform: `rotate(${index * 30}deg)`, animationDelay: `${index * 0.083}s` }}
                  />
                ))}
              </span>
            ) : passed ? (
              <ShieldCheck size={11} strokeWidth={2.6} />
            ) : (
              <ShieldAlert size={11} strokeWidth={2.6} />
            )}
            <span>{checkingBadge ? '检测中' : passed ? '通过' : '未通过'}</span>
          </span>
        </button>
      )}
      {showRecords && tip && (
        <div className="ep-c-records-tip" role="tooltip" style={{ right: tip.right, top: tip.top }}>
          <div className="ep-c-records-tip__title">
            商品合规检测 · {checkingBadge ? '检测中' : passed ? '已通过' : '未通过'}
          </div>
          <div className="ep-c-records-tip__text">
            {checkingBadge ? '正在检测材质、尺码、知识产权等 6 项，完成后自动更新结果' : summary.text}
          </div>
          <div className="ep-c-records-tip__meta">
            {checkingBadge
              ? '完成后自动更新检测结果 · 点击查看检测进度'
              : `检测时间 ${fmtTime(checkedAt)} · 点击查看检测结果`}
          </div>
        </div>
      )}
      <CreditTip
        costText={
          <>
            单个商品检测消耗 xx 算力
            <br />
            每检测一张图片额外消耗 xx 算力
          </>
        }
      >
        <button
          type="button"
          className="ep-c-detect"
          data-annotation-id="compliance-entry"
          disabled={checking}
          aria-busy={checking}
          aria-label="商品合规检测"
          onClick={onDetect}
        >
          {checking ? (
            <>
              <span className="ep-c-spin" aria-hidden="true">
                {Array.from({ length: 12 }).map((_, index) => (
                  <span
                    key={index}
                    style={{ transform: `rotate(${index * 30}deg)`, animationDelay: `${index * 0.083}s` }}
                  />
                ))}
              </span>
              <span className="ep-c-detect__text">检测中</span>
            </>
          ) : (
            <>
              <DetectIcon />
              <span className="ep-c-detect__text">商品合规检测</span>
              <span className="ep-c-help" aria-hidden="true">
                <HelpCircle size={14} />
              </span>
            </>
          )}
        </button>
      </CreditTip>
    </div>
  );
}
