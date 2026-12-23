import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '../virtual-purchase.css';
import { Copy, Upload } from 'lucide-react';
import { TopBar } from './TopBar';
import { Select, type SelectOption } from './Select';
import { Modal, Btn } from './Dialogs';
import { VirtualEditDialog } from './VirtualPurchaseEditDialog';
import { VirtualImportDialog } from './VirtualImportDialog';
import { VIRTUAL_ORDERS, type VirtualPurchaseRow } from '../data/virtualOrders';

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
  const [rows, setRows] = useState<VirtualPurchaseRow[]>(() => VIRTUAL_ORDERS.map((row) => ({ ...row })));
  const [keyword, setKeyword] = useState('');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpText, setJumpText] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [editingRow, setEditingRow] = useState<VirtualPurchaseRow | null>(null);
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
    const term = keyword.trim().toLowerCase();
    return rows.filter((row) => {
      if (!term) return true;
      return [row.purchaseOrderNo, row.platformOrderNo, row.productSpec].some((field) =>
        String(field || '').toLowerCase().includes(term),
      );
    });
  }, [rows, keyword]);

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
    setPageIndex(1);
    setSelectedIds([]);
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
    setRows(nextRows);
    setSelectedIds([]);
  };

  const submitEdit = (next: VirtualPurchaseRow) => {
    setRows((prev) => prev.map((row) => (row.id === next.id ? next : row)));
    setEditingRow(null);
    notify('success', '保存成功');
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

  return (
    <div className="hd-page pt-page">
      <TopBar activeMenu="采购" onNavigate={onNavigate} />
      <div className="pt-body">
        <div className="pt-breadcrumb">
          <span className="crumb-link" onClick={() => onNavigate('采购单跟踪')}>采购</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-link" onClick={() => onNavigate('采购单跟踪')}>采购管理</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">虚拟采购单</span>
        </div>

        <div className="commodity-page logistics-page vp-page">
          <div className="products-card">
            <div className="logistics-body">
              <div className="page-query-form vp-query-form">
                <div className="page-query-form__primary">
                  <div className="page-query-form__fields">
                    <div className="pt-query-item">
                      <div className="pt-input-wrap" style={{ width: 400 }}>
                        <input
                          className="pt-input"
                          placeholder="搜索采购单号 / 平台订单号 / 采购产品规格"
                          aria-label="关键字搜索"
                          value={keyword}
                          onChange={(event) => {
                            setKeyword(event.target.value);
                            setPageIndex(1);
                            setSelectedIds([]);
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
                      </div>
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
                    <button type="button" className="pt-btn pt-btn--primary" onClick={() => setImportOpen(true)}>
                      <Upload size={14} aria-hidden="true" />
                      <span>导入虚拟采购单</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="procurement-logistics-table-wrapper vp-table-wrapper">
                <div className="pt-table-scroll">
                  <table className="pt-table vp-table">
                    <colgroup>
                      <col style={{ width: 46 }} />
                      <col style={{ width: 170 }} />
                      <col style={{ width: 165 }} />
                      <col style={{ width: 200 }} />
                      <col style={{ width: 86 }} />
                      <col style={{ width: 225 }} />
                      <col style={{ width: 76 }} />
                      <col style={{ width: 108 }} />
                      <col style={{ width: 108 }} />
                      <col style={{ width: 140 }} />
                      <col style={{ width: 150 }} />
                      <col />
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
                        <th>平台产品信息</th>
                        <th>采购渠道</th>
                        <th>采购货品信息</th>
                        <th className="is-right">采购数量</th>
                        <th className="is-right">采购总额（RMB）</th>
                        <th className="is-right">采购运费（RMB）</th>
                        <th>供应商名称</th>
                        <th>采购时间</th>
                        <th>备注</th>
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
                              <div className="vp-goods-line">在线产品编码：<b>{row.productCode || '-'}</b></div>
                              <div className="vp-goods-line">SKU规格型号：<b>{row.skuCode || '-'}</b></div>
                            </td>
                            <td>{row.platformName || '-'}</td>
                            <td>
                              <div className="vp-goods-line">
                                {row.productSpec || '-'}
                              </div>
                            </td>
                            <td className="is-right">{row.purchaseQty || '-'}</td>
                            <td className="is-right">{row.totalAmount || '-'}</td>
                            <td className="is-right">{row.shippingFee || '-'}</td>
                            <td>{row.supplierName || '-'}</td>
                            <td>{row.purchaseTime || '-'}</td>
                            <td>{row.remark || '-'}</td>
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
                          <td colSpan={13}>
                            <div className="pt-empty">暂无虚拟采购单</div>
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
          title={deleteState.ids.length > 1 ? '批量删除虚拟采购单' : '删除虚拟采购单'}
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
              ? `确定要删除已选的 ${deleteState.ids.length} 条虚拟采购单吗？删除后不可恢复。`
              : `确定要删除虚拟采购单「${deleteState.label}」吗？删除后不可恢复。`}
          </div>
        </Modal>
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
