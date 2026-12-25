/**
 * @name 供应商系统
 */

import React, { useEffect, useState } from 'react';
import { AnnotationViewer } from '@axhub/annotation';
import type { AnnotationSourceDocument } from '@axhub/annotation';
import annotationSourceDocument from './annotation-source.json';
import './style.css';
import { defineHashPageRoute, useHashPage } from '../../common/useHashPage';
import { ToastProvider } from './components/ui';
import Shell, { MemberSub, PageId, ProfileLayout, ThemeKey } from './components/Shell';
import SupplyListPage from './pages/SupplyListPage';
import ProfileBasicPage from './pages/ProfileBasicPage';
import ProfileMemberPage from './pages/ProfileMemberPage';
import ProfileOrderPage from './pages/ProfileOrderPage';
import ProfileInvoicePage from './pages/ProfileInvoicePage';
import ProfileDistributionPage from './pages/ProfileDistributionPage';
import { INITIAL_ROWS, PurchaseRow } from './data';

const ROUTE = defineHashPageRoute(
  [
    { id: 'supply-list', title: '供货列表', group: '供应商工作台' },
    { id: 'profile-basic', title: '基础资料', group: '个人中心' },
    { id: 'profile-member', title: '会员中心', group: '个人中心' },
    { id: 'profile-order', title: '订单中心', group: '个人中心' },
    { id: 'profile-invoice', title: '发票管理', group: '个人中心' },
    { id: 'profile-distribution', title: '分销中心', group: '个人中心' },
  ],
  { defaultPageId: 'supply-list' },
);

const PAGE_IDS: PageId[] = [
  'supply-list',
  'profile-basic',
  'profile-member',
  'profile-order',
  'profile-invoice',
  'profile-distribution',
];

const THEME_VARS: Record<ThemeKey, Record<string, string>> = {
  orange: {
    '--se-primary': '#ff781f',
    '--se-primary-hover': '#ff8d3f',
    '--se-theme-bg': '#ffe9d5',
    '--se-primary-soft': '#fff3e8',
  },
  desert: {
    '--se-primary': '#e8a317',
    '--se-primary-hover': '#f0b23e',
    '--se-theme-bg': '#fdf1d6',
    '--se-primary-soft': '#fff8e8',
  },
  blue: {
    '--se-primary': '#2c7bfc',
    '--se-primary-hover': '#4b8ffd',
    '--se-theme-bg': '#e4eeff',
    '--se-primary-soft': '#f0f6ff',
  },
};

export default function SupplierEndApp() {
  const { page, setPage } = useHashPage(ROUTE);
  const activePage: PageId = PAGE_IDS.includes(page as PageId) ? (page as PageId) : 'supply-list';
  const [theme, setTheme] = useState<ThemeKey>('orange');
  const [rows, setRows] = useState<PurchaseRow[]>(INITIAL_ROWS);
  const [memberSub, setMemberSub] = useState<MemberSub>('rights');

  useEffect(() => {
    const vars = THEME_VARS[theme];
    Object.entries(vars).forEach(([key, value]) => {
      document.documentElement.style.setProperty(key, value);
    });
  }, [theme]);

  useEffect(() => {
    // 弹窗 z-index 高于标注 overlay，且 shadow :host 的 all:initial !important 会压掉宿主内联定位，需在 shadow 内提回最上层
    const ensureAnnotationHostOnTop = () => {
      const host = document.getElementById('__axhub_annotation_host__');
      const root = host?.shadowRoot;
      if (!root) return false;
      if (!root.querySelector('style[data-se-annotation-layer]')) {
        const style = document.createElement('style');
        style.setAttribute('data-se-annotation-layer', 'true');
        style.textContent =
          ':host { position: fixed !important; inset: 0 !important; display: block !important; z-index: 2147483647 !important; pointer-events: none !important; contain: layout style paint !important; isolation: isolate !important; background: transparent !important; }';
        root.appendChild(style);
      }
      return true;
    };
    if (ensureAnnotationHostOnTop()) return;
    const timer = window.setInterval(() => {
      if (ensureAnnotationHostOnTop()) window.clearInterval(timer);
    }, 300);
    return () => window.clearInterval(timer);
  }, []);

  const navigate = (next: PageId, options?: { memberSub?: MemberSub }) => {
    if (next === 'profile-member') {
      setMemberSub(options?.memberSub || 'rights');
    }
    setPage(next);
  };

  const content =
    activePage === 'supply-list' ? (
      <SupplyListPage rows={rows} setRows={setRows} />
    ) : (
      <ProfileLayout page={activePage} onNavigate={navigate}>
        {activePage === 'profile-basic' ? <ProfileBasicPage /> : null}
        {activePage === 'profile-member' ? (
          <ProfileMemberPage sub={memberSub} onSubChange={setMemberSub} />
        ) : null}
        {activePage === 'profile-order' ? <ProfileOrderPage /> : null}
        {activePage === 'profile-invoice' ? <ProfileInvoicePage /> : null}
        {activePage === 'profile-distribution' ? <ProfileDistributionPage /> : null}
      </ProfileLayout>
    );

  return (
    <ToastProvider>
      <div className={`se-root se-theme-${theme}`}>
        <Shell page={activePage} onNavigate={navigate} theme={theme} onThemeChange={setTheme}>
          {content}
        </Shell>
      </div>
      <AnnotationViewer
        source={annotationSourceDocument as unknown as AnnotationSourceDocument}
        options={{
          currentPageId: 'supplier-end',
          toolbarEdge: 'right',
          showToolbar: true,
          showThemeToggle: true,
          showColorFilter: true,
          emptyWhenNoData: true,
        }}
      />
    </ToastProvider>
  );
}
