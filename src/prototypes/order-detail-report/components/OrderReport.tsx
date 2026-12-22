import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Download, Headphones, RefreshCw, Search, Settings } from 'lucide-react';
import { TopBar } from './TopBar';
import { DateRangeBox, MultiSelectBox, SelectBox, StoreSelect, type DateRangeValue } from './Controls';
import { CheckBox, ColumnSettingDialog, ExportDialog, ImportCostDialog } from './Dialogs';
import { COLUMN_DEF_MAP, COLUMN_GROUPS, type ColumnConfig, type ColumnDef, cloneConfig, makeDefaultConfig } from './columns';
import {
  LABELS,
  PURCHASE_STATUS_LABELS,
  STORES,
  formatMoney,
  getDeliveryWarning,
  getIntlPairs,
  getOnNetStatusText,
  getOrderStatusLabel,
  getOrders,
  getPurchaseOrderSum,
  getPurchaseWarning,
  getTrackBreakDays,
  getTrackBreakText,
  type OrderRow,
} from '../data/orders';

type QueryState = {
  orderNo: string;
  stores: string[];
  payDate: DateRangeValue;
  purchaseStatus: string;
  deliverStatus: string;
  onNetStatus: string;
  trackMin: string;
  trackMax: string;
  labels: string[];
};

function emptyQuery(): QueryState {
  return {
    orderNo: '',
    stores: [],
    payDate: { start: '', end: '' },
    purchaseStatus: '',
    deliverStatus: '',
    onNetStatus: '',
    trackMin: '',
    trackMax: '',
    labels: [],
  };
}

function cloneQuery(q: QueryState): QueryState {
  return { ...q, stores: [...q.stores], labels: [...q.labels], payDate: { ...q.payDate } };
}

const STORE_NAMES = [...STORES].reverse().map((s) => s.name);

const PURCHASE_OPTIONS = [
  { label: '已采购', value: '2' },
  { label: '未采购', value: '0' },
];
const DELIVERY_OPTIONS = [
  { label: '剩余', value: 'remain' },
  { label: '超时', value: 'overdue' },
];
const ON_NET_OPTIONS = [
  { label: '已上网', value: '1' },
  { label: '未上网', value: '0' },
];
const LABEL_OPTIONS = LABELS.map((l) => ({ label: l.name, value: String(l.id), color: l.color }));
const PAGE_SIZE_OPTIONS = [10, 20, 30, 50, 100, 200, 500].map((n) => ({ label: `${n}条/页`, value: String(n) }));
const TRACK_TEMPLATE_URL = 'https://ltdz-file.oss-cn-shenzhen.aliyuncs.com/templates/international_logistics_import.xlsx';

function filterOrders(orders: OrderRow[], q: QueryState): OrderRow[] {
  const tokens = q.orderNo
    .split(/[\n,，\s]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const minRaw = q.trackMin.trim();
  const maxRaw = q.trackMax.trim();
  const minDays = minRaw === '' ? null : Number(minRaw);
  const maxDays = maxRaw === '' ? null : Number(maxRaw);

  return orders.filter((row) => {
    if (tokens.length && !tokens.some((t) => row.orderNo.includes(t))) return false;
    if (q.stores.length && !q.stores.includes(row.storeName)) return false;
    if (q.payDate.start || q.payDate.end) {
      if (!row.payDate) return false;
      const d = row.payDate.slice(0, 10);
      if (q.payDate.start && d < q.payDate.start) return false;
      if (q.payDate.end && d > q.payDate.end) return false;
    }
    if (q.purchaseStatus === '2' && row.purchaseItems.length === 0) return false;
    if (q.purchaseStatus === '0' && (row.purchaseItems.length > 0 || !row.payDate)) return false;
    if (q.deliverStatus) {
      const w = getDeliveryWarning(row);
      if (!w) return false;
      if (q.deliverStatus === 'remain' && !w.remain) return false;
      if (q.deliverStatus === 'overdue' && w.remain) return false;
    }
    if (q.onNetStatus) {
      const t = row.intl[0];
      if (!t || !row.payDate) return false;
      if (q.onNetStatus === '1' && t.onNet !== 1) return false;
      if (q.onNetStatus === '0' && t.onNet === 1) return false;
    }
    if (minDays !== null || maxDays !== null) {
      const days = getTrackBreakDays(row);
      if (days === null) return false;
      if (minDays !== null && !Number.isNaN(minDays) && days < minDays) return false;
      if (maxDays !== null && !Number.isNaN(maxDays) && days > maxDays) return false;
    }
    if (q.labels.length && !row.labels.some((id) => q.labels.includes(String(id)))) return false;
    return true;
  });
}

function sortValue(row: OrderRow, field: string): number {
  if (field === 'goods_cost') return getPurchaseOrderSum(row) ?? 0;
  if (field === 'order_amount') return row.orderAmount;
  if (field === 'actual_price') return row.actualPrice;
  if (field === 'commission_amount') return row.commission;
  if (field === 'gateway_fee') return row.gatewayFee;
  if (field === 'logistic_cost') return row.logisticCost;
  return 0;
}

function buildPager(current: number, totalPages: number): (number | '...')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, 6, '...', totalPages];
  if (current >= totalPages - 3) {
    return [1, '...', totalPages - 5, totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, '...', current - 2, current - 1, current, current + 1, current + 2, '...', totalPages];
}

function FormItem({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`odr-form-item${className ? ` ${className}` : ''}`}>
      <label className="odr-form-label">{label}</label>
      {children}
    </div>
  );
}

export function OrderReportPage() {
  const allOrders = useMemo(() => getOrders(), []);
  const [draft, setDraft] = useState<QueryState>(() => emptyQuery());
  const [query, setQuery] = useState<QueryState>(() => emptyQuery());
  const [sortField, setSortField] = useState('');
  const [sortOrder, setSortOrder] = useState<'' | 'asc' | 'desc'>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [config, setConfig] = useState<ColumnConfig>(() => makeDefaultConfig());
  const [columnOpen, setColumnOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [expandedPurchase, setExpandedPurchase] = useState<Set<number>>(() => new Set());
  const [expandedIntl, setExpandedIntl] = useState<Set<number>>(() => new Set());
  const [jumpValue, setJumpValue] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const toastTimer = useRef<number | null>(null);
  const [tooltip, setTooltip] = useState<{ text: string; left: number; top: number; arrow: number } | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMessage(''), 2200);
  };

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const filtered = useMemo(() => filterOrders(allOrders, query), [allOrders, query]);

  const sorted = useMemo(() => {
    if (!sortField || !sortOrder) return filtered;
    const arr = [...filtered];
    arr.sort((a, b) => {
      const va = sortValue(a, sortField);
      const vb = sortValue(b, sortField);
      if (va === vb) return 0;
      return sortOrder === 'asc' ? va - vb : vb - va;
    });
    return arr;
  }, [filtered, sortField, sortOrder]);

  const totals = useMemo(() => {
    let qty = 0;
    let amount = 0;
    for (const row of filtered) {
      qty += row.qty;
      amount += row.orderAmount;
    }
    return { count: filtered.length, qty, amount: Math.round(amount * 100) / 100 };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(totals.count / pageSize));
  const safePage = Math.min(page, totalPages);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pageRows = useMemo(() => sorted.slice((safePage - 1) * pageSize, safePage * pageSize), [sorted, safePage, pageSize]);

  const applySearch = () => {
    setQuery(cloneQuery(draft));
    setPage(1);
    setSelected(new Set());
  };

  const resetAll = () => {
    const empty = emptyQuery();
    setDraft(empty);
    setQuery(cloneQuery(empty));
    setSortField('');
    setSortOrder('');
    setPage(1);
    setSelected(new Set());
  };

  const handleSort = (col: ColumnDef) => {
    if (!col.sortable) return;
    const field = col.field || col.key;
    if (sortField !== field) {
      setSortField(field);
      setSortOrder('asc');
    } else if (sortOrder === 'asc') {
      setSortOrder('desc');
    } else {
      setSortField('');
      setSortOrder('');
    }
    setPage(1);
    setSelected(new Set());
  };

  const allPageSelected = pageRows.length > 0 && pageRows.every((r) => selected.has(r.id));
  const somePageSelected = pageRows.some((r) => selected.has(r.id));

  const togglePageSelection = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allPageSelected) pageRows.forEach((r) => next.delete(r.id));
      else pageRows.forEach((r) => next.add(r.id));
      return next;
    });
  };

  const toggleRow = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const copyText = (text: string) => {
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) {
        // ignore
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('复制成功')).catch(() => {
        fallback();
        showToast('复制成功');
      });
    } else {
      fallback();
      showToast('复制成功');
    }
  };

  const toggleExpanded = (type: 'purchase' | 'intl', id: number) => {
    const setter = type === 'purchase' ? setExpandedPurchase : setExpandedIntl;
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const downloadTemplate = () => {
    const a = document.createElement('a');
    a.href = TRACK_TEMPLATE_URL;
    a.download = 'shipping_import.xlsx';
    a.target = '_blank';
    a.rel = 'noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast('开始下载物流成本模板');
  };

  const tableGroups = useMemo(
    () =>
      config
        .map((cg) => {
          const meta = COLUMN_GROUPS.find((g) => g.key === cg.groupKey);
          if (!meta) return null;
          const cols = cg.items
            .map((item) => ({ ...COLUMN_DEF_MAP[item.key], visible: item.visible || !!COLUMN_DEF_MAP[item.key]?.locked }))
            .filter((c) => c && c.key && c.visible) as ColumnDef[];
          return { key: cg.groupKey, title: meta.title, cols };
        })
        .filter(Boolean) as { key: string; title: string; cols: ColumnDef[] }[],
    [config],
  );

  const tableWidth = useMemo(() => {
    return tableGroups.reduce((sum, group) => {
      const extra = group.key === 'base' ? 45 + 90 : 0;
      return sum + extra + group.cols.reduce((s, c) => s + c.width, 0);
    }, 0);
  }, [tableGroups]);

  const totalColumns = useMemo(() => tableGroups.reduce((sum, g) => sum + g.cols.length + (g.key === 'base' ? 2 : 0), 0), [tableGroups]);

  const renderCell = (row: OrderRow, key: string): React.ReactNode => {
    switch (key) {
      case 'order_no':
        return (
          <a
            className="odr-order-link"
            href={`https://seller.dhgate.com/sellerordmng/sellerOrderDetail/new/orderDetail.do?orderId=${row.orderId}`}
            target="_blank"
            rel="noreferrer"
          >
            {row.orderNo}
          </a>
        );
      case 'store_name':
        return (
          <span className="odr-copy-text" onClick={() => copyText(row.storeName)} title="点击复制">
            {row.storeName}
          </span>
        );
      case 'order_status':
        return getOrderStatusLabel(row.platStatus);
      case 'is_makeup_order':
        return row.labels.length ? (
          <span className="odr-label-tags">
            {row.labels.map((labelId) => {
              const label = LABELS.find((l) => l.id === labelId);
              if (!label) return null;
              return (
                <span className="odr-label-tag" key={labelId} style={{ borderColor: label.color, color: label.color }}>
                  {label.name}
                </span>
              );
            })}
          </span>
        ) : null;
      case 'goods_count':
        return row.qty;
      case 'order_amount':
        return formatMoney(row.orderAmount);
      case 'actual_price':
        return formatMoney(row.actualPrice);
      case 'commission_amount':
        return formatMoney(row.commission);
      case 'gateway_fee':
        return formatMoney(row.gatewayFee);
      case 'goods_cost':
        return formatMoney(getPurchaseOrderSum(row));
      case 'logistic_cost':
        return formatMoney(row.logisticCost);
      case 'order_date':
        return row.orderDate || '-';
      case 'pay_date':
        return row.payDate || '-';
      case 'audit_date':
        return row.auditDate || '-';
      case 'purchase_order_date':
        return row.purchaseDate || '-';
      case 'apply_track_no_date':
        return row.applyTrackNoDate || '-';
      case 'delivery_date':
        return row.deliveryDate || '-';
      case 'outbound_date':
        return row.outboundDate || '-';
      case 'on_net_time':
        return row.intl[0]?.onNetTime || '-';
      case 'delivery_deadline':
        return row.deliveryDeadline || '-';
      case 'purchase_status': {
        const info = getPurchaseWarning(row);
        return <span className={info.cls}>{info.text}</span>;
      }
      case 'delivery_status': {
        const info = getDeliveryWarning(row);
        if (!info) return '-';
        return <span style={{ color: info.remain ? '#409eff' : 'red' }}>{info.text}</span>;
      }
      case 'on_net_status':
        return getOnNetStatusText(row);
      case 'no_new_track_days':
        return getTrackBreakText(row);
      case 'purchase_order_info': {
        if (!row.purchaseItems.length) return '-';
        const expanded = expandedPurchase.has(row.id);
        const visible = row.purchaseItems.length <= 1 || expanded ? row.purchaseItems : row.purchaseItems.slice(0, 1);
        return (
          <div className="odr-logi-cell">
            {visible.map((item, idx) => (
              <div className="odr-logi-line" key={`${item.orderNo}-${idx}`}>
                <span className="odr-copy-text" onClick={() => copyText(item.orderNo)}>
                  {item.orderNo} /
                </span>
                <span
                  className="odr-purchase-link"
                  onClick={() => showToast(item.shippingNo ? `查看采购物流：${item.shippingNo}` : '该采购单暂无运单号')}
                >
                  {item.shippingNo || '暂无'}
                </span>
                <span> / {PURCHASE_STATUS_LABELS[item.status] || '-'}</span>
              </div>
            ))}
            {row.purchaseItems.length > 1 ? (
              <button type="button" className="odr-expand-btn" onClick={() => toggleExpanded('purchase', row.id)}>
                {expanded ? '收起' : `展开全部 ${row.purchaseItems.length} 条`}
              </button>
            ) : null}
          </div>
        );
      }
      case 'delivery_no': {
        const pairs = getIntlPairs(row);
        if (!pairs.length) return '-';
        const expanded = expandedIntl.has(row.id);
        const visible = pairs.length <= 1 || expanded ? pairs : pairs.slice(0, 1);
        return (
          <div className="odr-logi-cell">
            {visible.map((pair, idx) => (
              <div className="odr-logi-line" key={`${pair.no}-${idx}`}>
                <span className="odr-purchase-link" onClick={() => showToast(`查看物流轨迹：${pair.no}`)}>
                  {pair.no}
                </span>
                <span> / {pair.stateLabel}</span>
              </div>
            ))}
            {pairs.length > 1 ? (
              <button type="button" className="odr-expand-btn" onClick={() => toggleExpanded('intl', row.id)}>
                {expanded ? '收起' : `展开全部 ${pairs.length} 条`}
              </button>
            ) : null}
          </div>
        );
      }
      default:
        return null;
    }
  };

  const pagerItems = buildPager(safePage, totalPages);

  const goPage = (target: number) => {
    const next = Math.min(totalPages, Math.max(1, target));
    setPage(next);
  };

  const submitJump = () => {
    const n = parseInt(jumpValue, 10);
    if (!Number.isNaN(n) && n >= 1) goPage(n);
    setJumpValue('');
  };

  return (
    <div className="odr-page">
      <TopBar />
      <div className="odr-breadcrumb">
        <span>报表</span>
        <i>/</i>
        <span>订单</span>
        <i>/</i>
        <span className="is-current">订单明细报表</span>
      </div>
      <main className="odr-main">
        <section className="odr-card">
          <form
            className="odr-filter-form"
            onSubmit={(event) => {
              event.preventDefault();
              applySearch();
            }}
          >
            <div className="odr-filter-row">
              <FormItem label="订单号">
                <textarea
                  className="odr-textarea"
                  placeholder="请输入订单号多个可换行"
                  value={draft.orderNo}
                  onChange={(event) => setDraft((prev) => ({ ...prev, orderNo: event.target.value }))}
                />
              </FormItem>
              <FormItem label="店铺名称">
                <StoreSelect
                  width={200}
                  stores={STORE_NAMES}
                  placeholder="请选择店铺"
                  value={draft.stores}
                  onChange={(stores) => setDraft((prev) => ({ ...prev, stores }))}
                />
              </FormItem>
              <FormItem label="付款时间">
                <DateRangeBox
                  width={350}
                  value={draft.payDate}
                  onChange={(payDate) => setDraft((prev) => ({ ...prev, payDate }))}
                />
              </FormItem>
              <FormItem label="采购状态">
                <SelectBox
                  width={150}
                  placeholder="请选择采购状态"
                  value={draft.purchaseStatus}
                  options={PURCHASE_OPTIONS}
                  onChange={(purchaseStatus) => setDraft((prev) => ({ ...prev, purchaseStatus }))}
                />
              </FormItem>
              <FormItem label="发货状态">
                <SelectBox
                  width={150}
                  placeholder="请选择发货状态"
                  value={draft.deliverStatus}
                  options={DELIVERY_OPTIONS}
                  onChange={(deliverStatus) => setDraft((prev) => ({ ...prev, deliverStatus }))}
                />
              </FormItem>
              <FormItem label="上网状态">
                <SelectBox
                  width={150}
                  placeholder="请选择上网状态"
                  value={draft.onNetStatus}
                  options={ON_NET_OPTIONS}
                  onChange={(onNetStatus) => setDraft((prev) => ({ ...prev, onNetStatus }))}
                />
              </FormItem>
              <FormItem label="轨迹断更天数">
                <div className="odr-range-inputs">
                  <input
                    className="odr-input odr-range-input"
                    placeholder="最小天数"
                    value={draft.trackMin}
                    onChange={(event) => setDraft((prev) => ({ ...prev, trackMin: event.target.value.replace(/[^\d]/g, '') }))}
                  />
                  <span className="odr-range-sep">~</span>
                  <input
                    className="odr-input odr-range-input"
                    placeholder="最大天数"
                    value={draft.trackMax}
                    onChange={(event) => setDraft((prev) => ({ ...prev, trackMax: event.target.value.replace(/[^\d]/g, '') }))}
                  />
                </div>
              </FormItem>
              <FormItem label="订单标记">
                <MultiSelectBox
                  width={150}
                  placeholder="请选择订单标记"
                  value={draft.labels}
                  options={LABEL_OPTIONS}
                  onChange={(labels) => setDraft((prev) => ({ ...prev, labels }))}
                />
              </FormItem>
              <div className="odr-filter-actions">
                <button type="submit" className="odr-action-btn">
                  <Search size={13} strokeWidth={2.2} />
                  <span>搜索</span>
                </button>
                <button type="button" className="odr-action-btn is-outline" onClick={resetAll}>
                  <RefreshCw size={13} strokeWidth={2.2} />
                  <span>重置</span>
                </button>
                <button type="button" className="odr-action-btn" onClick={() => setColumnOpen(true)}>
                  <Settings size={13} strokeWidth={2} />
                  <span>列表设置</span>
                </button>
                <button type="button" className="odr-action-btn" onClick={() => setExportOpen(true)}>
                  <Download size={13} strokeWidth={2.2} />
                  <span>导出</span>
                </button>
                <button type="button" className="odr-action-btn" onClick={() => setImportOpen(true)}>
                  导入物流成本
                </button>
                <button type="button" className="odr-action-btn" onClick={downloadTemplate}>
                  下载物流成本模板
                </button>
              </div>
            </div>
          </form>

          <div className="odr-table-shell">
            <div className="odr-table-scroll">
              <table className="odr-table" style={{ width: tableWidth }}>
                <colgroup>
                  {tableGroups.flatMap((group) => {
                    const cols: React.ReactNode[] = [];
                    if (group.key === 'base') {
                      cols.push(<col key="sel-col" style={{ width: 45 }} />);
                      cols.push(<col key="system-col" style={{ width: 90 }} />);
                    }
                    group.cols.forEach((col) => cols.push(<col key={col.key} style={{ width: col.width }} />));
                    return cols;
                  })}
                </colgroup>
                <thead>
                  <tr className="odr-group-row">
                    {tableGroups.map((group) => (
                      <th key={group.key} colSpan={group.cols.length + (group.key === 'base' ? 2 : 0)}>
                        {group.title}
                      </th>
                    ))}
                  </tr>
                  <tr className="odr-leaf-row">
                    {tableGroups.flatMap((group) => {
                      const cells: React.ReactNode[] = [];
                      if (group.key === 'base') {
                        cells.push(
                          <th key="sel-th" className="odr-th-check">
                            <CheckBox checked={allPageSelected} indeterminate={somePageSelected && !allPageSelected} onChange={togglePageSelection} />
                          </th>,
                        );
                        cells.push(<th key="system-th">系统ID</th>);
                      }
                      group.cols.forEach((col) => {
                        const activeSort = sortField === (col.field || col.key) ? sortOrder : '';
                        cells.push(
                          <th
                            key={col.key}
                            className={`${col.sortable ? 'is-sortable' : ''}${col.unit ? ' has-unit' : ''}`}
                            onClick={() => handleSort(col)}
                          >
                            <div className="odr-th-inner">
                              <span>{col.label}</span>
                              {col.tooltip ? (
                                <span
                                  className="odr-help"
                                  onMouseEnter={(event) => {
                                    const rect = event.currentTarget.getBoundingClientRect();
                                    const center = rect.left + rect.width / 2;
                                    const left = Math.min(Math.max(center, 160), window.innerWidth - 160);
                                    setTooltip({ text: col.tooltip || '', left, top: rect.top - 8, arrow: center - left });
                                  }}
                                  onMouseLeave={() => setTooltip(null)}
                                >
                                  ?
                                </span>
                              ) : null}
                              {col.sortable ? (
                                <span className="odr-sort-caret">
                                  <i className={`asc${activeSort === 'asc' ? ' is-active' : ''}`} />
                                  <i className={`desc${activeSort === 'desc' ? ' is-active' : ''}`} />
                                </span>
                              ) : null}
                            </div>
                            {col.unit ? <div className="odr-th-unit">{col.unit}</div> : null}
                          </th>,
                        );
                      });
                      return cells;
                    })}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((row) => (
                    <tr key={row.id} className={selected.has(row.id) ? 'is-selected' : ''}>
                      {tableGroups.flatMap((group) => {
                        const cells: React.ReactNode[] = [];
                        if (group.key === 'base') {
                          cells.push(
                            <td key="sel-td" className="odr-td-check">
                              <CheckBox checked={selected.has(row.id)} onChange={() => toggleRow(row.id)} />
                            </td>,
                          );
                          cells.push(<td key="system-td">{row.id}</td>);
                        }
                        group.cols.forEach((col) => {
                          const leftAligned = col.key === 'purchase_order_info' || col.key === 'delivery_no';
                          cells.push(
                            <td key={col.key} className={leftAligned ? 'odr-td-left' : undefined}>
                              {renderCell(row, col.key)}
                            </td>,
                          );
                        });
                        return cells;
                      })}
                    </tr>
                  ))}
                  {pageRows.length === 0 ? (
                    <tr>
                      <td className="odr-empty-cell" colSpan={totalColumns}>
                        暂无数据
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>

          <div className="odr-footer">
            <div className="odr-summary">
              <span>
                订单总销量：<em>{totals.qty}</em>
              </span>
              <span>
                订单总金额：<em>$ {totals.amount.toFixed(2)}</em>
              </span>
              <span>
                订单量：<em>{totals.count}</em>
              </span>
            </div>
            <div className="odr-pagination">
              <span className="odr-page-total">共 {totals.count} 条</span>
              <SelectBox
                className="odr-page-size"
                width={110}
                dropUp
                value={String(pageSize)}
                options={PAGE_SIZE_OPTIONS}
                placeholder="10条/页"
                onChange={(value) => {
                  setPageSize(Number(value));
                  setPage(1);
                }}
              />
              <button
                type="button"
                className="odr-page-btn odr-page-arrow"
                disabled={safePage <= 1}
                onClick={() => goPage(safePage - 1)}
                aria-label="上一页"
              >
                ‹
              </button>
              {pagerItems.map((item, idx) =>
                item === '...' ? (
                  <button
                    type="button"
                    className="odr-page-btn odr-page-ellipsis"
                    key={`ellipsis-${idx}`}
                    onClick={() => goPage(idx < 2 ? safePage - 5 : safePage + 5)}
                  >
                    ···
                  </button>
                ) : (
                  <button
                    type="button"
                    key={item}
                    className={`odr-page-btn${item === safePage ? ' is-active' : ''}`}
                    onClick={() => goPage(item)}
                  >
                    {item}
                  </button>
                ),
              )}
              <button
                type="button"
                className="odr-page-btn odr-page-arrow"
                disabled={safePage >= totalPages}
                onClick={() => goPage(safePage + 1)}
                aria-label="下一页"
              >
                ›
              </button>
              <span className="odr-page-jump">
                前往
                <input
                  className="odr-jump-input"
                  value={jumpValue}
                  onChange={(event) => setJumpValue(event.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      submitJump();
                    }
                  }}
                  onBlur={submitJump}
                />
                页
              </span>
            </div>
          </div>
        </section>
      </main>

      <div className="odr-float-contact">
        <button type="button" className="odr-float-item is-active" title="帮助中心" onClick={() => showToast('帮助中心（演示）')}>
          <BookOpen size={20} />
        </button>
        <button type="button" className="odr-float-item" title="联系我们" onClick={() => showToast('联系我们（演示）')}>
          <Headphones size={20} />
        </button>
      </div>

      <ColumnSettingDialog
        open={columnOpen}
        config={config}
        onClose={() => setColumnOpen(false)}
        onConfirm={(next) => {
          setConfig(cloneConfig(next));
          showToast('列表设置已更新');
        }}
      />
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} toast={showToast} />
      <ImportCostDialog open={importOpen} onClose={() => setImportOpen(false)} toast={showToast} />

      {tooltip ? (
        <div className="odr-tooltip" style={{ left: tooltip.left, top: tooltip.top, ['--arrow-offset' as string]: tooltip.arrow + 'px' } as React.CSSProperties}>
          {tooltip.text}
        </div>
      ) : null}

      {toastMessage ? (
        <div className="odr-toast">
          <span className="odr-toast-icon">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
              <path d="M5 8.2L7 10.2L11 5.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span>{toastMessage}</span>
        </div>
      ) : null}
    </div>
  );
}
