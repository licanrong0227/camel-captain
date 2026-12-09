/**
 * 算力明细弹窗（共享组件）
 * 由 personal-center-page 独立弹窗页与 member-center「算力明细」入口共用同一实现。
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import './style.css';

const Svg = ({ children, size = 14, stroke = 'currentColor', fill = 'none', width }: any) => (
  <svg
    width={width ?? size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke={stroke}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

const CloseIcon = (p: any) => (
  <Svg {...p}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </Svg>
);

type LogRow = {
  id: number;
  time: string;
  type: string;
  change: number;
  before: number;
  after: number;
  remark: string;
};

const LOGS: LogRow[] = [
  { id: 1061, time: '2026-09-02 16:38:12', type: '充值', change: 500, before: 39, after: 539, remark: '会员升级订单20260902DDSS12004发放算力' },
  { id: 1060, time: '2026-09-02 14:34:30', type: '消费', change: -1, before: 40, after: 39, remark: '图片抠图消费' },
  { id: 1059, time: '2026-09-02 14:34:18', type: '消费', change: -1, before: 41, after: 40, remark: '图片抠图消费' },
  { id: 1058, time: '2026-09-02 14:29:57', type: '消费', change: -1, before: 42, after: 41, remark: '转白底图消费' },
  { id: 1057, time: '2026-09-02 14:15:43', type: '消费', change: -3, before: 45, after: 42, remark: '图片智能消除消费' },
  { id: 1056, time: '2026-09-02 14:14:39', type: '消费', change: -3, before: 48, after: 45, remark: '图片智能消除消费' },
  { id: 1055, time: '2026-09-02 14:11:26', type: '消费', change: -3, before: 51, after: 48, remark: '图片智能消除消费' },
  { id: 1054, time: '2026-09-02 13:58:02', type: '消费', change: -3, before: 54, after: 51, remark: '图片智能消除消费' },
  { id: 1053, time: '2026-09-02 13:47:15', type: '消费', change: -1, before: 55, after: 54, remark: '图片抠图消费' },
  { id: 1052, time: '2026-09-02 13:32:48', type: '消费', change: -1, before: 56, after: 55, remark: '转白底图消费' },
  { id: 1051, time: '2026-09-02 11:26:09', type: '消费', change: -3, before: 59, after: 56, remark: '图片智能消除消费' },
  { id: 1050, time: '2026-09-02 10:54:37', type: '充值', change: 50, before: 9, after: 59, remark: '算力充值订单20260902CZ884512到账' },
  { id: 1049, time: '2026-09-02 10:21:55', type: '消费', change: -1, before: 10, after: 9, remark: '图片抠图消费' },
  { id: 1048, time: '2026-09-02 09:48:31', type: '消费', change: -3, before: 13, after: 10, remark: '图片智能消除消费' },
  { id: 1047, time: '2026-09-02 09:35:12', type: '消费', change: -1, before: 14, after: 13, remark: '转白底图消费' },
  { id: 1046, time: '2026-09-01 18:22:07', type: '消费', change: -1, before: 15, after: 14, remark: '图片抠图消费' },
];

const STATS = [
  { label: '可用算力', value: 539 },
  { label: '冻结算力', value: 0 },
  { label: '累计充值算力', value: 500 },
  { label: '累计消费算力', value: 64 },
];

const MODULE_OPTIONS = ['充值', '消费', '退款', '调整'];
const PAGE_SIZES = ['10条/页', '20条/页', '50条/页'];

type PriceRow = { name: string; cost: string; note: string };
const PRICING: PriceRow[] = [
  { name: '去水印Pro', cost: '1', note: '无' },
  { name: '消除笔', cost: '2', note: '消除后撤销不扣算力点' },
  { name: '去水印', cost: '3', note: '无' },
  { name: '转白底', cost: '1', note: '无' },
  { name: 'AI短描生成', cost: '1', note: '无' },
  { name: 'AI关键词生成', cost: '0.5', note: '无' },
  { name: 'AI标题生成', cost: '1', note: '无' },
  { name: '抠图', cost: '1', note: '无' },
];

const CONSUME_USAGES = [
  '图片抠图',
  '转白底',
  '消除笔',
  '修复清晰度',
  '去水印',
  '去水印Pro',
  'AI标题生成',
  'AI短描生成',
  'AI关键词生成',
  '图片翻译',
  '图片翻译Pro',
  'AI视频生成',
  '合规检测',
];

const isProUsage = (usage: string) => usage.endsWith('Pro');
const baseUsage = (usage: string) => usage.replace(/Pro$/, '');

type ConsumeRow = {
  id: number;
  time: string;
  productId: string;
  itemCode: string;
  usage: string;
  cost: number;
  note: string;
};

const PRODUCT_NAMES: Record<string, string> = {
  '307158462': '女士真皮单肩包',
  '307158470': '男士商务双肩包',
  '307158481': '旅行拉杆箱 20 寸',
  '307158493': '儿童卡通书包',
  '307158502': '户外运动胸包',
  '307158515': '女士手提托特包',
};

const CONSUME_LOGS: ConsumeRow[] = [
  { id: 538, time: '2026-09-02 15:12:24', productId: '307158462', itemCode: '204817563219', usage: '修复清晰度', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 537, time: '2026-09-02 15:08:47', productId: '307158470', itemCode: '204817563220', usage: '修复清晰度', cost: 1, note: '编辑产品 · 修复清晰度 1 张' },
  { id: 536, time: '2026-09-02 14:34:30', productId: '307158462', itemCode: '204817563219', usage: '图片抠图', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 535, time: '2026-09-02 14:34:18', productId: '307158481', itemCode: '204817563221', usage: '图片抠图', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 534, time: '2026-09-02 14:29:57', productId: '307158462', itemCode: '204817563219', usage: '转白底', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 533, time: '2026-09-02 14:15:43', productId: '307158470', itemCode: '204817563220', usage: '消除笔', cost: 3, note: '编辑产品 · 消除笔 1 张' },
  { id: 532, time: '2026-09-02 14:14:39', productId: '307158470', itemCode: '204817563220', usage: '消除笔', cost: 3, note: '编辑产品 · 消除笔 1 张' },
  { id: 531, time: '2026-09-02 14:11:26', productId: '307158515', itemCode: '204817563231', usage: '消除笔', cost: 3, note: '编辑产品 · 消除笔 1 张' },
  { id: 530, time: '2026-09-02 13:58:02', productId: '307158481', itemCode: '204817563221', usage: '消除笔', cost: 3, note: '编辑产品 · 消除笔 1 张' },
  { id: 529, time: '2026-09-02 13:47:15', productId: '307158493', itemCode: '204817563228', usage: '图片抠图', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 528, time: '2026-09-02 13:32:48', productId: '307158470', itemCode: '204817563220', usage: '转白底', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 527, time: '2026-09-02 11:26:09', productId: '307158462', itemCode: '204817563219', usage: '消除笔', cost: 3, note: '编辑产品 · 消除笔 1 张' },
  { id: 526, time: '2026-09-02 10:21:55', productId: '307158502', itemCode: '204817563229', usage: '图片抠图', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 525, time: '2026-09-02 09:48:31', productId: '307158493', itemCode: '204817563228', usage: '消除笔', cost: 3, note: '编辑产品 · 消除笔 1 张' },
  { id: 524, time: '2026-09-02 09:35:12', productId: '307158515', itemCode: '204817563231', usage: '转白底', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 523, time: '2026-09-01 18:22:07', productId: '307158470', itemCode: '204817563220', usage: '图片抠图', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 522, time: '2026-09-01 16:05:42', productId: '307158462', itemCode: '204817563219', usage: '转白底', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 521, time: '2026-09-01 15:12:19', productId: '307158462', itemCode: '204817563219', usage: 'AI标题生成', cost: 1, note: '编辑产品 · 生成 1 条标题' },
  { id: 520, time: '2026-09-01 11:48:53', productId: '307158493', itemCode: '204817563228', usage: '图片翻译', cost: 2, note: '批量美图 · 翻译 1 张' },
  { id: 519, time: '2026-09-01 10:26:30', productId: '307158493', itemCode: '204817563228', usage: '图片翻译Pro', cost: 2, note: '批量美图 · 翻译 1 张' },
  { id: 518, time: '2026-09-01 09:52:11', productId: '307158470', itemCode: '204817563220', usage: 'AI关键词生成', cost: 0.5, note: '编辑产品 · 生成 1 组关键词' },
  { id: 517, time: '2026-08-31 17:40:08', productId: '307158481', itemCode: '204817563221', usage: '消除笔', cost: 3, note: '编辑产品 · 消除笔 1 张' },
  { id: 516, time: '2026-08-31 16:18:44', productId: '307158481', itemCode: '204817563221', usage: '消除笔', cost: 3, note: '编辑产品 · 消除笔 1 张' },
  { id: 515, time: '2026-08-31 14:33:57', productId: '307158502', itemCode: '204817563229', usage: '去水印', cost: 3, note: '批量美图 · 处理 1 张' },
  { id: 514, time: '2026-08-31 11:09:26', productId: '307158462', itemCode: '204817563219', usage: 'AI短描生成', cost: 1, note: '编辑产品 · 生成 1 条短描' },
  { id: 513, time: '2026-08-31 10:15:39', productId: '307158515', itemCode: '204817563231', usage: '转白底', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 512, time: '2026-08-30 18:05:12', productId: '307158470', itemCode: '204817563220', usage: '图片抠图', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 511, time: '2026-08-30 16:47:20', productId: '307158493', itemCode: '204817563228', usage: '图片翻译Pro', cost: 2, note: '批量美图 · 翻译 1 张' },
  { id: 510, time: '2026-08-30 15:22:58', productId: '307158502', itemCode: '204817563229', usage: '去水印Pro', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 509, time: '2026-08-30 11:31:07', productId: '307158481', itemCode: '204817563221', usage: 'AI标题生成', cost: 1, note: '编辑产品 · 生成 1 条标题' },
  { id: 508, time: '2026-08-30 09:44:35', productId: '307158481', itemCode: '204817563221', usage: '转白底', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 507, time: '2026-08-29 17:12:46', productId: '307158462', itemCode: '204817563219', usage: 'AI视频生成', cost: 6, note: 'AI视频弹窗 · 生成 1 个视频' },
  { id: 506, time: '2026-08-29 15:03:29', productId: '307158470', itemCode: '204817563220', usage: '合规检测', cost: 1, note: '合规检测 · 检测 1 张图片' },
  { id: 505, time: '2026-08-29 11:56:14', productId: '307158515', itemCode: '204817563231', usage: '图片抠图', cost: 1, note: '批量美图 · 处理 1 张' },
  { id: 504, time: '2026-08-28 17:38:51', productId: '307158515', itemCode: '204817563231', usage: 'AI标题生成', cost: 1, note: '编辑产品 · 生成 1 条标题' },
  { id: 503, time: '2026-08-28 16:38:51', productId: '307158502', itemCode: '204817563229', usage: '图片翻译', cost: 2, note: '批量美图 · 翻译 1 张' },
  { id: 502, time: '2026-08-28 10:20:05', productId: '307158462', itemCode: '204817563219', usage: 'AI关键词生成', cost: 0.5, note: '编辑产品 · 生成 1 组关键词' },
  { id: 501, time: '2026-08-27 15:41:33', productId: '307158502', itemCode: '204817563229', usage: 'AI短描生成', cost: 1, note: '编辑产品 · 生成 1 条短描' },
];

const fmtNum = (n: number) => n.toFixed(2);
const fmtChange = (n: number) => (n > 0 ? `+${n.toFixed(2)}` : n.toFixed(2));

const ModalClockIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15 14" />
  </svg>
);

const ModalChevronDown = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const ModalSearchIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </svg>
);

const ModalResetIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 11a8 8 0 1 0-1.6 5.6" />
    <polyline points="20 5 20 11 14 11" />
  </svg>
);

const ModalArrowLeft = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="14 6 8 12 14 18" />
  </svg>
);

const ModalArrowRight = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="10 6 16 12 10 18" />
  </svg>
);

export default function ComputeDetailDialog({ onClose }: { onClose: () => void }) {
  const [dlTab, setDlTab] = useState<'flow' | 'consume'>('flow');
  const [dlModule, setDlModule] = useState('');
  const [dlStartDate, setDlStartDate] = useState('');
  const [dlEndDate, setDlEndDate] = useState('');
  const [dlQuery, setDlQuery] = useState({ module: '', start: '', end: '' });
  const [dlPage, setDlPage] = useState(1);
  const [dlPageSize, setDlPageSize] = useState(10);
  const [dlGoto, setDlGoto] = useState('');
  const [dlModuleOpen, setDlModuleOpen] = useState(false);
  const [dlSizeOpen, setDlSizeOpen] = useState(false);
  const [dlPriceOpen, setDlPriceOpen] = useState(false);

  const [clStartDate, setClStartDate] = useState('');
  const [clEndDate, setClEndDate] = useState('');
  const [clKeyword, setClKeyword] = useState('');
  const [clUsage, setClUsage] = useState('');
  const [clQuery, setClQuery] = useState({ start: '', end: '', keyword: '', usage: '' });
  const [clPage, setClPage] = useState(1);
  const [clPageSize, setClPageSize] = useState(10);
  const [clGoto, setClGoto] = useState('');
  const [clUsageOpen, setClUsageOpen] = useState(false);
  const [clSizeOpen, setClSizeOpen] = useState(false);

  const dlModuleRef = useRef<HTMLDivElement>(null);
  const dlSizeRef = useRef<HTMLDivElement>(null);
  const clUsageRef = useRef<HTMLDivElement>(null);
  const clSizeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (dlPriceOpen) setDlPriceOpen(false);
        else if (clUsageOpen) setClUsageOpen(false);
        else if (clSizeOpen) setClSizeOpen(false);
        else onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, dlPriceOpen, clUsageOpen, clSizeOpen]);

  useEffect(() => {
    if (!dlModuleOpen && !dlSizeOpen && !clUsageOpen && !clSizeOpen) return;
    const handler = (e: MouseEvent) => {
      if (dlModuleOpen && dlModuleRef.current && !dlModuleRef.current.contains(e.target as Node)) setDlModuleOpen(false);
      if (dlSizeOpen && dlSizeRef.current && !dlSizeRef.current.contains(e.target as Node)) setDlSizeOpen(false);
      if (clUsageOpen && clUsageRef.current && !clUsageRef.current.contains(e.target as Node)) setClUsageOpen(false);
      if (clSizeOpen && clSizeRef.current && !clSizeRef.current.contains(e.target as Node)) setClSizeOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [dlModuleOpen, dlSizeOpen, clUsageOpen, clSizeOpen]);

  const dlFiltered = useMemo(
    () =>
      LOGS.filter(
        (row) =>
          (!dlQuery.module || row.type === dlQuery.module) &&
          (!dlQuery.start || row.time.slice(0, 10) >= dlQuery.start) &&
          (!dlQuery.end || row.time.slice(0, 10) <= dlQuery.end)
      ),
    [dlQuery]
  );

  const dlPageCount = Math.max(1, Math.ceil(dlFiltered.length / dlPageSize));
  const dlCurrent = Math.min(dlPage, dlPageCount);
  const dlRows = dlFiltered.slice((dlCurrent - 1) * dlPageSize, dlCurrent * dlPageSize);
  const dlPageNumbers = Array.from({ length: dlPageCount }, (_, i) => i + 1);

  const clFiltered = useMemo(() => {
    const kw = clQuery.keyword.trim().toLowerCase();
    return CONSUME_LOGS.filter(
      (row) =>
        (!clQuery.start || row.time.slice(0, 10) >= clQuery.start) &&
        (!clQuery.end || row.time.slice(0, 10) <= clQuery.end) &&
        (!clQuery.usage || row.usage === clQuery.usage) &&
        (!kw || (PRODUCT_NAMES[row.productId] ?? '').toLowerCase().includes(kw) || row.itemCode.toLowerCase().includes(kw) || row.productId.toLowerCase().includes(kw))
    );
  }, [clQuery]);

  const clUsageStats = useMemo(() => {
    const map = new Map<string, { usage: string; count: number; cost: number }>();
    clFiltered.forEach((row) => {
      const item = map.get(row.usage) ?? { usage: row.usage, count: 0, cost: 0 };
      item.count += 1;
      item.cost += row.cost;
      map.set(row.usage, item);
    });
    const list = Array.from(map.values());
    const groupCost = new Map<string, number>();
    list.forEach((item) => {
      const base = baseUsage(item.usage);
      groupCost.set(base, (groupCost.get(base) ?? 0) + item.cost);
    });
    return list.sort((a, b) => {
      const groupDiff = (groupCost.get(baseUsage(b.usage)) ?? 0) - (groupCost.get(baseUsage(a.usage)) ?? 0);
      if (groupDiff !== 0) return groupDiff;
      if (baseUsage(a.usage) === baseUsage(b.usage)) {
        return Number(isProUsage(a.usage)) - Number(isProUsage(b.usage));
      }
      return b.cost - a.cost || b.count - a.count;
    });
  }, [clFiltered]);

  const clPageCount = Math.max(1, Math.ceil(clFiltered.length / clPageSize));
  const clCurrent = Math.min(clPage, clPageCount);
  const clRows = clFiltered.slice((clCurrent - 1) * clPageSize, clCurrent * clPageSize);
  const clPageNumbers = Array.from({ length: clPageCount }, (_, i) => i + 1);

  const onDlSearch = () => {
    setDlQuery({ module: dlModule, start: dlStartDate, end: dlEndDate });
    setDlPage(1);
  };

  const onDlReset = () => {
    setDlModule('');
    setDlStartDate('');
    setDlEndDate('');
    setDlQuery({ module: '', start: '', end: '' });
    setDlPage(1);
  };

  const onDlGoto = () => {
    const n = parseInt(dlGoto, 10);
    if (!Number.isNaN(n)) setDlPage(Math.min(Math.max(n, 1), dlPageCount));
    setDlGoto('');
  };

  const onClSearch = () => {
    setClQuery({
      start: clStartDate,
      end: clEndDate,
      keyword: clKeyword.trim(),
      usage: clUsage,
    });
    setClPage(1);
  };

  const onClReset = () => {
    setClStartDate('');
    setClEndDate('');
    setClKeyword('');
    setClUsage('');
    setClQuery({ start: '', end: '', keyword: '', usage: '' });
    setClPage(1);
  };

  const onClGoto = () => {
    const n = parseInt(clGoto, 10);
    if (!Number.isNaN(n)) setClPage(Math.min(Math.max(n, 1), clPageCount));
    setClGoto('');
  };

  return (
    <>
      <div className="pcp-modal-mask" onClick={onClose}>
        <div className="pcp-modal" onClick={(e) => e.stopPropagation()}>
          <div className="pcp-modal-header">
            <span className="pcp-modal-title">算力明细</span>
            <div className="pcp-dl-tabs">
              <div
                className={'pcp-dl-tab' + (dlTab === 'flow' ? ' is-active' : '')}
                onClick={() => setDlTab('flow')}
              >
                变动明细
              </div>
              <div
                className={'pcp-dl-tab' + (dlTab === 'consume' ? ' is-active' : '')}
                onClick={() => setDlTab('consume')}
              >
                消费日志
              </div>
            </div>
            <button className="pcp-modal-close" onClick={onClose}>
              <CloseIcon size={16} />
            </button>
          </div>
          <div className="pcp-modal-body">
            {dlTab === 'flow' ? (
              <>
            {/* 统计概览 */}
            <div className="pcp-dl-stats">
              {STATS.map((s) => (
                <div className="pcp-dl-stat" key={s.label}>
                  <div className="pcp-dl-stat-label">{s.label}</div>
                  <div className="pcp-dl-stat-value">{fmtNum(s.value)}</div>
                </div>
              ))}
            </div>

            {/* 筛选区 */}
            <div className="pcp-dl-filter">
              <span className="pcp-dl-label">变动时间</span>
              <div className="pcp-dl-date-range">
                <span className="pcp-dl-date-icon"><ModalClockIcon /></span>
                <span className={`pcp-dl-date-half${dlStartDate ? ' set' : ''}`}>{dlStartDate || '开始日期'}</span>
                <span className="pcp-dl-date-to">至</span>
                <span className={`pcp-dl-date-half${dlEndDate ? ' set' : ''}`}>{dlEndDate || '结束日期'}</span>
                <input
                  className="pcp-dl-date-input start"
                  type="date"
                  value={dlStartDate}
                  onChange={(e) => setDlStartDate(e.target.value)}
                />
                <input
                  className="pcp-dl-date-input end"
                  type="date"
                  value={dlEndDate}
                  onChange={(e) => setDlEndDate(e.target.value)}
                />
              </div>

              <span className="pcp-dl-label">类型</span>
              <div className="pcp-dl-select-wrap" ref={dlModuleRef}>
                <div
                  className={`pcp-dl-select${dlModule ? ' has' : ''}${dlModuleOpen ? ' open' : ''}`}
                  onClick={() => setDlModuleOpen((v) => !v)}
                >
                  <span>{dlModule || '请选择类型'}</span>
                  <span className="pcp-dl-select-arrow"><ModalChevronDown /></span>
                </div>
                {dlModuleOpen && (
                  <div className="pcp-dl-dropdown">
                    {MODULE_OPTIONS.map((opt) => (
                      <div
                        key={opt}
                        className={`pcp-dl-option${dlModule === opt ? ' active' : ''}`}
                        onClick={() => {
                          setDlModule(opt);
                          setDlModuleOpen(false);
                        }}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button className="pcp-dl-btn pcp-dl-btn-primary" onClick={onDlSearch}>
                <ModalSearchIcon />
                搜索
              </button>
              <button className="pcp-dl-btn pcp-dl-btn-plain" onClick={onDlReset}>
                <ModalResetIcon />
                重置
              </button>
              <button className="pcp-dl-btn pcp-dl-btn-plain pcp-dl-btn-price" onClick={() => setDlPriceOpen(true)}>
                算力定价
              </button>
            </div>

            {/* 表格 */}
            <table className="pcp-dl-table">
              <colgroup>
                <col style={{ width: '190px' }} />
                <col style={{ width: '90px' }} />
                <col style={{ width: '110px' }} />
                <col style={{ width: '100px' }} />
                <col style={{ width: '100px' }} />
                <col />
              </colgroup>
              <thead>
                <tr>
                  <th>时间</th>
                  <th>类型</th>
                  <th>变动算力</th>
                  <th>变动前</th>
                  <th>变动后</th>
                  <th>备注</th>
                </tr>
              </thead>
              <tbody>
                {dlRows.length === 0 ? (
                  <tr>
                    <td className="pcp-dl-empty" colSpan={6}>暂无数据</td>
                  </tr>
                ) : (
                  dlRows.map((row) => (
                    <tr key={row.id}>
                      <td className="pcp-dl-c">{row.time}</td>
                      <td className="pcp-dl-c">{row.type}</td>
                      <td className={`pcp-dl-c ${row.change > 0 ? 'pcp-dl-up' : 'pcp-dl-down'}`}>{fmtChange(row.change)}</td>
                      <td className="pcp-dl-c">{fmtNum(row.before)}</td>
                      <td className="pcp-dl-c">{fmtNum(row.after)}</td>
                      <td className="pcp-dl-r" title={row.remark}>{row.remark}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* 分页 */}
            <div className="pcp-dl-pager">
              <span>共 {dlFiltered.length} 条</span>
              <div className="pcp-dl-size-select" ref={dlSizeRef}>
                <div
                  className={`pcp-dl-select${dlSizeOpen ? ' open' : ''}`}
                  style={{ width: '96px', height: '30px', fontSize: '14px' }}
                  onClick={() => setDlSizeOpen((v) => !v)}
                >
                  <span>{PAGE_SIZES[(dlPageSize === 10 ? 0 : dlPageSize === 20 ? 1 : 2)]}</span>
                  <span className="pcp-dl-select-arrow"><ModalChevronDown size={12} /></span>
                </div>
                {dlSizeOpen && (
                  <div className="pcp-dl-dropdown">
                    {PAGE_SIZES.map((size, idx) => (
                      <div
                        key={size}
                        className={`pcp-dl-option${dlPageSize === (idx === 0 ? 10 : idx === 1 ? 20 : 50) ? ' active' : ''}`}
                        onClick={() => {
                          setDlPageSize(idx === 0 ? 10 : idx === 1 ? 20 : 50);
                          setDlSizeOpen(false);
                          setDlPage(1);
                        }}
                      >
                        {size}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pcp-dl-page-group">
                <button className="pcp-dl-page-btn arrow" disabled={dlCurrent <= 1} onClick={() => setDlPage(dlCurrent - 1)}>
                  <ModalArrowLeft />
                </button>
                {dlPageNumbers.map((n) => (
                  <button
                    key={n}
                    className={`pcp-dl-page-btn${n === dlCurrent ? ' active' : ''}`}
                    onClick={() => setDlPage(n)}
                  >
                    {n}
                  </button>
                ))}
                <button className="pcp-dl-page-btn arrow" disabled={dlCurrent >= dlPageCount} onClick={() => setDlPage(dlCurrent + 1)}>
                  <ModalArrowRight />
                </button>
              </div>

              <span className="pcp-dl-goto">
                前往
                <input
                  value={dlGoto}
                  onChange={(e) => setDlGoto(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => e.key === 'Enter' && onDlGoto()}
                  onBlur={onDlGoto}
                />
                页
              </span>
            </div>
              </>
            ) : (
              <>
                {/* 用途统计 */}
                <div className="pcp-cl-usage">
                  <div className="pcp-cl-usage-head">
                    用途统计
                    <span>消耗算力 · 次数</span>
                  </div>
                  <div className="pcp-cl-metrics">
                    {clUsageStats.length === 0 ? (
                      <span className="pcp-cl-usage-empty">暂无数据</span>
                    ) : (
                      clUsageStats.map((item) => (
                        <div className="pcp-cl-metric" key={item.usage}>
                          <span className="pcp-cl-metric-label" title={item.usage}>
                            <span className="pcp-cl-metric-name">{baseUsage(item.usage)}</span>
                            {isProUsage(item.usage) && <span className="pcp-cl-pro">PRO</span>}
                          </span>
                          <div className="pcp-cl-metric-row">
                            <b>{fmtNum(item.cost)}</b>
                            <span>{item.count} 次</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* 筛选区 */}
                <div className="pcp-dl-filter">
                  <span className="pcp-dl-label">消费时间</span>
                  <div className="pcp-dl-date-range">
                    <span className="pcp-dl-date-icon"><ModalClockIcon /></span>
                    <span className={`pcp-dl-date-half${clStartDate ? ' set' : ''}`}>{clStartDate || '开始日期'}</span>
                    <span className="pcp-dl-date-to">至</span>
                    <span className={`pcp-dl-date-half${clEndDate ? ' set' : ''}`}>{clEndDate || '结束日期'}</span>
                    <input
                      className="pcp-dl-date-input start"
                      type="date"
                      value={clStartDate}
                      onChange={(e) => setClStartDate(e.target.value)}
                    />
                    <input
                      className="pcp-dl-date-input end"
                      type="date"
                      value={clEndDate}
                      onChange={(e) => setClEndDate(e.target.value)}
                    />
                  </div>

                  <span className="pcp-dl-label">商品</span>
                  <input
                    className="pcp-cl-input"
                    placeholder="商品名称 / 商品编号"
                    value={clKeyword}
                    onChange={(e) => setClKeyword(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && onClSearch()}
                  />

                  <span className="pcp-dl-label">用途</span>
                  <div className="pcp-dl-select-wrap" ref={clUsageRef}>
                    <div
                      className={`pcp-dl-select${clUsage ? ' has' : ''}${clUsageOpen ? ' open' : ''}`}
                      onClick={() => setClUsageOpen((v) => !v)}
                    >
                      <span>{clUsage || '全部用途'}</span>
                      <span className="pcp-dl-select-arrow"><ModalChevronDown /></span>
                    </div>
                    {clUsageOpen && (
                      <div className="pcp-dl-dropdown pcp-cl-usage-dropdown">
                        <div
                          className={`pcp-dl-option${clUsage === '' ? ' active' : ''}`}
                          onClick={() => {
                            setClUsage('');
                            setClUsageOpen(false);
                          }}
                        >
                          全部用途
                        </div>
                        {CONSUME_USAGES.map((opt) => (
                          <div
                            key={opt}
                            className={`pcp-dl-option${clUsage === opt ? ' active' : ''}`}
                            onClick={() => {
                              setClUsage(opt);
                              setClUsageOpen(false);
                            }}
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button className="pcp-dl-btn pcp-dl-btn-primary" onClick={onClSearch}>
                    <ModalSearchIcon />
                    搜索
                  </button>
                  <button className="pcp-dl-btn pcp-dl-btn-plain" onClick={onClReset}>
                    <ModalResetIcon />
                    重置
                  </button>
                </div>

                {/* 表格 */}
                <table className="pcp-dl-table">
                  <colgroup>
                    <col style={{ width: '158px' }} />
                    <col style={{ width: '130px' }} />
                    <col style={{ width: '118px' }} />
                    <col style={{ width: '118px' }} />
                    <col style={{ width: '88px' }} />
                    <col />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>消费时间</th>
                      <th>商品名称</th>
                      <th>商品编号</th>
                      <th>用途</th>
                      <th className="pcp-cl-num">消耗算力</th>
                      <th>说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clRows.length === 0 ? (
                      <tr>
                        <td className="pcp-dl-empty" colSpan={6}>暂无数据</td>
                      </tr>
                    ) : (
                      clRows.map((row) => (
                        <tr key={row.id}>
                          <td className="pcp-cl-time">{row.time}</td>
                          <td className="pcp-cl-name" title={PRODUCT_NAMES[row.productId]}>{PRODUCT_NAMES[row.productId] ?? '-'}</td>
                          <td>{row.itemCode}</td>
                          <td className="pcp-cl-usage-cell">{row.usage}</td>
                          <td className="pcp-cl-num pcp-cl-cost">{fmtNum(row.cost)}</td>
                          <td className="pcp-cl-note" title={row.note}>{row.note}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {/* 分页 */}
                <div className="pcp-dl-pager">
                  <span>共 {clFiltered.length} 条</span>
                  <div className="pcp-dl-size-select" ref={clSizeRef}>
                    <div
                      className={`pcp-dl-select${clSizeOpen ? ' open' : ''}`}
                      style={{ width: '96px', height: '30px', fontSize: '14px' }}
                      onClick={() => setClSizeOpen((v) => !v)}
                    >
                      <span>{PAGE_SIZES[(clPageSize === 10 ? 0 : clPageSize === 20 ? 1 : 2)]}</span>
                      <span className="pcp-dl-select-arrow"><ModalChevronDown size={12} /></span>
                    </div>
                    {clSizeOpen && (
                      <div className="pcp-dl-dropdown">
                        {PAGE_SIZES.map((size, idx) => (
                          <div
                            key={size}
                            className={`pcp-dl-option${clPageSize === (idx === 0 ? 10 : idx === 1 ? 20 : 50) ? ' active' : ''}`}
                            onClick={() => {
                              setClPageSize(idx === 0 ? 10 : idx === 1 ? 20 : 50);
                              setClSizeOpen(false);
                              setClPage(1);
                            }}
                          >
                            {size}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pcp-dl-page-group">
                    <button className="pcp-dl-page-btn arrow" disabled={clCurrent <= 1} onClick={() => setClPage(clCurrent - 1)}>
                      <ModalArrowLeft />
                    </button>
                    {clPageNumbers.map((n) => (
                      <button
                        key={n}
                        className={`pcp-dl-page-btn${n === clCurrent ? ' active' : ''}`}
                        onClick={() => setClPage(n)}
                      >
                        {n}
                      </button>
                    ))}
                    <button className="pcp-dl-page-btn arrow" disabled={clCurrent >= clPageCount} onClick={() => setClPage(clCurrent + 1)}>
                      <ModalArrowRight />
                    </button>
                  </div>

                  <span className="pcp-dl-goto">
                    前往
                    <input
                      value={clGoto}
                      onChange={(e) => setClGoto(e.target.value.replace(/\D/g, ''))}
                      onKeyDown={(e) => e.key === 'Enter' && onClGoto()}
                      onBlur={onClGoto}
                    />
                    页
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ===== 算力定价弹窗 ===== */}
      {dlPriceOpen && (
        <div className="pcp-modal-mask pcp-modal-mask-inner" onClick={() => setDlPriceOpen(false)}>
          <div className="pcp-modal pcp-modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="pcp-modal-header">
              <span className="pcp-modal-title">算力定价</span>
              <button className="pcp-modal-close" onClick={() => setDlPriceOpen(false)}>
                <CloseIcon size={16} />
              </button>
            </div>
            <div className="pcp-modal-body">
              <table className="pcp-dl-table pcp-dl-price-table">
                <colgroup>
                  <col style={{ width: '30%' }} />
                  <col style={{ width: '30%' }} />
                  <col />
                </colgroup>
                <thead>
                  <tr>
                    <th>产品名称</th>
                    <th>单次算力消耗点</th>
                    <th>特殊说明</th>
                  </tr>
                </thead>
                <tbody>
                  {PRICING.map((row) => (
                    <tr key={row.name}>
                      <td>{row.name}</td>
                      <td>{row.cost}</td>
                      <td>{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
