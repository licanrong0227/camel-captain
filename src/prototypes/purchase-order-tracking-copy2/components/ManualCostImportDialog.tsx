import React, { useEffect, useRef, useState } from 'react';
import { Btn, Modal } from './Dialogs';
import { validateAmountText, validateDateTimeText, validateQtyText } from './virtualPurchaseTemplate';
import type { PurchaseGoodsItem } from '../data/purchaseManagement';

type ToastType = 'success' | 'warning' | 'error' | 'info';
export type CostImportExistingAction = 'skip' | 'overwrite';

export interface CostImportOrder {
  purchaseTime: string;
  trackingNo: string;
}

export interface CostImportRow {
  rowNo: number;
  key: string;
  title: string;
  platformOrderNo: string;
  productCode: string;
  skuCode: string;
  productSpec: string;
  planQty: string;
  actualQty: string;
  unitPrice: string;
  goodsCost: string;
}

export interface CostImportPayload {
  order: CostImportOrder;
  rows: CostImportRow[];
  existingAction: CostImportExistingAction;
}

type EditableField = 'actualQty' | 'unitPrice' | 'goodsCost';

interface OrderErrors {
  purchaseTime: string[];
}

interface RowErrors {
  actualQty: string[];
  unitPrice: string[];
  goodsCost: string[];
}

const INITIAL_ORDER: CostImportOrder = {
  purchaseTime: '2026-12-28 09:15:00',
  trackingNo: 'SF1234567890001',
};

const IMPORT_COST_DEMO_VALUES: { actualQty: string; unitPrice: string; goodsCost: string }[] = [
  { actualQty: '2', unitPrice: '12.5', goodsCost: '25.00' },
  { actualQty: '0', unitPrice: '8.333', goodsCost: '10.00' },
  { actualQty: '5', unitPrice: '', goodsCost: 'abc' },
  { actualQty: '1', unitPrice: '10', goodsCost: '10.00' },
];

function buildInitialRows(goods: PurchaseGoodsItem[]): CostImportRow[] {
  return goods.map((item, index) => {
    const demo = IMPORT_COST_DEMO_VALUES[Math.min(index, IMPORT_COST_DEMO_VALUES.length - 1)];
    return {
      rowNo: index + 2,
      key: item.key,
      title: item.title,
      platformOrderNo: item.platformOrderNo,
      productCode: item.productCode,
      skuCode: item.skuCode,
      productSpec: item.productSpec,
      planQty: String(item.planQty ?? ''),
      actualQty: demo.actualQty,
      unitPrice: demo.unitPrice,
      goodsCost: demo.goodsCost,
    };
  });
}

function validateOrder(order: CostImportOrder): OrderErrors {
  const timeError = validateDateTimeText(order.purchaseTime, false);
  return {
    purchaseTime: timeError ? [timeError] : [],
  };
}

function validateRows(rows: CostImportRow[]): RowErrors[] {
  return rows.map((row) => {
    const qtyError = validateQtyText(row.actualQty, false);
    const priceError = validateAmountText(row.unitPrice, false);
    const costError = validateAmountText(row.goodsCost, false);
    const actualQtyErrors: string[] = [];
    if (qtyError) {
      actualQtyErrors.push(qtyError);
    } else if (String(row.actualQty ?? '').trim() === '' && String(row.goodsCost ?? '').trim() !== '') {
      actualQtyErrors.push('请先填写实际采购数量');
    }
    return {
      actualQty: actualQtyErrors,
      unitPrice: priceError ? [priceError] : [],
      goodsCost: costError ? [costError] : [],
    };
  });
}

function CostImportErrorDialog({
  goods,
  existingAction,
  onClose,
  onInvalid,
  onSuccess,
}: {
  goods: PurchaseGoodsItem[];
  existingAction: CostImportExistingAction;
  onClose: () => void;
  onInvalid: (count: number) => void;
  onSuccess: (payload: CostImportPayload) => void;
}) {
  const [order, setOrder] = useState<CostImportOrder>(() => ({ ...INITIAL_ORDER }));
  const [rows, setRows] = useState<CostImportRow[]>(() => buildInitialRows(goods));
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const orderErrors = validateOrder(order);
  const rowErrors = validateRows(rows);
  const errorCount =
    orderErrors.purchaseTime.length +
    rowErrors.reduce(
      (total, row) => total + row.actualQty.length + row.unitPrice.length + row.goodsCost.length,
      0,
    );

  const updateOrder = (field: keyof CostImportOrder, value: string) => {
    setOrder((prev) => ({ ...prev, [field]: value }));
  };

  const updateRow = (rowIndex: number, field: EditableField, value: string) => {
    setRows((prev) =>
      prev.map((row, index) => (index === rowIndex ? { ...row, [field]: value } : row)),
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
    onSuccess({
      order: {
        purchaseTime: order.purchaseTime.trim(),
        trackingNo: order.trackingNo.trim(),
      },
      rows,
      existingAction,
    });
  };

  const deleteRowNo = deleteIndex === null ? 0 : (rows[deleteIndex]?.rowNo ?? 0);
  const deleteLabel =
    deleteIndex === null
      ? ''
      : rows[deleteIndex]?.productCode || rows[deleteIndex]?.title || rows[deleteIndex]?.platformOrderNo || '';

  return (
    <>
      <Modal
        title={rows.length === 0 ? '导入表格' : errorCount > 0 ? '导入校验未通过' : '导入校验通过'}
        width={1320}
        top="6vh"
        className="pt-import-error-modal mc-import-error-modal"
        onClose={onClose}
        footer={
          <div>
            <Btn onClick={onClose}>关闭</Btn>
            <Btn type="primary" disabled={rows.length === 0} onClick={handleReimport}>重新导入</Btn>
          </div>
        }
      >
        <div className={`import-error-summary${rows.length > 0 && errorCount === 0 ? ' is-success' : ''}`}>
          {rows.length === 0
            ? '数据行已全部删除，请关闭弹窗后重新选择文件导入。'
            : errorCount > 0
              ? `共 ${rows.length} 行数据，发现 ${errorCount} 处错误，请直接修改标红单元格后点击「重新导入」。`
              : `共 ${rows.length} 行数据，错误已全部修正，点击「重新导入」即可完成导入。`}
        </div>
        <div className="mc-import-order-fields">
          <div className="mc-import-order-field">
            <label>采购时间</label>
            <input
              className={`import-error-input${orderErrors.purchaseTime.length ? ' is-error' : ''}`}
              value={order.purchaseTime}
              placeholder="YYYY-MM-DD HH:mm:ss"
              aria-label="采购时间"
              onChange={(event) => updateOrder('purchaseTime', event.target.value)}
            />
            {orderErrors.purchaseTime.map((reason) => (
              <span key={reason} className="import-error-reason">{reason}</span>
            ))}
          </div>
          <div className="mc-import-order-field">
            <label>国内运单号</label>
            <input
              className="import-error-input"
              value={order.trackingNo}
              placeholder="请输入"
              aria-label="国内运单号"
              onChange={(event) => updateOrder('trackingNo', event.target.value)}
            />
          </div>
        </div>
        <div className="import-error-table-wrap">
          <table className="import-error-table mc-import-error-table">
            <colgroup>
              <col style={{ width: 46 }} />
              <col style={{ width: 32 }} />
              <col style={{ width: 180 }} />
              <col style={{ width: 116 }} />
              <col style={{ width: 104 }} />
              <col style={{ width: 92 }} />
              <col style={{ width: 130 }} />
              <col style={{ width: 56 }} />
              <col style={{ width: 94 }} />
              <col style={{ width: 92 }} />
              <col style={{ width: 92 }} />
              <col />
            </colgroup>
            <thead>
              <tr>
                <th className="import-error-op">操作</th>
                <th className="import-error-rowno">行号</th>
                <th>商品</th>
                <th>平台订单号</th>
                <th>线上产品编码</th>
                <th>SKU规格型号</th>
                <th>采购产品规格</th>
                <th>计划数量</th>
                <th>实际采购数量</th>
                <th>采购单价</th>
                <th>商品成本</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="import-error-empty">暂无数据行</td>
                </tr>
              ) : null}
              {rows.map((row, rowIndex) => {
                const errors = rowErrors[rowIndex];
                const renderEditableCell = (field: EditableField, fieldLabel: string, placeholder = '') => {
                  const cellErrors = errors[field];
                  const hasError = cellErrors.length > 0;
                  return (
                    <td className={hasError ? 'is-error' : ''}>
                      <input
                        className={`import-error-input${hasError ? ' is-error' : ''}`}
                        value={row[field]}
                        placeholder={hasError ? '（空）' : placeholder}
                        aria-label={`第 ${row.rowNo} 行 ${fieldLabel}`}
                        onChange={(event) => updateRow(rowIndex, field, event.target.value)}
                      />
                      {cellErrors.map((reason) => (
                        <span key={reason} className="import-error-reason">{reason}</span>
                      ))}
                    </td>
                  );
                };
                return (
                  <tr key={row.rowNo}>
                    <td className="import-error-op">
                      <button type="button" className="import-error-delete" onClick={() => setDeleteIndex(rowIndex)}>
                        删除
                      </button>
                    </td>
                    <td className="import-error-rowno">{row.rowNo}</td>
                    <td><span className="mc-import-readonly">{row.title || '-'}</span></td>
                    <td><span className="mc-import-readonly">{row.platformOrderNo || '-'}</span></td>
                    <td><span className="mc-import-readonly">{row.productCode || '-'}</span></td>
                    <td><span className="mc-import-readonly">{row.skuCode || '-'}</span></td>
                    <td><span className="mc-import-readonly">{row.productSpec || '-'}</span></td>
                    <td><span className="mc-import-readonly">{row.planQty || '-'}</span></td>
                    {renderEditableCell('actualQty', '实际采购数量')}
                    {renderEditableCell('unitPrice', '采购单价')}
                    {renderEditableCell('goodsCost', '商品成本')}
                    <td />
                  </tr>
                );
              })}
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
            {`确定删除第 ${deleteRowNo} 行${deleteLabel ? `（商品：${deleteLabel}）` : ''}数据吗？删除后该行将不再参与本次导入。`}
          </div>
        </Modal>
      ) : null}
    </>
  );
}

export function ManualCostImportDialog({
  orderNo,
  goods,
  onDownloadTemplate,
  onClose,
  onImported,
  notify,
}: {
  orderNo: string;
  goods: PurchaseGoodsItem[];
  onDownloadTemplate: () => void;
  onClose: () => void;
  onImported: (payload: CostImportPayload) => void;
  notify: (type: ToastType, text: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [existingAction, setExistingAction] = useState<CostImportExistingAction>('skip');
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
        title="导入表格"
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
              可通过「下载表格」获取当前采购单（{orderNo}）的采购成本表格，填写后再导入；导入时将校验数据，校验通过后回填当前采购单。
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
              download={`${orderNo}-采购成本表格.xls`}
              onClick={(event) => {
                event.preventDefault();
                onDownloadTemplate();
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
            <div className="cm-import-existing-hint">实际采购数量、采购单价、商品成本均为空时视为无数据，选择「跳过」也会直接覆盖已有数据。</div>
          ) : null}
        </div>
      </Modal>
      {errorOpen ? (
        <CostImportErrorDialog
          goods={goods}
          existingAction={existingAction}
          onClose={() => setErrorOpen(false)}
          onInvalid={(count) => notify('warning', `仍有 ${count} 处错误，请修改后重新导入`)}
          onSuccess={(payload) => {
            setErrorOpen(false);
            onImported(payload);
            onClose();
          }}
        />
      ) : null}
    </>
  );
}
