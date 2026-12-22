import React, { useMemo, useState } from 'react';
import { Check, Crown, Gift, Ticket } from 'lucide-react';
import type { MemberSub } from '../components/Shell';
import { Modal, Tag, useToast } from '../components/ui';
import {
  CLAIM_COUPONS,
  CouponCard,
  EXCHANGE_COUPONS,
  MEMBER_COMPARE,
  MEMBER_OPEN_RECORD,
  MEMBER_PLANS,
  MemberPlan,
  MY_COUPONS,
  MY_RIGHTS,
} from '../data';

interface ProfileMemberPageProps {
  sub: MemberSub;
  onSubChange: (sub: MemberSub) => void;
}

const MEMBER_TABS: Array<{ value: MemberSub; label: string }> = [
  { value: 'rights', label: '我的权益' },
  { value: 'package', label: '会员套餐' },
  { value: 'coupon', label: '优惠券' },
];

function couponActionDisabled(card: CouponCard): boolean {
  return card.state === 'used' || card.state === 'expired' || card.state === 'limit';
}

export default function ProfileMemberPage({ sub, onSubChange }: ProfileMemberPageProps) {
  const showToast = useToast();
  const [packageMode, setPackageMode] = useState<'package' | 'single'>('package');
  const [buyPlan, setBuyPlan] = useState<MemberPlan | null>(null);
  const [extraCoupons, setExtraCoupons] = useState<CouponCard[]>([]);
  const [claimedIds, setClaimedIds] = useState<string[]>([]);
  const [exchangedIds, setExchangedIds] = useState<string[]>([]);
  const [exchangeTarget, setExchangeTarget] = useState<CouponCard | null>(null);

  const myCoupons = useMemo(() => [...extraCoupons, ...MY_COUPONS], [extraCoupons]);

  const handleClaim = (card: CouponCard) => {
    if (claimedIds.includes(card.id)) return;
    setClaimedIds((prev) => [...prev, card.id]);
    setExtraCoupons((prev) => [
      {
        ...card,
        id: `my-${card.id}`,
        state: 'available',
        action: '去使用',
      },
      ...prev,
    ]);
    showToast('领取成功');
  };

  const confirmExchange = () => {
    if (!exchangeTarget) return;
    const card = exchangeTarget;
    setExchangedIds((prev) => [...prev, card.id]);
    setExtraCoupons((prev) => [
      {
        ...card,
        id: `my-${card.id}`,
        state: 'available',
        action: '去使用',
        cost: undefined,
      },
      ...prev,
    ]);
    setExchangeTarget(null);
    showToast('兑换成功');
  };

  const handleBuy = (plan: MemberPlan) => {
    if (plan.name === '免费会员') {
      showToast('当前已是免费会员', 'info');
      return;
    }
    setBuyPlan(plan);
  };

  const renderCouponCard = (
    card: CouponCard,
    options?: { claimed?: boolean; exchanged?: boolean; onClick?: () => void },
  ) => {
    const disabled = couponActionDisabled(card) || Boolean(options?.claimed) || Boolean(options?.exchanged);
    const label = options?.claimed ? '已领取' : options?.exchanged ? '已兑换' : card.action || '';
    const stateClass =
      card.state === 'used' || card.state === 'expired' || card.state === 'limit' || options?.claimed || options?.exchanged
        ? 'is-muted'
        : '';
    return (
      <div className={`se-coupon-card ${stateClass}`} key={card.id}>
        <div className="se-coupon-left">
          <span className="se-coupon-amount">{card.amount}</span>
          <span className="se-coupon-unit">{card.unit}</span>
        </div>
        <div className="se-coupon-body">
          <div className="se-coupon-type">{card.type}</div>
          {card.lines.map((line, index) => (
            <div className="se-coupon-line" key={index}>
              {line}
            </div>
          ))}
          {card.cost ? <div className="se-coupon-cost">{card.cost}</div> : null}
          <button
            type="button"
            className={`se-btn se-btn--mini ${disabled ? '' : 'se-btn--primary'} se-coupon-action`}
            disabled={disabled}
            onClick={() => {
              if (disabled) return;
              if (options?.onClick) {
                options.onClick();
                return;
              }
              if (sub === 'coupon' && card.state === 'available') {
                onSubChange('package');
                showToast('已选择优惠券');
              }
            }}
          >
            {label}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="se-card se-profile-panel">
      <div className="se-line-tabs se-member-tabs">
        {MEMBER_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            className={`se-line-tab ${sub === tab.value ? 'is-active' : ''}`}
            onClick={() => onSubChange(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ===================== 我的权益 ===================== */}
      {sub === 'rights' ? (
        <div className="se-member-body">
          <div className="se-member-summary">
            <div className="se-member-summary-main">
              <span className="se-member-crown">
                <Crown size={18} strokeWidth={2} />
              </span>
              <div className="se-member-summary-text">
                <div className="se-member-summary-title">至尊会员</div>
                <div className="se-member-summary-desc">到期日：2026-12-25 23:59:59</div>
              </div>
            </div>
            <button type="button" className="se-btn se-btn--primary" onClick={() => onSubChange('package')}>
              续费/升级
            </button>
          </div>

          <div className="se-section-title">会员开通记录</div>
          <div className="se-table-scroll">
            <table className="se-table se-data-table">
              <thead>
                <tr>
                  <th>订单编号</th>
                  <th>会员等级</th>
                  <th>服务时间</th>
                  <th>开通状态</th>
                </tr>
              </thead>
              <tbody>
                {MEMBER_OPEN_RECORD.map((record) => (
                  <tr key={record.orderNo}>
                    <td>{record.orderNo}</td>
                    <td>{record.level}</td>
                    <td>{record.period}</td>
                    <td>
                      <Tag type="success">{record.status}</Tag>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="se-inline-total">共 {MEMBER_OPEN_RECORD.length} 条</div>

          <div className="se-section-title se-rights-main-title">会员权益</div>
          <div className="se-rights-list">
            {MY_RIGHTS.map((group) => (
              <div className="se-rights-group" key={group.title}>
                <div className="se-rights-group-title">{group.title}</div>
                <div className="se-rights-grid">
                  {group.items.map((item) => (
                    <div className="se-right-item" key={item.label}>
                      <div className="se-right-item-label">{item.label}</div>
                      {item.isSwitch ? (
                        <div className="se-right-item-switch-row">
                          <span className={`se-mini-switch ${item.on ? 'is-on' : ''}`}>
                            <span className="se-mini-switch__dot" />
                          </span>
                          <span className="se-right-item-value">{item.value}</span>
                        </div>
                      ) : (
                        <div className="se-right-item-value">{item.value}</div>
                      )}
                      {!item.isSwitch && item.ratio !== undefined ? (
                        <div className="se-right-progress">
                          <div className="se-right-progress__bar" style={{ width: `${Math.max(0, Math.min(100, item.ratio))}%` }} />
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* ===================== 会员套餐 ===================== */}
      {sub === 'package' ? (
        <div className="se-member-body">
          <div className="se-steps">
            <div className="se-step is-active">
              <span className="se-step__num">1</span>
              <span className="se-step__label">选择</span>
            </div>
            <span className="se-step__line" />
            <div className="se-step">
              <span className="se-step__num">2</span>
              <span className="se-step__label">支付</span>
            </div>
            <span className="se-step__line" />
            <div className="se-step">
              <span className="se-step__num">3</span>
              <span className="se-step__label">完成</span>
            </div>
          </div>

          <div className="se-package-head">
            <div className="se-package-mode-tabs">
              <button
                type="button"
                className={`se-package-mode-tab ${packageMode === 'package' ? 'is-active' : ''}`}
                onClick={() => setPackageMode('package')}
              >
                会员套餐
              </button>
              <button
                type="button"
                className={`se-package-mode-tab ${packageMode === 'single' ? 'is-active' : ''}`}
                onClick={() => setPackageMode('single')}
              >
                单独购买
              </button>
            </div>
            <div className="se-member-estimate">
              <span className="se-member-estimate__label">会员估算</span>
              <span className="se-member-estimate__value">VIP0</span>
            </div>
          </div>

          {packageMode === 'package' ? (
            <>
              <div className="se-plan-grid">
                {MEMBER_PLANS.map((plan, index) => (
                  <div className="se-plan-card" key={`${plan.name}-${index}`}>
                    <div className="se-plan-card__top">
                      <span className="se-plan-vip">{plan.vip}</span>
                      <span className="se-plan-name">{plan.name}</span>
                    </div>
                    <div className="se-plan-desc">{plan.desc || '-'}</div>
                    <div className="se-plan-price">{plan.price}</div>
                    <div className="se-plan-month">{plan.month || '\u00a0'}</div>
                    <button type="button" className="se-btn se-btn--primary se-plan-buy" onClick={() => handleBuy(plan)}>
                      立即购买
                    </button>
                  </div>
                ))}
              </div>

              <div className="se-section-title se-compare-title">会员权益对比</div>
              <div className="se-table-scroll">
                <table className="se-table se-compare-table">
                  <thead>
                    <tr>
                      <th className="se-compare-name-col">权益</th>
                      {MEMBER_PLANS.map((plan, index) => (
                        <th key={`${plan.name}-${index}`}>{plan.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {MEMBER_COMPARE.map((row, index) =>
                      row.group ? (
                        <tr className="se-compare-group-row" key={`group-${row.group}-${index}`}>
                          <td colSpan={MEMBER_PLANS.length + 1}>{row.group}</td>
                        </tr>
                      ) : (
                        <tr key={`${row.name}-${index}`}>
                          <td className="se-compare-name-col">{row.name}</td>
                          {(row.values || []).map((value, idx) => (
                            <td key={idx} className={value === '-' ? 'is-empty' : ''}>
                              {value}
                            </td>
                          ))}
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="se-empty se-empty--panel">暂无数据</div>
          )}
        </div>
      ) : null}

      {/* ===================== 优惠券 ===================== */}
      {sub === 'coupon' ? (
        <div className="se-member-body">
          <div className="se-section-title se-coupon-section-title">
            <Ticket size={16} strokeWidth={1.9} />
            我的优惠券
          </div>
          <div className="se-coupon-grid">
            {myCoupons.map((card) => renderCouponCard(card))}
          </div>

          <div className="se-section-title se-coupon-section-title">
            <Gift size={16} strokeWidth={1.9} />
            可领取优惠券
          </div>
          <div className="se-coupon-grid">
            {CLAIM_COUPONS.map((card) =>
              renderCouponCard(card, {
                claimed: claimedIds.includes(card.id),
                onClick: () => handleClaim(card),
              }),
            )}
          </div>

          <div className="se-section-title se-coupon-section-title">
            <Check size={16} strokeWidth={1.9} />
            优惠券兑换
          </div>
          <div className="se-coupon-grid">
            {EXCHANGE_COUPONS.map((card) =>
              renderCouponCard(card, {
                exchanged: exchangedIds.includes(card.id),
                onClick: () => setExchangeTarget(card),
              }),
            )}
          </div>
        </div>
      ) : null}

      {buyPlan ? (
        <Modal
          title="购买会员"
          width={460}
          onClose={() => setBuyPlan(null)}
          footer={
            <>
              <button type="button" className="se-btn" onClick={() => setBuyPlan(null)}>
                取消
              </button>
              <button
                type="button"
                className="se-btn se-btn--primary"
                onClick={() => {
                  setBuyPlan(null);
                  showToast('购买成功');
                }}
              >
                确认支付
              </button>
            </>
          }
        >
          <div className="se-buy-plan-box">
            <div className="se-buy-plan-row">
              <span className="se-buy-plan-label">会员套餐</span>
              <span className="se-buy-plan-value">{buyPlan.name}</span>
            </div>
            <div className="se-buy-plan-row">
              <span className="se-buy-plan-label">服务时长</span>
              <span className="se-buy-plan-value">1 年</span>
            </div>
            <div className="se-buy-plan-row">
              <span className="se-buy-plan-label">应付金额</span>
              <span className="se-buy-plan-value se-buy-plan-price">{buyPlan.price}</span>
            </div>
          </div>
        </Modal>
      ) : null}

      {exchangeTarget ? (
        <Modal
          title="优惠券兑换"
          width={420}
          onClose={() => setExchangeTarget(null)}
          footer={
            <>
              <button type="button" className="se-btn" onClick={() => setExchangeTarget(null)}>
                取消
              </button>
              <button type="button" className="se-btn se-btn--primary" onClick={confirmExchange}>
                确认兑换
              </button>
            </>
          }
        >
          <div className="se-confirm-box">
            <span className="se-confirm-icon">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="#e6a23c" />
                <path d="M12 7v6M12 16.2v.2" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            <span>
              确认使用 {exchangeTarget.cost} 兑换「{exchangeTarget.amount}
              {exchangeTarget.unit}」优惠券吗？
            </span>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
