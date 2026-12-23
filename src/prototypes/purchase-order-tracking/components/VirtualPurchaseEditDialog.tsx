import React, { useEffect, useRef, useState } from 'react';
import { Modal, Btn, filterAmountInput } from './Dialogs';
import { validateAmountText, validateQtyText } from './virtualPurchaseTemplate';
import { virtualRowKey, type VirtualPurchaseRow } from '../data/virtualOrders';

const pad2 = (value: number) => String(value).padStart(2, '0');
const TIME_COLUMNS: { key: 'h' | 'm' | 's'; items: string[] }[] = [
  { key: 'h', items: Array.from({ length: 24 }, (_, index) => pad2(index)) },
  { key: 'm', items: Array.from({ length: 60 }, (_, index) => pad2(index)) },
  { key: 's', items: Array.from({ length: 60 }, (_, index) => pad2(index)) },
];

function parseDateTime(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(value || '').trim());
  if (!match) return null;
  return {
    picked: { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) },
    time: `${match[4] || '00'}:${match[5] || '00'}:${match[6] || '00'}`,
  };
}

function VirtualDateTimePicker({
  value,
  onChange,
  ariaLabel,
  error,
}: {
  value: string;
  onChange: (next: string) => void;
  ariaLabel: string;
  error?: boolean;
}) {
  const today = new Date();
  const [open, setOpen] = useState(false);
  const parsed = parseDateTime(value);
  const [view, setView] = useState(() => ({
    y: parsed?.picked.y ?? today.getFullYear(),
    m: parsed?.picked.m ?? today.getMonth(),
  }));
  const [picked, setPicked] = useState<{ y: number; m: number; d: number } | null>(parsed?.picked ?? null);
  const [time, setTime] = useState(parsed?.time ?? '00:00:00');
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleDown);
    return () => document.removeEventListener('mousedown', handleDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const next = parseDateTime(value);
    setPicked(next?.picked ?? null);
    setTime(next?.time ?? '00:00:00');
    setView({
      y: next?.picked.y ?? today.getFullYear(),
      m: next?.picked.m ?? today.getMonth(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelectorAll<HTMLElement>('.vp-dt-time-cell.is-active').forEach((el) => {
      el.scrollIntoView({ block: 'nearest' });
    });
  }, [open]);

  const firstDay = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const shiftMonth = (delta: number) => {
    const next = new Date(view.y, view.m + delta, 1);
    setView({ y: next.getFullYear(), m: next.getMonth() });
  };

  const isToday = (day: number) =>
    day === today.getDate() && view.m === today.getMonth() && view.y === today.getFullYear();

  const timeParts = time.split(':');
  const pickTime = (part: 'h' | 'm' | 's', nextValue: string) => {
    const parts = [timeParts[0] || '00', timeParts[1] || '00', timeParts[2] || '00'];
    const index = part === 'h' ? 0 : part === 'm' ? 1 : 2;
    parts[index] = nextValue;
    setTime(parts.join(':'));
  };

  const commit = () => {
    if (!picked) return;
    onChange(`${picked.y}-${pad2(picked.m + 1)}-${pad2(picked.d)} ${time}`);
    setOpen(false);
  };

  return (
    <div className="vp-datetime" ref={rootRef}>
      <button
        type="button"
        className={`vp-datetime-trigger${open ? ' is-open' : ''}${value ? ' is-filled' : ''}${error ? ' is-error' : ''}`}
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="vp-datetime-text">{value || '请选择采购时间'}</span>
        <svg className="vp-datetime-icon" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <rect x="1.2" y="2.4" width="11.6" height="10.4" rx="1.6" stroke="currentColor" strokeWidth="1.1" />
          <path d="M1.2 5.4h11.6M4.4 1.2v2.4M9.6 1.2v2.4" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      </button>
      {open ? (
        <div className="vp-datetime-panel" ref={panelRef} role="dialog" aria-label="选择采购时间">
          <div className="vp-datetime-body">
            <div className="vp-dt-calendar">
              <div className="vp-dt-head">
                <button type="button" className="vp-dt-nav" onClick={() => shiftMonth(-1)} aria-label="上个月">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M7.5 2.5L4 6l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <span className="vp-dt-title">{view.y} 年 {pad2(view.m + 1)} 月</span>
                <button type="button" className="vp-dt-nav" onClick={() => shiftMonth(1)} aria-label="下个月">
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                    <path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
              <div className="vp-dt-week">
                {['日', '一', '二', '三', '四', '五', '六'].map((week) => (
                  <span key={week}>{week}</span>
                ))}
              </div>
              <div className="vp-dt-grid">
                {cells.map((day, index) =>
                  day === null ? (
                    <span key={`blank-${index}`} className="vp-dt-day is-blank" />
                  ) : (
                    <button
                      type="button"
                      key={day}
                      className={`vp-dt-day${isToday(day) ? ' is-today' : ''}${
                        picked && picked.y === view.y && picked.m === view.m && picked.d === day ? ' is-selected' : ''
                      }`}
                      onClick={() => setPicked({ y: view.y, m: view.m, d: day })}
                    >
                      {day}
                    </button>
                  ),
                )}
              </div>
            </div>
            <div className="vp-dt-time">
              {TIME_COLUMNS.map((column) => (
                <div className="vp-dt-time-col" key={column.key}>
                  {column.items.map((item) => {
                    const active =
                      (column.key === 'h' && item === (timeParts[0] || '00')) ||
                      (column.key === 'm' && item === (timeParts[1] || '00')) ||
                      (column.key === 's' && item === (timeParts[2] || '00'));
                    return (
                      <button
                        type="button"
                        key={item}
                        className={`vp-dt-time-cell${active ? ' is-active' : ''}`}
                        onClick={() => pickTime(column.key, item)}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="vp-datetime-footer">
            <button
              type="button"
              className="vp-dt-link"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
            >
              清空
            </button>
            <button type="button" className="vp-dt-confirm" disabled={!picked} onClick={commit}>
              确定
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type FieldKey =
  | 'purchaseOrderNo'
  | 'platformOrderNo'
  | 'platformName'
  | 'productCode'
  | 'skuCode'
  | 'productSpec'
  | 'purchaseQty'
  | 'totalAmount'
  | 'shippingFee'
  | 'supplierName'
  | 'purchaseAccount'
  | 'purchaseTime'
  | 'remark';

type FormErrors = Partial<Record<FieldKey, string>>;

export function VirtualEditDialog({
  row,
  allRows,
  onClose,
  onSubmit,
}: {
  row: VirtualPurchaseRow;
  allRows: VirtualPurchaseRow[];
  onClose: () => void;
  onSubmit: (next: VirtualPurchaseRow) => void;
}) {
  const [form, setForm] = useState<VirtualPurchaseRow>({ ...row });
  const [errors, setErrors] = useState<FormErrors>({});

  const patch = (key: FieldKey, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const save = () => {
    const nextErrors: FormErrors = {};
    if (!form.purchaseOrderNo.trim()) nextErrors.purchaseOrderNo = '请输入采购单号';
    if (!form.platformOrderNo.trim()) nextErrors.platformOrderNo = '请输入平台订单号';
    if (!form.platformName.trim()) nextErrors.platformName = '请输入采购渠道';
    if (!form.productSpec.trim()) nextErrors.productSpec = '请输入采购产品规格';
    const qtyError = validateQtyText(form.purchaseQty, true);
    if (qtyError) nextErrors.purchaseQty = qtyError === '必填项，不能为空' ? '请输入采购数量' : qtyError;
    const totalError = validateAmountText(form.totalAmount, true);
    if (totalError) nextErrors.totalAmount = totalError === '必填项，不能为空' ? '请输入采购总额' : totalError;
    const shippingError = validateAmountText(form.shippingFee, false);
    if (shippingError) nextErrors.shippingFee = shippingError;

    if (!nextErrors.purchaseOrderNo) {
      const key = virtualRowKey(form);
      const duplicated = allRows.some((item) => item.id !== row.id && virtualRowKey(item) === key);
      if (duplicated) nextErrors.purchaseOrderNo = '采购单号已存在';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      ...form,
      purchaseOrderNo: form.purchaseOrderNo.trim(),
      platformOrderNo: form.platformOrderNo.trim(),
      platformName: form.platformName.trim(),
      productCode: form.productCode.trim(),
      skuCode: form.skuCode.trim(),
      productSpec: form.productSpec.trim(),
      purchaseQty: form.purchaseQty.trim(),
      totalAmount: form.totalAmount.trim(),
      shippingFee: form.shippingFee.trim(),
      supplierName: form.supplierName.trim(),
      purchaseAccount: form.purchaseAccount.trim(),
      purchaseTime: form.purchaseTime.trim(),
      remark: form.remark.trim(),
    });
  };

  const renderInput = (
    key: FieldKey,
    label: string,
    options?: { required?: boolean; placeholder?: string; amount?: boolean; qty?: boolean; wide?: boolean; textarea?: boolean; datetime?: boolean },
  ) => {
    const required = Boolean(options?.required);
    const placeholder = options?.placeholder || '请输入';
    const className = `pt-input${errors[key] ? ' is-error' : ''}`;
    return (
      <div className={`vp-form-item${options?.wide ? ' vp-form-item--wide' : ''}`}>
        <label>
          {required ? <span className="vp-req">*</span> : null}
          {label}
        </label>
        <div className="vp-form-control">
          {options?.textarea ? (
            <textarea
              className={`vp-textarea${errors[key] ? ' is-error' : ''}`}
              rows={2}
              placeholder={placeholder}
              aria-label={label}
              value={form[key]}
              onChange={(event) => patch(key, event.target.value)}
            />
          ) : options?.datetime ? (
            <VirtualDateTimePicker
              value={form[key]}
              ariaLabel={label}
              error={Boolean(errors[key])}
              onChange={(next) => patch(key, next)}
            />
          ) : options?.amount ? (
            <div className="pt-input-group">
              <input
                className={className}
                placeholder={placeholder}
                aria-label={label}
                value={form[key]}
                onChange={(event) => patch(key, filterAmountInput(event.target.value))}
                onBlur={(event) => {
                  if (event.target.value.endsWith('.')) patch(key, event.target.value.slice(0, -1));
                }}
              />
              <span className="pt-input-group__suffix">RMB</span>
            </div>
          ) : (
            <input
              className={className}
              placeholder={placeholder}
              aria-label={label}
              value={form[key]}
              onChange={(event) => {
                const value = options?.qty ? event.target.value.replace(/[^\d]/g, '') : event.target.value;
                patch(key, value);
              }}
            />
          )}
          {errors[key] ? <div className="vp-field-error">{errors[key]}</div> : null}
        </div>
      </div>
    );
  };

  return (
    <Modal
      title="编辑虚拟采购单"
      width={820}
      top="10vh"
      className="vp-edit-modal"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={save}>保存</Btn>
        </div>
      }
    >
      <div className="vp-form-grid">
        {renderInput('purchaseOrderNo', '采购单号', { required: true })}
        {renderInput('platformOrderNo', '平台订单号', { required: true })}
        {renderInput('platformName', '采购渠道', { required: true })}
        {renderInput('productSpec', '采购产品规格', { required: true })}
        {renderInput('purchaseQty', '采购数量', { required: true, qty: true })}
        {renderInput('totalAmount', '采购总额', { required: true, amount: true })}
        {renderInput('shippingFee', '采购运费', { amount: true })}
        {renderInput('supplierName', '供应商名称')}
        {renderInput('purchaseTime', '采购时间', { datetime: true })}
        {renderInput('remark', '备注', { textarea: true })}
      </div>
    </Modal>
  );
}
