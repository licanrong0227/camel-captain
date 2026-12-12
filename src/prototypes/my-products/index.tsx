/**
 * @name 我的商品
 */

import React, { useMemo, useState } from 'react';
import './style.css';

import logoBadge from './assets/logo-badge.png';
import storeLogo from './assets/store-logo.png';
import img1 from './assets/product-1.jpg';
import img2 from './assets/product-2.jpg';
import img3 from './assets/product-3.jpg';
import img4 from './assets/product-4.jpg';
import img5 from './assets/product-5.jpg';
import img6 from './assets/product-6.jpg';
import img7 from './assets/product-7.jpg';
import img8 from './assets/product-8.jpg';
import img9 from './assets/product-9.jpg';
import img10 from './assets/product-10.png';

import icSun from './assets/icons/sun.svg';
import icHelp from './assets/icons/help.svg';
import icCrown from './assets/icons/crown.svg';
import icCaret from './assets/icons/caret-down.svg';
import icChevron from './assets/icons/chevron-down.svg';
import icCalendar from './assets/icons/calendar.svg';
import icStepper from './assets/icons/stepper.svg';
import icGear from './assets/icons/gear.svg';
import icRefresh from './assets/icons/refresh.svg';
import icHeadset from './assets/icons/headset.svg';
import icArrowUp from './assets/icons/arrow-up.svg';
import icArrowDown from './assets/icons/arrow-down.svg';
import icChevLeft from './assets/icons/chevron-left.svg';
import icChevRight from './assets/icons/chevron-right.svg';

const NAV_ITEMS = ['首页', '商品', '交易', '采购', '物流', '报表', '系统', '工具箱', '即时咨询'];

const SIDE_GROUPS: { title: string; items: { label: string; count: string }[] }[] = [
  { title: '商品概览', items: [{ label: '全部商品', count: '9462' }] },
  {
    title: '发布管理',
    items: [
      { label: '待发布', count: '249' },
      { label: '发布中', count: '0' },
      { label: '循环刊登', count: '20' },
      { label: '发布失败', count: '26' },
    ],
  },
  {
    title: '销售状态',
    items: [
      { label: '已上架', count: '5578' },
      { label: '已下架', count: '936' },
    ],
  },
  {
    title: '审核与风险',
    items: [
      { label: '待审核', count: '0' },
      { label: '审核未通过', count: '2577' },
      { label: '内容违规', count: '76' },
      { label: '侵权违规', count: '0' },
      { label: '品牌商投诉', count: '0' },
    ],
  },
  {
    title: '其他',
    items: [
      { label: '未定义', count: '0' },
      { label: '回收站', count: '13' },
    ],
  },
];

type ProductState = '待发布' | '发布失败' | '已上架' | '已下架' | '已删除' | '审核未通过' | '内容违规';

interface ProductRow {
  id: string;
  thumb: string;
  title: string;
  category: string;
  state: ProductState;
  store: string;
  code: string;
  itemCode?: string;
  price: string;
  group: string;
  claimAt: string;
  modifyAt: string;
  publishAt: string;
  claimVersion: string;
  currentVersion: string;
  source: string;
  cyclic?: boolean;
  inRecycle?: boolean;
  batchEditing?: boolean;
}

const ROWS: ProductRow[] = [
  {
    id: '1',
    thumb: img1,
    title:
      '2026 designer wool hat classic borderless knitted hat cashmere hat women\'s men\'s borderless fashionable hat skull hat outdoor skiing hat letter jacquard hat luxury',
    category: '时尚配件 < 帽子、围巾及手套、头饰 < 帽类 < 无檐便帽',
    state: '待发布',
    store: 'A8HH',
    code: '20261207000003',
    price: '12.59',
    group: '待分组',
    claimAt: '2026-12-07 10:16:55',
    modifyAt: '2026-12-07 14:06:54',
    publishAt: '-',
    claimVersion: '1',
    currentVersion: '1',
    source: '敦煌网',
  },
  {
    id: '2',
    thumb: img2,
    title: 'Classic womens bracelet designer bracelet 18K gold Lucky Clover womens bracelet mother-of-pearl bracelet',
    category: '珠宝 < 手链，手镯 < 饰物手链',
    state: '待发布',
    store: 'A8HH',
    code: '20261204000173',
    price: '18.33',
    group: '待分组',
    claimAt: '2026-12-04 15:02:57',
    modifyAt: '2026-12-07 14:06:54',
    publishAt: '-',
    claimVersion: '1',
    currentVersion: '1',
    source: '敦煌网',
  },
  {
    id: '3',
    thumb: img3,
    title:
      "Trendy Men's T-Shirt Summer Japanese Retro Ins Print Washed Vintage Loose Heavyweight Pure Cotton Short Sleeve Custom",
    category: '表 > 表附件 > 表带',
    state: '发布失败',
    store: 'A8HH',
    code: '20261204000184',
    price: '3.46',
    group: '待分组',
    claimAt: '2026-12-04 16:43:11',
    modifyAt: '2026-12-04 18:03:17',
    publishAt: '-',
    claimVersion: '1',
    currentVersion: '3',
    source: '1688',
    cyclic: true,
  },
  {
    id: '4',
    thumb: img4,
    title:
      '啊Beanie Skull Cap Knit Plaid Cuff Casual Daily Wear Winter Warm Outdoor Men Women Gray Classic Soft Comfortable Travel Skiing Gift',
    category: '时尚配件 < 帽子、围巾及手套、头饰 < 帽类 < 无檐便帽',
    state: '发布失败',
    store: 'A8HH',
    code: '20261204000155',
    price: '5.19',
    group: '待分组',
    claimAt: '2026-12-04 15:11:15',
    modifyAt: '2026-12-04 17:59:25',
    publishAt: '-',
    claimVersion: '1',
    currentVersion: '9',
    source: '敦煌网',
  },
  {
    id: '5',
    thumb: img5,
    title: 'Clutch Top Fashion Commute Checkered Daily Beige Brown Strap Wristlet Handle Leather Pattern Zip Bags',
    category: '箱包及箱包辅料 < 时装包 < 女士手拿包',
    state: '已上架',
    store: 'A8HH',
    code: '1138854574',
    itemCode: '1138854574',
    price: '42.39',
    group: '待分组',
    claimAt: '-',
    modifyAt: '2026-12-04 17:32:02',
    publishAt: '2026-12-04 17:30:51',
    claimVersion: '-',
    currentVersion: '1',
    source: 'AI克隆',
    cyclic: true,
    batchEditing: true,
  },
  {
    id: '6',
    thumb: img6,
    title:
      'Autumn Cross-Border Knit Hooded Loose Sweatshirt with Zipper Pocket and Hood Unisex Outerwear Cardigan Casual Style',
    category: '服装 < 男装 < 男士毛衣',
    state: '已上架',
    store: 'urbanvog',
    code: '1138161425',
    itemCode: '1138161425',
    price: '5.27',
    group: '待分组',
    claimAt: '-',
    modifyAt: '2026-12-02 18:32:01',
    publishAt: '2026-12-01 23:22:08',
    claimVersion: '2',
    currentVersion: '2',
    source: '1688',
  },
  {
    id: '7',
    thumb: img7,
    title:
      'Fashion Bags For Cheap Bucket Crossbody Bag Printed Drawstring Strap Suede Ankle Boots Beige Daily Commuter Women',
    category: '箱包及箱包辅料 < 时装包 < 斜挎包',
    state: '已下架',
    store: 'A8HH',
    code: '1138853631',
    itemCode: '1138853631',
    price: '68.08',
    group: '待分组',
    claimAt: '-',
    modifyAt: '2026-12-04 17:31:06',
    publishAt: '2026-12-04 17:26:36',
    claimVersion: '-',
    currentVersion: '1',
    source: 'AI克隆',
    cyclic: true,
  },
  {
    id: '8',
    thumb: img8,
    title: 'School Bags For Boys Classic Plaid Print Zip Pocket Detachable Strap Backpack Brown Daily Commute Campus',
    category: '箱包及箱包辅料 < 书包',
    state: '已下架',
    store: 'A8HH',
    code: '1138853614',
    itemCode: '1138853614',
    price: '82.38',
    group: '待分组',
    claimAt: '-',
    modifyAt: '2026-12-04 17:28:09',
    publishAt: '2026-12-04 17:26:32',
    claimVersion: '-',
    currentVersion: '1',
    source: 'AI克隆',
  },
  {
    id: '9',
    thumb: img9,
    title:
      "Autumn/Winter Long-Sleeve T-Shirt Men's Crew Neck Pullover Sweatshirt Double-Sided Velvet Warmth-Keeping Clothes Oversized Loose Solid Color",
    category: '服装 < 男装 < 男士T恤和Polo衫 < 男士T恤',
    state: '已删除',
    store: 'urbanvog',
    code: '20261202000059',
    price: '6.31',
    group: '待分组',
    claimAt: '2026-12-02 17:47:38',
    modifyAt: '2026-12-02 17:50:53',
    publishAt: '-',
    claimVersion: '1',
    currentVersion: '1',
    source: '1688',
    inRecycle: true,
  },
  {
    id: '10',
    thumb: img10,
    title:
      "Paul 100% Cotton Crew Neck Men's T-Shirt Summer Embroidered Middle-Aged Simple Casual Sweat-Absorbent Breathable Short Sleeve T-Shirt",
    category: '服装 < 男装 < 男士T恤和Polo衫 < 男士T恤',
    state: '已删除',
    store: 'urbanvog',
    code: '20261202000058',
    price: '6.91',
    group: '待分组',
    claimAt: '2026-12-02 17:47:38',
    modifyAt: '2026-12-02 17:50:53',
    publishAt: '-',
    claimVersion: '1',
    currentVersion: '1',
    source: '1688',
    inRecycle: true,
  },
  {
    id: '11',
    thumb: img1,
    title:
      'Women Designer Bag Print Teri Shoulder Bag Hobo Luxury Underarm Purse With Gold Chain Strap Multi Wear Zipper Crescent Handbag For Daily Casual Travel Handbag-3B',
    category: '箱包及箱包辅料 < 时装包 < 手提包',
    state: '审核未通过',
    store: 'A8HH',
    code: '1127845182',
    itemCode: '1127845182',
    price: '73.63',
    group: '蔻家',
    claimAt: '-',
    modifyAt: '2026-12-01 16:41:49',
    publishAt: '2026-09-27 17:51:45',
    claimVersion: '-',
    currentVersion: '-',
    source: '-',
  },
  {
    id: '12',
    thumb: img2,
    title: 'Apparel Dogs Women Hoodie Distressed Print Loose Fit Oversized Hoodie Pink Casual Wear Daily Commute Gift For Her',
    category: '服装 < 男装 < 男士卫衣(有帽，无帽）',
    state: '内容违规',
    store: 'urbanvog',
    code: '1138191378',
    itemCode: '1138191378',
    price: '500',
    group: '待分组',
    claimAt: '-',
    modifyAt: '2026-12-01 17:42:02',
    publishAt: '2026-12-01 17:41:28',
    claimVersion: '1',
    currentVersion: '1',
    source: '1688',
  },
];

const STATE_CLASS: Record<ProductState, string> = {
  待发布: 'pending',
  发布失败: 'fail',
  已上架: 'on',
  已下架: 'off',
  已删除: 'blue',
  审核未通过: 'blue',
  内容违规: 'blue',
};

const EDITABLE_STATES: ProductState[] = ['待发布', '发布失败', '已上架', '已删除', '内容违规', '审核未通过', '已下架'];

function rowActions(state: ProductState): string[] {
  const actions: string[] = [];
  if (EDITABLE_STATES.includes(state)) actions.push('编辑');
  actions.push('更新发布');
  if (state === '已上架') actions.push('更新价格');
  actions.push('标签', '删除', 'AI一键克隆');
  if (state === '已下架') actions.push('上架');
  if (state === '已上架') actions.push('下架');
  return actions;
}

function batchActions(rows: ProductRow[]): string[] {
  if (rows.length > 0 && rows.every((row) => row.inRecycle)) return ['批量彻底删除'];
  const states = rows.map((row) => row.state);
  const allOn = states.length > 0 && states.every((state) => state === '已上架');
  const allOff = states.length > 0 && states.every((state) => state === '已下架');
  const actions: string[] = [];
  if (states.some((state) => EDITABLE_STATES.includes(state))) actions.push('批量编辑');
  actions.push('批量更新发布');
  if (allOn) actions.push('批量更新价格');
  actions.push('批量标签');
  if (allOn) actions.push('设置关联模板商品');
  actions.push('批量删除', '批量AI克隆');
  if (allOff) actions.push('批量上架');
  if (allOn) actions.push('批量下架', '批量导入Pid码');
  return actions;
}

function SelectBox({ placeholder, value, width }: { placeholder?: string; value?: string; width?: number }) {
  return (
    <div className="mp-input mp-select" style={{ width }}>
      <span className={value ? 'mp-input-text' : 'mp-input-ph'}>{value || placeholder}</span>
      <img className="mp-chev" src={icChevron} alt="" />
    </div>
  );
}

function DateRange({ width }: { width?: number }) {
  return (
    <div className="mp-range" style={{ width }}>
      <div className="mp-input mp-date">
        <img className="mp-cal" src={icCalendar} alt="" />
        <span className="mp-input-ph">开始日期</span>
      </div>
      <span className="mp-range-to">至</span>
      <div className="mp-input mp-date mp-date-end">
        <span className="mp-input-ph">结束日期</span>
      </div>
    </div>
  );
}

function PriceInput() {
  return (
    <div className="mp-input mp-price">
      <span className="mp-input-text">0</span>
      <img className="mp-stepper" src={icStepper} alt="" />
    </div>
  );
}

function TaskIcon() {
  return (
    <svg className="mp-task-icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 2.5h7.5L13 5v8.5H3z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5 6.2h6M5 8.6h6M5 11h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M2.2 4.5v9h7.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg className="mp-bell" viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M10 2.6a4.7 4.7 0 0 0-4.7 4.7v3.1L4 13h12l-1.3-2.6V7.3A4.7 4.7 0 0 0 10 2.6Z"
        fill="none"
        stroke="#606266"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M8.2 15.2a1.9 1.9 0 0 0 3.6 0" fill="none" stroke="#606266" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function TopBar() {
  return (
    <header className="mp-topbar">
      <img className="mp-logo" src={logoBadge} alt="骆驼队长" />
      <div className="mp-brand">
        <b>骆驼队长</b>
        <span>智慧运营中台</span>
      </div>
      <nav className="mp-nav">
        {NAV_ITEMS.map((item) => (
          <a key={item} className={'mp-nav-item' + (item === '商品' ? ' is-active' : '')} href="#">
            {item}
          </a>
        ))}
      </nav>
      <div className="mp-topbar-right">
        <span className="mp-task">
          <TaskIcon />
          <span className="mp-task-num">88</span>
          任务管理器
        </span>
        <img className="mp-tool-icon" src={icSun} alt="切换主题" />
        <img className="mp-tool-icon" src={icGear} alt="设置" />
        <img className="mp-tool-icon" src={icHelp} alt="帮助" />
        <span className="mp-bell-wrap">
          <BellIcon />
          <i className="mp-bell-dot" />
        </span>
        <span className="mp-vip">
          <img src={icCrown} alt="" />
          VIP3
        </span>
        <span className="mp-avatar">L</span>
        <img className="mp-caret" src={icCaret} alt="" />
      </div>
    </header>
  );
}

function TabBand() {
  return (
    <div className="mp-tabs">
      <span className="mp-tab">商品采集</span>
      <span className="mp-tab">认领中心</span>
      <span className="mp-tab is-active">
        <span className="mp-tab-dot" />
        我的商品
      </span>
    </div>
  );
}

function Filters() {
  return (
    <div className="mp-filters">
      <div className="mp-filter-row">
        <div className="mp-field">
          <SelectBox value="产品编号" width={106} />
        </div>
        <div className="mp-input mp-search">
          <span className="mp-input-ph">双击可批量搜索</span>
        </div>
        <div className="mp-field">
          <span className="mp-label">价格</span>
          <PriceInput />
          <span className="mp-range-dash">-</span>
          <PriceInput />
        </div>
        <div className="mp-field">
          <span className="mp-label">采集平台</span>
          <SelectBox placeholder="请选择采集平台" width={196} />
        </div>
        <div className="mp-field">
          <span className="mp-label">刊登时间</span>
          <DateRange width={348} />
        </div>
        <div className="mp-field">
          <span className="mp-label">认领时间</span>
          <DateRange width={348} />
        </div>
      </div>
      <div className="mp-filter-row">
        <div className="mp-field">
          <span className="mp-label">修改时间</span>
          <DateRange width={352} />
        </div>
        <div className="mp-field">
          <span className="mp-label">标签</span>
          <SelectBox placeholder="请选择标签" width={180} />
        </div>
        <div className="mp-field">
          <span className="mp-label">店铺</span>
          <SelectBox placeholder="请选择店铺" width={180} />
        </div>
        <div className="mp-field">
          <span className="mp-label">线上分组</span>
          <SelectBox placeholder="请选择线上分组" width={196} />
        </div>
        <div className="mp-action-group">
          <button type="button" className="mp-btn mp-btn-primary">
            搜索
          </button>
          <button type="button" className="mp-btn">
            重置
          </button>
          <button type="button" className="mp-btn mp-btn-blue-outline">
            创建新产品
          </button>
          <button type="button" className="mp-btn">
            排序
          </button>
        </div>
        <span className="mp-filter-spacer" />
        <div className="mp-action-group">
          <button type="button" className="mp-btn">
            导出
          </button>
          <button type="button" className="mp-btn">
            导入货源
          </button>
          <button type="button" className="mp-btn">
            同步线上
          </button>
          <img className="mp-gear" src={icGear} alt="列设置" />
        </div>
      </div>
    </div>
  );
}

function SideStats({ active, onSelect }: { active: string; onSelect: (label: string) => void }) {
  return (
    <aside className="mp-side">
      {SIDE_GROUPS.map((group) => (
        <div key={group.title} className="mp-side-group">
          <div className="mp-side-title">
            <span>{group.title}</span>
            {group.title === '商品概览' && <img className="mp-side-refresh" src={icRefresh} alt="刷新" />}
          </div>
          {group.items.map((item) => (
            <div
              key={item.label}
              className={'mp-side-item' + (item.label === active ? ' is-active' : '')}
              onClick={() => onSelect(item.label)}
            >
              <span>{item.label}</span>
              <span className="mp-side-num">{item.count}</span>
            </div>
          ))}
        </div>
      ))}
    </aside>
  );
}

function Checkbox({
  checked,
  indeterminate,
  onClick,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onClick: (e: React.MouseEvent) => void;
  label: string;
}) {
  return (
    <span
      className={'mp-check' + (checked || indeterminate ? ' is-checked' : '')}
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(e as unknown as React.MouseEvent);
        }
      }}
    >
      {indeterminate ? <i className="mp-check-dash" /> : checked ? <i className="mp-check-mark" /> : null}
    </span>
  );
}

function RowActions({
  state,
  inRecycle,
  onEdit,
  onDelete,
}: {
  state: ProductState;
  inRecycle?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const actions = inRecycle ? ['彻底删除'] : rowActions(state);
  return (
    <div className="mp-action-row" onClick={(e) => e.stopPropagation()}>
      <div className="mp-action-bar">
        {actions.map((action) => {
          const isDelete = action === '删除' || action === '彻底删除';
          return (
            <button
              key={action}
              type="button"
              className={'mp-action-btn' + (isDelete ? ' mp-action-btn-danger' : '')}
              onClick={action === '编辑' ? onEdit : isDelete ? onDelete : undefined}
            >
              {action}
              {action === '更新价格' && <span className="mp-qmark">?</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <span className="mp-spinner" aria-hidden="true">
      {Array.from({ length: 12 }).map((_, index) => (
        <i
          key={index}
          style={{
            transform: `rotate(${index * 30}deg)`,
            animationDelay: `${(index - 12) / 12}s`,
          }}
        />
      ))}
    </span>
  );
}

function ProductRowView({
  row,
  expanded,
  selected,
  onToggleExpand,
  onToggleSelect,
  onEdit,
  onDelete,
}: {
  row: ProductRow;
  expanded: boolean;
  selected: boolean;
  onToggleExpand: () => void;
  onToggleSelect: (e: React.MouseEvent) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <>
      <div
        className={'mp-tr' + (expanded ? ' is-expanded' : '')}
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button, a, input, .mp-check')) return;
          onToggleExpand();
        }}
      >
        {row.batchEditing && (
          <span className="mp-edit-mask" onClick={(e) => e.stopPropagation()}>
            <span className="mp-edit-mask-inner">
              <Spinner />
              <span className="mp-edit-mask-text">批量编辑中</span>
            </span>
          </span>
        )}
        <span className="mp-col mp-col-expand">
          <button
            type="button"
            className="mp-expand-btn"
            aria-label={expanded ? '收起操作' : '展开操作'}
            aria-expanded={expanded}
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
          />
        </span>
        <span className="mp-col mp-col-check">
          <Checkbox checked={selected} onClick={onToggleSelect} label={`选择 ${row.code}`} />
        </span>
        <span className="mp-col mp-col-img">
          <img className="mp-thumb" src={row.thumb} alt="" />
        </span>
        <span className="mp-col mp-col-info">
          <span className="mp-title">{row.title}</span>
          <span className="mp-meta">
            <span className="mp-cat">{row.category}</span>
            <span className="mp-meta-right">
              <span className={'mp-state mp-state-' + STATE_CLASS[row.state]}>{row.state}</span>
              <span className="mp-store">
                <img src={storeLogo} alt="" />
                <span>{row.store}</span>
              </span>
            </span>
          </span>
        </span>
        <span className="mp-col mp-col-code">
          <span className="mp-cell-text">{row.code}</span>
        </span>
        <span className="mp-col mp-col-price">
          <span className="mp-price-text">$ {row.price}</span>
        </span>
        <span className="mp-col mp-col-group">
          <span className="mp-cell-text">{row.group}</span>
        </span>
        <span className="mp-col mp-col-tag" />
        <span className="mp-col mp-col-time">
          <span className="mp-times">
            <span>认领：{row.claimAt}</span>
            <span>修改：{row.modifyAt}</span>
            <span>刊登：{row.publishAt}</span>
            <span>认领版本号：{row.claimVersion}</span>
            <span>当前版本号：{row.currentVersion}</span>
          </span>
        </span>
        <span className="mp-col mp-col-source">
          <span className={row.source === '-' ? 'mp-source is-empty' : 'mp-source'}>{row.source}</span>
        </span>
      </div>
      {expanded && (
        <RowActions state={row.state} inRecycle={row.inRecycle} onEdit={onEdit} onDelete={onDelete} />
      )}
    </>
  );
}

function Pagination({ total }: { total: string }) {
  const totalCount = Number(total) || 0;
  return (
    <div className="mp-pagination">
      <span className="mp-total">共 {total} 条</span>
      <div className="mp-page-size">
        <span>10条/页</span>
        <img src={icChevron} alt="" />
      </div>
      <button type="button" className="mp-page-btn is-disabled" aria-label="上一页">
        <img src={icChevLeft} alt="" />
      </button>
      <button type="button" className="mp-page-btn is-active">
        1
      </button>
      {['2', '3', '4', '5'].map((n) => (
        <button key={n} type="button" className="mp-page-btn">
          {n}
        </button>
      ))}
      <span className="mp-ellipsis">···</span>
      <button type="button" className="mp-page-btn">
        {Math.max(1, Math.ceil(totalCount / 10))}
      </button>
      <button type="button" className="mp-page-btn" aria-label="下一页">
        <img src={icChevRight} alt="" />
      </button>
      <span className="mp-jump">
        前往
        <span className="mp-jump-input">1</span>
        页
      </span>
    </div>
  );
}

type EditPrompt = { mode: 'single'; state: '审核未通过' | '已下架' } | { mode: 'batch' };

function EditPermissionDialog({
  prompt,
  onCancel,
  onContinue,
}: {
  prompt: EditPrompt;
  onCancel: () => void;
  onContinue: () => void;
}) {
  const text =
    prompt.mode === 'single'
      ? `该商品为${prompt.state}状态，请到店铺后台确认是否有编辑权限，如商品无编辑权限将无法提交平台。`
      : '所选商品中有审核未通过/已下架状态，请到店铺后台确认是否有编辑权限，如商品无编辑权限将无法提交平台。';
  return (
    <div className="mp-modal-mask" onClick={onCancel}>
      <div className="mp-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="mp-modal-close" aria-label="关闭" onClick={onCancel}>
          ×
        </button>
        <div className="mp-modal-title">提示</div>
        <div className="mp-modal-body">{text}</div>
        <div className="mp-modal-footer">
          <button type="button" className="mp-btn" onClick={onCancel}>
            取消
          </button>
          <button type="button" className="mp-btn mp-btn-primary" onClick={onContinue}>
            继续编辑
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteConfirmDialog({
  rows,
  onCancel,
  onConfirm,
}: {
  rows: ProductRow[];
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const permanent = rows.every((row) => row.inRecycle);
  const multiple = rows.length > 1;
  const listedCount = rows.filter((row) => Boolean(row.itemCode)).length;
  const localCount = rows.length - listedCount;
  return (
    <div className="mp-modal-mask" onClick={onCancel}>
      <div className="mp-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="mp-modal-close" aria-label="关闭" onClick={onCancel}>
          ×
        </button>
        <div className="mp-modal-title">{permanent ? '彻底删除' : '删除商品'}</div>
        <div className="mp-modal-body">
          {permanent ? (
            multiple
              ? `所选 ${rows.length} 个商品位于回收站，彻底删除后，商品数据将无法恢复。`
              : '该商品位于回收站，彻底删除后，商品数据将无法恢复。'
          ) : listedCount === 0 ? (
            multiple ? `所选 ${rows.length} 个商品删除后不可恢复。` : '该商品删除后不可恢复。'
          ) : listedCount === rows.length ? (
            <>
              {multiple ? `所选 ${rows.length} 个商品将` : '该商品将'}
              <strong className="mp-danger-text">同步从线上店铺删除</strong>，且删除后不可恢复。
            </>
          ) : (
            <>
              所选 {rows.length} 个商品中，有 {listedCount} 个已上架成功的商品将
              <strong className="mp-danger-text">同步从线上店铺删除</strong>，其余 {localCount}{' '}
              个尚未上架成功的商品仅从本地删除，删除后均不可恢复。
            </>
          )}
        </div>
        <div className="mp-modal-footer">
          <button type="button" className="mp-btn" onClick={onCancel}>
            取消
          </button>
          <button type="button" className="mp-btn mp-btn-danger" onClick={onConfirm}>
            {permanent ? '彻底删除' : '删除'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MyProducts() {
  const [rows, setRows] = useState<ProductRow[]>(ROWS);
  const [activeFilter, setActiveFilter] = useState('全部商品');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteRows, setDeleteRows] = useState<ProductRow[] | null>(null);
  const [editPrompt, setEditPrompt] = useState<EditPrompt | null>(null);
  const visibleRows = useMemo(() => {
    if (activeFilter === '全部商品') return rows.filter((row) => !row.inRecycle);
    if (activeFilter === '循环刊登') return rows.filter((row) => row.cyclic && !row.inRecycle);
    if (activeFilter === '回收站') return rows.filter((row) => row.inRecycle);
    return rows.filter((row) => row.state === activeFilter && !row.inRecycle);
  }, [activeFilter, rows]);
  const selectedRows = useMemo(
    () => visibleRows.filter((row) => selectedIds.includes(row.id)),
    [visibleRows, selectedIds],
  );
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allSelected = visibleRows.length > 0 && selectedIds.length === visibleRows.length;
  const someSelected = selectedIds.length > 0 && !allSelected;
  const total =
    SIDE_GROUPS.flatMap((group) => group.items).find((item) => item.label === activeFilter)?.count ?? '0';

  const selectFilter = (label: string) => {
    setActiveFilter(label);
    setSelectedIds([]);
    setExpandedId(null);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : visibleRows.map((row) => row.id));
  };

  const requestEdit = (row: ProductRow) => {
    const state = row.state;
    if (state === '审核未通过' || state === '已下架') {
      setEditPrompt({ mode: 'single', state });
    }
  };

  const requestBatchEdit = () => {
    if (selectedRows.some((row) => row.state === '审核未通过' || row.state === '已下架')) {
      setEditPrompt({ mode: 'batch' });
    }
  };

  const confirmDelete = () => {
    if (!deleteRows) return;
    const permanent = deleteRows.every((row) => row.inRecycle);
    const ids = new Set(deleteRows.map((row) => row.id));
    setRows((prev) =>
      permanent
        ? prev.filter((row) => !ids.has(row.id))
        : prev.map((row) => (ids.has(row.id) ? { ...row, state: '已删除' as ProductState, inRecycle: true } : row)),
    );
    setSelectedIds([]);
    setExpandedId(null);
    setDeleteRows(null);
  };

  return (
    <div className="mp-page">
      <TopBar />
      <div className="mp-crumb">
        <span>商品</span>
        <i>/</i>
        <span>商品管理</span>
        <i>/</i>
        <span className="is-current">我的商品</span>
      </div>
      <div className="mp-card">
        <TabBand />
        <Filters />
        <div className="mp-body">
          <SideStats active={activeFilter} onSelect={selectFilter} />
          <section className="mp-main">
            <div className="mp-table-scroll">
              <div className="mp-thead">
                <span className="mp-col mp-col-expand" />
                <span className="mp-col mp-col-check">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={someSelected}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleAll();
                    }}
                    label="全选当前页"
                  />
                </span>
                <span className="mp-col mp-col-img">图片</span>
                <span className="mp-col mp-col-info">商品信息</span>
                <span className="mp-col mp-col-code">产品编号</span>
                <span className="mp-col mp-col-price">售价</span>
                <span className="mp-col mp-col-group">线上分组</span>
                <span className="mp-col mp-col-tag">标签</span>
                <span className="mp-col mp-col-time">时间/版本</span>
                <span className="mp-col mp-col-source">来源</span>
              </div>
              <div className="mp-tbody">
                {visibleRows.length === 0 && <div className="mp-empty">暂无数据</div>}
                {visibleRows.map((row) => (
                  <ProductRowView
                    key={row.id}
                    row={row}
                    expanded={expandedId === row.id}
                    selected={selectedSet.has(row.id)}
                    onToggleExpand={() => setExpandedId((prev) => (prev === row.id ? null : row.id))}
                    onToggleSelect={(e) => {
                      e.stopPropagation();
                      toggleSelect(row.id);
                    }}
                    onDelete={() => setDeleteRows([row])}
                    onEdit={() => requestEdit(row)}
                  />
                ))}
              </div>
            </div>
            <div className="mp-footer">
              <div className="mp-footer-actions">
                {selectedRows.length > 0 && (
                  <>
                    <span className="mp-selected">已选 {selectedRows.length} 项</span>
                    {batchActions(selectedRows).map((action) => (
                      <button
                        key={action}
                        type="button"
                        className={'mp-batch-btn' + (action.includes('删除') ? ' mp-batch-btn-danger' : '')}
                        onClick={
                          action === '批量删除' || action === '批量彻底删除'
                            ? () => setDeleteRows(selectedRows)
                            : action === '批量编辑'
                              ? requestBatchEdit
                              : undefined
                        }
                      >
                        {action}
                      </button>
                    ))}
                  </>
                )}
              </div>
              <Pagination total={total} />
            </div>
          </section>
        </div>
      </div>
      <div className="mp-contact">
        <img src={icHeadset} alt="" />
        <span>联系我们</span>
      </div>
      <div className="mp-scroll">
        <button type="button" aria-label="向上滚动">
          <img src={icArrowUp} alt="" />
        </button>
        <button type="button" aria-label="向下滚动">
          <img src={icArrowDown} alt="" />
        </button>
      </div>
      {deleteRows && (
        <DeleteConfirmDialog
          rows={deleteRows}
          onCancel={() => setDeleteRows(null)}
          onConfirm={confirmDelete}
        />
      )}
      {editPrompt && (
        <EditPermissionDialog
          prompt={editPrompt}
          onCancel={() => setEditPrompt(null)}
          onContinue={() => setEditPrompt(null)}
        />
      )}
    </div>
  );
}
