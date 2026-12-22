import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PurchaseBenefitDialog from '../../batch-image-white-bg-copy/PurchaseBenefitDialog';
import './credit-tip.css';

const CREDIT_VALUES = [1280, 1160, 1025, 940, 860];
const CREDIT_REFRESH_DELAY = 600;

let creditIndex = 0;
let creditRefreshing = false;
const creditListeners = new Set<() => void>();

const emitCreditChange = () => {
  creditListeners.forEach((listener) => listener());
};

const refreshCredits = () => {
  if (creditRefreshing) return;
  creditRefreshing = true;
  emitCreditChange();
  window.setTimeout(() => {
    creditIndex = (creditIndex + 1) % CREDIT_VALUES.length;
    creditRefreshing = false;
    emitCreditChange();
  }, CREDIT_REFRESH_DELAY);
};

const RefreshIcon: React.FC<{ spinning: boolean }> = ({ spinning }) => (
  <svg
    className={`ep-credit-refresh-icon${spinning ? ' is-spinning' : ''}`}
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="23 4 23 10 17 10" />
    <polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);

interface CreditTipProps {
  costText: React.ReactNode;
  align?: 'right' | 'center';
  children: React.ReactNode;
}

const CreditTip: React.FC<CreditTipProps> = ({ costText, align = 'right', children }) => {
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [pos, setPos] = useState<{ right?: number; left?: number; bottom: number; arrowShift?: number } | null>(
    null,
  );
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((value) => value + 1);
    creditListeners.add(listener);
    return () => {
      creditListeners.delete(listener);
    };
  }, []);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    },
    [],
  );

  const updatePos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const bottom = window.innerHeight - rect.top + 10;
    if (align === 'center') {
      const center = rect.left + rect.width / 2;
      const half = 110;
      const minCenter = half + 8;
      const maxCenter = Math.max(minCenter, window.innerWidth - half - 8);
      const clamped = Math.min(Math.max(center, minCenter), maxCenter);
      setPos({ left: clamped, bottom, arrowShift: center - clamped });
    } else {
      setPos({ right: window.innerWidth - rect.right, bottom });
    }
  }, [align]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const show = () => {
    clearCloseTimer();
    updatePos();
    setOpen(true);
  };

  const scheduleHide = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, 160);
  };

  useEffect(() => {
    if (!open) return;
    const onViewportChange = () => updatePos();
    window.addEventListener('scroll', onViewportChange, true);
    window.addEventListener('resize', onViewportChange);
    return () => {
      window.removeEventListener('scroll', onViewportChange, true);
      window.removeEventListener('resize', onViewportChange);
    };
  }, [open, updatePos]);

  const credits = CREDIT_VALUES[creditIndex];
  const popStyle = pos
    ? align === 'center'
      ? { left: pos.left, bottom: pos.bottom, transform: 'translateX(-50%)' }
      : { right: pos.right, bottom: pos.bottom }
    : undefined;

  return (
    <span
      ref={triggerRef}
      className="ep-credit-trigger"
      onMouseEnter={show}
      onMouseLeave={scheduleHide}
    >
      {children}
      {open &&
        pos &&
        createPortal(
          <div
            className={`ep-credit-pop${align === 'center' ? ' ep-credit-pop--center' : ''}`}
            role="tooltip"
            style={popStyle}
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleHide}
          >
            <div className="ep-credit-pop__cost">{costText}</div>
            <div className="ep-credit-pop__row ep-credit-pop__row--credits">
              <span className="ep-credit-pop__label">当前积分</span>
              <span className="ep-credit-pop__value">{credits}</span>
              <button
                type="button"
                className="ep-credit-pop__refresh"
                aria-label="刷新当前积分"
                disabled={creditRefreshing}
                onClick={refreshCredits}
              >
                <RefreshIcon spinning={creditRefreshing} />
              </button>
            </div>
            <div className="ep-credit-pop__row ep-credit-pop__row--recharge">
              <span className="ep-credit-pop__hint">积分不足？</span>
              <button
                type="button"
                className="ep-credit-pop__recharge"
                onClick={() => {
                  setOpen(false);
                  setPurchaseOpen(true);
                }}
              >
                去充值
              </button>
            </div>
            <span
              className="ep-credit-pop__arrow"
              aria-hidden="true"
              style={align === 'center' ? { left: `calc(50% + ${pos.arrowShift ?? 0}px)` } : undefined}
            />
          </div>,
          document.body,
        )}
      {purchaseOpen && <PurchaseBenefitDialog onClose={() => setPurchaseOpen(false)} />}
    </span>
  );
};

export default CreditTip;
