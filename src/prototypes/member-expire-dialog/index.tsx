/**
 * @name 会员到期提醒弹窗
 */

import React, { useEffect, useState } from 'react';
import { AlignJustify, Bell, CircleHelp, Crown, LayoutGrid, Sun } from 'lucide-react';
import './style.css';
import logo from './assets/logo.png';
import avatar from './assets/avatar.png';

type RemainDays = 0 | 1 | 7 | 15;

const MEMBER_NAME = '铜牌会员';

const REMAIN_OPTIONS: { days: RemainDays; expireAt: string }[] = [
  { days: 1, expireAt: '2026-12-02 18:16:59' },
  { days: 7, expireAt: '2026-12-08 18:16:59' },
  { days: 15, expireAt: '2026-12-16 18:16:59' },
  { days: 0, expireAt: '2026-12-01 18:16:59' },
];

const NAV_ITEMS = ['首页', '商品', '交易', '报表', '采购', '物流', '系统', '工具箱'];

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.14" />
      <path d="M12 7.2v5.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="16.4" r="1" fill="currentColor" />
    </svg>
  );
}

function AppBackdrop() {
  return (
    <div className="med-backdrop">
      <header className="med-navbar">
        <div className="med-logo-area">
          <img className="med-logo" src={logo} alt="骆驼队长" />
        </div>
        <span className="med-nav-divider">|</span>
        <nav className="med-nav">
          {NAV_ITEMS.map((item, index) => (
            <span key={item} className={`med-nav-item${index === 0 ? ' is-active' : ''}`}>
              {item}
            </span>
          ))}
        </nav>
        <div className="med-tools">
          <span className="med-tool med-tool--task">
            <LayoutGrid size={15} />
            <span>任务管理器</span>
          </span>
          <span className="med-tool"><Sun size={18} /></span>
          <span className="med-tool"><AlignJustify size={18} /></span>
          <span className="med-tool"><CircleHelp size={18} /></span>
          <span className="med-tool med-tool--bell">
            <Bell size={18} />
            <span className="med-bell-dot">1</span>
          </span>
          <span className="med-vip"><Crown size={12} />{MEMBER_NAME}</span>
          <span className="med-avatar-wrap">
            <img className="med-avatar" src={avatar} alt="用户头像" />
            <span className="med-avatar-caret">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </span>
        </div>
      </header>

      <main className="med-main">
        <div className="med-crumb">首页 / 经营概览</div>
        <div className="med-card-row">
          {[0, 1, 2, 3].map((item) => (
            <div className="med-skeleton-card" key={item}>
              <span className="med-skeleton-line med-skeleton-line--label" />
              <span className="med-skeleton-line med-skeleton-line--value" />
              <span className="med-skeleton-line med-skeleton-line--hint" />
            </div>
          ))}
        </div>
        <div className="med-skeleton-panel">
          <div className="med-skeleton-panel-head">
            <span className="med-skeleton-line med-skeleton-line--title" />
            <span className="med-skeleton-pill" />
          </div>
          <div className="med-skeleton-chart">
            {[42, 58, 36, 70, 52, 78, 44, 66, 56, 74, 48, 62].map((height, index) => (
              <span className="med-skeleton-bar" key={index} style={{ height: `${height}%` }} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function MemberExpireDialog() {
  const [open, setOpen] = useState(true);
  const [remain, setRemain] = useState<RemainDays>(1);

  const current = REMAIN_OPTIONS.find((option) => option.days === remain) ?? REMAIN_OPTIONS[0];
  const expired = remain === 0;
  const urgent = remain <= 1;

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <div className="med-page">
      <AppBackdrop />

      {open && (
        <div className="med-mask">
          <div
            className="med-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-expire-title"
            aria-describedby="member-expire-desc"
          >
            <header className="med-head">
              <h2 className="med-title" id="member-expire-title">{expired ? '会员已到期' : '会员即将到期'}</h2>
              <button type="button" className="med-close" aria-label="关闭" onClick={() => setOpen(false)}>
                <CloseIcon />
              </button>
            </header>

            <div className="med-body">
              <div className={`med-lead${urgent ? ' is-urgent' : ''}`}>
                <span className="med-lead-icon"><WarningIcon /></span>
                <div className="med-lead-text">
                  <p className="med-lead-title">
                    {expired
                      ? `您的${MEMBER_NAME}已到期`
                      : urgent
                        ? `您的${MEMBER_NAME}今天到期`
                        : `您的${MEMBER_NAME}即将到期`}
                  </p>
                  <p className="med-lead-sub" id="member-expire-desc">
                    {expired ? '续费后可继续使用会员权益' : '请及时续费，以免影响会员权益的正常使用'}
                  </p>
                </div>
              </div>

              <dl className="med-info">
                <div className="med-info-row">
                  <dt>会员等级</dt>
                  <dd>{MEMBER_NAME}</dd>
                </div>
                <div className="med-info-row">
                  <dt>到期时间</dt>
                  <dd className="med-info-time">{current.expireAt}</dd>
                </div>
                <div className="med-info-row">
                  <dt>剩余天数</dt>
                  <dd className={`med-info-remain${urgent ? ' is-urgent' : ''}`}>
                    {expired ? '已到期' : `${current.days} 天`}
                  </dd>
                </div>
              </dl>
            </div>

            <footer className="med-foot">
              <button type="button" className="med-btn" onClick={() => setOpen(false)}>
                稍后提醒
              </button>
              <button type="button" className="med-btn med-btn--primary">
                立即续费
              </button>
            </footer>
          </div>
        </div>
      )}

      {!open && (
        <button type="button" className="med-reopen" onClick={() => setOpen(true)}>
          重新打开到期提醒
        </button>
      )}

      <div className="med-demo" role="group" aria-label="演示剩余天数">
        <span className="med-demo-label">演示剩余天数</span>
        {REMAIN_OPTIONS.map((option) => (
          <button
            key={option.days}
            type="button"
            className={`med-demo-item${option.days === remain ? ' is-active' : ''}`}
            aria-pressed={option.days === remain}
            onClick={() => {
              setRemain(option.days);
              setOpen(true);
            }}
          >
            {option.days === 0 ? '已到期' : `${option.days} 天`}
          </button>
        ))}
      </div>
    </div>
  );
}
