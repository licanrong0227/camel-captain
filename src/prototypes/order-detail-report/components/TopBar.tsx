import React from 'react';
import { Bell, CircleHelp, Sun } from 'lucide-react';
import logo from '../assets/logo.png';
import avatar from '../assets/avatar-alice.png';
import vipDiamond from '../assets/vip-diamond.png';

const NAV_ITEMS = ['首页', '商品', '交易', '采购', '物流', '报表', '工具箱', '即时咨询'];

export function TopBar() {
  return (
    <header className="odr-navbar">
      <div className="odr-logo-area">
        <img className="odr-logo" src={logo} alt="骆驼队长" />
      </div>
      <nav className="odr-top-nav">
        {NAV_ITEMS.map((item) => (
          <span className={`odr-nav-item${item === '报表' ? ' is-active' : ''}`} key={item}>
            {item}
          </span>
        ))}
      </nav>
      <div className="odr-tools">
        <div className="odr-task-btn" title="任务管理器">
          <svg className="odr-task-icon" width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden="true">
            <circle cx="4" cy="4" r="3.1" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="13" cy="4" r="3.1" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="4" cy="13" r="3.1" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="13" cy="13" r="3.1" stroke="currentColor" strokeWidth="1.8" />
          </svg>
          <span>任务管理器</span>
        </div>
        <span className="odr-tool-divider" />
        <div className="odr-tool-group">
          <div className="odr-tool" title="切换主题">
            <Sun size={20} />
          </div>
          <div className="odr-tool" title="菜单">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M2.5 4h13M2.5 9h13M2.5 14h13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <div className="odr-tool" title="帮助中心">
            <CircleHelp size={19} />
          </div>
          <div className="odr-tool" title="消息通知">
            <Bell size={19} />
          </div>
        </div>
        <span className="odr-tool-divider" />
        <span className="odr-vip" title="至尊会员">
          <img className="odr-vip-icon" src={vipDiamond} alt="" />
          <span>至尊会员</span>
        </span>
        <div className="odr-avatar-wrap">
          <div className="odr-account">
            <img className="odr-avatar" src={avatar} alt="avatar" />
            <span className="odr-account-tag">子账号</span>
          </div>
          <span className="odr-avatar-caret">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>
    </header>
  );
}
