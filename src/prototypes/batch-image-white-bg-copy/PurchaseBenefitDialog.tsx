import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import './purchase-benefit.css';

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const ChevronDown = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const CheckBadge = () => (
  <span className="biw-pb-check-badge">
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4 12.5 9.5 18 20 6.5" />
    </svg>
  </span>
);

const HelpIcon = () => <span className="biw-pb-help-icon">?</span>;

const QUANTITY_OPTIONS = ['50点', '1000点', '3000点', '10000点', '50000点'];
const ACTIVE_QUANTITY = '50点';
const STORE_TERMS: { label: string; discount: string | null }[] = [
  { label: '1月', discount: null },
  { label: '3月', discount: null },
  { label: '6月', discount: '9.5折' },
  { label: '1年', discount: '9折' },
  { label: '2年', discount: '8.5折' },
  { label: '3年', discount: '8折' },
];
const ACTIVE_TERM = '1年';

type ItemKey = 'ai' | 'shop';

const StepBar = () => (
  <div className="biw-pb-steps">
    <div className="biw-pb-step is-active">
      <span className="biw-pb-step-num">1</span>
      <span className="biw-pb-step-label">选择</span>
    </div>
    <span className="biw-pb-step-line" />
    <div className="biw-pb-step">
      <span className="biw-pb-step-num">2</span>
      <span className="biw-pb-step-label">支付</span>
    </div>
    <span className="biw-pb-step-line" />
    <div className="biw-pb-step">
      <span className="biw-pb-step-num">3</span>
      <span className="biw-pb-step-label">完成</span>
    </div>
  </div>
);

interface PurchaseBenefitDialogProps {
  onClose: () => void;
}

const PurchaseBenefitDialog: React.FC<PurchaseBenefitDialogProps> = ({ onClose }) => {
  const [selectedItem, setSelectedItem] = useState<ItemKey>('ai');

  return createPortal(
    <div className="biw-pb-overlay">
      <div className="biw-pb-modal" role="dialog" aria-modal="true" aria-label="购买权益">
        <header className="biw-pb-modal-header">
          <span className="biw-pb-modal-title">购买权益</span>
          <button type="button" className="biw-pb-close" aria-label="关闭" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>

        <div className="biw-pb-body">
          <StepBar />

          <div className="biw-pb-brand-row">
            <div className="biw-pb-brand-right">
              <span className="biw-pb-currency">
                CNY
                <ChevronDown />
              </span>
              <span className="biw-pb-member-est">
                会员估算
                <HelpIcon />
              </span>
            </div>
          </div>

          <div className="biw-pb-section-label">购买项目</div>

          <div className="biw-pb-items">
            <div
              className={'biw-pb-item' + (selectedItem === 'ai' ? ' is-active' : '')}
              onClick={() => setSelectedItem('ai')}
            >
              {selectedItem === 'ai' && <CheckBadge />}
              <span className="biw-pb-item-icon">A</span>
              <span className="biw-pb-item-name">AI算力</span>
            </div>
            <div
              className={'biw-pb-item' + (selectedItem === 'shop' ? ' is-active' : '')}
              onClick={() => setSelectedItem('shop')}
            >
              {selectedItem === 'shop' && <CheckBadge />}
              <span className="biw-pb-item-icon">店</span>
              <span className="biw-pb-item-name">店铺数量</span>
            </div>
          </div>

          <div className="biw-pb-panel">
            <div className="biw-pb-panel-card">
              <span className="biw-pb-item-icon biw-pb-item-icon--lg">
                {selectedItem === 'ai' ? 'A' : '店'}
              </span>
              <span className="biw-pb-panel-card-name">{selectedItem === 'ai' ? 'AI算力' : '店铺数量'}</span>
              {selectedItem === 'shop' && (
                <div className="biw-pb-numbox-row">
                  <span className="biw-pb-numbox-label">数量</span>
                  <span className="biw-pb-numbox">
                    <span className="biw-pb-numbox-value">1</span>
                    <span className="biw-pb-numbox-spinners">
                      <span className="biw-pb-numbox-spinner">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 15 12 9 18 15" /></svg>
                      </span>
                      <span className="biw-pb-numbox-spinner">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                      </span>
                    </span>
                  </span>
                </div>
              )}
            </div>
            <div className="biw-pb-panel-content">
              <div className="biw-pb-qty-label">{selectedItem === 'ai' ? '数量' : '期限'}</div>
              <div className="biw-pb-chips">
                {selectedItem === 'ai'
                  ? QUANTITY_OPTIONS.map((opt) => (
                      <span key={opt} className="biw-pb-chip-wrap">
                        <span className={'biw-pb-chip' + (opt === ACTIVE_QUANTITY ? ' is-active' : '')}>{opt}</span>
                      </span>
                    ))
                  : STORE_TERMS.map((term) => (
                      <span key={term.label} className="biw-pb-chip-wrap">
                        <span className={'biw-pb-chip' + (term.label === ACTIVE_TERM ? ' is-active' : '')}>{term.label}</span>
                        {term.discount && <span className="biw-pb-chip-badge">{term.discount}</span>}
                      </span>
                    ))}
              </div>
              <div className="biw-pb-price">
                <span className="biw-pb-price-symbol">¥</span>
                <span className="biw-pb-price-value">{selectedItem === 'ai' ? '1.75' : '214.92'}</span>
              </div>
            </div>
          </div>

          <div className="biw-pb-footer">
            <button type="button" className="biw-pb-submit">提交订单</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default PurchaseBenefitDialog;
