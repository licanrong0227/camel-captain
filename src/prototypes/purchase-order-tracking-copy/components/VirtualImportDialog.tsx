import React, { useEffect, useRef, useState } from 'react';
import { Modal, Btn } from './Dialogs';
import {
  VIRTUAL_TEMPLATE_HEADERS,
  downloadVirtualTemplate,
  validateAmountText,
  validateDateTimeText,
  validateQtyText,
} from './virtualPurchaseTemplate';
import { nextVirtualCreatedAt, virtualRowKey, type VirtualPurchaseRow } from '../data/virtualOrders';

interface ImportRow {
  rowNo: number;
  cells: string[];
}

const VIRTUAL_IMPORT_INITIAL: string[][] = [
  ['', '3246902230001', 'SKU-T0001', '黑-大号', '120', '112', '8', '2', 'SF1234567890', '颜色: 黑色 / 尺寸: 大号', '1688', '测试供应商', '2026-12-23 09:30:00', ''],
  ['VP202612230001', '3246902230002', '', '白-小号', '100', '90', '-5', '0', '', '颜色: 白色 / 尺寸: 小号', '线下采购', '测试供应商', '', ''],
  ['VP202612230002', '3246902230003', 'SKU-T0003', '', '88.888', '80', '', '3', '', '颜色: 粉色 / 尺寸: 中号', '线下采购', '测试供应商', '2026-12-23 14:20:00', ''],
  ['VP202612230003', '', '', '', '59.9', '54', '6', '1', '', '颜色: 蓝色 / 尺寸: 均码', '线下采购', '深圳供应商', '2026-12-22 18:10:00', '加急'],
];

function validateVirtualImportRows(rows: ImportRow[]): string[][][] {
  const rowValues = rows.map((row) => row.cells.map((cell) => String(cell ?? '').trim()));
  const duplicateByRow = new Map<number, { col: number; message: string }>();

  rowValues.forEach((values, rowIndex) => {
    const purchaseOrderNo = values[0] || '';
    if (!purchaseOrderNo) return;
    const hasPlatformInfo = Boolean(values[1] || values[2] || values[3]);
    const productSpec = values[9] || '';
    if (!hasPlatformInfo && !productSpec) return;
    const key = virtualRowKey({
      purchaseOrderNo,
      platformOrderNo: values[1] || '',
      productCode: values[2] || '',
      skuCode: values[3] || '',
      productSpec,
    });
    const firstIndex = rowValues.findIndex((other, index) => {
      if (index >= rowIndex) return false;
      const otherPurchaseOrderNo = other[0] || '';
      if (!otherPurchaseOrderNo) return false;
      const otherHasPlatformInfo = Boolean(other[1] || other[2] || other[3]);
      if (!otherHasPlatformInfo && !(other[9] || '')) return false;
      return (
        virtualRowKey({
          purchaseOrderNo: otherPurchaseOrderNo,
          platformOrderNo: other[1] || '',
          productCode: other[2] || '',
          skuCode: other[3] || '',
          productSpec: other[9] || '',
        }) === key
      );
    });
    if (firstIndex !== -1) {
      duplicateByRow.set(rowIndex, {
        col: hasPlatformInfo ? 3 : 9,
        message: `与第 ${rows[firstIndex].rowNo} 行数据重复`,
      });
    }
  });

  return rows.map((row, rowIndex) =>
    row.cells.map((raw, colIndex) => {
      const value = String(raw ?? '').trim();
      const errors: string[] = [];
      if (colIndex === 0) {
        if (!value) errors.push('必填项，不能为空');
      } else if (colIndex === 4) {
        const err = validateAmountText(value, true);
        if (err) errors.push(err);
      } else if (colIndex === 5) {
        const err = validateAmountText(value, false);
        if (err) errors.push(err);
      } else if (colIndex === 6) {
        const err = validateAmountText(value, false);
        if (err) errors.push(err);
      } else if (colIndex === 7) {
        const err = validateQtyText(value, true);
        if (err) errors.push(err);
      } else if (colIndex === 9) {
        if (!value) errors.push('必填项，不能为空');
      } else if (colIndex === 12) {
        const err = validateDateTimeText(value, false);
        if (err) errors.push(err);
      }
      const duplicate = duplicateByRow.get(rowIndex);
      if (duplicate && duplicate.col === colIndex) errors.push(duplicate.message);
      return errors;
    }),
  );
}

function cellsToVirtualRow(cells: string[]): Omit<VirtualPurchaseRow, 'id' | 'createdAt'> {
  const values = cells.map((cell) => String(cell ?? '').trim());
  return {
    purchaseOrderNo: values[0] || '',
    platformOrderNo: values[1] || '',
    productCode: values[2] || '',
    skuCode: values[3] || '',
    totalAmount: values[4] || '',
    goodsCost: values[5] || '',
    shippingFee: values[6] || '',
    purchaseQty: values[7] || '',
    domesticTrackingNo: values[8] || '',
    productSpec: values[9] || '',
    platformName: values[10] || '',
    supplierName: values[11] || '',
    purchaseAccount: '',
    purchaseTime: (values[12] || '').replace('T', ' '),
    remark: values[13] || '',
  };
}

function mergeImportedRows(
  existingRows: VirtualPurchaseRow[],
  cellsRows: string[][],
  existingAction: 'skip' | 'overwrite',
): VirtualPurchaseRow[] {
  const merged = existingRows.map((row) => ({ ...row }));
  let nextId = existingRows.reduce((max, row) => Math.max(max, row.id), 0) + 1;
  const createdAt = nextVirtualCreatedAt(existingRows);
  cellsRows.forEach((cells) => {
    const candidate = cellsToVirtualRow(cells);
    const key = virtualRowKey(candidate);
    const existingIndex = merged.findIndex((row) => virtualRowKey(row) === key);
    if (existingIndex !== -1) {
      const zeroAmount =
        Number(candidate.totalAmount || 0) === 0 && Number(candidate.shippingFee || 0) === 0;
      if (existingAction === 'overwrite' || zeroAmount) {
        merged[existingIndex] = {
          ...candidate,
          createdAt: merged[existingIndex].createdAt,
          purchaseTime: candidate.purchaseTime || merged[existingIndex].purchaseTime,
          id: merged[existingIndex].id,
        };
      }
      return;
    }
    merged.push({ ...candidate, id: nextId, createdAt });
    nextId += 1;
  });
  return merged;
}

function VirtualImportErrorDialog({
  existingRows,
  existingAction,
  onClose,
  onInvalid,
  onSuccess,
}: {
  existingRows: VirtualPurchaseRow[];
  existingAction: 'skip' | 'overwrite';
  onClose: () => void;
  onInvalid: (count: number) => void;
  onSuccess: (merged: VirtualPurchaseRow[]) => void;
}) {
  const [rows, setRows] = useState<ImportRow[]>(() =>
    VIRTUAL_IMPORT_INITIAL.map((cells, index) => ({ rowNo: index + 2, cells: [...cells] })),
  );
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const errors = validateVirtualImportRows(rows);
  const errorCount = errors.reduce(
    (total, row) => total + row.reduce((sum, cellErrors) => sum + cellErrors.length, 0),
    0,
  );

  const updateCell = (rowIndex: number, colIndex: number, value: string) => {
    setRows((prev) =>
      prev.map((row, r) =>
        r === rowIndex ? { ...row, cells: row.cells.map((cell, c) => (c === colIndex ? value : cell)) } : row,
      ),
    );
  };

  const confirmDeleteRow = () => {
    if (deleteIndex === null) return;
    setRows((prev) => prev.filter((_, index) => index !== deleteIndex));
    setDeleteIndex(null);
  };

  const handleReimport = () => {
    if (errorCount > 0) {
      onInvalid(errorCount);
      return;
    }
    onSuccess(mergeImportedRows(existingRows, rows.map((row) => row.cells), existingAction));
  };

  const deleteRowNo = deleteIndex === null ? 0 : (rows[deleteIndex]?.rowNo ?? 0);
  const deleteOrderNo = deleteIndex === null ? '' : (rows[deleteIndex]?.cells[0] || '').trim();

  return (
    <>
      <Modal
        title={rows.length === 0 ? '导入补录采购单' : errorCount > 0 ? '导入校验未通过' : '导入校验通过'}
        width={1320}
        top="6vh"
        className="pt-import-error-modal vp-import-error-modal"
        onClose={onClose}
        footer={
          <div>
            <Btn onClick={onClose}>关闭</Btn>
            <Btn type="primary" disabled={rows.length === 0} onClick={handleReimport}>重新导入</Btn>
          </div>
        }
      >
        <div
          className={`import-error-summary${rows.length > 0 && errorCount === 0 ? ' is-success' : ''}`}
          data-annotation-id="virtual-import-validation-rules"
        >
          {rows.length === 0
            ? '数据行已全部删除，请关闭弹窗后重新选择文件导入。'
            : errorCount > 0
              ? `共 ${rows.length} 行数据，发现 ${errorCount} 处错误，请直接修改标红单元格后点击「重新导入」。`
              : `共 ${rows.length} 行数据，错误已全部修正，点击「重新导入」即可完成导入。`}
        </div>
        <div className="import-error-table-wrap">
          <table className="import-error-table vp-import-error-table">
            <colgroup>
              <col style={{ width: 46 }} />
              <col style={{ width: 32 }} />
              <col style={{ width: 112 }} />
              <col style={{ width: 106 }} />
              <col style={{ width: 88 }} />
              <col style={{ width: 88 }} />
              <col style={{ width: 78 }} />
              <col style={{ width: 74 }} />
              <col style={{ width: 58 }} />
              <col style={{ width: 54 }} />
              <col style={{ width: 84 }} />
              <col style={{ width: 104 }} />
              <col style={{ width: 60 }} />
              <col style={{ width: 76 }} />
              <col style={{ width: 124 }} />
              <col />
            </colgroup>
            <thead>
              <tr>
                <th className="import-error-op">操作</th>
                <th className="import-error-rowno">行号</th>
                {VIRTUAL_TEMPLATE_HEADERS.map((header) => (
                  <th key={header}>{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={VIRTUAL_TEMPLATE_HEADERS.length + 2} className="import-error-empty">
                    暂无数据行
                  </td>
                </tr>
              ) : null}
              {rows.map((row, rowIndex) => (
                <tr key={row.rowNo}>
                  <td className="import-error-op">
                    <button type="button" className="import-error-delete" onClick={() => setDeleteIndex(rowIndex)}>
                      删除
                    </button>
                  </td>
                  <td className="import-error-rowno">{row.rowNo}</td>
                  {row.cells.map((cell, colIndex) => {
                    const cellErrors = errors[rowIndex][colIndex];
                    const hasError = cellErrors.length > 0;
                    return (
                      <td key={colIndex} className={hasError ? 'is-error' : ''}>
                        <input
                          className={`import-error-input${hasError ? ' is-error' : ''}`}
                          value={cell}
                          placeholder={hasError ? '（空）' : ''}
                          aria-label={`第 ${row.rowNo} 行 ${VIRTUAL_TEMPLATE_HEADERS[colIndex]}`}
                          onChange={(event) => updateCell(rowIndex, colIndex, event.target.value)}
                        />
                        {cellErrors.map((reason) => (
                          <span key={reason} className="import-error-reason">
                            {reason}
                          </span>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
      {deleteIndex !== null ? (
        <Modal
          title="删除行数据"
          width={440}
          top="24vh"
          className="pt-row-delete-modal"
          onClose={() => setDeleteIndex(null)}
          footer={
            <div>
              <Btn onClick={() => setDeleteIndex(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmDeleteRow}>确定删除</Btn>
            </div>
          }
        >
          <div className="pt-row-delete-tip">
            {`确定删除第 ${deleteRowNo} 行${deleteOrderNo ? `（采购单号：${deleteOrderNo}）` : ''}数据吗？删除后该行将不再参与本次导入。`}
          </div>
        </Modal>
      ) : null}
    </>
  );
}

export function VirtualImportDialog({
  existingRows,
  onClose,
  onImported,
  notify,
}: {
  existingRows: VirtualPurchaseRow[];
  onClose: () => void;
  onImported: (rows: VirtualPurchaseRow[]) => void;
  notify: (type: 'success' | 'warning' | 'error' | 'info', text: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [existingAction, setExistingAction] = useState<'skip' | 'overwrite'>('skip');
  const [errorOpen, setErrorOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const submit = () => {
    if (!file) {
      notify('warning', '请选择Excel文件');
      return;
    }
    setLoading(true);
    timerRef.current = window.setTimeout(() => {
      setLoading(false);
      setErrorOpen(true);
    }, 700);
  };

  return (
    <>
      <Modal
        title="导入补录采购单"
        width={420}
        top="6vh"
        className="pt-import-modal"
        onClose={onClose}
        footer={
          <div>
            <Btn onClick={onClose}>取消</Btn>
            <Btn type="primary" loading={loading} disabled={loading} onClick={submit}>确定</Btn>
          </div>
        }
      >
        <div className="cm-import-dialog__body">
          <div className="cm-import-notice" role="note">
            <span className="cm-import-notice-icon" aria-hidden="true">!</span>
            <span>
              系统订单的采购可前往「
              <a className="cm-import-notice-link" href="/prototypes/my-order-split-merge/">
                我的订单
              </a>
              」页面，通过「导出」选择系统模板「补录采购单导入模板」，按订单维度导出模板，在导出的模板基础上编辑后再导入。
            </span>
          </div>
          <div className="cm-import-panel">
            <div className="cm-import-excel-icon" aria-hidden="true">
              <svg width="58" height="68" viewBox="0 0 58 68" fill="none">
                <path d="M8 4h28l14 14v42a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#fff" stroke="#e4e7ed" strokeWidth="1.5" />
                <path d="M36 4v10a4 4 0 0 0 4 4h10" fill="#f5f7fa" stroke="#e4e7ed" strokeWidth="1.5" />
                <rect x="10" y="28" width="28" height="22" rx="5" fill="#fff" stroke="#d9f0dd" strokeWidth="1.5" />
                <line x1="18" y1="44" x2="30" y2="44" stroke="#e4e7ed" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="18" y1="39" x2="30" y2="39" stroke="#e4e7ed" strokeWidth="1.5" strokeLinecap="round" />
                <rect x="4" y="24" width="24" height="24" rx="5" fill="#3fbf5f" />
                <path d="M10 30l12 12M22 30L10 42" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </div>
            <div className="cm-import-upload">
              <button
                type="button"
                className="pt-btn pt-btn--primary cm-import-select-btn"
                onClick={() => inputRef.current && inputRef.current.click()}
              >
                选择Excel文件
              </button>
              <input
                ref={inputRef}
                type="file"
                accept=".xls,.xlsx"
                className="pt-hidden-file"
                onChange={(event) => {
                  const picked = event.target.files && event.target.files[0];
                  if (picked) setFile(picked);
                  event.target.value = '';
                }}
              />
            </div>
            {file ? <span className="cm-import-filename">{file.name}</span> : null}
            <a
              className="cm-btn-template"
              href="javascript:void(0)"
              download="补录采购单导入模板.xls"
              onClick={(event) => {
                event.preventDefault();
                downloadVirtualTemplate('补录采购单导入模板.xls');
              }}
            >
              下载模板
            </a>
          </div>
          <div className="cm-import-existing">
            <span className="cm-import-existing-label">已存在的数据</span>
            <div role="radiogroup" className="pt-radio-group cm-import-existing-options">
              {(
                [
                  { value: 'skip', label: '跳过' },
                  { value: 'overwrite', label: '覆盖' },
                ] as const
              ).map((option) => {
                const checked = existingAction === option.value;
                return (
                  <label
                    key={option.value}
                    role="radio"
                    aria-checked={checked}
                    className={`pt-radio${checked ? ' is-checked' : ''}`}
                    onClick={() => setExistingAction(option.value)}
                  >
                    <span className={`pt-radio-inner${checked ? ' is-checked' : ''}`} />
                    <span className="pt-radio-label">{option.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
          {existingAction === 'skip' ? (
            <div className="cm-import-existing-hint">采购总额和采购运费为 0 时视为无数据，选择「跳过」也会直接覆盖已有数据。</div>
          ) : null}
        </div>
      </Modal>
      {errorOpen ? (
        <VirtualImportErrorDialog
          existingRows={existingRows}
          existingAction={existingAction}
          onClose={() => setErrorOpen(false)}
          onInvalid={(count) => notify('warning', `仍有 ${count} 处错误，请修改后重新导入`)}
          onSuccess={(merged) => {
            setErrorOpen(false);
            notify('success', '导入成功');
            onImported(merged);
            onClose();
          }}
        />
      ) : null}
    </>
  );
}
