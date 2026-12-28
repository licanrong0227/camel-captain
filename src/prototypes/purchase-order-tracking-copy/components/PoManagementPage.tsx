import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Download, Info, Plus, Upload } from 'lucide-react';
import './purchase-management.css';
import { TopBar } from './TopBar';
import { Select, type SelectOption } from './Select';
import { DateRange } from './DateRange';
import { Modal, Btn, BatchSearchDialog } from './Dialogs';
import { Checkbox, EmptyBlock, GoodsCell, MethodTag, Pagination, PoStatusTag, Toast, useToast } from './pmUi';
import PoDetailView from './PoDetailView';
import { downloadVirtualTemplate } from './virtualPurchaseTemplate';
import {
  ONLINE_PLATFORMS,
  PRODUCTS,
  PURCHASE_ACCOUNT_LIST,
  PURCHASE_METHOD_LABELS,
  SYS_SUPPLIERS,
  applyPoVoid,
  computePoStatus,
  computePoTotals,
  fmtMoney,
  formatNow,
  formatPoNo,
  parseTimeValue,
  round2,
  type DetailLine,
  type PoStatus,
  type PurchaseMethod,
  type PurchaseOrder,
} from '../data/purchaseManagement';

interface OrderPickItem {
  key: string;
  orderNo: string;
  productCode: string;
  skuSpec: string;
  title: string;
  image: string;
  availableQty: number;
}

const DEMO_ORDER_ITEMS: OrderPickItem[] = [
  { key: '1', orderNo: '324406130366', ...PRODUCTS.miniBag, availableQty: 3 },
  { key: '2', orderNo: '324406130368', ...PRODUCTS.miniBag, availableQty: 2 },
  { key: '3', orderNo: '324648168517', ...PRODUCTS.tasselBag, availableQty: 3 },
  { key: '4', orderNo: '324683001001', ...PRODUCTS.crossBag, availableQty: 2 },
  { key: '5', orderNo: '324682047990', ...PRODUCTS.dadShoes, availableQty: 2 },
  { key: '6', orderNo: '324445752751', ...PRODUCTS.monogramBag, availableQty: 1 },
  { key: '7', orderNo: '324648168515', ...PRODUCTS.rainBoots, availableQty: 2 },
  { key: '8', orderNo: '318189277037', ...PRODUCTS.shoulderBag, availableQty: 2 },
  { key: '9', orderNo: '324683001001', ...PRODUCTS.turquoiseBag, availableQty: 1 },
  { key: '10', orderNo: '324406130371', ...PRODUCTS.miniBag, availableQty: 0 },
  { key: '11', orderNo: '324648168520', ...PRODUCTS.crossBag, availableQty: 0 },
];

const SEARCH_OPTIONS: SelectOption[] = [
  { label: '采购单号', value: 'poNo' },
  { label: '供应商', value: 'supplier' },
  { label: '平台订单号', value: 'platformOrderNo' },
  { label: '渠道订单号', value: 'channelOrderNo' },
  { label: '线上产品编码', value: 'productCode' },
  { label: 'SKU规格型号', value: 'skuSpec' },
  { label: '国内运单号', value: 'trackingNo' },
];

const CHANNEL_OPTIONS: SelectOption[] = [
  { label: '全部渠道', value: '' },
  ...ONLINE_PLATFORMS.map((item) => ({ label: item, value: item })),
];

const METHOD_OPTIONS: SelectOption[] = [
  { label: '全部采购方式', value: '' },
  { label: '线上采购', value: 'online' },
  { label: '邀约采购', value: 'invite' },
  { label: '手工采购', value: 'manual' },
];

const SOURCE_OPTIONS: SelectOption[] = [
  { label: '全部来源', value: '' },
  { label: '订单创建', value: 'order' },
  { label: '外部导入', value: 'externalImport' },
];

const STATUS_TABS: { key: '' | PoStatus; label: string }[] = [
  { key: '', label: '全部' },
  { key: 'pending', label: '待采购' },
  { key: 'purchasing', label: '采购中' },
  { key: 'completed', label: '已完成' },
  { key: 'archived', label: '已归档' },
  { key: 'void', label: '已作废' },
];

function matchesSearch(po: PurchaseOrder, type: string, terms: string[]): boolean {
  if (!terms.length) return true;
  const values: string[] = [];
  if (type === 'poNo') values.push(po.no);
  else if (type === 'supplier') {
    if (po.supplierName) values.push(po.supplierName);
    po.executions.forEach((exec) => {
      if (exec.supplier) values.push(exec.supplier);
      if (exec.channel) values.push(exec.channel);
    });
  } else if (type === 'platformOrderNo') po.lines.forEach((line) => line.sourceOrders.forEach((item) => values.push(item.orderNo)));
  else if (type === 'channelOrderNo') po.executions.forEach((exec) => values.push(exec.channelOrderNo));
  else if (type === 'productCode') po.lines.forEach((line) => values.push(line.productCode));
  else if (type === 'skuSpec') po.lines.forEach((line) => values.push(line.skuSpec));
  else if (type === 'trackingNo') po.executions.forEach((exec) => values.push(exec.trackingNo || ''));
  const hay = values.filter(Boolean).map((item) => item.toLowerCase());
  return terms.some((term) => hay.some((value) => value.includes(term)));
}

function inDate(value: string, range: string[]): boolean {
  if (!range || (!range[0] && !range[1])) return true;
  if (!value) return false;
  const day = String(value).slice(0, 10);
  if (range[0] && day < range[0]) return false;
  if (range[1] && day > range[1]) return false;
  return true;
}

function isManualPendingBackfill(po: PurchaseOrder): boolean {
  if (po.method !== 'manual' || po.costOnly || po.voided || po.archived) return false;
  if (!po.executions.length) return false;
  if (po.lines.some((line) => line.inboundQty > 0)) return false;
  if (computePoStatus(po) !== 'purchasing') return false;
  return po.executions.every((exec) => exec.status === 'pending_backfill');
}

function poMethodSummary(po: PurchaseOrder): string {
  if (po.costOnly) return `${po.supplierName || '外部导入'} · 外部导入 · 仅成本`;
  if (po.method === 'online') {
    const platforms = Array.from(new Set(po.executions.map((exec) => exec.platform || exec.channel).filter(Boolean)));
    if (!platforms.length) return '待新建执行';
    if (platforms.length === 1) return `${platforms[0]}${po.executions.length > 1 ? ` ×${po.executions.length}` : ''}`;
    return `${platforms[0]} 等 ${platforms.length} 个平台`;
  }
  if (po.method === 'invite') {
    const suppliers = Array.from(new Set(po.executions.map((exec) => exec.supplier || exec.channel.replace(/^供应商：/, '')).filter(Boolean)));
    if (!suppliers.length) return '待发起邀约';
    if (suppliers.length === 1) return suppliers[0];
    return `${suppliers[0]} 等 ${suppliers.length} 家`;
  }
  return po.supplierName || '线下手工采购';
}

function poContainsChannel(po: PurchaseOrder, channel: string): boolean {
  if (!channel) return true;
  if (channel === '1688' || channel === '淘宝' || channel === '拼多多' || channel === '其他平台') {
    return po.executions.some((exec) => (exec.platform || exec.channel) === channel);
  }
  return po.executions.some((exec) => (exec.channel || '').includes(channel) || (exec.supplier || '').includes(channel));
}

export default function PoManagementPage({
  mode,
  orders,
  setOrders,
  onNavigate,
  onOpenDetail,
  detailPoId,
  onBackDetail,
  onInbound,
  onOpenInbound,
  onOpenExport,
  autoOpenNextPoId,
  onAutoOpenNextHandled,
}: {
  mode: 'all' | 'manual';
  orders: PurchaseOrder[];
  setOrders: React.Dispatch<React.SetStateAction<PurchaseOrder[]>>;
  onNavigate: (title: string) => void;
  onOpenDetail: (poId: number) => void;
  detailPoId?: number | null;
  onBackDetail: () => void;
  onInbound: (
    poId: number,
    entries: { lineId: string; qty: number; remark: string }[],
    source: '手动登记' | '扫码入库',
    operator: string,
  ) => void;
  onOpenInbound: () => void;
  onOpenExport?: () => void;
  autoOpenNextPoId?: number | null;
  onAutoOpenNextHandled?: () => void;
}) {
  const manualMode = mode === 'manual';
  const { toast, notify } = useToast();
  const [autoNextPoId, setAutoNextPoId] = useState<number | null>(null);
  const [statusTab, setStatusTab] = useState<'' | PoStatus>('');
  const [searchType, setSearchType] = useState(mode === 'all' ? 'poNo' : 'poNo');
  const [searchValue, setSearchValue] = useState('');
  const [method, setMethod] = useState('');
  const [channel, setChannel] = useState('');
  const [source, setSource] = useState('');
  const [dateRange, setDateRange] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [batchSearchOpen, setBatchSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState('');
  const [voidState, setVoidState] = useState<{ ids: number[]; reason: string; error: string } | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<number[] | null>(null);

  const scopeOrders = useMemo(
    () => (manualMode ? orders.filter((po) => po.method === 'manual') : orders),
    [orders, manualMode],
  );

  const filteredByBase = useMemo(() => {
    const terms = searchValue
      .split(/[\r\n,]+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    return scopeOrders.filter((po) => {
      if (!matchesSearch(po, searchType, terms)) return false;
      if (!manualMode && method && po.method !== method) return false;
      if (!poContainsChannel(po, channel)) return false;
      if (manualMode && source) {
        if (source === 'externalImport' && !po.costOnly) return false;
        if (source === 'order' && po.costOnly) return false;
      }
      if (!inDate(po.createdAt, dateRange)) return false;
      return true;
    });
  }, [scopeOrders, searchType, searchValue, method, channel, source, dateRange, manualMode]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { '': filteredByBase.length };
    STATUS_TABS.forEach((tab) => {
      if (tab.key) counts[tab.key] = 0;
    });
    filteredByBase.forEach((po) => {
      const status = computePoStatus(po);
      counts[status] = (counts[status] || 0) + 1;
    });
    return counts;
  }, [filteredByBase]);

  const sortedFiltered = useMemo(() => {
    const list = filteredByBase
      .filter((po) => !statusTab || computePoStatus(po) === statusTab)
      .sort((a, b) => {
        const diff = parseTimeValue(a.createdAt) - parseTimeValue(b.createdAt);
        return sortOrder === 'asc' ? diff : -diff;
      });
    return list;
  }, [filteredByBase, statusTab, sortOrder]);

  useEffect(() => {
    setPage(1);
  }, [statusTab, searchType, searchValue, method, channel, source, dateRange, sortOrder]);

  const total = sortedFiltered.length;
  const pageRows = sortedFiltered.slice((page - 1) * pageSize, page * pageSize);
  const currentIds = pageRows.map((po) => po.id);
  const selectedOnPage = currentIds.filter((id) => selectedIds.includes(id));
  const allChecked = currentIds.length > 0 && selectedOnPage.length === currentIds.length;

  const resetFilters = () => {
    setSearchValue('');
    setMethod('');
    setChannel('');
    setSource('');
    setDateRange([]);
    setStatusTab('');
  };

  const copyPoNo = (no: string) => {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(no).catch(() => undefined);
    notify('success', '采购单号已复制');
  };

  const copyProductCode = (code: string) => {
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).catch(() => undefined);
    notify('success', '线上产品编码已复制');
  };

  const appendLog = (po: PurchaseOrder, action: string, content: string): PurchaseOrder => ({
    ...po,
    logs: [{ id: `log-${Date.now()}-${Math.random()}`, time: formatNow(), action, content }, ...po.logs],
  });

  const toggleRow = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    if (allChecked) {
      setSelectedIds((prev) => prev.filter((id) => !currentIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...currentIds])));
    }
  };

  const confirmBatchVoid = () => {
    if (!voidState) return;
    const reason = voidState.reason.trim();
    if (!reason) {
      setVoidState({ ...voidState, error: '请填写作废原因' });
      return;
    }
    const ids = voidState.ids;
    setOrders((prev) =>
      prev.map((po) => {
        if (!ids.includes(po.id)) return po;
        const next = applyPoVoid(po, reason);
        return appendLog(next, '作废采购单', `原因：${reason}`);
      }),
    );
    notify('success', `已作废 ${ids.length} 张采购单`);
    setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    setVoidState(null);
  };

  const confirmArchive = () => {
    if (!archiveTarget) return;
    const ids = archiveTarget;
    setOrders((prev) =>
      prev.map((po) => {
        if (!ids.includes(po.id)) return po;
        const next: PurchaseOrder = { ...po, archived: true, archivedAt: formatNow() };
        return appendLog(next, '归档采购单', '不再跟踪该手工采购单（待回填）');
      }),
    );
    notify('success', `已归档 ${ids.length} 张手工采购单`);
    setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    setArchiveTarget(null);
  };

  const eligibleVoidIds = selectedIds.filter((id) => {
    const po = orders.find((item) => item.id === id);
    if (!po) return false;
    const st = computePoStatus(po);
    return st === 'pending' || st === 'purchasing' || (!!po.costOnly && st === 'completed');
  });
  const eligibleArchiveIds = selectedIds.filter((id) => {
    const po = orders.find((item) => item.id === id);
    return !!po && isManualPendingBackfill(po);
  });

  if (detailPoId != null) {
    const detailPo = orders.find((item) => item.id === detailPoId);
    if (detailPo) {
      const listTitle = manualMode ? '手工采购单' : '采购单管理';
      return (
        <div className="hd-page pt-page">
          <TopBar activeMenu="采购" onNavigate={onNavigate} />
          <div className="pt-body">
            <div className="pt-breadcrumb">
              <span className="crumb-link" onClick={() => onNavigate('采购单管理')}>采购</span>
              <span className="crumb-sep">/</span>
              <span className="crumb-link" onClick={() => onNavigate('采购单管理')}>采购管理</span>
              <span className="crumb-sep">/</span>
              <span className="crumb-link" onClick={onBackDetail}>{listTitle}</span>
              <span className="crumb-sep">/</span>
              <span className="crumb-current">采购单详情</span>
            </div>
            <div className="pm-shell">
              <div className="pm-card">
                <PoDetailView
                  key={detailPo.id}
                  po={detailPo}
                  onBack={() => {
                    setAutoNextPoId(null);
                    onAutoOpenNextHandled?.();
                    onBackDetail();
                  }}
                  setOrders={setOrders}
                  onInbound={onInbound}
                  onOpenInbound={onOpenInbound}
                  autoOpenNext={autoNextPoId === detailPo.id || autoOpenNextPoId === detailPo.id}
                  onAutoOpenNextHandled={() => {
                    setAutoNextPoId(null);
                    onAutoOpenNextHandled?.();
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="hd-page pt-page">
      <TopBar activeMenu="采购" onNavigate={onNavigate} />
      <div className="pt-body">
        <div className="pt-breadcrumb">
          <span className="crumb-link" onClick={() => onNavigate('采购单管理')}>采购</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-link" onClick={() => onNavigate('采购单管理')}>采购管理</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">{manualMode ? '手工采购单' : '采购单管理'}</span>
        </div>

        <div className="pm-shell">
          <div className="pm-card">
            {manualMode ? (
              <div className="pm-purpose-bar">
                <Info size={14} />
                <span>
                  手工采购单用于管理线下/手工采购：支持从订单创建、在手工单页选择订单商品创建，以及直接导入非系统采购单（仅维护成本，不参与采购跟踪和入库流转）。
                </span>
              </div>
            ) : null}

            <div className="pm-tabs">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  className={`pm-tab${statusTab === tab.key ? ' is-active' : ''}`}
                  onClick={() => setStatusTab(tab.key)}
                >
                  {tab.label}
                  <span className="pm-tab__count">{tabCounts[tab.key] || 0}</span>
                </button>
              ))}
            </div>

            <div className="page-query-form">
              <div className="page-query-form__primary">
                <div className="page-query-form__fields">
                  <div className="pt-form-row">
                    <div className="pt-query-item">
                      <Select
                        value={searchType}
                        options={SEARCH_OPTIONS}
                        width={130}
                        onChange={(v) => setSearchType(String(v))}
                      />
                    </div>
                    <div className="pt-query-item">
                      <div className="pt-input-wrap pt-search-input" style={{ width: 200 }}>
                        <input
                          className="pt-input"
                          placeholder={`请输入${SEARCH_OPTIONS.find((item) => item.value === searchType)?.label || '关键字'}`}
                          value={searchValue}
                          onChange={(event) => setSearchValue(event.target.value)}
                        />
                        {searchValue ? (
                          <span
                            className="pt-input-clear"
                            role="button"
                            title="清空"
                            onClick={() => setSearchValue('')}
                          >
                            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                              <circle cx="6" cy="6" r="6" fill="#c0c4cc" />
                              <path d="M4 4l4 4M8 4l-4 4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
                            </svg>
                          </span>
                        ) : null}
                        <button
                          type="button"
                          className="pt-search-zoom"
                          title="批量查找"
                          aria-label="批量查找"
                          onClick={() => setBatchSearchOpen(true)}
                        >
                          <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M9.5 2.5H13.5V6.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M13.5 2.5L9.2 6.8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                            <path d="M6.5 13.5H2.5V9.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M2.5 13.5L6.8 9.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                          </svg>
                        </button>
                      </div>
                    </div>
                    {!manualMode ? (
                      <div className="pt-query-item">
                        <span className="pt-query-label">采购方式</span>
                        <Select
                          value={method}
                          options={METHOD_OPTIONS}
                          width={136}
                          onChange={(v) => setMethod(String(v))}
                        />
                      </div>
                    ) : null}
                    {manualMode ? (
                      <div className="pt-query-item">
                        <span className="pt-query-label">来源</span>
                        <Select
                          value={source}
                          options={SOURCE_OPTIONS}
                          width={130}
                          onChange={(v) => setSource(String(v))}
                        />
                      </div>
                    ) : null}
                    <div className="pt-query-item">
                      <span className="pt-query-label">采购渠道</span>
                      <Select
                        value={channel}
                        options={CHANNEL_OPTIONS}
                        width={130}
                        onChange={(v) => setChannel(String(v))}
                      />
                    </div>
                    <div className="pt-query-item">
                      <span className="pt-query-label">创建时间</span>
                      <DateRange value={dateRange} onChange={setDateRange} width={250} />
                    </div>
                    <div className="pt-query-item">
                      <Btn onClick={resetFilters}>重置</Btn>
                    </div>
                  </div>
                </div>
                <div className="page-query-form__actions">
                  <Btn
                    type="primary"
                    icon={<Plus size={14} />}
                    onClick={() => setCreateOpen(true)}
                  >
                    {manualMode ? '新建手工采购单' : '新建采购单'}
                  </Btn>
                  <Btn icon={<Upload size={14} />} onClick={() => setImportOpen(true)}>
                    导入手工采购单
                  </Btn>
                  {!manualMode ? (
                    <Btn icon={<Download size={14} />} onClick={() => onOpenExport && onOpenExport()}>
                      导出
                    </Btn>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="pm-table-scroll">
              <table className="pt-table pm-table">
                <thead>
                  <tr>
                    {!manualMode ? (
                      <th style={{ width: 44 }} className="is-center">
                        <Checkbox checked={allChecked} indeterminate={selectedOnPage.length > 0 && !allChecked} onChange={toggleAll} />
                      </th>
                    ) : null}
                    <th style={{ width: 190 }}>采购单号 / 状态</th>
                    {manualMode ? <th style={{ width: 96 }}>来源</th> : null}
                    <th style={{ width: 170 }}>采购方式</th>
                    <th>采购内容</th>
                    <th style={{ width: 86 }} className="is-right">计划数量</th>
                    <th style={{ width: 96 }} className="is-right">实际采购数量</th>
                    <th style={{ width: 96 }} className="is-right">待采购数量</th>
                    <th style={{ width: 112 }}>入库进度</th>
                    <th style={{ width: 108 }} className="is-right">采购总额</th>
                    <th style={{ width: 86 }}>采购员</th>
                    <th
                      style={{ width: 168, cursor: 'pointer' }}
                      onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                    >
                      创建时间 {sortOrder === 'desc' ? '↓' : '↑'}
                    </th>
                    <th style={{ width: 190 }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((po) => {
                    const status = computePoStatus(po);
                    const totals = computePoTotals(po);
                    const firstLine = po.lines[0];
                    const productCount = new Set(po.lines.map((line) => line.productCode)).size;
                    const skuCount = po.lines.length;
                    const progressDash = status === 'void' || status === 'archived' || po.costOnly;
                    const percent = totals.actualQty > 0 ? Math.min(100, Math.round((totals.inboundQty / totals.actualQty) * 100)) : 0;
                    const done = totals.actualQty > 0 && totals.inboundQty >= totals.actualQty;
                    const archivable = isManualPendingBackfill(po);
                    const voidable = status === 'pending' || status === 'purchasing' || (!!po.costOnly && status === 'completed');
                    return (
                      <tr key={po.id} className="pt-row" onClick={() => onOpenDetail(po.id)}>
                        {!manualMode ? (
                          <td className="is-center">
                            <Checkbox checked={selectedIds.includes(po.id)} onChange={() => toggleRow(po.id)} />
                          </td>
                        ) : null}
                        <td>
                          <div className="pm-po-no">
                            <button
                              type="button"
                              className="pt-inline-copy pm-po-no__text"
                              title="点击复制采购单号"
                              onClick={(event) => {
                                event.stopPropagation();
                                copyPoNo(po.no);
                              }}
                            >
                              <span className="pt-inline-copy__text">{po.no}</span>
                              <Copy size={11} className="pt-inline-copy__icon" aria-hidden="true" />
                            </button>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                              <PoStatusTag po={po} />
                              {isManualPendingBackfill(po) ? <span className="pm-tag pm-tag--warn">待回填</span> : null}
                              {po.costOnly ? <span className="pm-tag pm-tag--cost">仅成本</span> : null}
                            </div>
                          </div>
                        </td>
                        {manualMode ? (
                          <td>
                            {po.source === 'externalImport' ? '外部导入' : po.source === 'manualPage' ? '手工创建' : '订单创建'}
                          </td>
                        ) : null}
                        <td>
                          <div className="pm-method-cell">
                            <MethodTag method={po.method} />
                            <span className="pm-cell-sub">{poMethodSummary(po)}</span>
                          </div>
                        </td>
                        <td>
                          {firstLine ? (
                            <GoodsCell
                              image={firstLine.image}
                              title={firstLine.title}
                              productCode={firstLine.productCode}
                              skuSpec={firstLine.skuSpec}
                              onPreview={(src) => setPreviewSrc(src)}
                              onCopyProductCode={copyProductCode}
                              extra={
                                skuCount > 1 || productCount > 1 ? (
                                  <div className="pm-goods__sub">
                                    共 {productCount} 个商品 · {skuCount} 个 SKU
                                  </div>
                                ) : null
                              }
                            />
                          ) : (
                            <span className="pm-muted">-</span>
                          )}
                        </td>
                        <td className="is-right">{totals.planQty}</td>
                        <td className="is-right">{po.costOnly ? totals.actualQty : totals.actualQty}</td>
                        <td className="is-right">
                          {status === 'void' || status === 'archived' || po.costOnly ? (
                            <span className="pm-muted">-</span>
                          ) : (
                            totals.pendingQty
                          )}
                        </td>
                        <td>
                          {progressDash ? (
                            <span className="pm-muted">-</span>
                          ) : totals.actualQty > 0 ? (
                            <div className="pm-progress">
                              <span className={`pm-progress__text${done ? ' is-done' : ''}`}>
                                {totals.inboundQty}/{totals.actualQty}
                              </span>
                              <span className="pm-progress__bar">
                                <i className={done ? 'is-done' : ''} style={{ width: `${percent}%` }} />
                              </span>
                            </div>
                          ) : (
                            <span className="pm-progress__text">0/{totals.planQty}</span>
                          )}
                        </td>
                        <td className="is-right">
                          {totals.totalCost > 0 ? <span className="pm-amount">{fmtMoney(totals.totalCost)}</span> : <span className="pm-muted">-</span>}
                        </td>
                        <td>{po.creator}</td>
                        <td className="pm-nowrap">{po.createdAt.slice(0, 16)}</td>
                        <td className="pm-op-cell">
                          <button
                            type="button"
                            className="pm-link-btn"
                            onClick={(event) => {
                              event.stopPropagation();
                              onOpenDetail(po.id);
                            }}
                          >
                            查看详情
                          </button>
                          {archivable ? (
                            <>
                              <span className="pm-op-sep" />
                              <button
                                type="button"
                                className="pm-link-btn pm-link-btn--muted"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setArchiveTarget([po.id]);
                                }}
                              >
                                归档
                              </button>
                            </>
                          ) : null}
                          {voidable ? (
                            <>
                              <span className="pm-op-sep" />
                              <button
                                type="button"
                                className="pm-link-btn pm-link-btn--danger"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  setVoidState({ ids: [po.id], reason: '', error: '' });
                                }}
                              >
                                作废
                              </button>
                            </>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={12}>
                        <EmptyBlock title="暂无采购单" desc="调整筛选条件，或点击右上角新建采购单" />
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            <div className="pm-footer">
              <div className="pm-footer__actions">
                {!manualMode && selectedIds.length > 0 ? (
                  <>
                    <span className="pm-footer__selected">已选 {selectedIds.length} 项</span>
                    <button
                      type="button"
                      className="pt-btn cm-btn-batch"
                      disabled={eligibleVoidIds.length === 0}
                      style={eligibleVoidIds.length === 0 ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                      onClick={() => setVoidState({ ids: eligibleVoidIds, reason: '', error: '' })}
                    >
                      批量作废
                    </button>
                    <button
                      type="button"
                      className="pt-btn cm-btn-batch"
                      disabled={eligibleArchiveIds.length === 0}
                      style={eligibleArchiveIds.length === 0 ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                      onClick={() => setArchiveTarget(eligibleArchiveIds)}
                    >
                      批量归档
                    </button>
                    <button type="button" className="pm-link-btn pm-link-btn--muted" onClick={() => setSelectedIds([])}>
                      清空选择
                    </button>
                  </>
                ) : null}
              </div>
              <Pagination total={total} page={page} pageSize={pageSize} onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }} />
            </div>
          </div>
        </div>
      </div>

      {createOpen ? (
        <CreatePurchaseDialog
          methodFixed={manualMode ? 'manual' : undefined}
          orders={orders}
          onClose={() => setCreateOpen(false)}
          onCreate={(po) => {
            setOrders((prev) => [po, ...prev]);
            setStatusTab('');
            setPage(1);
            notify('success', `已创建采购单 ${po.no}，请继续完成采购`);
            setCreateOpen(false);
            setAutoNextPoId(po.id);
            onOpenDetail(po.id);
          }}
          notify={notify}
        />
      ) : null}

      {importOpen ? (
        <ImportManualDialog
          orders={orders}
          onClose={() => setImportOpen(false)}
          onImported={(nextOrders, addedCount, skippedCount) => {
            if (addedCount === 0 && skippedCount > 0) {
              notify('info', `已跳过 ${skippedCount} 条重复数据`);
              return;
            }
            setOrders(nextOrders);
            setStatusTab('');
            notify('success', `导入成功，新增 ${addedCount} 张仅成本手工采购单${skippedCount ? `，跳过 ${skippedCount} 条重复数据` : ''}`);
            setImportOpen(false);
          }}
        />
      ) : null}

      {voidState ? (
        <Modal
          title={voidState.ids.length > 1 ? '批量作废采购单' : '作废采购单'}
          width={520}
          onClose={() => setVoidState(null)}
          footer={
            <div>
              <Btn onClick={() => setVoidState(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmBatchVoid}>确认作废</Btn>
            </div>
          }
        >
          <div className="pm-modal-form">
            <div className="pm-warn-box">
              将作废 {voidState.ids.length} 张采购单，作废后不可恢复，作废执行及数量将保留记录并从实际采购中扣除。
            </div>
            <div className="pm-field">
              <label className="pm-required">作废原因</label>
              <div className="pm-field__control">
                <textarea
                  className={`pm-textarea${voidState.error ? ' is-error' : ''}`}
                  rows={3}
                  placeholder="请填写作废原因"
                  value={voidState.reason}
                  onChange={(event) => setVoidState({ ...voidState, reason: event.target.value, error: '' })}
                />
                {voidState.error ? <div className="pm-field__error">{voidState.error}</div> : null}
              </div>
            </div>
          </div>
        </Modal>
      ) : null}

      {archiveTarget ? (
        <Modal
          title={archiveTarget.length > 1 ? '批量归档手工采购单' : '归档手工采购单'}
          width={500}
          onClose={() => setArchiveTarget(null)}
          footer={
            <div>
              <Btn onClick={() => setArchiveTarget(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmArchive}>确认归档</Btn>
            </div>
          }
        >
          <div className="pm-modal-form">
            <div className="pm-warn-box">
              归档后该手工采购单将变更为「已归档」，不再跟踪、不计入待处理，且不可恢复为采购中。
            </div>
            <div className="pm-info-box">
              本次归档 {archiveTarget.length} 张：{archiveTarget.map((id) => orders.find((po) => po.id === id)?.no).filter(Boolean).join('、')}
            </div>
          </div>
        </Modal>
      ) : null}

      {batchSearchOpen ? (
        <BatchSearchDialog
          searchTypeOptions={SEARCH_OPTIONS}
          initialType={searchType}
          onCancel={() => setBatchSearchOpen(false)}
          onConfirm={({ searchType: nextType, searchValue: nextValue }) => {
            setSearchType(nextType);
            setSearchValue(nextValue.replace(/\r?\n/g, ','));
            setBatchSearchOpen(false);
          }}
        />
      ) : null}

      {previewSrc ? (
        <div className="pt-img-preview" onClick={() => setPreviewSrc('')}>
          <img src={previewSrc} alt="" referrerPolicy="no-referrer" />
        </div>
      ) : null}

      <Toast toast={toast} />
    </div>
  );
}

/* ---------- 新建采购单 ---------- */
function CreatePurchaseDialog({
  methodFixed,
  orders,
  onClose,
  onCreate,
  notify,
}: {
  methodFixed?: PurchaseMethod;
  orders: PurchaseOrder[];
  onClose: () => void;
  onCreate: (po: PurchaseOrder) => void;
  notify: (type: 'success' | 'warning' | 'error' | 'info', text: string) => void;
}) {
  const [method, setMethod] = useState<PurchaseMethod>(methodFixed || 'online');
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [pickScope, setPickScope] = useState<'available' | 'all'>('available');
  const [pickKeyword, setPickKeyword] = useState('');
  const [supplier, setSupplier] = useState('');
  const [remark, setRemark] = useState('');
  const [error, setError] = useState('');

  const toggleItem = (item: OrderPickItem) => {
    if (item.availableQty <= 0) return;
    setPicked((prev) => {
      const next = { ...prev };
      if (next[item.key] !== undefined) delete next[item.key];
      else next[item.key] = item.availableQty;
      return next;
    });
    setError('');
  };

  const visibleOrderItems = useMemo(() => {
    const keyword = pickKeyword.trim().toLowerCase();
    return DEMO_ORDER_ITEMS.filter((item) => {
      if (pickScope === 'available' && item.availableQty <= 0) return false;
      if (!keyword) return true;
      return [item.title, item.orderNo, item.productCode, item.skuSpec].some((value) =>
        value.toLowerCase().includes(keyword),
      );
    });
  }, [pickScope, pickKeyword]);

  const submit = () => {
    const chosen = DEMO_ORDER_ITEMS.filter((item) => picked[item.key] !== undefined);
    if (!chosen.length) {
      setError('请至少选择一个需要采购的订单商品');
      return;
    }
    if (chosen.some((item) => !Number.isInteger(Number(picked[item.key])) || Number(picked[item.key]) <= 0)) {
      setError('计划数量须为大于 0 的正整数');
      return;
    }
    const over = chosen.find((item) => Number(picked[item.key]) > item.availableQty);
    if (over) {
      setError(`计划数量不能超过订单未采购数量（${over.skuSpec} 未采购 ${over.availableQty} 件）`);
      return;
    }
    const supplierName = supplier.trim();
    const lineMap = new Map<string, DetailLine>();
    chosen.forEach((item) => {
      const key = `${item.productCode}||${item.skuSpec}`;
      const qty = Number(picked[item.key]);
      const existing = lineMap.get(key);
      if (existing) {
        existing.planQty += qty;
        const orderHit = existing.sourceOrders.find((so) => so.orderNo === item.orderNo);
        if (orderHit) orderHit.qty += qty;
        else existing.sourceOrders.push({ orderNo: item.orderNo, qty });
      } else {
        lineMap.set(key, {
          id: `line-${Date.now()}-${lineMap.size}`,
          productCode: item.productCode,
          skuSpec: item.skuSpec,
          title: item.title,
          image: item.image,
          sourceOrders: [{ orderNo: item.orderNo, qty }],
          planQty: qty,
          closedQty: 0,
          inboundQty: 0,
        });
      }
    });
    const now = formatNow();
    const nextId = orders.reduce((max, po) => Math.max(max, po.id), 0) + 1;
    const today = new Date();
    const sameDayCount = orders.filter((po) => po.no.startsWith(`PO${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`)).length;
    const lines = Array.from(lineMap.values());
    const sourceOrderNos = Array.from(new Set(lines.flatMap((line) => line.sourceOrders.map((so) => so.orderNo))));
    const po: PurchaseOrder = {
      id: nextId,
      no: formatPoNo(sameDayCount + 1, today),
      method,
      creator: '林采购',
      createdAt: now,
      remark,
      source: method === 'manual' ? 'manualPage' : 'order',
      supplierName: method === 'manual' && supplierName ? supplierName : undefined,
      lines,
      executions: [],
      logs: [
        {
          id: `log-${Date.now()}`,
          time: now,
          action: '创建采购单',
          content: `${PURCHASE_METHOD_LABELS[method]}，来源订单 ${sourceOrderNos.join('、')}，计划采购 ${lines.reduce((sum, line) => sum + line.planQty, 0)} 件${method === 'manual' && supplierName ? `，供应商 ${supplierName}` : ''}`,
        },
      ],
    };
    onCreate(po);
    notify('success', '采购单已创建');
  };

  const chosen = DEMO_ORDER_ITEMS.filter((item) => picked[item.key] !== undefined);
  const mergedCount = new Set(chosen.map((item) => `${item.productCode}||${item.skuSpec}`)).size;

  return (
    <Modal
      title={methodFixed === 'manual' ? '新建手工采购单' : '新建采购单'}
      width={860}
      top="6vh"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>确定建单</Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-field">
          <label className="pm-required">采购方式</label>
          <div className="pm-field__control">
            <div className="pm-method-cards">
              {(['online', 'invite', 'manual'] as PurchaseMethod[]).map((item) => {
                const disabled = !!methodFixed && methodFixed !== item;
                return (
                  <button
                    key={item}
                    type="button"
                    className={`pm-method-card${method === item ? ' is-active' : ''}`}
                    style={disabled ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                    disabled={disabled}
                    onClick={() => setMethod(item)}
                  >
                    <div className="pm-method-card__title">
                      <span className={`pm-tag pm-tag--${item}`}>{PURCHASE_METHOD_LABELS[item]}</span>
                    </div>
                    <div className="pm-method-card__desc">
                      {item === 'online' ? '去 1688 等平台下单并由接口同步进度' : item === 'invite' ? '发送给系统供应商，由供应商确认并发货' : '导出采购表格，线下对接后维护回填'}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="pm-field__hint">一张采购单只使用一种采购方式；线上采购可跨平台下单，邀约采购可发送给多个供应商。</div>
          </div>
        </div>

        <div className="pm-field">
          <label className="pm-required">选择订单商品</label>
          <div className="pm-field__control">
            <div className="pm-pick-toolbar">
              <Select
                value={pickScope}
                options={[
                  { label: '可采购的订单商品', value: 'available' },
                  { label: '全部订单商品', value: 'all' },
                ]}
                width={172}
                onChange={(v) => setPickScope(v as 'available' | 'all')}
              />
              <div className="pt-input-wrap pt-search-input" style={{ width: 240 }}>
                <input
                  className="pt-input"
                  placeholder="搜索商品标题/订单号/编码/SKU"
                  value={pickKeyword}
                  onChange={(event) => setPickKeyword(event.target.value)}
                />
                {pickKeyword ? (
                  <span
                    className="pt-input-clear"
                    role="button"
                    title="清空"
                    onClick={() => setPickKeyword('')}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                      <circle cx="6" cy="6" r="6" fill="#c0c4cc" />
                      <path d="M4 4l4 4M8 4l-4 4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </span>
                ) : null}
              </div>
            </div>
            <div className="pm-pick-list">
              {visibleOrderItems.map((item) => {
                const checked = picked[item.key] !== undefined;
                const unavailable = item.availableQty <= 0;
                return (
                  <div
                    className={`pm-pick-row${unavailable ? ' is-disabled' : ''}`}
                    key={item.key}
                    onClick={() => toggleItem(item)}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={unavailable}
                      onChange={() => undefined}
                      readOnly
                    />
                    <img src={item.image} alt="" referrerPolicy="no-referrer" />
                    <div className="pm-pick-row__main">
                      <div className="pm-pick-row__title">{item.title}</div>
                      <div className="pm-pick-row__meta">
                        平台订单 {item.orderNo} · 编码 {item.productCode} · SKU {item.skuSpec} ·{' '}
                        {unavailable ? '已无可采购数量' : `订单未采购 ${item.availableQty} 件`}
                      </div>
                    </div>
                    {checked ? (
                      <div className="pm-pick-row__qty" onClick={(event) => event.stopPropagation()}>
                        <input
                          className="pm-input"
                          value={picked[item.key]}
                          inputMode="numeric"
                          onChange={(event) => {
                            const raw = event.target.value.replace(/[^\d]/g, '');
                            setPicked((prev) => ({ ...prev, [item.key]: raw === '' ? 0 : Number(raw) }));
                            setError('');
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {visibleOrderItems.length === 0 ? (
                <div className="pm-pick-empty">未找到匹配的订单商品</div>
              ) : null}
            </div>
            <div className="pm-field__hint">
              已选订单商品会按「线上产品编码 + SKU 规格型号」合并为一条采购明细行；相同 SKU 的多个订单合并后共享计划数量与执行。
              {chosen.length ? ` 当前选中 ${chosen.length} 条订单商品，合并为 ${mergedCount} 条采购明细行。` : ''}
            </div>
            {error ? <div className="pm-field__error">{error}</div> : null}
          </div>
        </div>

        {method === 'manual' ? (
          <div className="pm-field">
            <label>供应商</label>
            <div className="pm-field__control">
              <input
                className="pm-input"
                placeholder="选填，可输入系统内或系统外供应商名称"
                value={supplier}
                onChange={(event) => { setSupplier(event.target.value); setError(''); }}
              />
              <div className="pm-supplier-chips">
                <span className="pm-supplier-chips__label">系统供应商</span>
                {SYS_SUPPLIERS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`pm-supplier-chip${supplier === item ? ' is-active' : ''}`}
                    onClick={() => {
                      setSupplier(supplier === item ? '' : item);
                      setError('');
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="pm-field__hint">选填；可直接点击系统供应商，也可输入系统外的线下供应商，建单后仍可在导出、回填时补充或修改。</div>
            </div>
          </div>
        ) : null}

        <div className="pm-field">
          <label>备注</label>
          <div className="pm-field__control">
            <textarea
              className="pm-textarea"
              rows={2}
              placeholder="选填，例如补货批次、特殊交期要求等"
              value={remark}
              onChange={(event) => setRemark(event.target.value)}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 导入手工采购单（外部仅成本） ---------- */
function ImportManualDialog({
  orders,
  onClose,
  onImported,
}: {
  orders: PurchaseOrder[];
  onClose: () => void;
  onImported: (next: PurchaseOrder[], added: number, skipped: number) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [existingAction, setExistingAction] = useState<'skip' | 'overwrite'>('skip');
  const [error, setError] = useState('');

  const previewRows = [
    {
      no: 'PO202612280003',
      channel: '1688',
      platformOrderNo: '3246901239901',
      product: PRODUCTS.turquoiseBag,
      qty: 6,
      goodsCost: 132,
      shippingFee: 10,
      supplier: '广州箱包工厂',
    },
    {
      no: 'PO202612280004',
      channel: '线下采购',
      platformOrderNo: '',
      product: PRODUCTS.rainBoots,
      qty: 2,
      goodsCost: 96,
      shippingFee: 0,
      supplier: '深圳皮具供应商',
    },
  ];

  const submit = () => {
    if (!file) {
      setError('请选择要导入的文件');
      return;
    }
    const existingMap = new Map(orders.map((po) => [po.no, po]));
    const next = orders.map((po) => ({ ...po }));
    let added = 0;
    let skipped = 0;
    const now = formatNow();
    previewRows.forEach((row) => {
      const exists = existingMap.get(row.no);
      if (exists && existingAction === 'skip') {
        skipped += 1;
        return;
      }
      if (exists && existingAction === 'overwrite') {
        const idx = next.findIndex((po) => po.no === row.no);
        const unitPrice = round2(row.goodsCost / row.qty);
        const updated: PurchaseOrder = {
          ...next[idx],
          supplierName: row.supplier,
          remark: '外部采购单导入，仅维护成本',
          lines: [
            {
              ...next[idx].lines[0],
              title: row.product.title,
              image: row.product.image,
              productCode: row.product.productCode,
              skuSpec: row.product.skuSpec,
              planQty: row.qty,
            },
          ],
          executions: [
            {
              ...next[idx].executions[0],
              channel: row.channel,
              platform: row.channel === '线下采购' ? undefined : row.channel,
              channelOrderNo: row.platformOrderNo,
              supplier: row.supplier,
              shippingFee: row.shippingFee,
              lines: [
                {
                  ...next[idx].executions[0].lines[0],
                  qty: row.qty,
                  unitPrice,
                },
              ],
            },
          ],
          logs: [
            { id: `log-${Date.now()}-${row.no}`, time: now, action: '覆盖手工采购单', content: `外部导入覆盖，采购总额 ${fmtMoney(row.goodsCost + row.shippingFee)}` },
            ...next[idx].logs,
          ],
        };
        next[idx] = updated;
        return;
      }
      if (exists) return;
      const unitPrice = round2(row.goodsCost / row.qty);
      const newId = next.reduce((max, po) => Math.max(max, po.id), 0) + 1;
      const line: DetailLine = {
        id: `line-import-${Date.now()}-${row.no}`,
        productCode: row.product.productCode,
        skuSpec: row.product.skuSpec,
        title: row.product.title,
        image: row.product.image,
        sourceOrders: [],
        planQty: row.qty,
        closedQty: 0,
        inboundQty: 0,
      };
      const po: PurchaseOrder = {
        id: newId,
        no: row.no,
        method: 'manual',
        creator: '林采购',
        createdAt: now,
        remark: '外部采购单导入，仅维护成本',
        source: 'externalImport',
        supplierName: row.supplier,
        costOnly: true,
        lines: [line],
        executions: [
          {
            id: `exec-import-${Date.now()}-${row.no}`,
            type: 'manual_external',
            channel: row.channel,
            platform: row.channel === '线下采购' ? undefined : row.channel,
            supplier: row.supplier,
            channelOrderNo: row.platformOrderNo,
            payStatus: 'paid',
            status: 'inbound',
            shippingFee: row.shippingFee,
            createdAt: now,
            lines: [{ id: `el-import-${Date.now()}-${row.no}`, detailLineId: line.id, qty: row.qty, unitPrice }],
          },
        ],
        logs: [
          {
            id: `log-${Date.now()}-${row.no}`,
            time: now,
            action: '导入手工采购单',
            content: `外部导入，仅成本，不参与采购跟踪与入库流转；采购总额 ${fmtMoney(row.goodsCost + row.shippingFee)}`,
          },
        ],
      };
      next.unshift(po);
      added += 1;
    });
    onImported(next, added, skipped);
  };

  return (
    <Modal
      title="导入手工采购单"
      width={720}
      top="8vh"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>开始导入</Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-warn-box">
          直接导入非系统采购单时，生成的采购单标记为「仅成本」：不关联平台订单、不参与采购单跟踪与入库流转，仅用于统一采购成本数据。
        </div>
        <div className="pm-field">
          <label className="pm-required">选择文件</label>
          <div className="pm-field__control">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <label className="pt-btn pt-btn--default" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                <Upload size={14} />
                <span>选择文件</span>
                <input
                  type="file"
                  accept=".xls,.xlsx,.csv"
                  style={{ display: 'none' }}
                  onChange={(event) => {
                    const picked = event.target.files && event.target.files[0];
                    if (picked) setFile(picked);
                    setError('');
                    event.target.value = '';
                  }}
                />
              </label>
              <span style={{ fontSize: 13, color: file ? '#303133' : '#909399' }}>{file ? file.name : '支持 .xls / .xlsx / .csv'}</span>
              <button
                type="button"
                className="pm-link-btn"
                onClick={() => downloadVirtualTemplate('手工采购单导入模板.xls')}
              >
                下载模板
              </button>
            </div>
            <div className="pm-field__hint">模板字段沿用 14 列手工采购单格式（采购单号、平台订单号、线上产品编码、SKU规格型号、采购产品规格、采购数量、采购总额、商品成本、采购运费、采购渠道、供应商名称、国内运单号、采购时间、备注）。</div>
            {error ? <div className="pm-field__error">{error}</div> : null}
          </div>
        </div>
        <div className="pm-field">
          <label>已存在的数据</label>
          <div className="pm-field__control">
            <div className="pm-radio-group">
              {(['skip', 'overwrite'] as const).map((item) => (
                <label
                  key={item}
                  className={`pm-radio${existingAction === item ? ' is-checked' : ''}`}
                  onClick={() => setExistingAction(item)}
                >
                  <span className="pm-radio__dot" />
                  <span>{item === 'skip' ? '跳过' : '覆盖'}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="pm-field">
          <label>导入预览</label>
          <div className="pm-field__control">
            <div className="pm-info-box">
              {file ? (
                <div>
                  已读取 2 条示例数据，将生成 2 张「仅成本」手工采购单：
                  <div style={{ marginTop: 4 }}>
                    {previewRows.map((row) => (
                      <div key={row.no}>
                        {row.no} · {row.channel} · {row.product.title} × {row.qty} · 采购总额 {fmtMoney(row.goodsCost + row.shippingFee)}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                '选择文件后在此预览待导入数据'
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
