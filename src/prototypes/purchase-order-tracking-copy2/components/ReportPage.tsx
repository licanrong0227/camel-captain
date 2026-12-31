import React, { useEffect, useMemo, useState } from 'react';
import '../report.css';
import { TopBar } from './TopBar';
import { Select, type SelectOption } from './Select';
import { DateRange } from './DateRange';
import { BatchSearchDialog } from './Dialogs';
import { QuestionTip, FREIGHT_ADJUST_COLUMN_TIP, GOODS_REFUND_COLUMN_TIP, SHIPPING_FEE_COLUMN_TIP, RETURN_SHIPPING_COLUMN_TIP } from './ExclaimTip';
import { getPeriodInfo } from '../data/freightManagement';
import { REPORT_ROWS, REPORT_METHOD_OPTIONS, type ReportRow } from '../data/reportRows';
import { PURCHASE_METHOD_LABELS, type PurchaseMethod } from '../data/purchaseManagement';

type ViewKey = 'detail' | 'purchase' | 'order' | 'sku';
type SortOrder = 'asc' | 'desc';

interface SortState {
  key: string;
  order: SortOrder;
}

interface PurchaseGroup {
  key: string;
  purchaseNo: string;
  method: PurchaseMethod;
  supplierName: string;
  purchaseTime: string;
  orderCount: number;
  skuCount: number;
  qty: number;
  amount: number;
  refund: number;
  returnShipping: number;
  fee: number;
  adjust: number;
  total: number;
  rows: ReportRow[];
}

interface OrderGroup {
  key: string;
  platformOrderNo: string;
  unlinked: boolean;
  methods: PurchaseMethod[];
  purchaseCount: number;
  skuCount: number;
  qty: number;
  amount: number;
  refund: number;
  returnShipping: number;
  fee: number;
  adjust: number;
  total: number;
  purchaseTime: string;
  rows: ReportRow[];
}

interface SkuGroup {
  key: string;
  productCode: string;
  skuSpec: string;
  methods: PurchaseMethod[];
  orderCount: number;
  purchaseCount: number;
  qty: number;
  amount: number;
  refund: number;
  returnShipping: number;
  fee: number;
  adjust: number;
  total: number;
  purchaseTime: string;
  rows: ReportRow[];
}

const VIEW_TABS: { key: ViewKey; label: string }[] = [
  { key: 'detail', label: '采购明细视图' },
  { key: 'purchase', label: '采购单视图' },
  { key: 'order', label: '订单视图' },
  { key: 'sku', label: 'SKU视图' },
];

const REPORT_SEARCH_OPTIONS: SelectOption[] = [
  { label: '采购单号', value: 'purchaseNo' },
  { label: '平台单号', value: 'platformOrderNo' },
  { label: '线上产品编码', value: 'productCode' },
  { label: 'SKU规格型号', value: 'skuSpec' },
  { label: '供应商名称', value: 'supplierName' },
];

function parseSearchTerms(value: string): string[] {
  return String(value || '')
    .split(/[\r\n,]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { label: '10条/页', value: 10 },
  { label: '20条/页', value: 20 },
  { label: '50条/页', value: 50 },
];

const METHOD_ORDER: PurchaseMethod[] = ['online', 'invite', 'manual'];
const round2 = (value: number) => Math.round(value * 100) / 100;

function formatAmount(value: number): string {
  return value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function amountText(value: number, zeroAsDash = true): string {
  if (!value) return zeroAsDash ? '-' : '0.00';
  return formatAmount(value);
}

function deductionText(value: number): string {
  if (!value) return '-';
  return `-${formatAmount(Math.abs(value))}`;
}

function countText(value: number): string {
  return (value || 0).toLocaleString('zh-CN');
}

function sortMethods(list: PurchaseMethod[]): PurchaseMethod[] {
  return METHOD_ORDER.filter((item) => list.includes(item));
}

function compareValues(a: string | number, b: string | number, order: SortOrder): number {
  const aEmpty = a === '' || a === null || a === undefined;
  const bEmpty = b === '' || b === null || b === undefined;
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  if (typeof a === 'number' && typeof b === 'number') return order === 'asc' ? a - b : b - a;
  const cmp = String(a).localeCompare(String(b), 'zh-CN');
  return order === 'asc' ? cmp : -cmp;
}

function maxTime(rows: ReportRow[]): string {
  return rows.reduce((latest, row) => (row.purchaseTime > latest ? row.purchaseTime : latest), '');
}

function buildPurchaseGroups(rows: ReportRow[]): PurchaseGroup[] {
  const map = new Map<string, ReportRow[]>();
  rows.forEach((row) => {
    const key = row.purchaseNo || '-';
    const list = map.get(key) || [];
    list.push(row);
    map.set(key, list);
  });
  return Array.from(map.entries()).map(([purchaseNo, list]) => {
    const first = list[0];
    const orderNos = new Set(list.map((row) => row.platformOrderNo).filter(Boolean));
    const skuKeys = new Set(list.map((row) => `${row.productCode}||${row.skuSpec}`));
    const qty = list.reduce((acc, row) => acc + row.purchaseQty, 0);
    const amount = round2(list.reduce((acc, row) => acc + row.purchaseAmount, 0));
    const refund = round2(list.reduce((acc, row) => acc + row.goodsRefund, 0));
    const returnShipping = round2(list.reduce((acc, row) => acc + row.returnShippingFee, 0));
    const fee = round2(list.reduce((acc, row) => acc + row.shippingFee, 0));
    const adjust = round2(list.reduce((acc, row) => acc + row.freightAdjust, 0));
    return {
      key: `purchase:${purchaseNo}`,
      purchaseNo,
      method: first.method,
      supplierName: first.supplierName,
      purchaseTime: maxTime(list),
      orderCount: orderNos.size,
      skuCount: skuKeys.size,
      qty,
      amount,
      refund,
      returnShipping,
      fee,
      adjust,
      total: round2(amount - refund + returnShipping + fee + adjust),
      rows: [...list].sort((a, b) => {
        const cmpPlatform = String(a.platformOrderNo).localeCompare(String(b.platformOrderNo), 'zh-CN');
        if (cmpPlatform !== 0) return cmpPlatform;
        return String(a.productCode).localeCompare(String(b.productCode), 'zh-CN');
      }),
    };
  });
}

function buildOrderMethodMap(): Map<string, PurchaseMethod[]> {
  const map = new Map<string, PurchaseMethod[]>();
  REPORT_ROWS.forEach((row) => {
    const key = row.platformOrderNo || '__unlinked__';
    const list = map.get(key) || [];
    list.push(row.method);
    map.set(key, list);
  });
  map.forEach((list, key) => map.set(key, sortMethods(Array.from(new Set(list)))));
  return map;
}

function buildOrderGroups(rows: ReportRow[]): { groups: OrderGroup[]; unlinked: OrderGroup | null } {
  const map = new Map<string, ReportRow[]>();
  const unlinkedRows: ReportRow[] = [];
  rows.forEach((row) => {
    if (!row.platformOrderNo) {
      unlinkedRows.push(row);
      return;
    }
    const list = map.get(row.platformOrderNo) || [];
    list.push(row);
    map.set(row.platformOrderNo, list);
  });

  const makeGroup = (platformOrderNo: string, list: ReportRow[], unlinked: boolean): OrderGroup => {
    const methods = sortMethods(Array.from(new Set(list.map((row) => row.method))));
    const purchaseNos = new Set(list.map((row) => row.purchaseNo).filter(Boolean));
    const skuKeys = new Set(list.map((row) => `${row.productCode}||${row.skuSpec}`));
    const qty = list.reduce((acc, row) => acc + row.purchaseQty, 0);
    const amount = round2(list.reduce((acc, row) => acc + row.purchaseAmount, 0));
    const refund = round2(list.reduce((acc, row) => acc + row.goodsRefund, 0));
    const returnShipping = round2(list.reduce((acc, row) => acc + row.returnShippingFee, 0));
    const fee = round2(list.reduce((acc, row) => acc + row.shippingFee, 0));
    const adjust = round2(list.reduce((acc, row) => acc + row.freightAdjust, 0));
    return {
      key: unlinked ? 'order:__unlinked__' : `order:${platformOrderNo}`,
      platformOrderNo,
      unlinked,
      methods,
      purchaseCount: purchaseNos.size,
      skuCount: skuKeys.size,
      qty,
      amount,
      refund,
      returnShipping,
      fee,
      adjust,
      total: round2(amount - refund + returnShipping + fee + adjust),
      purchaseTime: maxTime(list),
      rows: [...list].sort((a, b) => {
        const cmpPurchase = String(a.purchaseNo).localeCompare(String(b.purchaseNo), 'zh-CN');
        if (cmpPurchase !== 0) return cmpPurchase;
        return String(a.productCode).localeCompare(String(b.productCode), 'zh-CN');
      }),
    };
  };

  const groups = Array.from(map.entries()).map(([platformOrderNo, list]) => makeGroup(platformOrderNo, list, false));
  const unlinked = unlinkedRows.length ? makeGroup('', unlinkedRows, true) : null;
  return { groups, unlinked };
}

function buildSkuGroups(rows: ReportRow[]): SkuGroup[] {
  const map = new Map<string, ReportRow[]>();
  rows.forEach((row) => {
    const key = `${row.productCode}||${row.skuSpec}`;
    const list = map.get(key) || [];
    list.push(row);
    map.set(key, list);
  });
  return Array.from(map.entries()).map(([key, list]) => {
    const first = list[0];
    const methods = sortMethods(Array.from(new Set(list.map((row) => row.method))));
    const orderNos = new Set(list.map((row) => row.platformOrderNo).filter(Boolean));
    const purchaseNos = new Set(list.map((row) => row.purchaseNo).filter(Boolean));
    const qty = list.reduce((acc, row) => acc + row.purchaseQty, 0);
    const amount = round2(list.reduce((acc, row) => acc + row.purchaseAmount, 0));
    const refund = round2(list.reduce((acc, row) => acc + row.goodsRefund, 0));
    const returnShipping = round2(list.reduce((acc, row) => acc + row.returnShippingFee, 0));
    const fee = round2(list.reduce((acc, row) => acc + row.shippingFee, 0));
    const adjust = round2(list.reduce((acc, row) => acc + row.freightAdjust, 0));
    return {
      key: `sku:${key}`,
      productCode: first.productCode,
      skuSpec: first.skuSpec,
      methods,
      orderCount: orderNos.size,
      purchaseCount: purchaseNos.size,
      qty,
      amount,
      refund,
      returnShipping,
      fee,
      adjust,
      total: round2(amount - refund + returnShipping + fee + adjust),
      purchaseTime: maxTime(list),
      rows: [...list].sort((a, b) => {
        const cmpTime = String(b.purchaseTime).localeCompare(String(a.purchaseTime), 'zh-CN');
        if (cmpTime !== 0) return cmpTime;
        return String(a.purchaseNo).localeCompare(String(b.purchaseNo), 'zh-CN');
      }),
    };
  });
}

export default function ReportPage({ onNavigate }: { onNavigate: (title: string) => void }) {
  const [keyword, setKeyword] = useState('');
  const [searchType, setSearchType] = useState('purchaseNo');
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchKey, setBatchKey] = useState(0);
  const [method, setMethod] = useState('');
  const [dateRange, setDateRange] = useState<string[]>([]);
  const [view, setView] = useState<ViewKey>('detail');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpText, setJumpText] = useState('');
  const [sortState, setSortState] = useState<SortState>({ key: 'purchaseTime', order: 'desc' });
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const periodInfo = useMemo(() => getPeriodInfo(), []);
  const orderMethodMap = useMemo(() => buildOrderMethodMap(), []);

  const clearPageState = () => {
    setPageIndex(1);
    setExpanded(new Set());
  };

  const filteredRows = useMemo(() => {
    const terms = parseSearchTerms(keyword);
    const start = String(dateRange[0] || '').trim();
    const end = String(dateRange[1] || '').trim();
    return REPORT_ROWS.filter((row) => {
      if (method && row.method !== method) return false;
      if (start || end) {
        const day = row.purchaseTime ? row.purchaseTime.slice(0, 10) : '';
        if (!day) return false;
        if (start && day < start) return false;
        if (end && day > end) return false;
      }
      if (terms.length) {
        const field = String((row as unknown as Record<string, unknown>)[searchType] || '').toLowerCase();
        const fuzzy = terms.length === 1;
        if (!terms.some((term) => (fuzzy ? field.includes(term) : field === term))) return false;
      }
      return true;
    });
  }, [keyword, searchType, method, dateRange]);

  const metrics = useMemo(() => {
    const purchaseNos = new Set<string>();
    let qty = 0;
    let amount = 0;
    let refund = 0;
    let returnShipping = 0;
    let fee = 0;
    let adjust = 0;
    filteredRows.forEach((row) => {
      purchaseNos.add(row.purchaseNo);
      qty += row.purchaseQty;
      amount += row.purchaseAmount;
      refund += row.goodsRefund;
      returnShipping += row.returnShippingFee;
      fee += row.shippingFee;
      adjust += row.freightAdjust;
    });
    const roundedAmount = round2(amount);
    const roundedRefund = round2(refund);
    const roundedReturnShipping = round2(returnShipping);
    const roundedFee = round2(fee);
    const roundedAdjust = round2(adjust);
    return {
      poCount: purchaseNos.size,
      qty,
      amount: roundedAmount,
      refund: roundedRefund,
      returnShipping: roundedReturnShipping,
      fee: roundedFee,
      adjust: roundedAdjust,
      total: round2(roundedAmount - roundedRefund + roundedReturnShipping + roundedFee + roundedAdjust),
    };
  }, [filteredRows]);

  const purchaseGroups = useMemo(() => buildPurchaseGroups(filteredRows), [filteredRows]);
  const orderData = useMemo(() => buildOrderGroups(filteredRows), [filteredRows]);
  const skuGroups = useMemo(() => buildSkuGroups(filteredRows), [filteredRows]);

  const detailSorted = useMemo(() => {
    const valueOf = (row: ReportRow): string | number => {
      switch (sortState.key) {
        case 'purchaseQty':
          return row.purchaseQty;
        case 'purchaseAmount':
          return row.purchaseAmount || '';
        case 'goodsRefund':
          return row.goodsRefund || '';
        case 'returnShippingFee':
          return row.returnShippingFee || '';
        case 'shippingFee':
          return row.shippingFee || '';
        case 'freightAdjust':
          return row.freightAdjust || '';
        case 'total':
          return round2(row.purchaseAmount - row.goodsRefund + row.returnShippingFee + row.shippingFee + row.freightAdjust) || '';
        case 'purchaseTime':
        default:
          return row.purchaseTime;
      }
    };
    return [...filteredRows].sort((a, b) => compareValues(valueOf(a), valueOf(b), sortState.order));
  }, [filteredRows, sortState]);

  const purchaseSorted = useMemo(() => {
    const valueOf = (group: PurchaseGroup): string | number => {
      switch (sortState.key) {
        case 'orderCount':
          return group.orderCount;
        case 'skuCount':
          return group.skuCount;
        case 'purchaseQty':
          return group.qty;
        case 'purchaseAmount':
          return group.amount || '';
        case 'goodsRefund':
          return group.refund || '';
        case 'returnShippingFee':
          return group.returnShipping || '';
        case 'shippingFee':
          return group.fee || '';
        case 'freightAdjust':
          return group.adjust || '';
        case 'total':
          return group.total || '';
        case 'purchaseTime':
        default:
          return group.purchaseTime;
      }
    };
    return [...purchaseGroups].sort((a, b) => compareValues(valueOf(a), valueOf(b), sortState.order));
  }, [purchaseGroups, sortState]);

  const orderSorted = useMemo(() => {
    const valueOf = (group: OrderGroup): string | number => {
      switch (sortState.key) {
        case 'purchaseCount':
          return group.purchaseCount;
        case 'skuCount':
          return group.skuCount;
        case 'purchaseQty':
          return group.qty;
        case 'purchaseAmount':
          return group.amount || '';
        case 'goodsRefund':
          return group.refund || '';
        case 'returnShippingFee':
          return group.returnShipping || '';
        case 'shippingFee':
          return group.fee || '';
        case 'freightAdjust':
          return group.adjust || '';
        case 'total':
          return group.total || '';
        case 'purchaseTime':
        default:
          return group.purchaseTime;
      }
    };
    const list = [...orderData.groups, ...(orderData.unlinked ? [orderData.unlinked] : [])];
    return list.sort((a, b) => compareValues(valueOf(a), valueOf(b), sortState.order));
  }, [orderData, sortState]);

  const skuSorted = useMemo(() => {
    const valueOf = (group: SkuGroup): string | number => {
      switch (sortState.key) {
        case 'orderCount':
          return group.orderCount;
        case 'purchaseCount':
          return group.purchaseCount;
        case 'purchaseQty':
          return group.qty;
        case 'purchaseAmount':
          return group.amount || '';
        case 'goodsRefund':
          return group.refund || '';
        case 'returnShippingFee':
          return group.returnShipping || '';
        case 'shippingFee':
          return group.fee || '';
        case 'freightAdjust':
          return group.adjust || '';
        case 'total':
          return group.total || '';
        case 'purchaseTime':
        default:
          return group.purchaseTime;
      }
    };
    return [...skuGroups].sort((a, b) => compareValues(valueOf(a), valueOf(b), sortState.order));
  }, [skuGroups, sortState]);

  const activeRows: Array<ReportRow | PurchaseGroup | OrderGroup | SkuGroup> = useMemo(() => {
    if (view === 'detail') return detailSorted;
    if (view === 'purchase') return purchaseSorted;
    if (view === 'order') return orderSorted;
    return skuSorted;
  }, [view, detailSorted, purchaseSorted, orderSorted, skuSorted]);

  const total = activeRows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageIndex, totalPages);
  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return activeRows.slice(start, start + pageSize);
  }, [activeRows, currentPage, pageSize]);

  useEffect(() => {
    if (pageIndex > totalPages) setPageIndex(totalPages);
  }, [pageIndex, totalPages]);

  const pagerItems = useMemo(() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const list: (number | string)[] = [1];
    if (currentPage > 4) list.push('prev-more');
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let p = start; p <= end; p += 1) list.push(p);
    if (currentPage < totalPages - 3) list.push('next-more');
    list.push(totalPages);
    return list;
  }, [totalPages, currentPage]);

  const goPage = (page: number) => {
    const target = Math.min(Math.max(1, page), totalPages);
    setPageIndex(target);
    setExpanded(new Set());
  };

  const submitJump = () => {
    const num = Number(String(jumpText).trim());
    if (Number.isFinite(num) && num >= 1) {
      goPage(Math.floor(num));
      setJumpText('');
    }
  };

  const toggleSort = (key: string) => {
    setSortState((prev) =>
      prev.key === key ? { key, order: prev.order === 'asc' ? 'desc' : 'asc' } : { key, order: 'desc' },
    );
    setPageIndex(1);
    setExpanded(new Set());
  };

  const defaultSortFor = (target: ViewKey): SortState =>
    target === 'order' || target === 'sku' ? { key: 'total', order: 'desc' } : { key: 'purchaseTime', order: 'desc' };

  const changeView = (next: ViewKey) => {
    if (next === view) return;
    setView(next);
    setSortState(defaultSortFor(next));
    clearPageState();
  };

  const resetFilters = () => {
    setKeyword('');
    setSearchType('purchaseNo');
    setMethod('');
    setDateRange([]);
    clearPageState();
  };

  const toggleExpand = (key: string) => {
    setExpanded((prev) => (prev.has(key) ? new Set<string>() : new Set([key])));
  };

  const SortableTh = ({
    label,
    sortKey,
    align = 'right',
    tip,
  }: {
    label: string;
    sortKey: string;
    align?: 'left' | 'right';
    tip?: string;
  }) => {
    const active = sortState.key === sortKey;
    return (
      <th className={`pr-sort-th${align === 'right' ? ' is-right' : ''}`} onClick={() => toggleSort(sortKey)}>
        <span className="pr-sort-label">
          <span>{label}</span>
          {tip ? <QuestionTip className="pr-question-tip" text={tip} /> : null}
          <span className={`pr-sort-arrow${active ? ' is-active' : ''}`}>
            {active ? (sortState.order === 'asc' ? '▲' : '▼') : '▼'}
          </span>
        </span>
      </th>
    );
  };

  const renderMethodTag = (value: PurchaseMethod) => (
    <span className={`pr-method-tag pr-method-tag--${value}`}>{PURCHASE_METHOD_LABELS[value]}</span>
  );

  const renderMethodTags = (values: PurchaseMethod[]) => (
    <span className="pr-method-tags">
      {values.map((value) => (
        <span key={value} className={`pr-method-tag pr-method-tag--${value}`}>
          {PURCHASE_METHOD_LABELS[value]}
        </span>
      ))}
    </span>
  );

  const renderExpandButton = (key: string, open: boolean, toggle: () => void) => (
    <button
      type="button"
      className={`pr-expand-btn${open ? ' is-open' : ''}`}
      aria-label={open ? '收起' : '展开'}
      aria-expanded={open}
      onClick={(event) => {
        event.stopPropagation();
        toggle();
      }}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );

  const renderEmpty = (colSpan: number) => (
    <tr className="pt-empty-row">
      <td colSpan={colSpan}>
        <div className="pt-empty">暂无数据</div>
      </td>
    </tr>
  );

  const renderRefundCell = (value: number) =>
    value ? <span className="pr-deduction">{deductionText(value)}</span> : '-';

  const renderAdjustCell = (value: number) => {
    if (!value) return '-';
    return (
      <span className={value < 0 ? 'pr-deduction' : 'pr-positive'}>
        {value < 0 ? deductionText(value) : `+${formatAmount(value)}`}
      </span>
    );
  };

  const renderDetailRows = () => {
    if (!pageRows.length) return renderEmpty(15);
    return (pageRows as ReportRow[]).map((row) => (
      <tr className="pt-row" key={row.key}>
        <td>{row.purchaseNo || '-'}</td>
        <td>{renderMethodTag(row.method)}</td>
        <td>{row.platformOrderNo || '-'}</td>
        <td>{row.productCode || '-'}</td>
        <td>{row.skuSpec || '-'}</td>
        <td className="is-right">{countText(row.purchaseQty)}</td>
        <td className="is-right">{amountText(row.purchaseAmount)}</td>
        <td className="is-right">{renderRefundCell(row.goodsRefund)}</td>
        <td className="is-right">{amountText(row.returnShippingFee)}</td>
        <td className="is-right">{amountText(row.shippingFee)}</td>
        <td className="is-right">{renderAdjustCell(row.freightAdjust)}</td>
        <td className="is-right pr-total-cell">{amountText(round2(row.purchaseAmount - row.goodsRefund + row.returnShippingFee + row.shippingFee + row.freightAdjust))}</td>
        <td>{row.supplierName || '-'}</td>
        <td>{row.purchaseTime || '-'}</td>
        <td>{row.domesticTrackingNo || '-'}</td>
      </tr>
    ));
  };

  const renderPurchaseRows = () => {
    if (!pageRows.length) return renderEmpty(14);
    return (pageRows as PurchaseGroup[]).map((group) => {
      const open = expanded.has(group.key);
      return (
        <React.Fragment key={group.key}>
          <tr className={`pt-row pr-row${open ? ' is-expanded' : ''}`} onClick={() => toggleExpand(group.key)}>
            <td className="pr-expand-cell">{renderExpandButton(group.key, open, () => toggleExpand(group.key))}</td>
            <td>{group.purchaseNo || '-'}</td>
            <td>{renderMethodTag(group.method)}</td>
            <td>{group.supplierName || '-'}</td>
            <td>{group.purchaseTime || '-'}</td>
            <td className="is-right">{countText(group.orderCount)}</td>
            <td className="is-right">{countText(group.skuCount)}</td>
            <td className="is-right">{countText(group.qty)}</td>
            <td className="is-right">{amountText(group.amount)}</td>
            <td className="is-right">{renderRefundCell(group.refund)}</td>
            <td className="is-right">{amountText(group.returnShipping)}</td>
            <td className="is-right">{amountText(group.fee)}</td>
            <td className="is-right">{renderAdjustCell(group.adjust)}</td>
            <td className="is-right pr-total-cell">{amountText(group.total)}</td>
          </tr>
          {open ? (
            <tr className="pr-expanded-row">
              <td colSpan={14}>
                <div className="pr-expand-panel">
                  <table className="pr-child-table">
                    <colgroup>
                      <col style={{ width: '12%' }} />
                      <col style={{ width: '10%' }} />
                      <col style={{ width: '13%' }} />
                      <col style={{ width: '6.5%' }} />
                      <col style={{ width: '11%' }} />
                      <col style={{ width: '11%' }} />
                      <col style={{ width: '9.5%' }} />
                      <col style={{ width: '9.5%' }} />
                      <col style={{ width: '8.5%' }} />
                      <col style={{ width: '9%' }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>平台单号</th>
                        <th>线上产品编码</th>
                        <th>SKU规格型号</th>
                        <th className="is-right">采购数量</th>
                        <th className="is-right">商品成本（RMB）</th>
                        <th className="is-right">商品退款（RMB）<QuestionTip className="pr-question-tip" text={GOODS_REFUND_COLUMN_TIP} /></th>
                        <th className="is-right">退货运费（RMB）<QuestionTip className="pr-question-tip" text={RETURN_SHIPPING_COLUMN_TIP} /></th>
                        <th className="is-right">采购运费（RMB）<QuestionTip className="pr-question-tip" text={SHIPPING_FEE_COLUMN_TIP} /></th>
                        <th className="is-right">运费调整（RMB）<QuestionTip className="pr-question-tip" text={FREIGHT_ADJUST_COLUMN_TIP} /></th>
                        <th className="is-right">采购总额（RMB）</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map((row) => (
                        <tr key={row.key}>
                          <td>{row.platformOrderNo || '-'}</td>
                          <td>{row.productCode || '-'}</td>
                          <td>{row.skuSpec || '-'}</td>
                          <td className="is-right">{countText(row.purchaseQty)}</td>
                          <td className="is-right">{amountText(row.purchaseAmount)}</td>
          <td className="is-right">{renderRefundCell(row.goodsRefund)}</td>
          <td className="is-right">{amountText(row.returnShippingFee)}</td>
          <td className="is-right">{amountText(row.shippingFee)}</td>
          <td className="is-right">{renderAdjustCell(row.freightAdjust)}</td>
          <td className="is-right pr-total-cell">{amountText(round2(row.purchaseAmount - row.goodsRefund + row.returnShippingFee + row.shippingFee + row.freightAdjust))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </td>
            </tr>
          ) : null}
        </React.Fragment>
      );
    });
  };

  const renderOrderRows = () => {
    if (!pageRows.length) return renderEmpty(13);
    return (pageRows as OrderGroup[]).map((group) => {
      const open = expanded.has(group.key);
      return (
        <React.Fragment key={group.key}>
          <tr
            className={`pt-row pr-row${group.unlinked ? ' pr-row--unlinked' : ''}${open ? ' is-expanded' : ''}`}
            onClick={() => toggleExpand(group.key)}
          >
            <td className="pr-expand-cell">{renderExpandButton(group.key, open, () => toggleExpand(group.key))}</td>
            <td>
              {group.unlinked ? (
                <div className="pr-unlinked-cell">
                  <span className="pr-unlinked-title">未关联订单</span>
                </div>
              ) : (
                group.platformOrderNo || '-'
              )}
            </td>
            <td>{renderMethodTags(orderMethodMap.get(group.unlinked ? '__unlinked__' : group.platformOrderNo) || group.methods)}</td>
            <td className="is-right">{countText(group.purchaseCount)}</td>
            <td className="is-right">{countText(group.skuCount)}</td>
            <td className="is-right">{countText(group.qty)}</td>
            <td className="is-right">{amountText(group.amount)}</td>
            <td className="is-right">{renderRefundCell(group.refund)}</td>
            <td className="is-right">{amountText(group.returnShipping)}</td>
            <td className="is-right">{amountText(group.fee)}</td>
            <td className="is-right">{renderAdjustCell(group.adjust)}</td>
            <td className="is-right pr-total-cell">{amountText(group.total)}</td>
          </tr>
          {open ? (
            <tr className="pr-expanded-row">
              <td colSpan={13}>
                <div className="pr-expand-panel">
                  <table className="pr-child-table">
                    <colgroup>
                      <col style={{ width: '11%' }} />
                      <col style={{ width: '7.4%' }} />
                      <col style={{ width: '9.2%' }} />
                      <col style={{ width: '12.9%' }} />
                      <col style={{ width: '6.4%' }} />
                      <col style={{ width: '9.2%' }} />
                      <col style={{ width: '9.2%' }} />
                      <col style={{ width: '8%' }} />
                      <col style={{ width: '8.7%' }} />
                      <col style={{ width: '8.3%' }} />
                      <col style={{ width: '9.7%' }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>采购单号</th>
                        <th>采购方式</th>
                        <th>线上产品编码</th>
                        <th>SKU规格型号</th>
                        <th className="is-right">采购数量</th>
                        <th className="is-right">商品成本（RMB）</th>
                        <th className="is-right">商品退款（RMB）<QuestionTip className="pr-question-tip" text={GOODS_REFUND_COLUMN_TIP} /></th>
                        <th className="is-right">退货运费（RMB）<QuestionTip className="pr-question-tip" text={RETURN_SHIPPING_COLUMN_TIP} /></th>
                        <th className="is-right">采购运费（RMB）<QuestionTip className="pr-question-tip" text={SHIPPING_FEE_COLUMN_TIP} /></th>
                        <th className="is-right">运费调整（RMB）<QuestionTip className="pr-question-tip" text={FREIGHT_ADJUST_COLUMN_TIP} /></th>
                        <th className="is-right">采购总额（RMB）</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map((row) => (
                        <tr key={row.key}>
                          <td>{row.purchaseNo || '-'}</td>
                          <td>{renderMethodTag(row.method)}</td>
                          <td>{row.productCode || '-'}</td>
                          <td>{row.skuSpec || '-'}</td>
                          <td className="is-right">{countText(row.purchaseQty)}</td>
                          <td className="is-right">{amountText(row.purchaseAmount)}</td>
          <td className="is-right">{renderRefundCell(row.goodsRefund)}</td>
          <td className="is-right">{amountText(row.returnShippingFee)}</td>
          <td className="is-right">{amountText(row.shippingFee)}</td>
          <td className="is-right">{renderAdjustCell(row.freightAdjust)}</td>
          <td className="is-right pr-total-cell">{amountText(round2(row.purchaseAmount - row.goodsRefund + row.returnShippingFee + row.shippingFee + row.freightAdjust))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </td>
            </tr>
          ) : null}
        </React.Fragment>
      );
    });
  };

  const renderSkuRows = () => {
    if (!pageRows.length) return renderEmpty(12);
    return (pageRows as SkuGroup[]).map((group) => {
      const open = expanded.has(group.key);
      return (
        <React.Fragment key={group.key}>
          <tr className={`pt-row pr-row${open ? ' is-expanded' : ''}`} onClick={() => toggleExpand(group.key)}>
            <td className="pr-expand-cell">{renderExpandButton(group.key, open, () => toggleExpand(group.key))}</td>
            <td>
              {group.skuSpec && group.skuSpec !== '-' ? (
                group.skuSpec
              ) : (
                <span className="pr-unlinked-title">未关联SKU规格型号</span>
              )}
            </td>
            <td>{group.productCode || '-'}</td>
            <td>{renderMethodTags(group.methods)}</td>
            <td className="is-right">{countText(group.orderCount)}</td>
            <td className="is-right">{countText(group.purchaseCount)}</td>
            <td className="is-right">{countText(group.qty)}</td>
            <td className="is-right">{amountText(group.amount)}</td>
            <td className="is-right">{renderRefundCell(group.refund)}</td>
            <td className="is-right">{amountText(group.returnShipping)}</td>
            <td className="is-right">{amountText(group.fee)}</td>
            <td className="is-right">{renderAdjustCell(group.adjust)}</td>
            <td className="is-right pr-total-cell">{amountText(group.total)}</td>
          </tr>
          {open ? (
            <tr className="pr-expanded-row">
              <td colSpan={12}>
                <div className="pr-expand-panel">
                  <table className="pr-child-table">
                    <colgroup>
                      <col style={{ width: '14%' }} />
                      <col style={{ width: '13%' }} />
                      <col style={{ width: '7.8%' }} />
                      <col style={{ width: '6.5%' }} />
                      <col style={{ width: '9.7%' }} />
                      <col style={{ width: '9.7%' }} />
                      <col style={{ width: '8.5%' }} />
                      <col style={{ width: '10.1%' }} />
                      <col style={{ width: '9.7%' }} />
                      <col style={{ width: '11%' }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th>平台单号</th>
                        <th>采购单号</th>
                        <th>采购方式</th>
                        <th className="is-right">采购数量</th>
                        <th className="is-right">商品成本（RMB）</th>
                        <th className="is-right">商品退款（RMB）<QuestionTip className="pr-question-tip" text={GOODS_REFUND_COLUMN_TIP} /></th>
                        <th className="is-right">退货运费（RMB）<QuestionTip className="pr-question-tip" text={RETURN_SHIPPING_COLUMN_TIP} /></th>
                        <th className="is-right">采购运费（RMB）<QuestionTip className="pr-question-tip" text={SHIPPING_FEE_COLUMN_TIP} /></th>
                        <th className="is-right">运费调整（RMB）<QuestionTip className="pr-question-tip" text={FREIGHT_ADJUST_COLUMN_TIP} /></th>
                        <th className="is-right">采购总额（RMB）</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rows.map((row) => (
                        <tr key={row.key}>
                          <td>{row.platformOrderNo || '-'}</td>
                          <td>{row.purchaseNo || '-'}</td>
                          <td>{renderMethodTag(row.method)}</td>
                          <td className="is-right">{countText(row.purchaseQty)}</td>
                          <td className="is-right">{amountText(row.purchaseAmount)}</td>
          <td className="is-right">{renderRefundCell(row.goodsRefund)}</td>
          <td className="is-right">{amountText(row.returnShippingFee)}</td>
                          <td className="is-right">{amountText(row.shippingFee)}</td>
                          <td className="is-right">{renderAdjustCell(row.freightAdjust)}</td>
                          <td className="is-right pr-total-cell">{amountText(round2(row.purchaseAmount - row.goodsRefund + row.returnShippingFee + row.shippingFee + row.freightAdjust))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </td>
            </tr>
          ) : null}
        </React.Fragment>
      );
    });
  };

  const renderTable = () => {
    if (view === 'detail') {
      return (
        <table className="order-list-table pt-table pr-table pr-table--detail">
          <colgroup>
            <col style={{ width: '6.3%' }} />
            <col style={{ width: '6%' }} />
            <col style={{ width: '6.5%' }} />
            <col style={{ width: '5.4%' }} />
            <col style={{ width: '7.2%' }} />
            <col style={{ width: '4.5%' }} />
            <col style={{ width: '7.2%' }} />
            <col style={{ width: '7.4%' }} />
            <col style={{ width: '7.4%' }} />
            <col style={{ width: '7.4%' }} />
            <col style={{ width: '7.4%' }} />
            <col style={{ width: '7.8%' }} />
            <col style={{ width: '6.1%' }} />
            <col style={{ width: '6.8%' }} />
            <col style={{ width: '6.6%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>采购单号</th>
              <th>采购方式</th>
              <th>平台单号</th>
              <th>线上产品编码</th>
              <th>SKU规格型号</th>
              <SortableTh label="采购数量" sortKey="purchaseQty" />
              <SortableTh label="商品成本（RMB）" sortKey="purchaseAmount" />
              <SortableTh label="商品退款（RMB）" sortKey="goodsRefund" tip={GOODS_REFUND_COLUMN_TIP} />
              <SortableTh label="退货运费（RMB）" sortKey="returnShippingFee" tip={RETURN_SHIPPING_COLUMN_TIP} />
              <SortableTh label="采购运费（RMB）" sortKey="shippingFee" tip={SHIPPING_FEE_COLUMN_TIP} />
              <SortableTh label="运费调整（RMB）" sortKey="freightAdjust" tip={FREIGHT_ADJUST_COLUMN_TIP} />
              <SortableTh label="采购总额（RMB）" sortKey="total" />
              <th>供应商名称</th>
              <SortableTh label="采购时间" sortKey="purchaseTime" align="left" />
              <th>国内运单号</th>
            </tr>
          </thead>
          <tbody>{renderDetailRows()}</tbody>
        </table>
      );
    }
    if (view === 'purchase') {
      return (
        <table className="order-list-table pt-table pr-table pr-table--purchase">
          <colgroup>
            <col style={{ width: '2.8%' }} />
            <col style={{ width: '9.4%' }} />
            <col style={{ width: '7.4%' }} />
            <col style={{ width: '8.8%' }} />
            <col style={{ width: '8.6%' }} />
            <col style={{ width: '4.8%' }} />
            <col style={{ width: '4.6%' }} />
            <col style={{ width: '5%' }} />
            <col style={{ width: '8.1%' }} />
            <col style={{ width: '8.2%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '7.6%' }} />
            <col style={{ width: '8.7%' }} />
          </colgroup>
          <thead>
            <tr>
              <th className="pr-expand-th" />
              <th>采购单号</th>
              <th>采购方式</th>
              <th>供应商名称</th>
              <SortableTh label="采购时间" sortKey="purchaseTime" align="left" />
              <SortableTh label="订单数" sortKey="orderCount" />
              <SortableTh label="SKU数" sortKey="skuCount" />
              <SortableTh label="采购数量" sortKey="purchaseQty" />
              <SortableTh label="商品成本（RMB）" sortKey="purchaseAmount" />
              <SortableTh label="商品退款（RMB）" sortKey="goodsRefund" tip={GOODS_REFUND_COLUMN_TIP} />
              <SortableTh label="退货运费（RMB）" sortKey="returnShippingFee" tip={RETURN_SHIPPING_COLUMN_TIP} />
              <SortableTh label="采购运费（RMB）" sortKey="shippingFee" tip={SHIPPING_FEE_COLUMN_TIP} />
              <SortableTh label="运费调整（RMB）" sortKey="freightAdjust" tip={FREIGHT_ADJUST_COLUMN_TIP} />
              <SortableTh label="采购总额（RMB）" sortKey="total" />
            </tr>
          </thead>
          <tbody>{renderPurchaseRows()}</tbody>
        </table>
      );
    }
    if (view === 'order') {
      return (
        <table className="order-list-table pt-table pr-table pr-table--order">
          <colgroup>
            <col style={{ width: '2.8%' }} />
            <col style={{ width: '15.6%' }} />
            <col style={{ width: '9.7%' }} />
            <col style={{ width: '6.6%' }} />
            <col style={{ width: '6.3%' }} />
            <col style={{ width: '6.6%' }} />
            <col style={{ width: '8.5%' }} />
            <col style={{ width: '8.6%' }} />
            <col style={{ width: '7.8%' }} />
            <col style={{ width: '8.5%' }} />
            <col style={{ width: '8.3%' }} />
            <col style={{ width: '10.7%' }} />
          </colgroup>
          <thead>
            <tr>
              <th className="pr-expand-th" />
              <th>平台单号</th>
              <th>采购方式</th>
              <SortableTh label="采购单数" sortKey="purchaseCount" />
              <SortableTh label="SKU数" sortKey="skuCount" />
              <SortableTh label="采购数量" sortKey="purchaseQty" />
              <SortableTh label="商品成本（RMB）" sortKey="purchaseAmount" />
              <SortableTh label="商品退款（RMB）" sortKey="goodsRefund" tip={GOODS_REFUND_COLUMN_TIP} />
              <SortableTh label="退货运费（RMB）" sortKey="returnShippingFee" tip={RETURN_SHIPPING_COLUMN_TIP} />
              <SortableTh label="采购运费（RMB）" sortKey="shippingFee" tip={SHIPPING_FEE_COLUMN_TIP} />
              <SortableTh label="运费调整（RMB）" sortKey="freightAdjust" tip={FREIGHT_ADJUST_COLUMN_TIP} />
              <SortableTh label="采购总额（RMB）" sortKey="total" />
            </tr>
          </thead>
          <tbody>{renderOrderRows()}</tbody>
        </table>
      );
    }
    return (
      <table className="order-list-table pt-table pr-table pr-table--sku">
        <colgroup>
          <col style={{ width: '2.8%' }} />
          <col style={{ width: '13.8%' }} />
          <col style={{ width: '8.6%' }} />
          <col style={{ width: '9.5%' }} />
          <col style={{ width: '6.4%' }} />
          <col style={{ width: '6.4%' }} />
          <col style={{ width: '5.9%' }} />
          <col style={{ width: '7.7%' }} />
          <col style={{ width: '8.1%' }} />
          <col style={{ width: '7.6%' }} />
          <col style={{ width: '7.7%' }} />
          <col style={{ width: '7.5%' }} />
          <col style={{ width: '8%' }} />
        </colgroup>
        <thead>
          <tr>
            <th className="pr-expand-th" />
            <th>SKU规格型号</th>
            <th>线上产品编码</th>
            <th>采购方式</th>
            <SortableTh label="平台订单数" sortKey="orderCount" />
            <SortableTh label="采购单数" sortKey="purchaseCount" />
            <SortableTh label="采购数量" sortKey="purchaseQty" />
            <SortableTh label="商品成本（RMB）" sortKey="purchaseAmount" />
            <SortableTh label="商品退款（RMB）" sortKey="goodsRefund" tip={GOODS_REFUND_COLUMN_TIP} />
            <SortableTh label="退货运费（RMB）" sortKey="returnShippingFee" tip={RETURN_SHIPPING_COLUMN_TIP} />
            <SortableTh label="采购运费（RMB）" sortKey="shippingFee" tip={SHIPPING_FEE_COLUMN_TIP} />
            <SortableTh label="运费调整（RMB）" sortKey="freightAdjust" tip={FREIGHT_ADJUST_COLUMN_TIP} />
            <SortableTh label="采购总额（RMB）" sortKey="total" />
          </tr>
        </thead>
        <tbody>{renderSkuRows()}</tbody>
      </table>
    );
  };

  return (
    <div className="hd-page pt-page">
      <TopBar activeMenu="报表" onNavigate={onNavigate} />
      <div className="pt-body">
        <div className="pt-breadcrumb">
          <span className="crumb-link">报表</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">采购报表</span>
        </div>

        <div className="commodity-page logistics-page">
          <div className="products-card">
            <div className="logistics-body">
              <div className="page-query-form search-form pr-filter-form">
                <div className="page-query-form__primary">
                  <div className="page-query-form__fields">
                    <div className="pt-form-row">
                      <div className="pt-query-item">
                        <div className="pt-search-group">
                          <Select
                            value={searchType}
                            options={REPORT_SEARCH_OPTIONS}
                            width={120}
                            onChange={(v) => {
                              setSearchType(String(v));
                              clearPageState();
                            }}
                          />
                          <div className="pt-input-wrap pt-search-input" style={{ width: 250 }}>
                            <input
                              className="pt-input"
                              aria-label="关键字搜索"
                              placeholder={`请输入${REPORT_SEARCH_OPTIONS.find((item) => item.value === searchType)?.label || '关键字'}`}
                              value={keyword}
                              onChange={(event) => {
                                setKeyword(event.target.value);
                                clearPageState();
                              }}
                              onDoubleClick={() => {
                                setBatchKey((k) => k + 1);
                                setBatchOpen(true);
                              }}
                            />
                            {keyword ? (
                              <span
                                className="pt-input-clear"
                                role="button"
                                title="清空"
                                onClick={() => {
                                  setKeyword('');
                                  clearPageState();
                                }}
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
                              onClick={() => {
                                setBatchKey((k) => k + 1);
                                setBatchOpen(true);
                              }}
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
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">采购方式</span>
                        <Select
                          value={method}
                          options={REPORT_METHOD_OPTIONS}
                          width={140}
                          onChange={(v) => {
                            setMethod(String(v ?? ''));
                            clearPageState();
                          }}
                        />
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">采购时间</span>
                        <DateRange
                          value={dateRange}
                          width={300}
                          onChange={(range) => {
                            setDateRange(range);
                            clearPageState();
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="page-query-form__actions">
                    <button type="button" className="pt-btn" onClick={resetFilters}>
                      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                        <path d="M11.8 6.2A5 5 0 1 1 10 2.6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                        <path d="M10.4 1v2.6H7.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span>重置</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="pr-reconcile-bar">
                <span className="pr-reconcile-period">当前账期：{periodInfo.periodLabel}</span>
                <span className="pr-reconcile-hint" title={periodInfo.hint}>{periodInfo.shortHint}</span>
              </div>

              <div className="pr-metrics">
                <div className="pr-metric-card pr-metric-card--total">
                  <div className="pr-metric-label">采购总额（RMB）</div>
                  <div className="pr-metric-value">{amountText(metrics.total, false)}</div>
                </div>
                <span className="pr-formula-eq">=</span>
                <div className="pr-formula-group">
                  <div className="pr-metric-card pr-formula-card">
                    <div className="pr-metric-label">商品成本（RMB）</div>
                    <div className="pr-metric-value">{amountText(metrics.amount, false)}</div>
                  </div>
                  <span className={"pr-formula-op" + (metrics.refund ? " pr-formula-op--deduction" : "")}>−</span>
                  <div className="pr-metric-card pr-formula-card">
                    <div className="pr-metric-label">商品退款（RMB）</div>
                    <div className={"pr-metric-value" + (metrics.refund ? " pr-deduction" : "")}>{amountText(metrics.refund, false)}</div>
                  </div>
                  <span className="pr-formula-op">+</span>
                  <div className="pr-metric-card pr-formula-card">
                    <div className="pr-metric-label">退货运费（RMB）</div>
                    <div className="pr-metric-value">{amountText(metrics.returnShipping, false)}</div>
                  </div>
                  <span className="pr-formula-op">+</span>
                  <div className="pr-metric-card pr-formula-card">
                    <div className="pr-metric-label">采购运费（RMB）</div>
                    <div className="pr-metric-value">{amountText(metrics.fee, false)}</div>
                  </div>
                  <span className={"pr-formula-op" + (metrics.adjust < 0 ? " pr-formula-op--deduction" : "")}>{metrics.adjust < 0 ? '−' : '+'}</span>
                  <div className="pr-metric-card pr-formula-card">
                    <div className="pr-metric-label">运费调整（RMB）</div>
                    <div className={"pr-metric-value" + (metrics.adjust < 0 ? " pr-deduction" : "")}>{amountText(Math.abs(metrics.adjust), false)}</div>
                  </div>
                </div>
                <div className="pr-metrics-counts">
                  <div className="pr-metric-card">
                    <div className="pr-metric-label">采购单数</div>
                    <div className="pr-metric-value">{countText(metrics.poCount)}</div>
                  </div>
                  <div className="pr-metric-card">
                    <div className="pr-metric-label">采购数量</div>
                    <div className="pr-metric-value">{countText(metrics.qty)}</div>
                  </div>
                </div>
              </div>

              <div className="pr-view-bar">
                <div className="pr-view-tabs" role="tablist">
                  {VIEW_TABS.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={view === tab.key}
                      className={`pr-view-tab${view === tab.key ? ' is-active' : ''}`}
                      onClick={() => changeView(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="procurement-logistics-table-wrapper pr-table-wrapper">
                <div className="pt-table-scroll">{renderTable()}</div>
                <div className="table-footer">
                  <div className="table-footer__pagination">
                    <div className="pt-pagination">
                      <span className="pt-pagination-total">共 {total} 条</span>
                      <Select
                        value={pageSize}
                        options={PAGE_SIZE_OPTIONS}
                        width={104}
                        onChange={(v) => {
                          setPageSize(Number(v) || 10);
                          clearPageState();
                        }}
                      />
                      <button
                        type="button"
                        className="pt-page-btn pt-page-nav"
                        disabled={currentPage <= 1}
                        onClick={() => goPage(currentPage - 1)}
                        aria-label="上一页"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                          <path d="M7.5 2.5L4 6l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      {pagerItems.map((item) =>
                        typeof item === 'number' ? (
                          <button
                            type="button"
                            key={item}
                            className={`pt-page-btn${item === currentPage ? ' is-active' : ''}`}
                            onClick={() => goPage(item)}
                          >
                            {item}
                          </button>
                        ) : (
                          <span className="pt-page-more" key={item}>
                            …
                          </span>
                        ),
                      )}
                      <button
                        type="button"
                        className="pt-page-btn pt-page-nav"
                        disabled={currentPage >= totalPages}
                        onClick={() => goPage(currentPage + 1)}
                        aria-label="下一页"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                          <path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <span className="pt-jump">
                        前往
                        <input
                          className="pt-jump-input"
                          value={jumpText}
                          onChange={(event) => setJumpText(event.target.value.replace(/[^\d]/g, ''))}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') submitJump();
                          }}
                          onBlur={submitJump}
                          aria-label="跳转页码"
                        />
                        页
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {batchOpen ? (
        <BatchSearchDialog
          key={batchKey}
          searchTypeOptions={REPORT_SEARCH_OPTIONS}
          initialType={searchType}
          onCancel={() => setBatchOpen(false)}
          onConfirm={(payload) => {
            setBatchOpen(false);
            const normalized = String(payload.searchValue || '')
              .split(/[\r\n,]+/)
              .map((item) => item.trim())
              .filter(Boolean)
              .join(',');
            if (!normalized) return;
            setSearchType(payload.searchType || 'purchaseNo');
            setKeyword(normalized);
            clearPageState();
          }}
        />
      ) : null}
    </div>
  );
}
