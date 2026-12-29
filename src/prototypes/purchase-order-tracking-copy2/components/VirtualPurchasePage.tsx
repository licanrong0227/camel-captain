import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../virtual-purchase.css';
import { ChevronDown, ChevronUp, Copy, Info, Plus, Upload } from 'lucide-react';
import { TopBar } from './TopBar';
import { Select, type SelectOption } from './Select';
import { BatchSearchDialog, Modal, Btn } from './Dialogs';
import { DateRange } from './DateRange';
import { VirtualCreateDialog, VirtualEditDialog } from './VirtualPurchaseEditDialog';
import { VirtualImportDialog } from './VirtualImportDialog';
import { ExclaimTip, SHIPPING_FEE_COLUMN_TIP } from './ExclaimTip';
import {
  VIRTUAL_ORDERS,
  nextVirtualCreatedAt,
  sortVirtualRowsByCreatedAt,
  type VirtualPurchaseRow,
} from '../data/virtualOrders';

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

const VIRTUAL_SEARCH_OPTIONS: SelectOption[] = [
  { label: '采购单号', value: 'purchaseOrderNo' },
  { label: '平台订单号', value: 'platformOrderNo' },
  { label: '采购产品规格', value: 'productSpec' },
  { label: '国内运单号', value: 'domesticTrackingNo' },
];

function parseSearchTerms(value: string): string[] {
  return String(value || '')
    .split(/[\r\n,]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

type SortField = 'purchaseTime' | 'createdAt';
type SortOrder = 'desc' | 'asc';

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

function compareByTime(a: VirtualPurchaseRow, b: VirtualPurchaseRow, field: SortField, order: SortOrder): number {
  const av = String(field === 'createdAt' ? a.createdAt : a.purchaseTime || '').trim();
  const bv = String(field === 'createdAt' ? b.createdAt : b.purchaseTime || '').trim();
  if (!av && !bv) return 0;
  if (!av) return 1;
  if (!bv) return -1;
  const diff = av.localeCompare(bv);
  return order === 'asc' ? diff : -diff;
}

function SortIcon({ active, order }: { active: boolean; order: SortOrder }) {
  if (!active) {
    return (
      <svg className="vp-sort-idle" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="M3.8 4.6L6 2.4l2.2 2.2M3.8 7.4L6 9.6l2.2-2.2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return order === 'desc' ? <ChevronDown size={12} /> : <ChevronUp size={12} />;
}

function Checkbox({
  checked,
  indeterminate = false,
  onChange,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
}) {
  return (
    <span
      className={`pt-checkbox${checked ? ' is-checked' : ''}${indeterminate ? ' is-indeterminate' : ''}`}
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      onClick={(event) => {
        event.stopPropagation();
        onChange();
      }}
    >
      {checked ? (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.2 6.2l2.6 2.6L9.8 3.6" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : indeterminate ? (
        <span className="pt-checkbox-minus" />
      ) : null}
    </span>
  );
}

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

export default function VirtualPurchasePage({ onNavigate }: { onNavigate: (title: string) => void }) {
  const [rows, setRows] = useState<VirtualPurchaseRow[]>(() =>
    sortVirtualRowsByCreatedAt(VIRTUAL_ORDERS.map((row) => ({ ...row }))),
  );
  const [keyword, setKeyword] = useState('');
  const [searchType, setSearchType] = useState('purchaseOrderNo');
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchKey, setBatchKey] = useState(0);
  const [purchaseTimeRange, setPurchaseTimeRange] = useState<string[]>([]);
  const [createdTimeRange, setCreatedTimeRange] = useState<string[]>([]);
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpText, setJumpText] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [editingRow, setEditingRow] = useState<VirtualPurchaseRow | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [deleteState, setDeleteState] = useState<{ ids: number[]; label: string } | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);
  const toastSeq = useRef(0);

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

  const filteredRows = useMemo(() => {
    const terms = parseSearchTerms(keyword);
    const matched = rows.filter((row) => {
      if (!inDateRange(row.purchaseTime, purchaseTimeRange)) return false;
      if (!inDateRange(row.createdAt, createdTimeRange)) return false;
      if (!terms.length) return true;
      const field = String((row as unknown as Record<string, unknown>)[searchType] || '').toLowerCase();
      const fuzzy = terms.length === 1;
      return terms.some((term) => (fuzzy ? field.includes(term) : field === term));
    });
    return [...matched].sort((a, b) => compareByTime(a, b, sortField, sortOrder));
  }, [rows, keyword, searchType, purchaseTimeRange, createdTimeRange, sortField, sortOrder]);

  const total = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageIndex, totalPages);

  useEffect(() => {
    if (pageIndex > totalPages) setPageIndex(totalPages);
  }, [pageIndex, totalPages]);

  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  const pageRowIds = useMemo(() => pageRows.map((row) => row.id), [pageRows]);
  const pageSelectedCount = pageRowIds.filter((id) => selectedIds.includes(id)).length;
  const allPageSelected = pageRowIds.length > 0 && pageSelectedCount === pageRowIds.length;
  const somePageSelected = pageSelectedCount > 0 && !allPageSelected;

  const toggleRow = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleAllPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageRowIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageRowIds])));
    }
  };

  const resetFilters = () => {
    setKeyword('');
    setSearchType('purchaseOrderNo');
    setPurchaseTimeRange([]);
    setCreatedTimeRange([]);
    setSortField('createdAt');
    setSortOrder('desc');
    setPageIndex(1);
    setSelectedIds([]);
  };

  const toggleSort = (field: SortField) => {
    if (field === sortField) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
    setPageIndex(1);
  };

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

  const replaceRows = (nextRows: VirtualPurchaseRow[]) => {
    setRows(sortVirtualRowsByCreatedAt(nextRows));
    setSortField('createdAt');
    setSortOrder('desc');
    setSelectedIds([]);
    setPageIndex(1);
  };

  const submitEdit = (next: VirtualPurchaseRow) => {
    setRows((prev) => prev.map((row) => (row.id === next.id ? next : row)));
    setEditingRow(null);
    notify('success', '保存成功');
  };

  const submitCreate = (next: VirtualPurchaseRow) => {
    setRows((prev) => {
      const id = prev.reduce((max, row) => Math.max(max, row.id), 0) + 1;
      const created = { ...next, id, createdAt: nextVirtualCreatedAt(prev) };
      return sortVirtualRowsByCreatedAt([...prev, created]);
    });
    setCreateOpen(false);
    setSortField('createdAt');
    setSortOrder('desc');
    setSelectedIds([]);
    setPageIndex(1);
    notify('success', '创建成功');
  };

  const confirmDelete = () => {
    if (!deleteState) return;
    const removing = new Set(deleteState.ids);
    setRows((prev) => prev.filter((row) => !removing.has(row.id)));
    setSelectedIds((prev) => prev.filter((id) => !removing.has(id)));
    setDeleteState(null);
    notify('success', '删除成功');
  };

  const selectedCount = selectedIds.length;
  const searchPlaceholder = `请输入${VIRTUAL_SEARCH_OPTIONS.find((item) => item.value === searchType)?.label || '关键字'}`;

  return (
    <div className="hd-page pt-page">
      <TopBar activeMenu="采购" onNavigate={onNavigate} />
      <div className="pt-body">
        <div className="pt-breadcrumb">
          <span className="crumb-link" onClick={() => onNavigate('采购单跟踪')}>采购</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-link" onClick={() => onNavigate('采购单跟踪')}>采购管理</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">手工采购</span>
        </div>

        <div className="commodity-page logistics-page vp-page">
          <div className="products-card">
            <div className="logistics-body">
              <div className="vp-purpose-bar" role="note">
                <Info size={16} className="vp-purpose-bar__icon" aria-hidden="true" />
                <span className="vp-purpose-bar__text">
                  <strong>手工采购</strong>
                  用于记录客户通过其他平台或线下采购的采购信息；维护好后，可与系统采购单一起汇总采购成本，方便统一核算。
                </span>
              </div>
              <div className="page-query-form vp-query-form">
                <div className="page-query-form__primary">
                  <div className="page-query-form__fields">
                    <div className="pt-query-item">
                      <div className="pt-search-group">
                        <Select
                          value={searchType}
                          options={VIRTUAL_SEARCH_OPTIONS}
                          width={130}
                          onChange={(v) => {
                            setSearchType(String(v));
                            setPageIndex(1);
                            setSelectedIds([]);
                          }}
                        />
                        <div className="pt-input-wrap pt-search-input" style={{ width: 270 }}>
                          <input
                            className="pt-input"
                            placeholder={searchPlaceholder}
                            aria-label="关键字搜索"
                            value={keyword}
                            onChange={(event) => {
                              setKeyword(event.target.value);
                              setPageIndex(1);
                              setSelectedIds([]);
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
                                setPageIndex(1);
                                setSelectedIds([]);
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
                      <span className="pt-query-label">采购时间</span>
                      <DateRange
                        value={purchaseTimeRange}
                        width={280}
                        onChange={(range) => {
                          setPurchaseTimeRange(range);
                          setPageIndex(1);
                          setSelectedIds([]);
                        }}
                      />
                    </div>
                    <div className="pt-query-item">
                      <span className="pt-query-label">创建时间</span>
                      <DateRange
                        value={createdTimeRange}
                        width={280}
                        onChange={(range) => {
                          setCreatedTimeRange(range);
                          setPageIndex(1);
                          setSelectedIds([]);
                        }}
                      />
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
                    <button type="button" className="pt-btn" onClick={() => setCreateOpen(true)}>
                      <Plus size={14} aria-hidden="true" />
                      <span>手动创建</span>
                    </button>
                    <button type="button" className="pt-btn pt-btn--primary" onClick={() => setImportOpen(true)}>
                      <Upload size={14} aria-hidden="true" />
                      <span>导入手工采购单</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="procurement-logistics-table-wrapper vp-table-wrapper">
                <div className="pt-table-scroll">
                  <table className="pt-table vp-table">
                    <colgroup>
                      <col style={{ width: 46 }} />
                      <col style={{ width: 150 }} />
                      <col style={{ width: 145 }} />
                      <col style={{ width: 140 }} />
                      <col style={{ width: 130 }} />
                      <col style={{ width: 86 }} />
                      <col style={{ width: 190 }} />
                      <col style={{ width: 76 }} />
                      <col style={{ width: 108 }} />
                      <col style={{ width: 108 }} />
                      <col style={{ width: 108 }} />
                      <col style={{ width: 166 }} />
                      <col style={{ width: 135 }} />
                      <col style={{ width: 140 }} />
                      <col style={{ width: 180 }} />
                      <col style={{ width: 150 }} />
                      <col style={{ width: 92 }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th className="is-center">
                          <Checkbox
                            checked={allPageSelected}
                            indeterminate={somePageSelected}
                            onChange={toggleAllPage}
                          />
                        </th>
                        <th>采购单号</th>
                        <th>平台订单号</th>
                        <th>线上产品编码</th>
                        <th>SKU规格型号</th>
                        <th>采购渠道</th>
                        <th>采购货品信息</th>
                        <th className="is-right">采购数量</th>
                        <th className="is-right">采购总额（RMB）</th>
                        <th className="is-right">商品成本（RMB）</th>
                        <th className="is-right">采购运费（RMB）<ExclaimTip text={SHIPPING_FEE_COLUMN_TIP} /></th>
                        <th>国内运单号</th>
                        <th>供应商名称</th>
                        <th>
                          <button
                            type="button"
                            className={`vp-sort-trigger${sortField === 'purchaseTime' ? ' is-active' : ''}`}
                            onClick={() => toggleSort('purchaseTime')}
                            aria-label="按采购时间排序"
                          >
                            <span>采购时间</span>
                            <SortIcon active={sortField === 'purchaseTime'} order={sortOrder} />
                          </button>
                        </th>
                        <th>备注</th>
                        <th>
                          <button
                            type="button"
                            className={`vp-sort-trigger${sortField === 'createdAt' ? ' is-active' : ''}`}
                            onClick={() => toggleSort('createdAt')}
                            aria-label="按创建时间排序"
                          >
                            <span>创建时间</span>
                            <SortIcon active={sortField === 'createdAt'} order={sortOrder} />
                          </button>
                        </th>
                        <th className="vp-op-cell is-center">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((row) => {
                        const selected = selectedIds.includes(row.id);
                        return (
                          <tr key={row.id} className="pt-row">
                            <td className="is-center" onClick={(event) => event.stopPropagation()}>
                              <Checkbox checked={selected} onChange={() => toggleRow(row.id)} />
                            </td>
                            <td>
                              <span
                                className="pt-copy-pill"
                                role="button"
                                tabIndex={0}
                                title="点击复制"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  copyValue(row.purchaseOrderNo);
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    copyValue(row.purchaseOrderNo);
                                  }
                                }}
                              >
                                <span className="pt-copy-pill__text">{row.purchaseOrderNo || '-'}</span>
                                {row.purchaseOrderNo ? <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" /> : null}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`pt-copy-pill${row.platformOrderNo ? '' : ' is-empty'}`}
                                role="button"
                                tabIndex={row.platformOrderNo ? 0 : -1}
                                title={row.platformOrderNo ? '点击复制' : undefined}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  copyValue(row.platformOrderNo);
                                }}
                                onKeyDown={(event) => {
                                  if (row.platformOrderNo && (event.key === 'Enter' || event.key === ' ')) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    copyValue(row.platformOrderNo);
                                  }
                                }}
                              >
                                <span className="pt-copy-pill__text">{row.platformOrderNo || '-'}</span>
                                {row.platformOrderNo ? <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" /> : null}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`pt-copy-pill${row.productCode ? '' : ' is-empty'}`}
                                role="button"
                                tabIndex={row.productCode ? 0 : -1}
                                title={row.productCode ? '点击复制' : undefined}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  copyValue(row.productCode);
                                }}
                                onKeyDown={(event) => {
                                  if (row.productCode && (event.key === 'Enter' || event.key === ' ')) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    copyValue(row.productCode);
                                  }
                                }}
                              >
                                <span className="pt-copy-pill__text">{row.productCode || '-'}</span>
                                {row.productCode ? <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" /> : null}
                              </span>
                            </td>
                            <td>
                              <div className="vp-goods-line">{row.skuCode || '-'}</div>
                            </td>
                            <td>{row.platformName || '-'}</td>
                            <td>
                              <div className="vp-goods-line">
                                {row.productSpec || '-'}
                              </div>
                            </td>
                            <td className="is-right">{row.purchaseQty || '-'}</td>
                            <td className="is-right">{row.totalAmount || '-'}</td>
                            <td className="is-right">{row.goodsCost || '-'}</td>
                            <td className="is-right">{row.shippingFee || '-'}</td>
                            <td>
                              <span
                                className={`pt-copy-pill${row.domesticTrackingNo ? '' : ' is-empty'}`}
                                role="button"
                                tabIndex={row.domesticTrackingNo ? 0 : -1}
                                title={row.domesticTrackingNo ? '点击复制' : undefined}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  copyValue(row.domesticTrackingNo);
                                }}
                                onKeyDown={(event) => {
                                  if (row.domesticTrackingNo && (event.key === 'Enter' || event.key === ' ')) {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    copyValue(row.domesticTrackingNo);
                                  }
                                }}
                              >
                                <span className="pt-copy-pill__text">{row.domesticTrackingNo || '-'}</span>
                                {row.domesticTrackingNo ? <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" /> : null}
                              </span>
                            </td>
                            <td>{row.supplierName || '-'}</td>
                            <td>{row.purchaseTime || '-'}</td>
                            <td>{row.remark || '-'}</td>
                            <td>{row.createdAt || '-'}</td>
                            <td className="vp-op-cell is-center" onClick={(event) => event.stopPropagation()}>
                              <button type="button" className="vp-link-btn" onClick={() => setEditingRow(row)}>
                                编辑
                              </button>
                              <span className="vp-op-sep" aria-hidden="true">|</span>
                              <button
                                type="button"
                                className="vp-link-btn vp-link-btn--danger"
                                onClick={() => setDeleteState({ ids: [row.id], label: row.purchaseOrderNo })}
                              >
                                删除
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {pageRows.length === 0 ? (
                        <tr className="pt-empty-row">
                          <td colSpan={17}>
                            <div className="pt-empty">暂无手工采购单</div>
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>

                <div className="table-footer">
                  <div className="table-footer__actions">
                    {selectedCount > 0 ? (
                      <>
                        <span className="table-footer__selected">已选 {selectedCount} 项</span>
                        <button
                          type="button"
                          className="pt-btn cm-btn-batch"
                          onClick={() => setDeleteState({ ids: [...selectedIds], label: '' })}
                        >
                          批量删除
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

      {editingRow ? (
        <VirtualEditDialog
          key={editingRow.id}
          row={editingRow}
          allRows={rows}
          onClose={() => setEditingRow(null)}
          onSubmit={submitEdit}
        />
      ) : null}

      {createOpen ? (
        <VirtualCreateDialog
          allRows={rows}
          onClose={() => setCreateOpen(false)}
          onSubmit={submitCreate}
        />
      ) : null}

      {importOpen ? (
        <VirtualImportDialog
          existingRows={rows}
          onClose={() => setImportOpen(false)}
          onImported={(merged) => replaceRows(merged)}
          notify={notify}
        />
      ) : null}

      {deleteState ? (
        <Modal
          title={deleteState.ids.length > 1 ? '批量删除手工采购单' : '删除手工采购单'}
          width={440}
          top="24vh"
          className="pt-row-delete-modal"
          onClose={() => setDeleteState(null)}
          footer={
            <div>
              <Btn onClick={() => setDeleteState(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmDelete}>确定删除</Btn>
            </div>
          }
        >
          <div className="pt-row-delete-tip">
            {deleteState.ids.length > 1
              ? `确定要删除已选的 ${deleteState.ids.length} 条手工采购单吗？删除后不可恢复。`
              : `确定要删除手工采购单「${deleteState.label}」吗？删除后不可恢复。`}
          </div>
        </Modal>
      ) : null}

      {batchOpen ? (
        <BatchSearchDialog
          key={batchKey}
          searchTypeOptions={VIRTUAL_SEARCH_OPTIONS}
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
            setSearchType(payload.searchType || 'purchaseOrderNo');
            setKeyword(normalized);
            setPageIndex(1);
            setSelectedIds([]);
          }}
        />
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
