import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../virtual-purchase.css';
import '../purchase-management.css';
import { CircleAlert, ChevronDown, ChevronUp, Copy, Download, ImageOff, Plus, Settings, Upload } from 'lucide-react';
import { TopBar } from './TopBar';
import { Select, type SelectOption } from './Select';
import { DateRange } from './DateRange';
import { BatchSearchDialog, Btn, Modal, VoidDialog } from './Dialogs';
import { Checkbox } from './pmUi';
import ManualCostDialog from './ManualCostDialog';
import CreatePurchaseOrderDialog from './CreatePurchaseOrderDialog';
import PurchaseConfigDialog from './PurchaseConfigDialog';
import { VirtualImportDialog } from './VirtualImportDialog';
import UnifiedExportDialog from '../../common/UnifiedExportDialog';
import { VIRTUAL_ORDERS, type VirtualPurchaseRow } from '../data/virtualOrders';
import {
  PURCHASE_LIFECYCLE_LABELS,
  PURCHASE_LIFECYCLE_TABS,
  PURCHASE_METHOD_LABELS,
  PURCHASE_METHOD_OPTIONS,
  TERMINAL_LIFECYCLES,
  abnormalGoodsBreakdown,
  buildVirtualPurchaseRecords,
  createPurchaseRecords,
  getAbnormalGoods,
  hasAbnormalGoods,
  matchLifecycleTab,
  summarizeList,
  type PurchaseLifecycle,
  type PurchaseLifecycleTab,
  type PurchaseMethod,
  type PurchaseRecord,
} from '../data/purchaseManagement';
import {
  getPurchaseConfig,
  savePurchaseConfig,
  type PurchaseConfig,
} from '../data/purchaseConfig';
import {
  createSeedWaybills,
  type Waybill,
} from '../data/freightManagement';

type ToastType = 'success' | 'warning' | 'error' | 'info';

interface ToastState {
  id: number;
  type: ToastType;
  text: string;
}

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { label: '10 条/页', value: 10 },
  { label: '20 条/页', value: 20 },
  { label: '50 条/页', value: 50 },
];

const SEARCH_OPTIONS: SelectOption[] = [
  { label: '采购单号', value: 'orderNo' },
  { label: '平台订单号', value: 'platformOrderNo' },
  { label: '线上产品编码', value: 'productCode' },
  { label: 'SKU规格型号', value: 'skuCode' },
  { label: '国内运单号', value: 'trackingNo' },
];

const SEARCH_FIELD_LABEL: Record<string, string> = {
  orderNo: '采购单号',
  platformOrderNo: '平台订单号',
  productCode: '线上产品编码',
  skuCode: 'SKU规格型号',
  trackingNo: '国内运单号',
};

const METHOD_SELECT_OPTIONS: SelectOption[] = PURCHASE_METHOD_OPTIONS.map((item) => ({
  label: item.label,
  value: item.value,
}));

const LIFECYCLE_TONE: Record<PurchaseLifecycle, string> = {
  purchasing: 'orange',
  completed: 'success',
  archived: 'gray',
  failed: 'danger',
  void: 'danger',
};

const METHOD_TONE: Record<PurchaseMethod, string> = {
  online: 'blue',
  invite: 'warn',
  manual: 'gray',
};

const TAB_PATH_FIRST_FILL =
  'M0 10 C0 4 4 0 10 0 H278 C302 0 316 5 326 14 L354 36 C366 44 378 48 400 48 H0 Z';
const TAB_PATH_OTHER_FILL =
  'M0 48 C22 48 34 44 46 36 L74 14 C84 5 98 0 122 0 H278 C302 0 316 5 326 14 L354 36 C366 44 378 48 400 48 H0 Z';
const TAB_PATH_FIRST_STROKE =
  'M0 10 C0 4 4 0 10 0 H278 C302 0 316 5 326 14 L354 36 C366 44 378 48 400 48';
const TAB_PATH_OTHER_STROKE =
  'M0 48 C22 48 34 44 46 36 L74 14 C84 5 98 0 122 0 H278 C302 0 316 5 326 14 L354 36 C366 44 378 48 400 48';

const TOAST_ICONS: Record<ToastType, React.ReactNode> = {
  success: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#67c23a" />
      <path d="M4.2 8.2l2.6 2.6L11.8 5.6" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  error: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#f56c6c" />
      <path d="M5 5l6 6M11 5l-6 6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  warning: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#e6a23c" />
      <path d="M8 4.2v5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="11.4" r="1" fill="#fff" />
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#909399" />
      <path d="M8 7.2v4.4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="4.8" r="1" fill="#fff" />
    </svg>
  ),
};

function buildPagerItems(totalPages: number, currentPage: number): (number | string)[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  const items: (number | string)[] = [1];
  if (currentPage > 4) items.push('prev-more');
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let page = start; page <= end; page += 1) items.push(page);
  if (currentPage < totalPages - 3) items.push('next-more');
  items.push(totalPages);
  return items;
}

function inDateRange(value: string, range: string[]): boolean {
  if (!range || (!range[0] && !range[1])) return true;
  if (!value) return false;
  const day = String(value).slice(0, 10);
  const start = range[0] || '';
  const end = range[1] || '';
  if (start && day < start) return false;
  if (end && day > end) return false;
  return true;
}

function normalizeBatchSearchValue(value: string): string {
  if (!value) return '';
  return String(value)
    .split(/[\r\n,\s]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .join(',');
}

function matchRecordSearch(record: PurchaseRecord, searchType: string, keyword: string): boolean {
  const normalized = normalizeBatchSearchValue(keyword).toLowerCase();
  if (!normalized) return true;
  const terms = normalized.split(',');
  const fuzzy = terms.length === 1;
  const hit = (fields: string[]) => {
    const lower = fields.map((value) => value.toLowerCase());
    return terms.some((term) => lower.some((field) => (fuzzy ? field.includes(term) : field === term)));
  };
  if (searchType === 'orderNo') return hit([record.orderNo]);
  if (searchType === 'platformOrderNo') return hit(record.goods.map((item) => item.platformOrderNo));
  if (searchType === 'productCode') return hit(record.goods.map((item) => item.productCode));
  if (searchType === 'skuCode') return hit(record.goods.map((item) => item.skuCode));
  if (searchType === 'trackingNo') {
    return hit([record.trackingNo || '', ...record.goods.map((item) => item.trackingNo || '')]);
  }
  return true;
}

function methodSubline(record: PurchaseRecord): string {
  if (record.method === 'online') return record.channel || '-';
  return summarizeList(record.suppliers, '家');
}

function isSystemRecord(record: PurchaseRecord): boolean {
  if (record.id.startsWith('created-')) return false;
  return record.method === 'online' || record.method === 'invite';
}

function formatNowText(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(
    now.getMinutes(),
  )}:${pad(now.getSeconds())}`;
}

export default function PurchaseManagementPage({
  onNavigate,
  onTrackOrder,
  presetOrderNo,
}: {
  onNavigate: (title: string) => void;
  onTrackOrder: (orderNo: string) => void;
  presetOrderNo?: string | null;
}) {
  const [records, setRecords] = useState<PurchaseRecord[]>(() => createPurchaseRecords());
  const [waybills, setWaybills] = useState<Waybill[]>(() => createSeedWaybills(createPurchaseRecords()));
  const [activeTab, setActiveTab] = useState<PurchaseLifecycleTab>('');
  const [searchType, setSearchType] = useState('orderNo');
  const [keyword, setKeyword] = useState(presetOrderNo || '');
  const [method, setMethod] = useState<'' | PurchaseMethod>('');
  const [createdRange, setCreatedRange] = useState<string[]>([]);
  const [abnormalOnly, setAbnormalOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpText, setJumpText] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [crossPageActive, setCrossPageActive] = useState(false);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [selectAllLoading, setSelectAllLoading] = useState(false);

  const [archiveTarget, setArchiveTarget] = useState<PurchaseRecord | null>(null);
  const [voidTarget, setVoidTarget] = useState<PurchaseRecord | null>(null);
  const [completeTarget, setCompleteTarget] = useState<PurchaseRecord | null>(null);
  const [costRecordId, setCostRecordId] = useState<string | null>(null);
  const [batchSyncing, setBatchSyncing] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null);
  const [batchSearchOpen, setBatchSearchOpen] = useState(false);
  const [batchSearchKey, setBatchSearchKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [config, setConfig] = useState<PurchaseConfig>(() => getPurchaseConfig());
  const [exportInitialTemplate, setExportInitialTemplate] = useState('');
  const [virtualRows, setVirtualRows] = useState<VirtualPurchaseRow[]>(() => VIRTUAL_ORDERS.map((row) => ({ ...row })));

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);
  const toastSeq = useRef(0);

  useEffect(() => {
    if (!presetOrderNo) return;
    const target = records.find((record) => record.orderNo === presetOrderNo);
    if (target) setCostRecordId(target.id);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const notify = useCallback((type: ToastType, text: string) => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, type, text });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const copyValue = useCallback(
    (value: string) => {
      const text = String(value || '');
      if (!text || text === '-') return;
      const fallbackCopy = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        } catch {
          // ignore
        }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          () => notify('success', `已复制：${text}`),
          () => {
            fallbackCopy();
            notify('success', `已复制：${text}`);
          },
        );
      } else {
        fallbackCopy();
        notify('success', `已复制：${text}`);
      }
    },
    [notify],
  );

  const nonTabRecords = useMemo(
    () =>
      records.filter((record) => {
        if (method && record.method !== method) return false;
        if (!inDateRange(record.createdAt, createdRange)) return false;
        if (abnormalOnly && !hasAbnormalGoods(record)) return false;
        if (!matchRecordSearch(record, searchType, keyword)) return false;
        return true;
      }),
    [records, method, createdRange, abnormalOnly, searchType, keyword],
  );

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { '': nonTabRecords.length };
    nonTabRecords.forEach((record) => {
      counts[record.lifecycle] = (counts[record.lifecycle] || 0) + 1;
    });
    return counts;
  }, [nonTabRecords]);

  const filteredRecords = useMemo(() => {
    const list = activeTab
      ? nonTabRecords.filter((record) => matchLifecycleTab(record, activeTab))
      : nonTabRecords;
    return [...list].sort((a, b) => {
      const diff = String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
      return sortOrder === 'asc' ? diff : -diff;
    });
  }, [nonTabRecords, activeTab, sortOrder]);

  const total = filteredRecords.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageIndex, totalPages);

  useEffect(() => {
    if (pageIndex > totalPages) setPageIndex(totalPages);
  }, [pageIndex, totalPages]);

  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  const goPage = (page: number) => {
    setPageIndex(Math.min(Math.max(1, page), totalPages));
  };

  const submitJump = () => {
    const num = Number(String(jumpText).trim());
    if (Number.isFinite(num) && num >= 1) {
      goPage(Math.floor(num));
      setJumpText('');
    }
  };

  const pagerItems = useMemo(() => buildPagerItems(totalPages, currentPage), [totalPages, currentPage]);

  const effectiveSelectedCount = crossPageActive ? Math.max(0, total - excludedIds.length) : selectedIds.length;

  const effectiveSelectedIds = useMemo(() => {
    if (crossPageActive) {
      const excluded = new Set(excludedIds);
      return filteredRecords.filter((record) => !excluded.has(record.id)).map((record) => record.id);
    }
    return selectedIds;
  }, [crossPageActive, excludedIds, filteredRecords, selectedIds]);

  const isCurrentPageFullySelected = useMemo(() => {
    if (!pageRows.length) return false;
    if (crossPageActive) return pageRows.every((record) => !excludedIds.includes(record.id));
    const set = new Set(selectedIds);
    return pageRows.every((record) => set.has(record.id));
  }, [pageRows, crossPageActive, excludedIds, selectedIds]);

  const isHeaderAllSelected = isCurrentPageFullySelected;
  const isHeaderIndeterminate = useMemo(() => {
    if (!pageRows.length || isCurrentPageFullySelected) return false;
    if (crossPageActive) {
      const selectedCount = pageRows.filter((record) => !excludedIds.includes(record.id)).length;
      return selectedCount > 0 && selectedCount < pageRows.length;
    }
    const set = new Set(selectedIds);
    const count = pageRows.filter((record) => set.has(record.id)).length;
    return count > 0 && count < pageRows.length;
  }, [pageRows, isCurrentPageFullySelected, crossPageActive, excludedIds, selectedIds]);

  const showCrossPageOption = crossPageActive || isCurrentPageFullySelected;
  const excludedCount = excludedIds.length;

  const resetSelectionState = useCallback(() => {
    setSelectedIds([]);
    setCrossPageActive(false);
    setExcludedIds([]);
    setSelectAllLoading(false);
  }, []);

  const clearSelection = useCallback(() => {
    resetSelectionState();
  }, [resetSelectionState]);

  const syncSelectedFromCrossPage = useCallback(
    (nextExcluded: string[]) => {
      const excluded = new Set(nextExcluded);
      setSelectedIds(filteredRecords.filter((record) => !excluded.has(record.id)).map((record) => record.id));
    },
    [filteredRecords],
  );

  const activateCrossPageSelect = useCallback(() => {
    if (!total) {
      notify('warning', '暂无数据');
      return;
    }
    setSelectAllLoading(true);
    window.setTimeout(() => {
      setSelectAllLoading(false);
      setCrossPageActive(true);
      setExcludedIds([]);
      setSelectedIds(filteredRecords.map((record) => record.id));
    }, 320);
  }, [total, filteredRecords, notify]);

  const deactivateCrossPage = useCallback(() => {
    const excluded = new Set(excludedIds);
    const currentPageIds = pageRows.filter((record) => !excluded.has(record.id)).map((record) => record.id);
    setCrossPageActive(false);
    setExcludedIds([]);
    setSelectedIds(currentPageIds);
  }, [excludedIds, pageRows]);

  const handleCrossPageToggle = useCallback(() => {
    if (selectAllLoading) return;
    if (crossPageActive) deactivateCrossPage();
    else activateCrossPageSelect();
  }, [selectAllLoading, crossPageActive, deactivateCrossPage, activateCrossPageSelect]);

  const handleRowCheckbox = useCallback(
    (recordId: string) => {
      if (crossPageActive) {
        if (excludedIds.includes(recordId)) {
          const next = excludedIds.filter((id) => id !== recordId);
          setExcludedIds(next);
          syncSelectedFromCrossPage(next);
        } else {
          const next = [...excludedIds, recordId];
          setExcludedIds(next);
          syncSelectedFromCrossPage(next);
        }
        return;
      }
      setSelectedIds((prev) => (prev.includes(recordId) ? prev.filter((id) => id !== recordId) : [...prev, recordId]));
    },
    [crossPageActive, excludedIds, syncSelectedFromCrossPage],
  );

  const selectAllCurrentPage = useCallback(
    (select: boolean) => {
      if (crossPageActive) {
        if (select) {
          const pageIds = pageRows.map((record) => record.id);
          const next = excludedIds.filter((id) => !pageIds.includes(id));
          setExcludedIds(next);
          syncSelectedFromCrossPage(next);
        } else {
          const pageIds = pageRows.map((record) => record.id);
          const next = [...excludedIds, ...pageIds.filter((id) => !excludedIds.includes(id))];
          setExcludedIds(next);
          syncSelectedFromCrossPage(next);
        }
        return;
      }
      if (select) {
        setSelectedIds((prev) => {
          const set = new Set(prev);
          pageRows.forEach((record) => set.add(record.id));
          return Array.from(set);
        });
      } else {
        const pageIds = pageRows.map((record) => record.id);
        setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
      }
    },
    [crossPageActive, pageRows, excludedIds, syncSelectedFromCrossPage],
  );

  const handleHeaderCheckboxClick = useCallback(() => {
    if (crossPageActive) {
      if (isHeaderAllSelected || isHeaderIndeterminate || isCurrentPageFullySelected) {
        resetSelectionState();
      } else {
        selectAllCurrentPage(true);
      }
      return;
    }
    const target = !!isHeaderIndeterminate || !isHeaderAllSelected;
    selectAllCurrentPage(target);
  }, [crossPageActive, isHeaderAllSelected, isHeaderIndeterminate, isCurrentPageFullySelected, resetSelectionState, selectAllCurrentPage]);

  const isRowExcluded = (record: PurchaseRecord) => crossPageActive && excludedIds.includes(record.id);
  const isRowSelected = (record: PurchaseRecord) => {
    if (crossPageActive) return !excludedIds.includes(record.id);
    return selectedIds.includes(record.id);
  };

  const resetFilters = () => {
    setActiveTab('');
    setSearchType('orderNo');
    setKeyword('');
    setMethod('');
    setCreatedRange([]);
    setAbnormalOnly(false);
    setSortOrder('desc');
    setPageIndex(1);
    resetSelectionState();
  };

  const confirmArchive = () => {
    if (!archiveTarget) return;
    const targetId = archiveTarget.id;
    setRecords((prev) =>
      prev.map((record) => (record.id === targetId ? { ...record, lifecycle: 'archived' as PurchaseLifecycle } : record)),
    );
    setArchiveTarget(null);
    resetSelectionState();
    notify('success', '归档成功');
  };

  const confirmVoid = (reason: string) => {
    if (!voidTarget) return;
    const targetId = voidTarget.id;
    setRecords((prev) =>
      prev.map((record) =>
        record.id === targetId ? { ...record, lifecycle: 'void' as PurchaseLifecycle, voidReason: reason } : record,
      ),
    );
    setVoidTarget(null);
    resetSelectionState();
    notify('success', '作废成功');
  };

  const confirmComplete = () => {
    if (!completeTarget) return;
    const targetId = completeTarget.id;
    setRecords((prev) =>
      prev.map((record) => (record.id === targetId ? { ...record, lifecycle: 'completed' as PurchaseLifecycle } : record)),
    );
    setCompleteTarget(null);
    resetSelectionState();
    notify('success', '采购单已确认完成');
  };

  const handleSaveConfig = (next: PurchaseConfig) => {
    savePurchaseConfig(next);
    setConfig(next);
    setConfigOpen(false);
    notify('success', '保存成功');
  };

  const submitCost = (next: PurchaseRecord, nextWaybills: Waybill[]) => {
    setRecords((prev) => prev.map((record) => (record.id === next.id ? next : record)));
    setWaybills(nextWaybills);
    setCostRecordId(null);
    resetSelectionState();
    notify('success', '保存成功');
  };

  const selectedSystemRecords = useMemo(
    () =>
      records.filter(
        (record) =>
          effectiveSelectedIds.includes(record.id) &&
          isSystemRecord(record) &&
          !TERMINAL_LIFECYCLES.includes(record.lifecycle),
      ),
    [records, effectiveSelectedIds],
  );

  const handleBatchSync = () => {
    if (!selectedSystemRecords.length) {
      notify('warning', '请先勾选系统采购单');
      return;
    }
    if (batchSyncing) return;
    setBatchSyncing(true);
    window.setTimeout(() => {
      const ids = new Set(selectedSystemRecords.map((record) => record.id));
      const syncedAt = formatNowText();
      setRecords((prev) =>
        prev.map((record) => (ids.has(record.id) ? { ...record, costSyncedAt: syncedAt } : record)),
      );
      setBatchSyncing(false);
      notify('success', `已同步 ${ids.size} 张系统采购单的采购成本`);
    }, 800);
  };

  const handleCreateOrder = (next: PurchaseRecord) => {
    setRecords((prev) => [next, ...prev]);
    setCreateOpen(false);
    setActiveTab('');
    setSortOrder('desc');
    setPageIndex(1);
    notify('success', '采购单已创建');
  };

  const handleImportedRows = (merged: VirtualPurchaseRow[]) => {
    setVirtualRows(merged);
    const nextVirtual = buildVirtualPurchaseRecords(merged);
    setRecords((prev) => [
      ...prev.filter((record) => !(record.id.startsWith('manual-') && !record.id.startsWith('manual-seed-'))),
      ...nextVirtual,
    ]);
    setActiveTab('');
    setSortOrder('desc');
    setPageIndex(1);
    resetSelectionState();
  };

  const openBatchSearch = () => {
    setBatchSearchKey((key) => key + 1);
    setBatchSearchOpen(true);
  };

  const confirmBatchSearch = (payload: { searchType: string; searchValue: string }) => {
    setBatchSearchOpen(false);
    const normalized = normalizeBatchSearchValue(payload.searchValue);
    if (!normalized) return;
    setSearchType(payload.searchType || 'orderNo');
    setKeyword(normalized);
    setPageIndex(1);
    resetSelectionState();
  };

  const openExportDialog = (template: string) => {
    setExportInitialTemplate(template);
    setExportOpen(true);
  };

  const exportSelectedTemplate = () => {
    if (!effectiveSelectedIds.length) {
      notify('warning', '请先勾选需要导出的采购单');
      return;
    }
    openExportDialog('手工采购单导入模板');
  };

  const costRecord = costRecordId ? records.find((record) => record.id === costRecordId) || null : null;
  const searchPlaceholder = `请输入${SEARCH_FIELD_LABEL[searchType] || '关键字'}`;

  return (
    <div className="hd-page pt-page">
      <TopBar activeMenu="采购" onNavigate={onNavigate} />
      <div className="pt-body">
        <div className="pt-breadcrumb">
          <span className="crumb-link">采购</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-link">采购管理</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">采购单管理</span>
        </div>

        <div className="commodity-page logistics-page pm-page">
          <div className="products-card">
            <div className="order-status-tabs commodity-tabs no-copy">
              <div className="tabs-track">
                {PURCHASE_LIFECYCLE_TABS.map((tab, index) => {
                  const active = activeTab === tab.lifecycle;
                  const isFirst = index === 0;
                  const count = tabCounts[tab.lifecycle] || 0;
                  return (
                    <div
                      key={tab.lifecycle || 'all'}
                      className={`tab-item${active ? ' active' : ''}${isFirst ? ' is-first' : ''}`}
                      onClick={() => {
                        setActiveTab(tab.lifecycle);
                        setPageIndex(1);
                        resetSelectionState();
                      }}
                    >
                      {active ? (
                        <svg className="tab-shape" viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true">
                          <defs>
                            <linearGradient id={`pmTabStroke-${index}`} x1="0" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
                              {!isFirst ? <stop offset="0%" stopColor="#f5c4a0" stopOpacity="0" /> : null}
                              {!isFirst ? <stop offset="16%" stopColor="#f5c4a0" stopOpacity="1" /> : null}
                              {isFirst ? <stop offset="0%" stopColor="#f5c4a0" stopOpacity="1" /> : null}
                              <stop offset="84%" stopColor="#f5c4a0" stopOpacity="1" />
                              <stop offset="100%" stopColor="#f5c4a0" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          <path fill="#fff" d={isFirst ? TAB_PATH_FIRST_FILL : TAB_PATH_OTHER_FILL} />
                          <path
                            fill="none"
                            stroke={`url(#pmTabStroke-${index})`}
                            strokeWidth="1"
                            vectorEffect="non-scaling-stroke"
                            d={isFirst ? TAB_PATH_FIRST_STROKE : TAB_PATH_OTHER_STROKE}
                          />
                        </svg>
                      ) : null}
                      {active ? (
                        <span className="tab-icon" aria-hidden="true">
                          <svg width="24" height="24" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="10" fill="#fff1e5" />
                            <circle cx="12" cy="12" r="6" fill="#ff781f" />
                          </svg>
                        </span>
                      ) : null}
                      <span className="tab-title">
                        {tab.label}（{count}）
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="logistics-body">
              <div className="page-query-form search-form">
                <div className="page-query-form__primary">
                  <div className="page-query-form__fields">
                    <div className="pt-query-item">
                      <div className="pt-search-group">
                        <Select
                          value={searchType}
                          options={SEARCH_OPTIONS}
                          width={130}
                          onChange={(value) => {
                            setSearchType(String(value));
                            setPageIndex(1);
                            resetSelectionState();
                          }}
                        />
                        <div className="pt-input-wrap pt-search-input" style={{ width: 260 }}>
                          <input
                            className="pt-input"
                            placeholder={searchPlaceholder}
                            aria-label="关键字搜索"
                            value={keyword}
                            onChange={(event) => {
                              setKeyword(event.target.value);
                              setPageIndex(1);
                              resetSelectionState();
                            }}
                          />
                          {keyword ? (
                            <span
                              className="pt-input-clear"
                              role="button"
                              title="清空"
                              onClick={() => {
                                setKeyword('');
                                setPageIndex(1);
                                resetSelectionState();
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
                            onClick={openBatchSearch}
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
                        options={METHOD_SELECT_OPTIONS}
                        placeholder="全部"
                        width={130}
                        onChange={(value) => {
                          setMethod(String(value) as '' | PurchaseMethod);
                          setPageIndex(1);
                          resetSelectionState();
                        }}
                      />
                    </div>
                    <div className="pt-query-item">
                      <span className="pt-query-label">创建时间</span>
                      <DateRange
                        value={createdRange}
                        width={260}
                        onChange={(range) => {
                          setCreatedRange(range);
                          setPageIndex(1);
                          resetSelectionState();
                        }}
                      />
                    </div>
                    <div className="pt-query-item">
                      <span
                        className={`pt-filter-check${abnormalOnly ? ' is-active' : ''}`}
                        onClick={() => {
                          setAbnormalOnly((prev) => !prev);
                          setPageIndex(1);
                          resetSelectionState();
                        }}
                      >
                        <Checkbox
                          checked={abnormalOnly}
                          onChange={() => {
                            setAbnormalOnly((prev) => !prev);
                            setPageIndex(1);
                            resetSelectionState();
                          }}
                        />
                        <span>含异常商品</span>
                      </span>
                    </div>
                    <div className="pt-query-item">
                      <button type="button" className="pt-btn" onClick={resetFilters}>
                        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                          <path d="M11.8 6.2A5 5 0 1 1 10 2.6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                          <path d="M10.4 1v2.6H7.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>重置</span>
                      </button>
                    </div>
                  </div>
                  <div className="page-query-form__actions">
                    <Btn icon={<Upload size={14} />} onClick={() => setImportOpen(true)}>
                      导入
                    </Btn>
                    <Btn icon={<Download size={14} />} onClick={() => openExportDialog('')}>
                      导出
                    </Btn>
                    <Btn icon={<Settings size={14} />} onClick={() => setConfigOpen(true)}>
                      配置
                    </Btn>
                  </div>
                </div>
              </div>

              <div className="procurement-logistics-table-wrapper pm-table-wrapper">
                {showCrossPageOption ? (
                  <div className="cross-page-select-float">
                    <span
                      className={`header-select-all-trigger${selectAllLoading ? ' is-loading' : ''}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleCrossPageToggle();
                      }}
                    >
                      <Checkbox checked={crossPageActive} onChange={handleCrossPageToggle} />
                    </span>
                    <span
                      className={`cross-page-select-label${selectAllLoading ? ' is-loading' : ''}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleCrossPageToggle();
                      }}
                    >
                      跨页全选 {total} 项
                    </span>
                    {crossPageActive && excludedCount > 0 ? (
                      <span className="excluded-count-tip">已排除 {excludedCount} 项</span>
                    ) : null}
                    {effectiveSelectedCount > 0 ? (
                      <span
                        className="cross-page-clear-selection"
                        onClick={(event) => {
                          event.stopPropagation();
                          clearSelection();
                        }}
                      >
                        取消选中
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <div className="pt-table-scroll">
                  <table className="pt-table pm-table">
                    <colgroup>
                      <col style={{ width: 46 }} />
                      <col style={{ width: 176 }} />
                      <col style={{ width: 118 }} />
                      <col style={{ width: 244 }} />
                      <col style={{ width: 76 }} />
                      <col style={{ width: 96 }} />
                      <col style={{ width: 145 }} />
                      <col style={{ width: 96 }} />
                      <col style={{ width: 158 }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th className="is-center selection-column-cell">
                          <span
                            className="header-select-all-trigger"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleHeaderCheckboxClick();
                            }}
                          >
                            <Checkbox
                              checked={isHeaderAllSelected}
                              indeterminate={isHeaderIndeterminate}
                              onChange={handleHeaderCheckboxClick}
                            />
                          </span>
                        </th>
                        <th>采购单号</th>
                        <th>采购方式</th>
                        <th>采购商品</th>
                        <th className="is-right">计划数量</th>
                        <th className="is-right">实际采购数量</th>
                        <th>采购进度</th>
                        <th>采购人员</th>
                        <th>
                          <button
                            type="button"
                            className="vp-sort-trigger is-active"
                            onClick={() => {
                              setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                              setPageIndex(1);
                            }}
                            aria-label="按创建时间排序"
                          >
                            <span>创建时间</span>
                            {sortOrder === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((record) => {
                        const firstGoods = record.goods[0];
                        const plan = record.planQty;
                        const actual = record.actualQty;
                        const pct = plan > 0 ? Math.round((actual / plan) * 100) : null;
                        const system = isSystemRecord(record);
                        const abnormalGoods = getAbnormalGoods(record);
                        const abnormalBreakdown = abnormalGoods.length ? abnormalGoodsBreakdown(record) : '';
                        const voidReason = record.lifecycle === 'void' ? record.voidReason || '' : '';
                        const statusTagTip = voidReason
                          ? `作废原因：${voidReason}`
                          : system && record.lifecycle === 'purchasing'
                            ? '全部入库后自动完成'
                            : record.lifecycle === 'failed' && abnormalBreakdown
                              ? `全部商品异常：${abnormalBreakdown}`
                              : '';
                        const selected = isRowSelected(record);
                        const excluded = isRowExcluded(record);
                        const hasActions =
                          record.lifecycle === 'purchasing' || record.lifecycle === 'completed';
                        const expanded = expandedRecordId === record.id;
                        return (
                          <React.Fragment key={record.id}>
                          <tr
                            className={`pt-row${excluded ? ' row-selection-excluded' : ''}${expanded ? ' is-expanded' : ''}${hasActions ? ' is-expandable' : ''}`}
                            onClick={() => {
                              if (!hasActions) return;
                              setExpandedRecordId((prev) => (prev === record.id ? null : record.id));
                            }}
                          >
                            <td className="is-center selection-column-cell" onClick={(event) => event.stopPropagation()}>
                              <Checkbox checked={selected} onChange={() => handleRowCheckbox(record.id)} />
                            </td>
                            <td>
                              <span
                                className="pt-copy-pill"
                                role="button"
                                tabIndex={0}
                                title="点击复制"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  copyValue(record.orderNo);
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    copyValue(record.orderNo);
                                  }
                                }}
                              >
                                <span className="pt-copy-pill__text">{record.orderNo || '-'}</span>
                                {record.orderNo ? <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" /> : null}
                              </span>
                              <span
                                className={`pt-status-tag pt-status-tag--${LIFECYCLE_TONE[record.lifecycle]}${statusTagTip ? ' has-reason' : ''}`}
                                tabIndex={statusTagTip ? 0 : undefined}
                              >
                                {PURCHASE_LIFECYCLE_LABELS[record.lifecycle]}
                                {statusTagTip ? (
                                  <>
                                    <CircleAlert size={12} className="pt-status-tag__warn" aria-hidden="true" />
                                    <span className="pt-status-tag__tip" role="tooltip">{statusTagTip}</span>
                                  </>
                                ) : null}
                              </span>
                            </td>
                            <td>
                              <span className={`pt-status-tag pm-method-tag pt-status-tag--${METHOD_TONE[record.method]}`}>
                                {PURCHASE_METHOD_LABELS[record.method]}
                              </span>
                              <div className="pm-method-sub">{methodSubline(record)}</div>
                            </td>
                            <td>
                              <div className="pm-goods-cell">
                                {firstGoods && firstGoods.image ? (
                                  <img
                                    className="pm-goods-thumb"
                                    src={firstGoods.image}
                                    alt={firstGoods.title}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setPreviewSrc(firstGoods.image);
                                    }}
                                  />
                                ) : (
                                  <span className="pm-goods-thumb pm-goods-thumb--empty" aria-hidden="true">
                                    <ImageOff size={16} />
                                  </span>
                                )}
                                <div className="pm-goods-info">
                                  <div className="pm-goods-title" title={firstGoods ? firstGoods.title : ''}>
                                    {firstGoods && firstGoods.title ? firstGoods.title : '-'}
                                  </div>
                                  <div className="pm-goods-count">共 {record.goods.length} 个商品</div>
                                  {abnormalGoods.length ? (
                                    <div className="pm-goods-abnormal">
                                      <CircleAlert size={11} aria-hidden="true" />
                                      <span>
                                        含异常商品 {abnormalGoods.length} 件（{abnormalBreakdown}）
                                      </span>
                                    </div>
                                  ) : null}
                                </div>
                              </div>
                            </td>
                            <td className="is-right">{plan}</td>
                            <td className="is-right">{actual}</td>
                            <td>
                              {pct === null ? (
                                <span className="pm-progress-empty">-</span>
                              ) : (
                                <div className="pm-progress">
                                  <div className="pm-progress-track">
                                    <div
                                      className={`pm-progress-fill${pct >= 100 ? ' is-done' : ''}`}
                                      style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                                    />
                                  </div>
                                  <span className="pm-progress-pct">{pct}%</span>
                                </div>
                              )}
                            </td>
                            <td>{summarizeList(record.purchasers, '人')}</td>
                            <td>{record.createdAt || '-'}</td>
                          </tr>
                          {expanded ? (
                            <tr className="pt-expanded-row">
                              <td colSpan={9}>
                                <div className="row-action-bar">
                                  {system ? (
                                    record.lifecycle === 'void' ? null : (
                                      <>
                                        <button
                                          type="button"
                                          className="pt-action-btn"
                                          onClick={(event) => {
                                            event.stopPropagation();
                                            onTrackOrder(record.orderNo);
                                          }}
                                        >
                                          跟踪
                                        </button>
                                        {record.lifecycle !== 'archived' ? (
                                          <button
                                            type="button"
                                            className="pt-action-btn"
                                            onClick={(event) => {
                                              event.stopPropagation();
                                              setCostRecordId(record.id);
                                            }}
                                          >
                                            维护成本
                                          </button>
                                        ) : null}
                                      </>
                                    )
                                  ) : record.lifecycle === 'purchasing' ? (
                                    <>
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setCostRecordId(record.id);
                                        }}
                                      >
                                        维护成本
                                      </button>
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setCompleteTarget(record);
                                        }}
                                      >
                                        确认完成
                                      </button>
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setArchiveTarget(record);
                                        }}
                                      >
                                        归档
                                      </button>
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setVoidTarget(record);
                                        }}
                                      >
                                        作废
                                      </button>
                                    </>
                                  ) : record.lifecycle === 'completed' ? (
                                    <>
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setCostRecordId(record.id);
                                        }}
                                      >
                                        维护成本
                                      </button>
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setVoidTarget(record);
                                        }}
                                      >
                                        作废
                                      </button>
                                    </>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          ) : null}
                          </React.Fragment>
                        );
                      })}
                      {pageRows.length === 0 ? (
                        <tr className="pt-empty-row">
                          <td colSpan={9}>
                            <div className="pt-empty">暂无数据</div>
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>

                <div className="table-footer">
                  <div className="table-footer__actions">
                    {effectiveSelectedCount > 0 ? (
                      <>
                        <span className="table-footer__selected">已选 {effectiveSelectedCount} 项</span>
                        <button
                          type="button"
                          className="pt-btn cm-btn-batch"
                          disabled={batchSyncing}
                          onClick={handleBatchSync}
                        >
                          {batchSyncing ? '同步中…' : '同步采购成本'}
                        </button>
                        <button type="button" className="pt-btn cm-btn-batch" onClick={exportSelectedTemplate}>
                          导出导入模板
                        </button>
                      </>
                    ) : null}
                  </div>
                  <div className="table-footer__pagination">
                    <div className="pt-pagination">
                      <span className="pt-pagination-total">共 {total} 条</span>
                      <Select
                        value={pageSize}
                        options={PAGE_SIZE_OPTIONS}
                        width={104}
                        onChange={(value) => {
                          setPageSize(Number(value) || 10);
                          setPageIndex(1);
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

      {batchSearchOpen ? (
        <BatchSearchDialog
          key={batchSearchKey}
          searchTypeOptions={SEARCH_OPTIONS}
          initialType={searchType}
          onCancel={() => setBatchSearchOpen(false)}
          onConfirm={confirmBatchSearch}
        />
      ) : null}

      {archiveTarget ? (
        <Modal
          title="归档采购单"
          width={440}
          top="24vh"
          className="pt-row-delete-modal"
          onClose={() => setArchiveTarget(null)}
          footer={
            <div>
              <Btn onClick={() => setArchiveTarget(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmArchive}>确定归档</Btn>
            </div>
          }
        >
          <div className="pt-row-delete-tip">确定要归档这张采购单吗？归档后不再维护该采购单。</div>
        </Modal>
      ) : null}

      {voidTarget ? (
        <VoidDialog
          count={1}
          orderNo={voidTarget.orderNo}
          onClose={() => setVoidTarget(null)}
          onConfirm={confirmVoid}
        />
      ) : null}

      {completeTarget ? (
        <Modal
          title="确认完成采购"
          width={440}
          top="24vh"
          className="pt-row-delete-modal"
          onClose={() => setCompleteTarget(null)}
          footer={
            <div>
              <Btn onClick={() => setCompleteTarget(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmComplete}>确认完成</Btn>
            </div>
          }
        >
          <div className="pt-row-delete-tip">
            确认后采购单状态将变为「采购完成」，本次操作仅流转状态，不涉及成本数据；完成后仍可继续维护成本。
          </div>
        </Modal>
      ) : null}

      {costRecord ? (
        <ManualCostDialog
          key={costRecord.id}
          record={costRecord}
          records={records}
          waybills={waybills}
          onClose={() => setCostRecordId(null)}
          onSubmit={submitCost}
          onSync={() => {
            const syncedAt = formatNowText();
            setRecords((prev) =>
              prev.map((record) =>
                record.id === costRecord.id ? { ...record, costSyncedAt: syncedAt } : record,
              ),
            );
          }}
          onNotify={notify}
          onCopy={copyValue}
          onPreview={setPreviewSrc}
          onOpenRecord={(nextRecordId, nextWaybills) => {
            if (nextWaybills) setWaybills(nextWaybills);
            setCostRecordId(nextRecordId);
          }}
        />
      ) : null}

      {createOpen ? (
        <CreatePurchaseOrderDialog
          existingOrderNos={records.map((record) => record.orderNo)}
          onClose={() => setCreateOpen(false)}
          onCreate={handleCreateOrder}
        />
      ) : null}

      {importOpen ? (
        <VirtualImportDialog
          existingRows={virtualRows}
          onClose={() => setImportOpen(false)}
          onImported={handleImportedRows}
          notify={notify}
        />
      ) : null}

      <UnifiedExportDialog
        open={exportOpen}
        sourcePage="procurement-logistics"
        initialTemplate={exportInitialTemplate || undefined}
        annotationId="export-dialog-mapped"
        onClose={() => setExportOpen(false)}
        onNotify={notify}
      />

      {configOpen ? (
        <PurchaseConfigDialog
          config={config}
          onClose={() => setConfigOpen(false)}
          onSave={handleSaveConfig}
        />
      ) : null}

      {previewSrc ? (
        <div className="pt-img-preview" onClick={() => setPreviewSrc(null)}>
          <img src={previewSrc} alt="" referrerPolicy="no-referrer" />
        </div>
      ) : null}

      {toast ? (
        <div className="pt-toast-wrap" key={toast.id}>
          <div className={`pt-toast pt-toast--${toast.type}`}>
            {TOAST_ICONS[toast.type]}
            <span>{toast.text}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
