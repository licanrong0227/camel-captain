import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarDays, Check, Copy, Download, Pencil, RefreshCw, Search, Truck, X } from 'lucide-react';
import {
  Alert,
  ClearableInput,
  Modal,
  SeCheckbox,
  Select,
  Tag,
  useToast,
} from '../components/ui';
import {
  createDefaultFilters,
  EXPRESS_COMPANIES,
  Filters,
  formatDate,
  formatDateTime,
  formatMoney,
  PurchaseRow,
  resolveProductImage,
  REJECTED_STATUS_OPTIONS,
  SEARCH_TYPE_OPTIONS,
  SHIP_METHOD_OPTIONS,
  ShipMethod,
  STATUS_TABS,
  TabValue,
} from '../data';

interface SupplyListPageProps {
  rows: PurchaseRow[];
  setRows: React.Dispatch<React.SetStateAction<PurchaseRow[]>>;
}

interface ConfirmItem {
  rowId: string;
  purchaseItemId: string;
  name: string;
  image: string;
  attrs: Array<{ label: string; value: string }>;
  purchaseQty: number;
  price: string;
  total: string;
  supplyQty: string;
}

interface ShipForm {
  shipMethod: ShipMethod | null;
  expressCompany: string;
  trackingNo: string;
  contactName: string;
  contactPhone: string;
  plateNo: string;
  freight: string;
  remark: string;
}

type ShipErrors = Partial<
  Record<'shipMethod' | 'expressCompany' | 'trackingNo' | 'contactPhone' | 'freight', string>
>;

interface ShipState {
  open: boolean;
  mode: 'single' | 'batch' | 'confirmAndShip';
  rowIds: string[];
  items: ConfirmItem[];
  form: ShipForm;
  errors: ShipErrors;
  saving: boolean;
}

interface EditShipState {
  open: boolean;
  rowId: string | null;
  form: ShipForm;
  errors: ShipErrors;
  saving: boolean;
}

interface EditSupplyState {
  open: boolean;
  rowId: string | null;
  name: string;
  image: string;
  attrs: Array<{ label: string; value: string }>;
  purchaseQty: number;
  price: string;
  total: string;
  supplyQty: string;
  submitted: boolean;
  saving: boolean;
}

const emptyShipForm = (): ShipForm => ({
  shipMethod: 1,
  expressCompany: '',
  trackingNo: '',
  contactName: '',
  contactPhone: '',
  plateNo: '',
  freight: '',
  remark: '',
});

const EMPTY_SHIP_STATE: ShipState = {
  open: false,
  mode: 'single',
  rowIds: [],
  items: [],
  form: emptyShipForm(),
  errors: {},
  saving: false,
};

const EMPTY_EDIT_STATE: EditShipState = {
  open: false,
  rowId: null,
  form: emptyShipForm(),
  errors: {},
  saving: false,
};

const EMPTY_EDIT_SUPPLY_STATE: EditSupplyState = {
  open: false,
  rowId: null,
  name: '',
  image: '',
  attrs: [],
  purchaseQty: 0,
  price: '',
  total: '',
  supplyQty: '',
  submitted: false,
  saving: false,
};

const PAGE_SIZE_OPTIONS = [
  { label: '10条/页', value: 10 },
  { label: '20条/页', value: 20 },
  { label: '50条/页', value: 50 },
  { label: '100条/页', value: 100 },
];

const DATE_LABEL: Record<TabValue, string> = {
  0: '下发时间',
  1: '确认时间',
  2: '发货时间',
  3: '下单时间',
};

const TIMEOUT_MS = 48 * 60 * 60 * 1000;
const SOON_TIMEOUT_RATIO = 0.2;
const SOON_TIMEOUT_MS = TIMEOUT_MS * SOON_TIMEOUT_RATIO;

function parseOrderTimestamp(value: string): number {
  return new Date(value.replace(/-/g, '/')).getTime();
}

function formatTimeoutRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

function sanitizePrice(raw: string): string {
  const negative = raw.trim().startsWith('-');
  let value = raw.replace(/[^\d.]/g, '');
  const firstDot = value.indexOf('.');
  if (firstDot !== -1) {
    value = value.slice(0, firstDot + 1) + value.slice(firstDot + 1).replace(/\./g, '');
    const [intPart, decPart] = value.split('.');
    value = `${intPart}.${(decPart || '').slice(0, 2)}`;
  }
  return negative ? `-${value}` : value;
}

function sanitizeSupplyQty(raw: string): string {
  const trimmed = raw.trim();
  const negative = trimmed.startsWith('-');
  const intPart = trimmed.replace(/^-/, '').split('.')[0].replace(/[^\d]/g, '');
  return negative ? `-${intPart}` : intPart;
}

function parseMoneyInput(raw: string): number | null {
  const value = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(value) && !/^\.\d{1,2}$/.test(value)) return null;
  return Number(value);
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calcTotal(price: string, qty: string): string {
  const priceValue = parseMoneyInput(price);
  const qtyValue = Number(qty);
  if (priceValue === null || qty.trim() === '' || !Number.isFinite(qtyValue)) return '';
  return roundMoney(priceValue * qtyValue).toFixed(2);
}

function calcPrice(total: string, qty: string): string | null {
  const totalValue = parseMoneyInput(total);
  const qtyValue = Number(qty);
  if (totalValue === null || qty.trim() === '' || !Number.isFinite(qtyValue) || qtyValue <= 0) return null;
  return roundMoney(totalValue / qtyValue).toFixed(2);
}

function moneyFieldError(raw: string, label = '单价', requireFilled = false): string | null {
  const value = raw.trim();
  if (value === '') return requireFilled ? `请输入${label}` : null;
  if (value.startsWith('-')) return `${label}不能小于 0`;
  if (!/^\d+(\.\d{1,2})?$/.test(value) && !/^\.\d{1,2}$/.test(value)) return `请输入正确的${label}`;
  if (Number(value) < 0) return `${label}不能小于 0`;
  return null;
}

function priceFieldError(item: Pick<ConfirmItem, 'price'>, requireFilled = false): string | null {
  return moneyFieldError(item.price, '单价', requireFilled);
}

function supplyQtyFieldError(
  item: Pick<ConfirmItem, 'price' | 'supplyQty' | 'purchaseQty'>,
  requireFilled = false,
  label = '可供应数量',
): string | null {
  const raw = item.supplyQty.trim();
  if (raw === '') return requireFilled ? `请输入${label}` : null;
  if (raw.startsWith('-')) return `${label}不能小于 1`;
  const value = Number(raw);
  if (!Number.isFinite(value)) return `请输入正确的${label}`;
  if (value < 1) return `${label}不能小于 1`;
  if (value > item.purchaseQty) return `${label}不能大于采购数量（${item.purchaseQty}）`;
  return null;
}

function formatStepValue(value: number, precision: number): string {
  if (precision === 0) return String(Math.round(value));
  return String(Number(value.toFixed(precision)));
}

function NumberField({
  value,
  onChange,
  step = 1,
  precision = 0,
  min = 0,
  max,
  placeholder,
  error,
}: {
  value: string;
  onChange: (next: string) => void;
  step?: number;
  precision?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  error?: string | null;
}) {
  const parsed = value === '' || value === '-' ? NaN : Number(value);
  const atMax = Number.isFinite(parsed) && max !== undefined && parsed >= max;
  const atMin = Number.isFinite(parsed) && parsed <= min;

  const bump = (direction: 1 | -1) => {
    if (!Number.isFinite(parsed)) {
      const next = direction === 1 ? min || step : min;
      onChange(formatStepValue(next, precision));
      return;
    }
    const base = parsed;
    let next = base + direction * step;
    if (precision === 0) next = Math.round(next);
    if (next < min) next = min;
    if (max !== undefined && next > max) next = max;
    onChange(formatStepValue(next, precision));
  };

  return (
    <div className={`se-number-field ${error ? 'is-error' : ''}`}>
      <input
        className="se-number-field__input"
        type="text"
        inputMode={precision === 0 ? 'numeric' : 'decimal'}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (!atMax) bump(1);
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (!atMin) bump(-1);
          }
        }}
      />
      <div className="se-number-field__controls">
        <button
          type="button"
          className="se-number-field__btn"
          aria-label="增加"
          tabIndex={-1}
          disabled={atMax}
          onClick={() => bump(1)}
        >
          <svg viewBox="0 0 10 10" width="8" height="8" aria-hidden="true">
            <path d="m2 6.5 3-3 3 3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          className="se-number-field__btn"
          aria-label="减少"
          tabIndex={-1}
          disabled={atMin}
          onClick={() => bump(-1)}
        >
          <svg viewBox="0 0 10 10" width="8" height="8" aria-hidden="true">
            <path d="m2 3.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function isPartialSupply(row: PurchaseRow): boolean {
  return row.supplyStatus === 1 && Number(row.supplyQty) < Number(row.purchaseQty);
}

function shipMethodLabel(method: ShipMethod | undefined): string {
  const found = SHIP_METHOD_OPTIONS.find((item) => item.value === method);
  return found ? found.label : '-';
}

function shipMethodTagType(method: ShipMethod | undefined): 'primary' | 'warning' | 'danger' | 'info' {
  if (method === 1) return 'primary';
  if (method === 2) return 'warning';
  if (method === 3) return 'danger';
  return 'info';
}

function shipInfoText(row: PurchaseRow): string {
  if (row.shipMethod === 1) {
    const text = [row.expressCompany, row.trackingNo].filter(Boolean).join('/');
    return text || '-';
  }
  if (row.shipMethod === 2 || row.shipMethod === 3) {
    const text = [row.contactName, row.contactPhone, row.plateNo].filter(Boolean).join('/');
    return text || '-';
  }
  return '-';
}

function rejectReasonText(row: PurchaseRow): string {
  if (row.rejectReason && row.rejectReason.trim()) return row.rejectReason.trim();
  if (Number(row.supplyStatus) === 5) return '买家取消订单，运营已作废采购单';
  if (Number(row.supplyStatus) === 4) return '（下单后 48 小时未处理，系统自动标记）';
  if (Number(row.supplyStatus) === 6) return '运营已作废采购单';
  if (Number(row.supplyStatus) === 7) return '商家已关闭采购';
  return '-';
}

function buildLabelsPdf(rows: PurchaseRow[]): Blob {
  const clean = (text: string) => text.replace(/[^\x20-\x7e]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const lines: string[] = [];
  rows.forEach((row, index) => {
    if (index > 0) lines.push('');
    lines.push(`Purchase Order: ${clean(row.orderNo || '-')}`);
    lines.push(`Platform Order: ${clean(row.platformOrderNo || '-')}`);
    lines.push(`Ship Method: ${clean(shipMethodLabel(row.shipMethod))}`);
    lines.push(`Ship Info: ${clean(shipInfoText(row))}`);
    lines.push(`Qty: ${row.supplyQty ?? row.purchaseQty}`);
  });
  const content = `BT /F1 12 Tf 40 780 Td 18 TL ${lines
    .map((line, index) => `${index === 0 ? '' : 'T* '}(${line}) Tj`)
    .join(' ')} ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 820] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

export default function SupplyListPage({ rows, setRows }: SupplyListPageProps) {
  const showToast = useToast();

  const [activeTab, setActiveTab] = useState<TabValue>(0);
  const [filters, setFilters] = useState<Filters>(() => createDefaultFilters());
  const [appliedFilters, setAppliedFilters] = useState<Filters>(() => createDefaultFilters());
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [appliedRange, setAppliedRange] = useState({ start: '', end: '' });
  const [sortField, setSortField] = useState<'' | 'item_code'>('');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpText, setJumpText] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setRows((prev) => {
      let changed = false;
      const next = prev.map((row) => {
        if (row.supplyStatus !== 0) return row;
        const orderedAt = parseOrderTimestamp(row.orderTime || '');
        if (!Number.isFinite(orderedAt)) return row;
        const expireAt = orderedAt + TIMEOUT_MS;
        if (expireAt > now) return row;
        changed = true;
        return { ...row, supplyStatus: 4 as const, handleTime: formatDateTime(new Date(expireAt)) };
      });
      return changed ? next : prev;
    });
  }, [now, setRows]);

  const [batchSearchOpen, setBatchSearchOpen] = useState(false);
  const [batchSearchType, setBatchSearchType] = useState('orderNo');
  const [batchSearchValue, setBatchSearchValue] = useState('');

  const [exportOpen, setExportOpen] = useState(false);
  const [exportStatuses, setExportStatuses] = useState<string[]>(['0']);
  const [exportLoading, setExportLoading] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmItems, setConfirmItems] = useState<ConfirmItem[]>([]);
  const [confirmSubmitted, setConfirmSubmitted] = useState(false);
  const [confirmWantShip, setConfirmWantShip] = useState(false);
  const [confirmSecondAction, setConfirmSecondAction] = useState<'only' | 'ship' | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [confirmSaving, setConfirmSaving] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectTargets, setRejectTargets] = useState<PurchaseRow[]>([]);
  const [rejectReasonError, setRejectReasonError] = useState('');
  const [rejectSaving, setRejectSaving] = useState(false);

  const [shipState, setShipState] = useState<ShipState>(EMPTY_SHIP_STATE);
  const [editState, setEditState] = useState<EditShipState>(EMPTY_EDIT_STATE);
  const [editSupplyState, setEditSupplyState] = useState<EditSupplyState>(EMPTY_EDIT_SUPPLY_STATE);

  const isRejectedTab = activeTab === 3;
  const canSelectRows = activeTab === 0 || activeTab === 1;
  const canExpandRows = activeTab === 0 || activeTab === 1 || activeTab === 2;
  const showSupplierRemark = activeTab !== 0;
  const hasShipMethod = (method: ShipMethod) => filters.shipMethods.includes(method);

  /* ===================== 查询与数据处理 ===================== */

  const filteredRows = useMemo(() => {
    const q = appliedFilters;
    let list = rows.filter((row) => {
      if (activeTab === 0) return row.supplyStatus === 0;
      if (activeTab === 1) return row.supplyStatus === 1;
      if (activeTab === 2) return row.supplyStatus === 2;
      return row.supplyStatus === 3 || row.supplyStatus === 4 || row.supplyStatus === 5 || row.supplyStatus === 6 || row.supplyStatus === 7;
    });

    const searchValue = q.searchValue.trim();
    if (searchValue) {
      const tokens = searchValue
        .split(/[\r\n,，;\s]+/)
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);
      list = list.filter((row) => {
        let field = row.orderNo;
        if (q.searchType === 'platformOrderNo') field = row.platformOrderNo;
        if (q.searchType === 'onlineItemCode') field = row.product.onlineCode;
        const source = String(field || '').toLowerCase();
        if (tokens.length <= 1) return source.includes(tokens[0] || '');
        return tokens.some((token) => source.includes(token));
      });
    }

    if (appliedRange.start || appliedRange.end) {
      list = list.filter((row) => {
        let time = row.orderTime;
        if (activeTab === 1) time = row.confirmTime || '';
        if (activeTab === 2) time = row.shipTime || '';
        const day = time.slice(0, 10);
        if (!day) return false;
        if (appliedRange.start && day < appliedRange.start) return false;
        if (appliedRange.end && day > appliedRange.end) return false;
        return true;
      });
    }

    if (activeTab === 2) {
      if (q.shipMethods.length > 0) {
        list = list.filter((row) => row.shipMethod !== undefined && q.shipMethods.includes(row.shipMethod));
      }
      if (q.trackingNo.trim()) {
        const keyword = q.trackingNo.trim().toLowerCase();
        list = list.filter((row) => String(row.trackingNo || '').toLowerCase().includes(keyword));
      }
      if (q.driverInfo.trim()) {
        const keyword = q.driverInfo.trim().toLowerCase();
        list = list.filter((row) =>
          [row.contactPhone, row.plateNo, row.contactName]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(keyword)),
        );
      }
      if (q.deliveryPhone.trim()) {
        const keyword = q.deliveryPhone.trim().toLowerCase();
        list = list.filter((row) => String(row.contactPhone || '').toLowerCase().includes(keyword));
      }
    }

    if (isRejectedTab) {
      if (q.rejectReason.trim()) {
        const keyword = q.rejectReason.trim().toLowerCase();
        list = list.filter((row) => rejectReasonText(row).toLowerCase().includes(keyword));
      }
      if (q.status !== '' && q.status !== null && q.status !== undefined) {
        list = list.filter((row) => Number(row.supplyStatus) === Number(q.status));
      }
    } else if (q.receiptAddress.trim()) {
      const keyword = q.receiptAddress.trim().toLowerCase();
      list = list.filter((row) =>
        [row.receiptAddress.fullName, row.receiptAddress.mobile, row.receiptAddress.detail]
          .join(' ')
          .toLowerCase()
          .includes(keyword),
      );
    }

    if (showSupplierRemark && q.remark.trim()) {
      const keyword = q.remark.trim().toLowerCase();
      list = list.filter((row) => String(row.remark || '').toLowerCase().includes(keyword));
    }

    return list;
  }, [rows, activeTab, appliedFilters, appliedRange, showSupplierRemark, isRejectedTab]);

  const sortedRows = useMemo(() => {
    if (sortField !== 'item_code') return filteredRows;
    return [...filteredRows].sort((a, b) =>
      String(a.product.onlineCode || '').localeCompare(String(b.product.onlineCode || ''), 'zh-CN'),
    );
  }, [filteredRows, sortField]);

  const total = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePageIndex = Math.min(pageIndex, totalPages);
  const pageRows = sortedRows.slice((safePageIndex - 1) * pageSize, safePageIndex * pageSize);
  const selectableRows = sortedRows.filter((row) => (activeTab === 0 ? row.supplyStatus === 0 : row.supplyStatus === 1));
  const selectedRows = selectableRows.filter((row) => selectedIds.includes(row.id));

  const handleQuery = () => {
    setAppliedFilters({ ...filters, shipMethods: [...filters.shipMethods] });
    setAppliedRange({ ...dateRange });
    setPageIndex(1);
  };

  const resetQuery = () => {
    const next = { ...createDefaultFilters(), searchType: filters.searchType };
    setFilters(next);
    setAppliedFilters(next);
    setDateRange({ start: '', end: '' });
    setAppliedRange({ start: '', end: '' });
    setSortField('');
    setPageIndex(1);
    setSelectedIds([]);
    setExpandedIds([]);
  };

  const switchTab = (tab: TabValue) => {
    if (tab === activeTab) return;
    const next = { ...createDefaultFilters(), searchType: filters.searchType };
    setActiveTab(tab);
    setFilters(next);
    setAppliedFilters(next);
    setDateRange({ start: '', end: '' });
    setAppliedRange({ start: '', end: '' });
    setSortField('');
    setPageIndex(1);
    setSelectedIds([]);
    setExpandedIds([]);
  };

  const toggleSort = () => {
    setSortField((prev) => (prev === 'item_code' ? '' : 'item_code'));
    setPageIndex(1);
  };

  const onShipMethodFilterChange = (nextMethods: ShipMethod[]) => {
    setFilters((prev) => ({
      ...prev,
      shipMethods: nextMethods,
      trackingNo: nextMethods.includes(1) ? prev.trackingNo : '',
      driverInfo: nextMethods.includes(2) ? prev.driverInfo : '',
      deliveryPhone: nextMethods.includes(3) ? prev.deliveryPhone : '',
    }));
  };

  /* ===================== 选择与展开 ===================== */

  const toggleRowSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const pageSelectableIds = pageRows
    .filter((row) => (activeTab === 0 ? row.supplyStatus === 0 : row.supplyStatus === 1))
    .map((row) => row.id);
  const pageAllChecked = pageSelectableIds.length > 0 && pageSelectableIds.every((id) => selectedIds.includes(id));
  const pageSomeChecked = pageSelectableIds.some((id) => selectedIds.includes(id));

  const togglePageSelectAll = () => {
    if (pageAllChecked) {
      setSelectedIds((prev) => prev.filter((id) => !pageSelectableIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageSelectableIds])));
    }
  };

  const handleRowClick = (row: PurchaseRow, event: React.MouseEvent<HTMLTableRowElement>) => {
    if (!canExpandRows) return;
    const target = event.target as HTMLElement;
    if (target.closest('.se-checkbox') || target.closest('button') || target.closest('a') || target.closest('.se-copy-pill')) {
      return;
    }
    setExpandedIds((prev) => (prev.includes(row.id) ? [] : [row.id]));
  };

  const copyText = (text: string) => {
    if (!text || text === '-') return;
    const write = async () => {
      try {
        await navigator.clipboard.writeText(text);
        showToast('复制成功');
      } catch {
        try {
          const textarea = document.createElement('textarea');
          textarea.value = text;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
          showToast('复制成功');
        } catch {
          showToast('复制失败', 'error');
        }
      }
    };
    void write();
  };

  const renderCopyPill = (value: string) => {
    const hasValue = Boolean(value);
    const handleCopy = (event: React.MouseEvent | React.KeyboardEvent) => {
      event.stopPropagation();
      if (hasValue) copyText(value);
    };
    return (
      <span
        className={`se-copy-pill${hasValue ? '' : ' is-empty'}`}
        role="button"
        tabIndex={hasValue ? 0 : -1}
        title={hasValue ? '点击复制' : undefined}
        onClick={handleCopy}
        onKeyDown={(event) => {
          if (hasValue && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            handleCopy(event);
          }
        }}
      >
        <span className="se-copy-pill__text">{hasValue ? value : '-'}</span>
        {hasValue ? <Copy size={11} className="se-copy-pill__icon" aria-hidden="true" /> : null}
      </span>
    );
  };

  /* ===================== 批量搜索 ===================== */

  const openBatchSearchDialog = () => {
    setBatchSearchType(filters.searchType);
    setBatchSearchValue('');
    setBatchSearchOpen(true);
  };

  const confirmBatchSearch = () => {
    const normalized = batchSearchValue
      .split(/[\r\n,，;\s]+/)
      .map((item) => item.trim())
      .filter(Boolean)
      .join(',');
    const nextFilters = { ...filters, searchType: batchSearchType, searchValue: normalized };
    setFilters(nextFilters);
    setBatchSearchOpen(false);
    if (normalized) {
      setAppliedFilters({ ...nextFilters, shipMethods: [...nextFilters.shipMethods] });
      setAppliedRange({ ...dateRange });
      setPageIndex(1);
    }
  };

  /* ===================== 导出 ===================== */

  const openExportDialog = () => {
    setExportStatuses([String(activeTab)]);
    setExportOpen(true);
  };

  const exportCheckAll = exportStatuses.length === STATUS_TABS.length;
  const exportIndeterminate = exportStatuses.length > 0 && !exportCheckAll;

  const confirmExport = () => {
    if (exportStatuses.length === 0) {
      showToast('请至少选择一个导出类型', 'warning');
      return;
    }
    setExportLoading(true);
    window.setTimeout(() => {
      setExportLoading(false);
      setExportOpen(false);
      showToast('导出成功');
    }, 500);
  };

  /* ===================== 标签下载 ===================== */

  const handleDownloadLabel = (targetRows: PurchaseRow[]) => {
    if (!targetRows.length) {
      showToast('请先选择商品', 'warning');
      return;
    }
    const blob = buildLabelsPdf(targetRows);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `标签_${formatDate()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('下载成功');
  };

  /* ===================== 确认供货 ===================== */

  const openConfirmDialog = (targetRows: PurchaseRow[], wantShip: boolean) => {
    if (!targetRows.length) return;
    setConfirmItems(
      targetRows.map((row) => ({
        rowId: row.id,
        purchaseItemId: row.id,
        name: row.product.title,
        image: row.product.image,
        attrs: row.product.attrs,
        purchaseQty: row.purchaseQty,
        price: '',
        total: '',
        supplyQty: String(row.purchaseQty),
      })),
    );
    setConfirmWantShip(wantShip);
    setConfirmSubmitted(false);
    setConfirmOpen(true);
  };

  const handleBatchConfirm = (type: 0 | 1) => {
    openConfirmDialog(selectedRows, type === 1);
  };

  const updateConfirmItem = (index: number, updater: (item: ConfirmItem) => ConfirmItem) => {
    setConfirmItems((prev) => prev.map((item, idx) => (idx === index ? updater(item) : item)));
  };

  const updateConfirmPrice = (index: number, next: string) => {
    const price = sanitizePrice(next);
    updateConfirmItem(index, (item) => ({ ...item, price, total: calcTotal(price, item.supplyQty) }));
  };

  const updateConfirmQty = (index: number, next: string) => {
    const supplyQty = sanitizeSupplyQty(next);
    updateConfirmItem(index, (item) => {
      if (parseMoneyInput(item.price) !== null) {
        return { ...item, supplyQty, total: calcTotal(item.price, supplyQty) };
      }
      const derived = calcPrice(item.total, supplyQty);
      return { ...item, supplyQty, price: derived !== null ? derived : item.price };
    });
  };

  const updateConfirmTotal = (index: number, next: string) => {
    const total = sanitizePrice(next);
    updateConfirmItem(index, (item) => {
      if (total.trim() === '') return { ...item, total, price: '' };
      const derived = calcPrice(total, item.supplyQty);
      return { ...item, total, price: derived !== null ? derived : item.price };
    });
  };

  const validateConfirmItems = (): boolean => {
    const hasError = confirmItems.some(
      (item) =>
        priceFieldError(item, false) !== null ||
        moneyFieldError(item.total, '总价') !== null ||
        supplyQtyFieldError(item, true) !== null,
    );
    if (hasError) {
      setConfirmSubmitted(true);
      window.setTimeout(() => {
        const firstError = document.querySelector('.confirm-supply-dialog .se-number-field.is-error');
        firstError?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 30);
      return false;
    }
    return true;
  };

  const doConfirmOnly = () => {
    setConfirmSaving(true);
    window.setTimeout(() => {
      const now = formatDateTime();
      setRows((prev) =>
        prev.map((row) => {
          const item = confirmItems.find((it) => it.rowId === row.id);
          if (!item) return row;
          return {
            ...row,
            supplyStatus: 1,
            supplyQty: Number(item.supplyQty),
            price: item.price.trim() === '' ? null : Number(item.price),
            confirmTime: now,
          };
        }),
      );
      setConfirmSaving(false);
      setConfirmOpen(false);
      setSelectedIds([]);
      showToast('确认有货成功');
    }, 300);
  };

  const doConfirmThenShip = () => {
    const items = confirmItems.map((item) => ({ ...item }));
    setConfirmOpen(false);
    setShipState({
      open: true,
      mode: 'confirmAndShip',
      rowIds: items.map((item) => item.rowId),
      items,
      form: emptyShipForm(),
      errors: {},
      saving: false,
    });
  };

  const requestSubmitConfirm = (action: 'only' | 'ship') => {
    if (!validateConfirmItems()) return;
    const hasPartial = confirmItems.some((item) => Number(item.supplyQty) < item.purchaseQty);
    const hasZeroPrice = confirmItems.some((item) => Number(item.price) === 0);
    const hasEmptyPrice = confirmItems.some((item) => item.price.trim() === '');
    if (hasPartial || hasZeroPrice || hasEmptyPrice) {
      setConfirmSecondAction(action);
      return;
    }
    if (action === 'only') doConfirmOnly();
    else doConfirmThenShip();
  };

  const openRejectDialog = (targetRows: PurchaseRow[]) => {
    if (!targetRows.length) return;
    setRejectTargets(targetRows);
    setRejectReason('');
    setRejectReasonError('');
    setRejectOpen(true);
  };

  const closeRejectDialog = () => {
    if (rejectSaving) return;
    setRejectOpen(false);
    setRejectReason('');
    setRejectReasonError('');
  };

  const submitReject = () => {
    if (!rejectTargets.length) return;
    if (!rejectReason.trim()) {
      setRejectReasonError('请填写驳回原因');
      window.setTimeout(() => {
        document.querySelector<HTMLTextAreaElement>('.reject-dialog textarea')?.focus();
      }, 30);
      return;
    }
    const ids = rejectTargets.map((row) => row.id);
    setRejectSaving(true);
    window.setTimeout(() => {
      const now = formatDateTime();
      setRows((prev) =>
        prev.map((row) =>
          ids.includes(row.id)
            ? {
                ...row,
                supplyStatus: 3,
                rejectReason: rejectReason.trim(),
                handleTime: now,
              }
            : row,
        ),
      );
      setRejectSaving(false);
      setRejectOpen(false);
      setRejectReason('');
      setRejectReasonError('');
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      setExpandedIds((prev) => prev.filter((id) => !ids.includes(id)));
      showToast('驳回成功');
    }, 300);
  };

  /* ===================== 发货 ===================== */

  const openShipDialog = (targetRows: PurchaseRow[], mode: 'single' | 'batch' = 'batch') => {
    if (!targetRows.length) return;
    setShipState({
      open: true,
      mode,
      rowIds: targetRows.map((row) => row.id),
      items: [],
      form: emptyShipForm(),
      errors: {},
      saving: false,
    });
  };

  const validateShipForm = (form: ShipForm): ShipErrors => {
    const errors: ShipErrors = {};
    if (!form.shipMethod) {
      errors.shipMethod = '请选择发货方式';
      return errors;
    }
    if (form.shipMethod === 1) {
      if (!form.expressCompany.trim()) errors.expressCompany = '请选择快递公司';
      if (!form.trackingNo.trim()) errors.trackingNo = '请输入运单号';
    } else if (form.shipMethod === 2) {
      if (!form.contactPhone.trim()) errors.contactPhone = '请输入司机手机号';
    } else if (form.shipMethod === 3) {
      if (!form.contactPhone.trim()) errors.contactPhone = '请输入送货人手机号';
    }
    if (form.shipMethod === 1 || form.shipMethod === 2) {
      const freightError = moneyFieldError(form.freight, '运费');
      if (freightError) errors.freight = freightError;
    }
    return errors;
  };

  const onShipMethodChange = (method: ShipMethod) => {
    setShipState((prev) => ({
      ...prev,
      form: {
        ...prev.form,
        shipMethod: method,
        expressCompany: '',
        trackingNo: '',
        contactName: '',
        contactPhone: '',
        plateNo: '',
        freight: '',
      },
      errors: {},
    }));
  };

  const updateShipForm = (patch: Partial<ShipForm>, errorKey?: keyof ShipErrors) => {
    setShipState((prev) => ({
      ...prev,
      form: { ...prev.form, ...patch },
      errors: errorKey ? { ...prev.errors, [errorKey]: undefined } : prev.errors,
    }));
  };

  const submitShip = () => {
    const errors = validateShipForm(shipState.form);
    if (Object.keys(errors).length > 0) {
      setShipState((prev) => ({ ...prev, errors }));
      return;
    }
    const { mode, rowIds, items, form } = shipState;
    setShipState((prev) => ({ ...prev, saving: true }));
    window.setTimeout(() => {
      const now = formatDateTime();
      setRows((prev) =>
        prev.map((row) => {
          if (!rowIds.includes(row.id)) return row;
          const shipFields = {
            shipMethod: form.shipMethod as ShipMethod,
            expressCompany: form.shipMethod === 1 ? form.expressCompany.trim() : '',
            trackingNo: form.shipMethod === 1 ? form.trackingNo.trim() : '',
            contactName: form.shipMethod === 2 || form.shipMethod === 3 ? form.contactName.trim() : '',
            contactPhone: form.shipMethod === 2 || form.shipMethod === 3 ? form.contactPhone.trim() : '',
            plateNo: form.shipMethod === 2 ? form.plateNo.trim() : '',
            freight:
              (form.shipMethod === 1 || form.shipMethod === 2) && form.freight.trim() !== ''
                ? Number(form.freight)
                : null,
            remark: form.remark.trim() || row.remark,
            shipTime: now,
          };
          if (mode === 'confirmAndShip') {
            const item = items.find((it) => it.rowId === row.id);
            return {
              ...row,
              ...shipFields,
              supplyStatus: 2 as const,
              supplyQty: item ? Number(item.supplyQty) : row.supplyQty,
              price: item ? (item.price.trim() === '' ? null : Number(item.price)) : row.price,
              confirmTime: now,
              handleTime: row.handleTime,
            };
          }
          return { ...row, ...shipFields, supplyStatus: 2 as const };
        }),
      );
      setShipState((prev) => ({ ...prev, saving: false, open: false }));
      setSelectedIds([]);
      showToast(mode === 'confirmAndShip' ? '确认并发货成功' : '发货成功');
    }, 300);
  };

  /* ===================== 修改发货信息 ===================== */

  const openEditShipDialog = (row: PurchaseRow) => {
    if (row.inbound) {
      showToast('产品已入库，不能修改发货信息', 'warning');
      return;
    }
    setEditState({
      open: true,
      rowId: row.id,
      form: {
        shipMethod: row.shipMethod || 1,
        expressCompany: row.expressCompany || '',
        trackingNo: row.trackingNo || '',
        contactName: row.contactName || '',
        contactPhone: row.contactPhone || '',
        plateNo: row.plateNo || '',
        freight: row.freight === null || row.freight === undefined ? '' : String(row.freight),
        remark: row.remark || '',
      },
      errors: {},
      saving: false,
    });
  };

  const onEditShipMethodChange = (method: ShipMethod) => {
    setEditState((prev) => ({
      ...prev,
      form: {
        ...prev.form,
        shipMethod: method,
        expressCompany: '',
        trackingNo: '',
        contactName: '',
        contactPhone: '',
        plateNo: '',
        freight: '',
      },
      errors: {},
    }));
  };

  const updateEditForm = (patch: Partial<ShipForm>, errorKey?: keyof ShipErrors) => {
    setEditState((prev) => ({
      ...prev,
      form: { ...prev.form, ...patch },
      errors: errorKey ? { ...prev.errors, [errorKey]: undefined } : prev.errors,
    }));
  };

  const submitEditShip = () => {
    if (!editState.rowId) {
      showToast('缺少采购商品ID', 'error');
      return;
    }
    const targetRow = rows.find((row) => row.id === editState.rowId);
    if (targetRow?.inbound) {
      setEditState((prev) => ({ ...prev, open: false }));
      showToast('产品已入库，不能修改发货信息', 'warning');
      return;
    }
    const errors = validateShipForm(editState.form);
    if (Object.keys(errors).length > 0) {
      setEditState((prev) => ({ ...prev, errors }));
      return;
    }
    const { rowId, form } = editState;
    setEditState((prev) => ({ ...prev, saving: true }));
    window.setTimeout(() => {
      setRows((prev) =>
        prev.map((row) =>
          row.id === rowId
            ? {
                ...row,
                shipMethod: form.shipMethod as ShipMethod,
                expressCompany: form.shipMethod === 1 ? form.expressCompany.trim() : '',
                trackingNo: form.shipMethod === 1 ? form.trackingNo.trim() : '',
                contactName: form.shipMethod === 2 || form.shipMethod === 3 ? form.contactName.trim() : '',
                contactPhone: form.shipMethod === 2 || form.shipMethod === 3 ? form.contactPhone.trim() : '',
                plateNo: form.shipMethod === 2 ? form.plateNo.trim() : '',
                freight:
                  (form.shipMethod === 1 || form.shipMethod === 2) && form.freight.trim() !== ''
                    ? Number(form.freight)
                    : null,
              }
            : row,
        ),
      );
      setEditState((prev) => ({ ...prev, saving: false, open: false }));
      showToast('修改成功，已同步到采购跟踪');
    }, 300);
  };

  /* ===================== 编辑发货数量与单价 ===================== */

  const openEditSupplyDialog = (row: PurchaseRow) => {
    const price = row.price === null || row.price === undefined ? '' : String(row.price);
    const supplyQty =
      row.supplyQty === null || row.supplyQty === undefined ? String(row.purchaseQty) : String(row.supplyQty);
    setEditSupplyState({
      open: true,
      rowId: row.id,
      name: row.product.title,
      image: row.product.image,
      attrs: row.product.attrs,
      purchaseQty: row.purchaseQty,
      price,
      total: calcTotal(price, supplyQty),
      supplyQty,
      submitted: false,
      saving: false,
    });
  };

  const closeEditSupplyDialog = () => {
    if (editSupplyState.saving) return;
    setEditSupplyState(EMPTY_EDIT_SUPPLY_STATE);
  };

  const submitEditSupply = () => {
    if (!editSupplyState.rowId) return;
    const priceError = priceFieldError(editSupplyState, false);
    const totalError = moneyFieldError(editSupplyState.total, '总价');
    const qtyError = supplyQtyFieldError(editSupplyState, true, '发货数量');
    if (priceError || totalError || qtyError) {
      setEditSupplyState((prev) => ({ ...prev, submitted: true }));
      window.setTimeout(() => {
        const firstError = document.querySelector('.edit-supply-dialog .se-number-field.is-error');
        firstError?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 30);
      return;
    }
    const rowId = editSupplyState.rowId;
    const price = editSupplyState.price.trim() === '' ? null : Number(editSupplyState.price);
    const supplyQty = Number(editSupplyState.supplyQty);
    setEditSupplyState((prev) => ({ ...prev, saving: true }));
    window.setTimeout(() => {
      setRows((prev) =>
        prev.map((row) => (row.id === rowId ? { ...row, price, supplyQty } : row)),
      );
      setEditSupplyState(EMPTY_EDIT_SUPPLY_STATE);
      showToast('修改成功');
    }, 300);
  };

  /* ===================== 列定义 ===================== */

  interface ColumnDef {
    key: string;
    label: React.ReactNode;
    width?: number;
    align?: 'center';
    className?: string;
    headerClassName?: string;
    stickyRight?: boolean;
    render: (row: PurchaseRow) => React.ReactNode;
  }

  const commonOrderColumns: ColumnDef[] = [
    {
      key: 'orderNo',
      label: '采购单号',
      width: 176,
      render: (row) => renderCopyPill(row.orderNo),
    },
    {
      key: 'platformOrderNo',
      label: activeTab === 0 ? '敦煌订单号' : isRejectedTab ? '对应订单号' : '平台订单号',
      width: 140,
      render: (row) => renderCopyPill(row.platformOrderNo),
    },
  ];

  const productColumn: ColumnDef = {
    key: 'product',
    width: 380,
    label: (
      <span className="se-th-product">
        <span>产品信息</span>
        <button
          type="button"
          className="se-sort-link"
          onClick={(event) => {
            event.stopPropagation();
            toggleSort();
          }}
        >
          {sortField === 'item_code' ? '取消排序' : '聚合排序'}
        </button>
      </span>
    ),
    render: (row) => (
      <div className="product-cell">
        {row.product.image ? (
          <img
            className="product-thumb"
            src={resolveProductImage(row.product.image)}
            alt={row.product.title}
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="product-thumb product-thumb--empty" />
        )}
        <div className="product-info">
          <div className="product-name" title={row.product.title}>
            {row.product.title || '-'}
          </div>
          {row.product.attrs.map((attr, index) => (
            <div key={`${attr.label}-${index}`} className="product-attr">
              {attr.label}：{attr.value}
            </div>
          ))}
          {row.product.onlineCode ? (
            <div className="product-online-code">
              <span>线上产品编码：</span>
              {renderCopyPill(row.product.onlineCode)}
            </div>
          ) : null}
        </div>
      </div>
    ),
  };

  const addressColumn: ColumnDef = {
    key: 'address',
    label: '发货地址信息',
    width: 230,
    render: (row) =>
      row.receiptAddress ? (
        <div className="address-cell">
          <div className="address-contact">
            {row.receiptAddress.fullName}
            <span className="address-mobile">{row.receiptAddress.mobile}</span>
          </div>
          <div className="address-detail" title={row.receiptAddress.detail}>
            {row.receiptAddress.detail}
          </div>
        </div>
      ) : (
        <span>-</span>
      ),
  };

  const remarkColumn: ColumnDef = {
    key: 'remark',
    label: '供应商备注',
    width: 160,
    render: (row) => row.remark || '-',
  };

  const soonAnchorId = rows.find((row) => {
    if (row.supplyStatus !== 0) return false;
    const orderedAt = parseOrderTimestamp(row.orderTime || '');
    if (!Number.isFinite(orderedAt)) return false;
    const remaining = orderedAt + TIMEOUT_MS - now;
    return remaining > 0 && remaining <= SOON_TIMEOUT_MS;
  })?.id;

  const tab0Columns: ColumnDef[] = [
    {
      key: 'purchaseQty',
      label: '采购数量',
      width: 90,
      align: 'center',
      render: (row) => row.purchaseQty,
    },
    {
      key: 'supplyQty',
      label: '可提供',
      width: 90,
      align: 'center',
      render: (row) =>
        row.supplyQty === null || row.supplyQty === undefined || String(row.supplyQty) === '' ? '--' : row.supplyQty,
    },
    {
      key: 'price',
      label: '单价',
      width: 100,
      align: 'center',
      render: (row) => formatMoney(row.price ?? null),
    },
    {
      key: 'orderTime',
      label: '下单时间',
      width: 190,
      render: (row) => {
        const orderedAt = parseOrderTimestamp(row.orderTime || '');
        const remaining = Number.isFinite(orderedAt) ? orderedAt + TIMEOUT_MS - now : null;
        const isSoon = remaining !== null && remaining > 0 && remaining <= SOON_TIMEOUT_MS;
        return (
          <div className="order-time-cell">
            <div className="order-time-cell__value">{row.orderTime || '-'}</div>
            {remaining === null || remaining <= 0 ? null : (
              <div
                  className={`order-time-cell__countdown ${isSoon ? 'is-soon' : ''}`}
                  data-annotation-id={isSoon && row.id === soonAnchorId ? 'timeout-soon-rule' : undefined}
                >
                <span>剩余 {formatTimeoutRemaining(remaining)}</span>
                {isSoon ? (
                  <Tag type="danger" className="timeout-soon-tag">
                    <AlertCircle size={11} strokeWidth={2.4} />
                    即将超时
                  </Tag>
                ) : null}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      label: '状态',
      width: 100,
      align: 'center',
      render: () => <Tag type="warning">待确认</Tag>,
    },
  ];

  const tab1Columns: ColumnDef[] = [
    { key: 'purchaseQty', label: '采购数量', width: 90, align: 'center', render: (row) => row.purchaseQty },
    {
      key: 'supplyQty',
      label: '确认数量',
      width: 90,
      align: 'center',
      render: (row) => (row.supplyQty !== null && row.supplyQty !== undefined ? row.supplyQty : '-'),
    },
    {
      key: 'price',
      label: '最终单价',
      width: 100,
      align: 'center',
      render: (row) => formatMoney(row.price ?? null),
    },
    {
      key: 'confirmTotal',
      label: '确认总额',
      width: 110,
      align: 'center',
      render: (row) => {
        if (row.supplyQty === null || row.supplyQty === undefined || row.price === null || row.price === undefined) {
          return '--';
        }
        return formatMoney(Number(row.supplyQty) * Number(row.price));
      },
    },
    { key: 'confirmTime', label: '确认时间', width: 165, render: (row) => row.confirmTime || '-' },
    {
      key: 'status',
      label: '状态',
      width: 100,
      align: 'center',
      render: (row) =>
        isPartialSupply(row) ? <Tag type="warning">部分有货</Tag> : <Tag type="success">已确认</Tag>,
    },
    remarkColumn,
  ];

  const tab2Columns: ColumnDef[] = [
    {
      key: 'shipMethod',
      label: '发货方式',
      width: 110,
      align: 'center',
      render: (row) => (
        <Tag type={shipMethodTagType(row.shipMethod)}>{shipMethodLabel(row.shipMethod)}</Tag>
      ),
    },
    { key: 'shipInfo', label: '运单/司机信息', width: 200, render: (row) => shipInfoText(row) },
    {
      key: 'freight',
      label: '运费',
      width: 90,
      align: 'center',
      render: (row) => formatMoney(row.freight ?? null),
    },
    { key: 'shipTime', label: '发货时间', width: 165, render: (row) => row.shipTime || '-' },
    {
      key: 'status',
      label: '状态',
      width: 100,
      align: 'center',
      render: (row) =>
        row.inbound ? <Tag type="success" effect="plain">已入库</Tag> : <Tag type="success">已发货</Tag>,
    },
    remarkColumn,
  ];

  const tab3Columns: ColumnDef[] = [
    { key: 'purchaseQty', label: '采购数量', width: 90, align: 'center', render: (row) => row.purchaseQty },
    {
      key: 'status',
      label: '状态',
      width: 120,
      align: 'center',
      render: (row) => {
        if (Number(row.supplyStatus) === 3) return <Tag type="danger" effect="plain">已拒绝</Tag>;
        if (Number(row.supplyStatus) === 4) return <Tag type="info" effect="plain">超时未响应</Tag>;
        if (Number(row.supplyStatus) === 5) return <Tag type="danger" effect="dark">买家已取消</Tag>;
        if (Number(row.supplyStatus) === 6) return <Tag type="info" effect="plain">已作废</Tag>;
        if (Number(row.supplyStatus) === 7) return <Tag type="info" effect="plain">已关闭</Tag>;
        return <Tag type="info" effect="plain">已拒绝/超时</Tag>;
      },
    },
    { key: 'rejectReason', label: '驳回/作废/关闭原因', width: 220, render: (row) => rejectReasonText(row) },
    { key: 'orderTime', label: '下单时间', width: 165, render: (row) => row.orderTime || '-' },
    { key: 'handleTime', label: '处理时间', width: 165, render: (row) => row.handleTime || '-' },
    remarkColumn,
  ];

  let columns: ColumnDef[] = [...commonOrderColumns, productColumn, addressColumn];
  if (activeTab === 0) columns = [...columns, ...tab0Columns];
  if (activeTab === 1) columns = [...columns, ...tab1Columns];
  if (activeTab === 2) columns = [...columns, ...tab2Columns];
  if (activeTab === 3) columns = [...columns, ...tab3Columns];

  const colCount = columns.length + (canSelectRows ? 1 : 0);

  const problemConfirmEntries = confirmItems
    .map((item, index) => ({ item, index }))
    .filter(
      ({ item }) =>
        Number(item.supplyQty) < item.purchaseQty ||
        item.price.trim() === '' ||
        Number(item.price) === 0,
    );

  /* ===================== 渲染 ===================== */

  return (
    <div className="se-card se-supply-card">
      <div className="order-status-tabs no-copy" role="tablist">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.value}
            className={`order-status-tab ${activeTab === tab.value ? 'is-active' : ''}`}
            onClick={() => switchTab(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isRejectedTab ? (
        <Alert
          type="warning"
          className="rejected-tab-alert"
          message="已拒绝、超时未响应、买家已取消、已关闭及已作废的采购单集中在此。已拒绝/超时可联系运营重新发布；买家已取消、商家已关闭及已作废不可重新邀约。"
        />
      ) : null}

      <div className="page-query-form">
        <div className="page-query-form__primary">
          <div className="page-query-form__fields">
            <div className="se-query-item">
              <Select
                value={filters.searchType}
                options={SEARCH_TYPE_OPTIONS}
                onChange={(value) => setFilters((prev) => ({ ...prev, searchType: String(value) }))}
                style={{ width: 140 }}
              />
            </div>
            <div className="se-query-item">
              <ClearableInput
                value={filters.searchValue}
                onChange={(value) => setFilters((prev) => ({ ...prev, searchValue: value }))}
                placeholder="双击可批量搜索"
                width={200}
                onDoubleClick={openBatchSearchDialog}
                onEnter={handleQuery}
              />
            </div>
            <div className="se-query-item se-query-item--labeled">
              <span className="se-query-label">{DATE_LABEL[activeTab]}</span>
              <div className="se-daterange">
                <input
                  className="se-daterange__input"
                  value={dateRange.start}
                  placeholder="开始日期"
                  onFocus={(event) => {
                    event.currentTarget.type = 'date';
                  }}
                  onBlur={(event) => {
                    if (!event.currentTarget.value) event.currentTarget.type = 'text';
                  }}
                  onChange={(event) => setDateRange((prev) => ({ ...prev, start: event.target.value }))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') handleQuery();
                  }}
                />
                <span className="se-daterange__sep">至</span>
                <input
                  className="se-daterange__input"
                  value={dateRange.end}
                  placeholder="结束日期"
                  onFocus={(event) => {
                    event.currentTarget.type = 'date';
                  }}
                  onBlur={(event) => {
                    if (!event.currentTarget.value) event.currentTarget.type = 'text';
                  }}
                  onChange={(event) => setDateRange((prev) => ({ ...prev, end: event.target.value }))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') handleQuery();
                  }}
                />
                <CalendarDays className="se-daterange__icon" size={14} strokeWidth={1.8} />
              </div>
            </div>

            {activeTab === 2 ? (
              <>
                <div className="se-query-item se-query-item--labeled">
                  <span className="se-query-label">发货方式</span>
                  <Select
                    multiple
                    clearable
                    placeholder="请选择"
                    value={filters.shipMethods}
                    options={SHIP_METHOD_OPTIONS.map((item) => ({ label: item.label, value: item.value }))}
                    onChange={(value) => onShipMethodFilterChange((value as ShipMethod[]) || [])}
                    style={{ width: 180 }}
                  />
                </div>
                <div className="se-query-item se-query-item--labeled">
                  <span className="se-query-label">国内运单号</span>
                  <ClearableInput
                    value={filters.trackingNo}
                    onChange={(value) => setFilters((prev) => ({ ...prev, trackingNo: value }))}
                    placeholder="国内运单号查询"
                    width={160}
                    disabled={!hasShipMethod(1)}
                    onEnter={handleQuery}
                  />
                </div>
                <div className="se-query-item se-query-item--labeled">
                  <span className="se-query-label">司机信息</span>
                  <ClearableInput
                    value={filters.driverInfo}
                    onChange={(value) => setFilters((prev) => ({ ...prev, driverInfo: value }))}
                    placeholder="司机手机号/车牌查询"
                    width={180}
                    disabled={!hasShipMethod(2)}
                    onEnter={handleQuery}
                  />
                </div>
                <div className="se-query-item se-query-item--labeled">
                  <span className="se-query-label">送货人手机</span>
                  <ClearableInput
                    value={filters.deliveryPhone}
                    onChange={(value) => setFilters((prev) => ({ ...prev, deliveryPhone: value }))}
                    placeholder="送货人手机号查询"
                    width={160}
                    disabled={!hasShipMethod(3)}
                    onEnter={handleQuery}
                  />
                </div>
              </>
            ) : null}

            {isRejectedTab ? (
              <>
                <div className="se-query-item se-query-item--labeled">
                  <span className="se-query-label">驳回/作废/关闭原因</span>
                  <ClearableInput
                    value={filters.rejectReason}
                    onChange={(value) => setFilters((prev) => ({ ...prev, rejectReason: value }))}
                    placeholder="请输入原因关键词"
                    width={160}
                    onEnter={handleQuery}
                  />
                </div>
                <div className="se-query-item se-query-item--labeled">
                  <span className="se-query-label">状态</span>
                  <Select
                    clearable
                    placeholder="全部"
                    value={filters.status === '' ? '' : Number(filters.status)}
                    options={REJECTED_STATUS_OPTIONS.filter((item) => item.value !== '')}
                    onChange={(value) => setFilters((prev) => ({ ...prev, status: value === null || value === undefined ? '' : value }))}
                    style={{ width: 140 }}
                  />
                </div>
              </>
            ) : null}

            {showSupplierRemark ? (
              <div className="se-query-item se-query-item--labeled">
                <span className="se-query-label">供应商备注</span>
                <ClearableInput
                  value={filters.remark}
                  onChange={(value) => setFilters((prev) => ({ ...prev, remark: value }))}
                  placeholder="模糊搜索"
                  width={150}
                  onEnter={handleQuery}
                />
              </div>
            ) : null}

            {!isRejectedTab ? (
              <div className="se-query-item se-query-item--labeled">
                <span className="se-query-label">发货地址</span>
                <ClearableInput
                  value={filters.receiptAddress}
                  onChange={(value) => setFilters((prev) => ({ ...prev, receiptAddress: value }))}
                  placeholder="模糊搜索"
                  width={150}
                  onEnter={handleQuery}
                />
              </div>
            ) : null}
          </div>

          <div className="page-query-form__actions">
            <button type="button" className="se-btn se-btn--primary" onClick={handleQuery}>
              <Search size={13} strokeWidth={2} />
              查询
            </button>
            <button type="button" className="se-btn" onClick={resetQuery}>
              <RefreshCw size={13} strokeWidth={2} />
              重置
            </button>
            <button type="button" className="se-btn se-btn--primary" onClick={openExportDialog}>
              <Download size={13} strokeWidth={2} />
              导出
            </button>
          </div>
        </div>
      </div>

      {canSelectRows && selectedRows.length > 0 ? (
        <div className="batch-bar">
          <span className="batch-bar__count">已选 {selectedRows.length} 个 SKU</span>
          <div className="batch-bar__actions">
            {activeTab === 0 ? (
              <>
                <button type="button" className="se-btn se-btn--primary se-btn--mini" onClick={() => handleBatchConfirm(0)}>
                  <Check size={12} strokeWidth={2.2} />
                  批量确认有货
                </button>
                <button type="button" className="se-btn se-btn--primary se-btn--mini" onClick={() => handleBatchConfirm(1)}>
                  <Truck size={12} strokeWidth={2} />
                  批量确认并发货
                </button>
                <button
                  type="button"
                  className="se-btn se-btn--danger-plain se-btn--mini"
                  onClick={() => openRejectDialog(selectedRows)}
                >
                  <X size={12} strokeWidth={2.2} />
                  批量驳回采购
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="se-btn se-btn--primary se-btn--mini"
                  onClick={() => openShipDialog(selectedRows, 'batch')}
                >
                  <Truck size={12} strokeWidth={2} />
                  批量发货
                </button>
                <button
                  type="button"
                  className="se-btn se-btn--mini"
                  onClick={() => handleDownloadLabel(selectedRows)}
                >
                  <Download size={12} strokeWidth={2} />
                  批量下载标签
                </button>
                <button
                  type="button"
                  className="se-btn se-btn--danger-plain se-btn--mini"
                  onClick={() => openRejectDialog(selectedRows)}
                >
                  <X size={12} strokeWidth={2.2} />
                  批量驳回采购
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}

      <div className="table-wrap">
        <div className="se-table-scroll">
          <table className="se-table supplier-side-table">
            <colgroup>
              {canSelectRows ? <col style={{ width: 48 }} /> : null}
              {columns.map((col) => (
                <col key={col.key} style={col.width ? { width: col.width } : undefined} />
              ))}
            </colgroup>
            <thead>
              <tr>
                {canSelectRows ? (
                  <th className="se-th se-th--check">
                    <SeCheckbox
                      checked={pageAllChecked}
                      indeterminate={!pageAllChecked && pageSomeChecked}
                      onChange={togglePageSelectAll}
                    />
                  </th>
                ) : null}
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`se-th ${col.align === 'center' ? 'is-center' : ''} ${
                      col.headerClassName || ''
                    } ${col.stickyRight ? 'se-sticky-right' : ''}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr className="se-empty-row">
                  <td colSpan={colCount}>
                    <div className="se-empty">暂无数据</div>
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => {
                  const isExpanded = expandedIds.includes(row.id);
                  return (
                    <React.Fragment key={row.id}>
                      <tr className={`se-tr ${isExpanded ? 'is-expanded' : ''}`} onClick={(event) => handleRowClick(row, event)}>
                        {canSelectRows ? (
                          <td className="se-td se-td--check">
                            <SeCheckbox checked={selectedIds.includes(row.id)} onChange={() => toggleRowSelect(row.id)} />
                          </td>
                        ) : null}
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className={`se-td ${col.align === 'center' ? 'is-center' : ''} ${col.className || ''} ${
                              col.stickyRight ? 'se-sticky-right' : ''
                            }`}
                          >
                            {col.render(row)}
                          </td>
                        ))}
                      </tr>
                      {canExpandRows && isExpanded ? (
                        <tr className="se-expand-row">
                          <td colSpan={colCount}>
                            <div className="row-action-bar">
                              {activeTab === 0 ? (
                                <>
                                  <button
                                    type="button"
                                    className="se-btn se-btn--primary se-btn--mini"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openConfirmDialog([row], false);
                                    }}
                                  >
                                    <Check size={12} strokeWidth={2.2} />
                                    确认供货
                                  </button>
                                  <button
                                    type="button"
                                    className="se-btn se-btn--danger-plain se-btn--mini"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openRejectDialog([row]);
                                    }}
                                  >
                                    <X size={12} strokeWidth={2.2} />
                                    驳回采购
                                  </button>
                                </>
                              ) : activeTab === 1 ? (
                                <>
                                  <button
                                    type="button"
                                    className="se-btn se-btn--mini"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openEditSupplyDialog(row);
                                    }}
                                  >
                                    <Pencil size={12} strokeWidth={2} />
                                    编辑
                                  </button>
                                  <button
                                    type="button"
                                    className="se-btn se-btn--primary se-btn--mini"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openShipDialog([row], 'single');
                                    }}
                                  >
                                    <Truck size={12} strokeWidth={2} />
                                    发货
                                  </button>
                                  <button
                                    type="button"
                                    className="se-btn se-btn--primary se-btn--mini"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      handleDownloadLabel([row]);
                                    }}
                                  >
                                    <Download size={12} strokeWidth={2} />
                                    下载标签
                                  </button>
                                  <button
                                    type="button"
                                    className="se-btn se-btn--danger-plain se-btn--mini"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openRejectDialog([row]);
                                    }}
                                  >
                                    <X size={12} strokeWidth={2.2} />
                                    驳回采购
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="se-btn se-btn--mini"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openEditSupplyDialog(row);
                                    }}
                                  >
                                    <Pencil size={12} strokeWidth={2} />
                                    编辑
                                  </button>
                                  <button
                                    type="button"
                                    className="se-btn se-btn--primary se-btn--mini"
                                    disabled={Boolean(row.inbound)}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      openEditShipDialog(row);
                                    }}
                                  >
                                    <Truck size={12} strokeWidth={2} />
                                    修改发货
                                  </button>
                                  {row.inbound ? (
                                    <span className="row-action-hint">产品已入库，不能修改发货信息</span>
                                  ) : null}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div className="table-footer__actions" />
          <div className="table-footer__pagination" style={{ display: total > 0 ? undefined : 'none' }}>
            <span className="se-pagination-total">共 {total} 条</span>
            <Select
              value={pageSize}
              options={PAGE_SIZE_OPTIONS}
              onChange={(value) => {
                setPageSize(Number(value));
                setPageIndex(1);
              }}
              style={{ width: 104 }}
              className="se-page-size"
            />
            <button
              type="button"
              className="se-page-btn se-page-btn--arrow"
              aria-label="上一页"
              disabled={safePageIndex <= 1}
              onClick={() => setPageIndex(Math.max(1, safePageIndex - 1))}
            >
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <path d="M7.5 2.5 4 6l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
              <button
                key={page}
                type="button"
                className={`se-page-btn ${page === safePageIndex ? 'is-active' : ''}`}
                onClick={() => setPageIndex(page)}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              className="se-page-btn se-page-btn--arrow"
              aria-label="下一页"
              disabled={safePageIndex >= totalPages}
              onClick={() => setPageIndex(Math.min(totalPages, safePageIndex + 1))}
            >
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                <path d="m4.5 2.5 3.5 3.5-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <span className="se-pagination-jump">
              前往
              <input
                value={jumpText}
                inputMode="numeric"
                onChange={(event) => setJumpText(event.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    const next = Math.min(totalPages, Math.max(1, Number(jumpText) || 1));
                    setPageIndex(next);
                    setJumpText('');
                  }
                }}
                onBlur={() => {
                  if (jumpText) {
                    const next = Math.min(totalPages, Math.max(1, Number(jumpText) || 1));
                    setPageIndex(next);
                    setJumpText('');
                  }
                }}
              />
              页
            </span>
          </div>
        </div>
      </div>

      {/* ===================== 批量搜索弹窗 ===================== */}
      {batchSearchOpen ? (
        <Modal
          title="批量搜索"
          width={520}
          onClose={() => setBatchSearchOpen(false)}
          footer={
            <>
              <button type="button" className="se-btn" onClick={() => setBatchSearchOpen(false)}>
                取消
              </button>
              <button type="button" className="se-btn se-btn--primary" onClick={confirmBatchSearch}>
                确定
              </button>
            </>
          }
        >
          <div className="batch-search-type-group" role="radiogroup">
            {SEARCH_TYPE_OPTIONS.map((option) => {
              const active = batchSearchType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`se-radio ${active ? 'is-checked' : ''}`}
                  onClick={() => setBatchSearchType(option.value)}
                >
                  <span className="se-radio__inner" />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
          <div className="se-textarea">
            <textarea
              rows={8}
              value={batchSearchValue}
              placeholder="请输入多个内容，用换行/逗号/空格分割，批量搜索不支持模糊查找"
              onChange={(event) => setBatchSearchValue(event.target.value)}
            />
          </div>
        </Modal>
      ) : null}

      {/* ===================== 导出供货列表弹窗 ===================== */}
      {exportOpen ? (
        <Modal
          title="导出供货列表"
          width={460}
          onClose={() => {
            if (!exportLoading) setExportOpen(false);
          }}
          footer={
            <>
              <button
                type="button"
                className="se-btn"
                disabled={exportLoading}
                onClick={() => setExportOpen(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="se-btn se-btn--primary"
                disabled={exportLoading}
                onClick={confirmExport}
              >
                {exportLoading ? '导出中...' : '导出'}
              </button>
            </>
          }
        >
          <div className="export-tip">默认勾选当前页签；多选时导出多个 Sheet（表头按列表不同）。</div>
          <SeCheckbox
            checked={exportCheckAll}
            indeterminate={exportIndeterminate}
            onChange={(next) => setExportStatuses(next ? STATUS_TABS.map((tab) => String(tab.value)) : [])}
            label="全选"
          />
          <div className="export-status-group">
            {STATUS_TABS.map((tab) => {
              const value = String(tab.value);
              return (
                <SeCheckbox
                  key={value}
                  checked={exportStatuses.includes(value)}
                  onChange={(next) =>
                    setExportStatuses((prev) =>
                      next ? Array.from(new Set([...prev, value])) : prev.filter((item) => item !== value),
                    )
                  }
                  label={tab.label}
                />
              );
            })}
          </div>
        </Modal>
      ) : null}

      {/* ===================== 确认供货弹窗 ===================== */}
      {confirmOpen ? (
        <Modal
          title="确认供货"
          width={640}
          maskClosable={false}
          className="supplier-side-dialog confirm-supply-dialog"
          onClose={() => setConfirmOpen(false)}
          footer={
            <>
              <button type="button" className="se-btn" onClick={() => setConfirmOpen(false)}>
                取 消
              </button>
              {!confirmWantShip ? (
                <button
                  type="button"
                  className="se-btn"
                  disabled={confirmSaving}
                  onClick={() => requestSubmitConfirm('only')}
                >
                  {confirmSaving ? '提交中...' : '仅确认有货'}
                </button>
              ) : null}
              <button
                type="button"
                className="se-btn se-btn--primary"
                onClick={() => requestSubmitConfirm('ship')}
              >
                确认有货并去发货
              </button>
            </>
          }
        >
          <Alert type="success" className="confirm-alert" message="请核对商品信息与采购价格，确认是否可供货。" />
          <div className="confirm-section-title">采购商品列表</div>
          {confirmItems.map((item, index) => (
            <div className="confirm-item" key={`${item.purchaseItemId}-${index}`}>
              <div className="product-cell">
                {item.image ? (
                  <img
                    className="product-thumb"
                    src={resolveProductImage(item.image)}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="product-thumb product-thumb--empty" />
                )}
                <div className="product-info">
                  <div className="product-name">{item.name || '-'}</div>
                  {item.attrs.map((attr, idx) => (
                    <div key={`${attr.label}-${idx}`} className="product-attr">
                      {attr.label}：{attr.value}
                    </div>
                  ))}
                  <div className="product-attr">采购数量：{item.purchaseQty}</div>
                </div>
              </div>
              <div className="confirm-item-form" data-annotation-id="supply-price-fields">
                {(() => {
                  const priceError = priceFieldError(item, confirmSubmitted);
                  const totalError = moneyFieldError(item.total, '总价', confirmSubmitted);
                  const qtyError = supplyQtyFieldError(item, confirmSubmitted);
                  return (
                    <>
                      <div className="se-form-item">
                        <label className="se-form-label">单价</label>
                        <div className="se-form-content">
                          <NumberField
                            value={item.price}
                            placeholder="请输入"
                            step={0.01}
                            precision={2}
                            min={0}
                            error={priceError}
                            onChange={(next) => updateConfirmPrice(index, next)}
                          />
                          {priceError ? <div className="se-form-error">{priceError}</div> : null}
                        </div>
                      </div>
                      <div className="se-form-item">
                        <label className="se-form-label se-form-label--required">可供应数量</label>
                        <div className="se-form-content">
                          <NumberField
                            value={item.supplyQty}
                            step={1}
                            precision={0}
                            min={1}
                            max={item.purchaseQty}
                            error={qtyError}
                            onChange={(next) => updateConfirmQty(index, next)}
                          />
                          {qtyError ? <div className="se-form-error">{qtyError}</div> : null}
                        </div>
                      </div>
                      <div className="se-form-item">
                        <label className="se-form-label">总价</label>
                        <div className="se-form-content">
                          <NumberField
                            value={item.total}
                            placeholder="请输入"
                            step={0.01}
                            precision={2}
                            min={0}
                            error={totalError}
                            onChange={(next) => updateConfirmTotal(index, next)}
                          />
                          {totalError ? <div className="se-form-error">{totalError}</div> : null}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          ))}
        </Modal>
      ) : null}

      {/* ===================== 确认供货二次确认 ===================== */}
      {confirmSecondAction ? (
        <Modal
          title="请再次确认"
          width={520}
          maskClosable={false}
          onClose={() => setConfirmSecondAction(null)}
          footer={
            <>
              <button type="button" className="se-btn" onClick={() => setConfirmSecondAction(null)}>
                取消
              </button>
              <button
                type="button"
                className="se-btn se-btn--primary"
                onClick={() => {
                  const action = confirmSecondAction;
                  setConfirmSecondAction(null);
                  if (action === 'only') doConfirmOnly();
                  else doConfirmThenShip();
                }}
              >
                确认提交
              </button>
            </>
          }
        >
          <div className="second-confirm-tip">以下商品信息需要您再次确认：</div>
          <div className="second-confirm-list">
            {problemConfirmEntries.map(({ item, index }) => {
              const partialQty = Number(item.supplyQty) < item.purchaseQty;
              const emptyPrice = item.price.trim() === '';
              const zeroPrice = !emptyPrice && Number(item.price) === 0;
              return (
                <div className="second-confirm-item" key={`${item.rowId}-${index}`}>
                  <div className="second-confirm-product">
                    {item.image ? (
                      <img
                        className="second-confirm-thumb"
                        src={resolveProductImage(item.image)}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="second-confirm-thumb second-confirm-thumb--empty" />
                    )}
                    <div className="second-confirm-product-info">
                      <div className="second-confirm-name" title={item.name}>
                        {item.name || '-'}
                      </div>
                      {item.attrs.length > 0 ? (
                        <div className="second-confirm-attrs">
                          {item.attrs.map((attr) => `${attr.label}：${attr.value}`).join(' / ')}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="second-confirm-issues">
                    {partialQty ? (
                      <div className="second-confirm-issue">
                        可供应数量 {Number(item.supplyQty)}，小于采购数量 {item.purchaseQty}
                      </div>
                    ) : null}
                    {emptyPrice ? <div className="second-confirm-issue">未填写单价</div> : null}
                    {zeroPrice ? <div className="second-confirm-issue">单价为 0</div> : null}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="second-confirm-tip">确认后将按以上信息提交，是否继续？</div>
        </Modal>
      ) : null}

      {/* ===================== 驳回采购弹窗 ===================== */}
      {rejectOpen ? (
        <Modal
          title="驳回采购"
          width={560}
          maskClosable={false}
          className="supplier-side-dialog confirm-supply-dialog reject-dialog"
          onClose={closeRejectDialog}
          footer={
            <>
              <button type="button" className="se-btn" disabled={rejectSaving} onClick={closeRejectDialog}>
                取 消
              </button>
              <button type="button" className="se-btn se-btn--primary" disabled={rejectSaving} onClick={submitReject}>
                {rejectSaving ? '提交中...' : '确认驳回'}
              </button>
            </>
          }
        >
          <Alert type="warning" className="confirm-alert" message="驳回后该采购单将无法恢复，请确认是否继续。" />
          <div className="confirm-section-title">驳回商品列表</div>
          {rejectTargets.map((row) => (
            <div className="confirm-item" key={row.id}>
              <div className="product-cell">
                {row.product.image ? (
                  <img
                    className="product-thumb"
                    src={resolveProductImage(row.product.image)}
                    alt={row.product.title}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="product-thumb product-thumb--empty" />
                )}
                <div className="product-info">
                  <div className="product-name">{row.product.title || '-'}</div>
                  {row.product.attrs.map((attr, idx) => (
                    <div key={`${attr.label}-${idx}`} className="product-attr">
                      {attr.label}：{attr.value}
                    </div>
                  ))}
                  <div className="product-attr">采购数量：{row.purchaseQty}</div>
                  <div className="product-attr">采购单号：{row.orderNo}</div>
                </div>
              </div>
            </div>
          ))}
          <div className="reject-reason-block">
            <div className="reject-reason-label reject-reason-label--required">驳回原因（必填）</div>
            <div className={`se-textarea ${rejectReasonError ? 'is-error' : ''}`}>
              <textarea
                rows={3}
                maxLength={200}
                placeholder="无法供货时填写，例如：已停产 / 无库存 / 价格不匹配等"
                value={rejectReason}
                onChange={(event) => {
                  setRejectReason(event.target.value);
                  if (rejectReasonError && event.target.value.trim()) setRejectReasonError('');
                }}
              />
              <span className="se-textarea-count">{rejectReason.length}/200</span>
            </div>
            {rejectReasonError ? <div className="se-form-error">{rejectReasonError}</div> : null}
          </div>
        </Modal>
      ) : null}

      {/* ===================== 发货弹窗 ===================== */}
      {shipState.open ? (
        <Modal
          title="发货"
          width={480}
          maskClosable={false}
          className="supplier-side-dialog"
          onClose={() => {
            if (!shipState.saving) setShipState((prev) => ({ ...prev, open: false }));
          }}
          footer={
            <>
              <button
                type="button"
                className="se-btn"
                disabled={shipState.saving}
                onClick={() => setShipState((prev) => ({ ...prev, open: false }))}
              >
                取 消
              </button>
              <button
                type="button"
                className="se-btn se-btn--primary"
                disabled={shipState.saving}
                onClick={submitShip}
              >
                {shipState.saving ? '提交中...' : '确认发货'}
              </button>
            </>
          }
        >
          <Alert
            type="warning"
            className="confirm-alert"
            message="提示：发货后请下载发货标签并贴在包裹上，仓库将扫描标签进行入库出库。"
          />
          <div className="se-form se-form--dialog">
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">发货方式</label>
              <div className="se-form-content">
                <Select
                  value={shipState.form.shipMethod ?? ''}
                  options={SHIP_METHOD_OPTIONS.map((item) => ({ label: item.label, value: item.value }))}
                  placeholder="请选择"
                  onChange={(value) => onShipMethodChange(Number(value) as ShipMethod)}
                  style={{ width: '100%' }}
                />
                {shipState.errors.shipMethod ? <div className="se-form-error">{shipState.errors.shipMethod}</div> : null}
              </div>
            </div>
            {shipState.form.shipMethod === 1 ? (
              <>
                <div className="se-form-item">
                  <label className="se-form-label se-form-label--required">快递公司</label>
                  <div className="se-form-content">
                    <Select
                      value={shipState.form.expressCompany}
                      options={EXPRESS_COMPANIES.map((name) => ({ label: name, value: name }))}
                      placeholder="请选择"
                      filterable
                      allowCreate
                      onChange={(value) => updateShipForm({ expressCompany: String(value) }, 'expressCompany')}
                      style={{ width: '100%' }}
                    />
                    {shipState.errors.expressCompany ? (
                      <div className="se-form-error">{shipState.errors.expressCompany}</div>
                    ) : null}
                  </div>
                </div>
                <div className="se-form-item">
                  <label className="se-form-label se-form-label--required">运单号</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={shipState.form.trackingNo}
                      onChange={(value) => updateShipForm({ trackingNo: value }, 'trackingNo')}
                      placeholder="请输入运单号"
                      maxLength={64}
                      width="100%"
                    />
                    {shipState.errors.trackingNo ? (
                      <div className="se-form-error">{shipState.errors.trackingNo}</div>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}
            {shipState.form.shipMethod === 2 ? (
              <>
                <div className="se-form-item">
                  <label className="se-form-label">司机姓名</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={shipState.form.contactName}
                      onChange={(value) => updateShipForm({ contactName: value })}
                      placeholder="请输入司机姓名"
                      maxLength={50}
                      width="100%"
                    />
                  </div>
                </div>
                <div className="se-form-item">
                  <label className="se-form-label se-form-label--required">司机手机号</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={shipState.form.contactPhone}
                      onChange={(value) => updateShipForm({ contactPhone: value }, 'contactPhone')}
                      placeholder="请输入司机手机号"
                      maxLength={20}
                      width="100%"
                    />
                    {shipState.errors.contactPhone ? (
                      <div className="se-form-error">{shipState.errors.contactPhone}</div>
                    ) : null}
                  </div>
                </div>
                <div className="se-form-item">
                  <label className="se-form-label">车牌号</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={shipState.form.plateNo}
                      onChange={(value) => updateShipForm({ plateNo: value })}
                      placeholder="请输入车牌号"
                      maxLength={20}
                      width="100%"
                    />
                  </div>
                </div>
              </>
            ) : null}
            {shipState.form.shipMethod === 3 ? (
              <>
                <div className="se-form-item">
                  <label className="se-form-label">送货人姓名</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={shipState.form.contactName}
                      onChange={(value) => updateShipForm({ contactName: value })}
                      placeholder="请输入送货人姓名"
                      maxLength={50}
                      width="100%"
                    />
                  </div>
                </div>
                <div className="se-form-item">
                  <label className="se-form-label se-form-label--required">送货人手机号</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={shipState.form.contactPhone}
                      onChange={(value) => updateShipForm({ contactPhone: value }, 'contactPhone')}
                      placeholder="请输入送货人手机号"
                      maxLength={20}
                      width="100%"
                    />
                    {shipState.errors.contactPhone ? (
                      <div className="se-form-error">{shipState.errors.contactPhone}</div>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}
            {shipState.form.shipMethod === 1 || shipState.form.shipMethod === 2 ? (
              <div className="se-form-item" data-annotation-id="ship-freight-sync">
                <label className="se-form-label">运费</label>
                <div className="se-form-content">
                  <NumberField
                    value={shipState.form.freight}
                    placeholder="选填"
                    step={0.01}
                    precision={2}
                    min={0}
                    error={shipState.errors.freight}
                    onChange={(value) => updateShipForm({ freight: sanitizePrice(value) }, 'freight')}
                  />
                  {shipState.errors.freight ? (
                    <div className="se-form-error">{shipState.errors.freight}</div>
                  ) : null}
                </div>
              </div>
            ) : null}
            <div className="se-form-item se-form-item--top">
              <label className="se-form-label">备注</label>
              <div className="se-form-content">
                <div className="se-textarea">
                  <textarea
                    rows={2}
                    maxLength={200}
                    placeholder="选填"
                    value={shipState.form.remark}
                    onChange={(event) => updateShipForm({ remark: event.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>
        </Modal>
      ) : null}

      {/* ===================== 编辑发货数量与单价弹窗 ===================== */}
      {editSupplyState.open ? (
        <Modal
          title="编辑供货信息"
          width={560}
          maskClosable={false}
          className="supplier-side-dialog edit-supply-dialog"
          onClose={closeEditSupplyDialog}
          footer={
            <>
              <button
                type="button"
                className="se-btn"
                disabled={editSupplyState.saving}
                onClick={closeEditSupplyDialog}
              >
                取消
              </button>
              <button
                type="button"
                className="se-btn se-btn--primary"
                disabled={editSupplyState.saving}
                onClick={submitEditSupply}
              >
                {editSupplyState.saving ? '保存中...' : '保存'}
              </button>
            </>
          }
        >
          <div className="confirm-item edit-supply-product">
            <div className="product-cell">
              {editSupplyState.image ? (
                <img
                  className="product-thumb"
                  src={resolveProductImage(editSupplyState.image)}
                  alt={editSupplyState.name}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="product-thumb product-thumb--empty" />
              )}
              <div className="product-info">
                <div className="product-name">{editSupplyState.name || '-'}</div>
                {editSupplyState.attrs.map((attr, idx) => (
                  <div key={`${attr.label}-${idx}`} className="product-attr">
                    {attr.label}：{attr.value}
                  </div>
                ))}
                <div className="product-attr">采购数量：{editSupplyState.purchaseQty}</div>
              </div>
            </div>
          </div>
          <div className="se-form se-form--dialog confirm-item-form edit-supply-form" data-annotation-id="supply-price-fields">
            {(() => {
              const priceError = priceFieldError(editSupplyState, editSupplyState.submitted);
              const totalError = moneyFieldError(editSupplyState.total, '总价', editSupplyState.submitted);
              const qtyError = supplyQtyFieldError(editSupplyState, editSupplyState.submitted, '发货数量');
              return (
                <>
                  <div className="se-form-item">
                    <label className="se-form-label">单价</label>
                    <div className="se-form-content">
                      <NumberField
                        value={editSupplyState.price}
                        placeholder="请输入"
                        step={0.01}
                        precision={2}
                        min={0}
                        error={priceError}
                        onChange={(next) =>
                          setEditSupplyState((prev) => {
                            const price = sanitizePrice(next);
                            return { ...prev, price, total: calcTotal(price, prev.supplyQty) };
                          })
                        }
                      />
                      {priceError ? <div className="se-form-error">{priceError}</div> : null}
                    </div>
                  </div>
                  <div className="se-form-item">
                    <label className="se-form-label se-form-label--required">发货数量</label>
                    <div className="se-form-content">
                      <NumberField
                        value={editSupplyState.supplyQty}
                        step={1}
                        precision={0}
                        min={1}
                        max={editSupplyState.purchaseQty}
                        error={qtyError}
                        onChange={(next) =>
                          setEditSupplyState((prev) => {
                            const supplyQty = sanitizeSupplyQty(next);
                            if (parseMoneyInput(prev.price) !== null) {
                              return { ...prev, supplyQty, total: calcTotal(prev.price, supplyQty) };
                            }
                            const derived = calcPrice(prev.total, supplyQty);
                            return { ...prev, supplyQty, price: derived !== null ? derived : prev.price };
                          })
                        }
                      />
                      {qtyError ? <div className="se-form-error">{qtyError}</div> : null}
                    </div>
                  </div>
                  <div className="se-form-item">
                    <label className="se-form-label">总价</label>
                    <div className="se-form-content">
                      <NumberField
                        value={editSupplyState.total}
                        placeholder="请输入"
                        step={0.01}
                        precision={2}
                        min={0}
                        error={totalError}
                        onChange={(next) =>
                          setEditSupplyState((prev) => {
                            const total = sanitizePrice(next);
                            if (total.trim() === '') return { ...prev, total, price: '' };
                            const derived = calcPrice(total, prev.supplyQty);
                            return { ...prev, total, price: derived !== null ? derived : prev.price };
                          })
                        }
                      />
                      {totalError ? <div className="se-form-error">{totalError}</div> : null}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </Modal>
      ) : null}

      {/* ===================== 修改发货信息弹窗 ===================== */}
      {editState.open ? (
        <Modal
          title="修改发货信息"
          width={520}
          maskClosable={false}
          className="supplier-side-dialog"
          onClose={() => {
            if (!editState.saving) setEditState((prev) => ({ ...prev, open: false }));
          }}
          footer={
            <>
              <button
                type="button"
                className="se-btn"
                disabled={editState.saving}
                onClick={() => setEditState((prev) => ({ ...prev, open: false }))}
              >
                取消
              </button>
              <button
                type="button"
                className="se-btn se-btn--primary"
                disabled={editState.saving}
                onClick={submitEditShip}
              >
                {editState.saving ? '提交中...' : '保存并同步'}
              </button>
            </>
          }
        >
          <Alert
            type="warning"
            className="confirm-alert"
            message="提醒：修改后将同步到运营端「采购跟踪」的发货方式、物流信息与运费，并标记「已修改」。切换发货方式时会清空原运单号。"
          />
          <div className="se-form se-form--dialog">
            <div className="se-form-item">
              <label className="se-form-label">采购单号</label>
              <div className="se-form-content">
                <input
                  className="se-plain-input"
                  disabled
                  value={rows.find((row) => row.id === editState.rowId)?.orderNo || ''}
                />
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">发货方式</label>
              <div className="se-form-content">
                <Select
                  value={editState.form.shipMethod ?? ''}
                  options={SHIP_METHOD_OPTIONS.map((item) => ({ label: item.label, value: item.value }))}
                  placeholder="请选择"
                  onChange={(value) => onEditShipMethodChange(Number(value) as ShipMethod)}
                  style={{ width: '100%' }}
                />
                {editState.errors.shipMethod ? <div className="se-form-error">{editState.errors.shipMethod}</div> : null}
              </div>
            </div>
            {editState.form.shipMethod === 1 ? (
              <>
                <div className="se-form-item">
                  <label className="se-form-label se-form-label--required">快递公司</label>
                  <div className="se-form-content">
                    <Select
                      value={editState.form.expressCompany}
                      options={EXPRESS_COMPANIES.map((name) => ({ label: name, value: name }))}
                      placeholder="请选择"
                      filterable
                      allowCreate
                      onChange={(value) => updateEditForm({ expressCompany: String(value) }, 'expressCompany')}
                      style={{ width: '100%' }}
                    />
                    {editState.errors.expressCompany ? (
                      <div className="se-form-error">{editState.errors.expressCompany}</div>
                    ) : null}
                  </div>
                </div>
                <div className="se-form-item">
                  <label className="se-form-label se-form-label--required">国内运单号</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={editState.form.trackingNo}
                      onChange={(value) => updateEditForm({ trackingNo: value }, 'trackingNo')}
                      placeholder="请输入运单号"
                      maxLength={64}
                      width="100%"
                    />
                    {editState.errors.trackingNo ? (
                      <div className="se-form-error">{editState.errors.trackingNo}</div>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}
            {editState.form.shipMethod === 2 ? (
              <>
                <div className="se-form-item">
                  <label className="se-form-label">司机姓名</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={editState.form.contactName}
                      onChange={(value) => updateEditForm({ contactName: value })}
                      placeholder="请输入司机姓名"
                      maxLength={50}
                      width="100%"
                    />
                  </div>
                </div>
                <div className="se-form-item">
                  <label className="se-form-label se-form-label--required">司机手机号</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={editState.form.contactPhone}
                      onChange={(value) => updateEditForm({ contactPhone: value }, 'contactPhone')}
                      placeholder="请输入司机手机号"
                      maxLength={20}
                      width="100%"
                    />
                    {editState.errors.contactPhone ? (
                      <div className="se-form-error">{editState.errors.contactPhone}</div>
                    ) : null}
                  </div>
                </div>
                <div className="se-form-item">
                  <label className="se-form-label">车牌号</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={editState.form.plateNo}
                      onChange={(value) => updateEditForm({ plateNo: value })}
                      placeholder="请输入车牌号"
                      maxLength={20}
                      width="100%"
                    />
                  </div>
                </div>
              </>
            ) : null}
            {editState.form.shipMethod === 3 ? (
              <>
                <div className="se-form-item">
                  <label className="se-form-label">送货人姓名</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={editState.form.contactName}
                      onChange={(value) => updateEditForm({ contactName: value })}
                      placeholder="请输入送货人姓名"
                      maxLength={50}
                      width="100%"
                    />
                  </div>
                </div>
                <div className="se-form-item">
                  <label className="se-form-label se-form-label--required">送货人手机号</label>
                  <div className="se-form-content">
                    <ClearableInput
                      value={editState.form.contactPhone}
                      onChange={(value) => updateEditForm({ contactPhone: value }, 'contactPhone')}
                      placeholder="请输入送货人手机号"
                      maxLength={20}
                      width="100%"
                    />
                    {editState.errors.contactPhone ? (
                      <div className="se-form-error">{editState.errors.contactPhone}</div>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}
            {editState.form.shipMethod === 1 ? (
              <div className="se-form-item" data-annotation-id="edit-ship-freight-sync">
                <label className="se-form-label">运费</label>
                <div className="se-form-content">
                  <NumberField
                    value={editState.form.freight}
                    placeholder="选填"
                    step={0.01}
                    precision={2}
                    min={0}
                    error={editState.errors.freight}
                    onChange={(value) => updateEditForm({ freight: sanitizePrice(value) }, 'freight')}
                  />
                  {editState.errors.freight ? (
                    <div className="se-form-error">{editState.errors.freight}</div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
