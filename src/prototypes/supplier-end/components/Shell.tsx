import React, { useEffect, useRef, useState } from 'react';
import { Bell, BookOpen, Check, ChevronDown, CircleHelp, Headset, LayoutGrid, Menu, Sun } from 'lucide-react';
import logoImg from '../assets/logo.png';
import vipImg from '../assets/vip.png';
import qrImg from '../assets/qr.png';
import { TaskManagerDialog } from '../../task-manager-dialog';
import { Modal, Select, useToast } from './ui';

export type PageId =
  | 'supply-list'
  | 'profile-basic'
  | 'profile-member'
  | 'profile-order'
  | 'profile-invoice'
  | 'profile-distribution';

export type MemberSub = 'rights' | 'package' | 'coupon';

export type ThemeKey = 'desert' | 'blue' | 'orange';

export const THEME_PRESETS: Array<{ key: ThemeKey; label: string; dot: string }> = [
  { key: 'desert', label: '沙漠黄', dot: 'rgb(249, 183, 57)' },
  { key: 'blue', label: '商务蓝', dot: 'rgb(44, 123, 252)' },
  { key: 'orange', label: '日落橙', dot: 'rgb(255, 120, 31)' },
];

const HELP_URL = 'https://test.kuachengjing.com/help.html?from=app#display';

interface ShellProps {
  page: PageId;
  onNavigate: (page: PageId, options?: { memberSub?: MemberSub }) => void;
  theme: ThemeKey;
  onThemeChange: (theme: ThemeKey) => void;
  children: React.ReactNode;
}

export default function Shell({ page, onNavigate, theme, onThemeChange, children }: ShellProps) {
  const showToast = useToast();
  const [openPop, setOpenPop] = useState<'theme' | 'hamburger' | 'msg' | 'avatar' | null>(null);
  const [taskOpen, setTaskOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [contactHover, setContactHover] = useState(false);
  const [contactPanel, setContactPanel] = useState(false);
  const [contactActive, setContactActive] = useState<'help' | null>(null);

  const rightMenuRef = useRef<HTMLDivElement | null>(null);
  const avatarRef = useRef<HTMLDivElement | null>(null);
  const avatarTimerRef = useRef<number | null>(null);
  const contactRef = useRef<HTMLDivElement | null>(null);
  const helpTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rightMenuRef.current && rightMenuRef.current.contains(target)) return;
      if (avatarRef.current && avatarRef.current.contains(target)) return;
      setOpenPop((prev) => (prev && prev !== 'avatar' ? null : prev));
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (avatarRef.current && avatarRef.current.contains(target)) return;
      if (openPop === 'avatar') setOpenPop(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openPop]);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (contactRef.current && !contactRef.current.contains(event.target as Node)) {
        setContactPanel(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  useEffect(
    () => () => {
      if (avatarTimerRef.current) window.clearTimeout(avatarTimerRef.current);
      if (helpTimerRef.current) window.clearTimeout(helpTimerRef.current);
    },
    [],
  );

  const openHelp = () => {
    setContactActive('help');
    window.open(HELP_URL, '_blank', 'noopener,noreferrer');
    if (helpTimerRef.current) window.clearTimeout(helpTimerRef.current);
    helpTimerRef.current = window.setTimeout(() => setContactActive(null), 1200);
  };

  const openAvatarMenu = () => {
    if (avatarTimerRef.current) window.clearTimeout(avatarTimerRef.current);
    setOpenPop('avatar');
  };

  const closeAvatarMenuSoon = () => {
    if (avatarTimerRef.current) window.clearTimeout(avatarTimerRef.current);
    avatarTimerRef.current = window.setTimeout(() => {
      setOpenPop((prev) => (prev === 'avatar' ? null : prev));
    }, 160);
  };

  return (
    <div className="se-root">
      <header className="se-navbar">
        <div
          className="se-logo-area"
          role="button"
          tabIndex={0}
          onClick={() => onNavigate('supply-list')}
          onKeyDown={(event) => {
            if (event.key === 'Enter') onNavigate('supply-list');
          }}
        >
          <img className="se-logo-img" src={logoImg} alt="骆驼队长" />
        </div>

        <div className="se-right-menu" ref={rightMenuRef}>
          <button type="button" className="se-task-entry" onClick={() => setTaskOpen(true)}>
            <LayoutGrid size={18} strokeWidth={1.9} />
            <span>任务管理器</span>
          </button>
          <span className="se-menu-divider" />
          <button
            type="button"
            className={`se-icon-btn ${openPop === 'theme' ? 'is-active' : ''}`}
            aria-label="主题设置"
            title="主题设置"
            onClick={() => setOpenPop((prev) => (prev === 'theme' ? null : 'theme'))}
          >
            <Sun size={20} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            className={`se-icon-btn ${openPop === 'hamburger' ? 'is-active' : ''}`}
            aria-label="菜单"
            title="菜单"
            onClick={() => setOpenPop((prev) => (prev === 'hamburger' ? null : 'hamburger'))}
          >
            <Menu size={20} strokeWidth={1.8} />
          </button>
          <button type="button" className="se-icon-btn" aria-label="帮助" title="帮助" onClick={openHelp}>
            <CircleHelp size={20} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            className={`se-icon-btn se-bell-btn ${openPop === 'msg' ? 'is-active' : ''}`}
            aria-label="消息通知"
            title="消息通知"
            onClick={() => setOpenPop((prev) => (prev === 'msg' ? null : 'msg'))}
          >
            <Bell size={20} strokeWidth={1.8} />
            <span className="se-bell-dot" />
          </button>

          {openPop === 'theme' ? (
            <div className="se-popover se-theme-popover" role="menu">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  role="menuitem"
                  className={`se-theme-item ${theme === preset.key ? 'is-active' : ''}`}
                  onClick={() => {
                    onThemeChange(preset.key);
                    setOpenPop(null);
                  }}
                >
                  <span className="se-theme-dot" style={{ background: preset.dot }} />
                  <span>{preset.label}</span>
                  {theme === preset.key ? <Check size={13} strokeWidth={2.2} /> : null}
                </button>
              ))}
            </div>
          ) : null}

          {openPop === 'hamburger' ? (
            <div className="se-popover se-nav-popover" role="menu">
              <div className="se-nav-group-title">供应商工作台</div>
              <button
                type="button"
                role="menuitem"
                className={`se-nav-pop-item ${page === 'supply-list' ? 'is-active' : ''}`}
                onClick={() => {
                  onNavigate('supply-list');
                  setOpenPop(null);
                }}
              >
                供货列表
              </button>
            </div>
          ) : null}

          {openPop === 'msg' ? (
            <div className="se-popover se-msg-popover" role="dialog" aria-label="消息通知">
              <div className="se-msg-header">消息通知</div>
              <div className="se-msg-empty">暂无消息</div>
            </div>
          ) : null}

          <button
            type="button"
            className="se-vip"
            onClick={() => onNavigate('profile-member', { memberSub: 'package' })}
          >
            <img src={vipImg} alt="" />
            <span>至尊会员</span>
          </button>

          <div
            className="se-avatar-container"
            ref={avatarRef}
            onMouseEnter={openAvatarMenu}
            onMouseLeave={closeAvatarMenuSoon}
          >
            <div
              className="se-avatar-wrapper"
              role="button"
              tabIndex={0}
              aria-haspopup="menu"
              aria-expanded={openPop === 'avatar'}
              onClick={() => setOpenPop((prev) => (prev === 'avatar' ? null : 'avatar'))}
            >
              <div className="se-avatar-box">
                <span className="se-avatar-circle">1</span>
                <span className="se-avatar-role">主账号</span>
              </div>
              <ChevronDown size={13} strokeWidth={1.8} className="se-avatar-arrow" />
            </div>
            {openPop === 'avatar' ? (
              <div className="se-popover se-avatar-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className="se-avatar-item"
                  onClick={() => {
                    setOpenPop(null);
                    onNavigate('profile-basic');
                  }}
                >
                  个人中心
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="se-avatar-item is-divided"
                  onClick={() => {
                    setOpenPop(null);
                    setFeedbackOpen(true);
                  }}
                >
                  意见反馈
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="se-avatar-item is-divided"
                  onClick={() => {
                    setOpenPop(null);
                    setLogoutOpen(true);
                  }}
                >
                  退出登录
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <div className="se-tags-view">
        {page === 'supply-list' ? (
          <div className="se-breadcrumb">
            <span>供应商端</span>
            <span className="se-breadcrumb-sep">/</span>
            <span>供应商工作台</span>
            <span className="se-breadcrumb-sep">/</span>
            <span className="se-breadcrumb-current">供货列表</span>
          </div>
        ) : (
          <div className="se-breadcrumb">
            <span className="se-breadcrumb-current">个人中心</span>
          </div>
        )}
      </div>

      <main className="se-app-main">{children}</main>

      <div
        className={`se-contact ${contactHover || contactPanel ? 'is-expanded' : ''} ${contactPanel ? 'is-panel-open' : ''}`}
        ref={contactRef}
        onMouseEnter={() => setContactHover(true)}
        onMouseLeave={() => setContactHover(false)}
      >
        {contactPanel ? (
          <div className="se-contact-panel">
            <div className="se-contact-panel-title">企业微信</div>
            <img className="se-contact-qr" src={qrImg} alt="企业微信二维码" />
            <div className="se-contact-panel-tip">扫码添加客服</div>
          </div>
        ) : null}
        <div className="se-contact-bar">
          <button
            type="button"
            className={`se-contact-item ${contactActive === 'help' ? 'is-active' : ''}`}
            onClick={openHelp}
          >
            <BookOpen size={20} strokeWidth={1.8} />
            <span className="se-contact-label">帮助中心</span>
          </button>
          <button
            type="button"
            className={`se-contact-item ${contactPanel ? 'is-active' : ''}`}
            onClick={() => setContactPanel((prev) => !prev)}
          >
            <Headset size={20} strokeWidth={1.8} />
            <span className="se-contact-label">联系我们</span>
          </button>
        </div>
      </div>

      {taskOpen ? <TaskManagerDialog embedded onClose={() => setTaskOpen(false)} /> : null}

      {feedbackOpen ? (
        <FeedbackDialog
          onClose={() => setFeedbackOpen(false)}
          onSubmitted={() => {
            setFeedbackOpen(false);
            showToast('提交成功');
          }}
        />
      ) : null}

      {logoutOpen ? (
        <Modal
          title="提示"
          width={420}
          onClose={() => setLogoutOpen(false)}
          footer={
            <>
              <button type="button" className="se-btn" onClick={() => setLogoutOpen(false)}>
                取消
              </button>
              <button
                type="button"
                className="se-btn se-btn--primary"
                onClick={() => {
                  setLogoutOpen(false);
                  showToast('已退出登录');
                }}
              >
                确定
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
            <span>确定退出登录吗？</span>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

/* ===================== 意见反馈弹窗 ===================== */

function FeedbackDialog({ onClose, onSubmitted }: { onClose: () => void; onSubmitted: () => void }) {
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [remark, setRemark] = useState('');
  const [errors, setErrors] = useState<{ first?: string; remark?: string }>({});

  const submit = () => {
    const next: { first?: string; remark?: string } = {};
    if (!first) next.first = '请选择一级功能';
    if (!remark.trim()) next.remark = '请输入反馈信息';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSubmitted();
  };

  return (
    <Modal
      title="意见反馈"
      width={520}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="se-btn" onClick={onClose}>
            取消
          </button>
          <button type="button" className="se-btn se-btn--primary" onClick={submit}>
            提交
          </button>
        </>
      }
    >
      <div className="se-form-item se-form-item--dialog">
        <label className="se-form-label se-form-label--required">一级功能</label>
        <div className="se-form-content">
          <Select
            value={first}
            options={[]}
            placeholder="请选择菜单功能"
            onChange={(value) => {
              setFirst(String(value));
              setErrors((prev) => ({ ...prev, first: undefined }));
            }}
            style={{ width: '100%' }}
          />
          {errors.first ? <div className="se-form-error">{errors.first}</div> : null}
        </div>
      </div>
      <div className="se-form-item se-form-item--dialog">
        <label className="se-form-label">二级功能</label>
        <div className="se-form-content">
          <Select
            value={second}
            options={[]}
            placeholder="请选择子功能"
            onChange={(value) => setSecond(String(value))}
            style={{ width: '100%' }}
          />
        </div>
      </div>
      <div className="se-form-item se-form-item--dialog">
        <label className="se-form-label se-form-label--required">备注</label>
        <div className="se-form-content">
          <div className={`se-textarea ${errors.remark ? 'is-error' : ''}`}>
            <textarea
              rows={5}
              maxLength={1000}
              placeholder="请输入反馈信息，支持图文"
              value={remark}
              onChange={(event) => {
                setRemark(event.target.value);
                if (errors.remark) setErrors((prev) => ({ ...prev, remark: undefined }));
              }}
            />
            <span className="se-textarea-count">
              {remark.length}/1000
            </span>
          </div>
          {errors.remark ? <div className="se-form-error">{errors.remark}</div> : null}
        </div>
      </div>
    </Modal>
  );
}

/* ===================== 个人中心左侧菜单 ===================== */

export const PROFILE_MENU: Array<{ label: string; page: PageId }> = [
  { label: '基础资料', page: 'profile-basic' },
  { label: '会员中心', page: 'profile-member' },
  { label: '订单中心', page: 'profile-order' },
  { label: '发票管理', page: 'profile-invoice' },
  { label: '分销中心', page: 'profile-distribution' },
];

export function ProfileLayout({
  page,
  onNavigate,
  children,
}: {
  page: PageId;
  onNavigate: (page: PageId, options?: { memberSub?: MemberSub }) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="se-profile-layout">
      <aside className="se-profile-menu">
        {PROFILE_MENU.map((item) => (
          <button
            key={item.page}
            type="button"
            className={`se-profile-menu-item ${page === item.page ? 'is-active' : ''}`}
            onClick={() => onNavigate(item.page)}
          >
            {item.label}
          </button>
        ))}
      </aside>
      <div className="se-profile-content">{children}</div>
    </div>
  );
}
