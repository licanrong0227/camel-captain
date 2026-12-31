import React, { useEffect, useRef, useState } from 'react';
import { Modal, Btn, filterAmountInput } from './Dialogs';
import { SYSTEM_SUPPLIERS } from './purchasePlatforms';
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

export function VirtualDateTimePicker({
  value,
  onChange,
  ariaLabel,
  error,
  placeholder = '请选择采购时间',
  disabled = false,
  minDate,
}: {
  value: string;
  onChange: (next: string) => void;
  ariaLabel: string;
  error?: boolean;
  placeholder?: string;
  disabled?: boolean;
  minDate?: string;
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
  const minPicked = parseDateTime(minDate || '')?.picked ?? null;
  const minDayTime = minPicked ? new Date(minPicked.y, minPicked.m, minPicked.d).getTime() : null;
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
        className={`vp-datetime-trigger${open ? ' is-open' : ''}${value ? ' is-filled' : ''}${error ? ' is-error' : ''}${disabled ? ' is-disabled' : ''}`}
        aria-label={ariaLabel}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => !prev);
        }}
      >
        <span className="vp-datetime-text">{value || placeholder}</span>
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
                {cells.map((day, index) => {
                  if (day === null) return <span key={`blank-${index}`} className="vp-dt-day is-blank" />;
                  const dayDisabled =
                    minDayTime !== null && new Date(view.y, view.m, day).getTime() < minDayTime;
                  return (
                    <button
                      type="button"
                      key={day}
                      disabled={dayDisabled}
                      className={`vp-dt-day${isToday(day) ? ' is-today' : ''}${
                        picked && picked.y === view.y && picked.m === view.m && picked.d === day ? ' is-selected' : ''
                      }${dayDisabled ? ' is-disabled' : ''}`}
                      onClick={() => {
                        if (dayDisabled) return;
                        setPicked({ y: view.y, m: view.m, d: day });
                      }}
                    >
                      {day}
                    </button>
                  );
                })}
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

export function SupplierCombobox({
  value,
  onChange,
  ariaLabel,
  error,
  options: optionList = SYSTEM_SUPPLIERS,
  placeholder = '请选择或输入供应商名称',
  panelLabel = '系统供应商',
  emptyText = '无匹配供应商，可直接输入',
}: {
  value: string;
  onChange: (next: string) => void;
  ariaLabel: string;
  error?: boolean;
  options?: string[];
  placeholder?: string;
  panelLabel?: string;
  emptyText?: string;
}) {
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleDown);
    return () => document.removeEventListener('mousedown', handleDown);
  }, [open]);

  const term = value.trim().toLowerCase();
  const options = typing && term
    ? optionList.filter((item) => item.toLowerCase().includes(term))
    : optionList;

  return (
    <div className="vp-combobox" ref={rootRef}>
      <div className="vp-combobox-field">
        <input
          className={`pt-input${error ? ' is-error' : ''}`}
          placeholder={placeholder}
          aria-label={ariaLabel}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          onFocus={() => {
            setTyping(false);
            setOpen(true);
          }}
          onChange={(event) => {
            setTyping(true);
            setOpen(true);
            onChange(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
          }}
        />
        <button
          type="button"
          className={`vp-combobox-arrow${open ? ' is-open' : ''}`}
          aria-label="展开供应商列表"
          tabIndex={-1}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setTyping(false);
            setOpen((prev) => !prev);
          }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      {open ? (
        <div className="vp-combobox-panel" role="listbox" aria-label={panelLabel}>
          {options.length > 0 ? (
            options.map((supplier) => (
              <button
                type="button"
                key={supplier}
                role="option"
                aria-selected={supplier === value}
                className={`vp-combobox-option${supplier === value ? ' is-selected' : ''}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(supplier);
                  setTyping(false);
                  setOpen(false);
                }}
              >
                {supplier}
              </button>
            ))
          ) : (
            <div className="vp-combobox-empty">{emptyText}</div>
          )}
        </div>
      ) : null}
    </div>
  );
}

type FieldKey =
  | 'purchaseOrderNo'
  | 'platformOrderNo'
  | 'productCode'
  | 'skuCode'
  | 'platformName'
  | 'productSpec'
  | 'purchaseQty'
  | 'totalAmount'
  | 'goodsCost'
  | 'shippingFee'
  | 'domesticTrackingNo'
  | 'supplierName'
  | 'purchaseAccount'
  | 'purchaseTime'
  | 'remark';

type FormErrors = Partial<Record<FieldKey, string>>;

const EMPTY_VIRTUAL_ROW: VirtualPurchaseRow = {
  id: 0,
  purchaseOrderNo: '',
  platformOrderNo: '',
  platformName: '',
  productCode: '',
  skuCode: '',
  productSpec: '',
  purchaseQty: '',
  totalAmount: '',
  goodsCost: '',
  shippingFee: '',
  supplierName: '',
  purchaseAccount: '',
  domesticTrackingNo: '',
  purchaseTime: '',
  createdAt: '',
  remark: '',
};

function VirtualFormDialog({
  title,
  initialRow,
  editingId,
  allRows,
  onClose,
  onSubmit,
}: {
  title: string;
  initialRow: VirtualPurchaseRow;
  editingId: number | null;
  allRows: VirtualPurchaseRow[];
  onClose: () => void;
  onSubmit: (next: VirtualPurchaseRow) => void;
}) {
  const [form, setForm] = useState<VirtualPurchaseRow>({ ...initialRow });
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
    if (!form.platformName.trim()) nextErrors.platformName = '请输入采购渠道';
    if (!form.productSpec.trim()) nextErrors.productSpec = '请输入采购产品规格';
    const qtyError = validateQtyText(form.purchaseQty, true);
    if (qtyError) nextErrors.purchaseQty = qtyError === '必填项，不能为空' ? '请输入采购数量' : qtyError;
    const totalError = validateAmountText(form.totalAmount, true);
    if (totalError) nextErrors.totalAmount = totalError === '必填项，不能为空' ? '请输入采购总额' : totalError;
    const goodsCostError = validateAmountText(form.goodsCost, false);
    if (goodsCostError) nextErrors.goodsCost = goodsCostError;
    const shippingError = validateAmountText(form.shippingFee, false);
    if (shippingError) nextErrors.shippingFee = shippingError;

    if (!nextErrors.purchaseOrderNo && !nextErrors.productSpec) {
      const key = virtualRowKey(form);
      const duplicated = allRows.some((item) => item.id !== editingId && virtualRowKey(item) === key);
      if (duplicated) {
        const hasPlatformInfo = Boolean(
          form.platformOrderNo.trim() || form.productCode.trim() || form.skuCode.trim(),
        );
        nextErrors[hasPlatformInfo ? 'purchaseOrderNo' : 'productSpec'] = '与已有手工采购单数据重复';
      }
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
      goodsCost: form.goodsCost.trim(),
      shippingFee: form.shippingFee.trim(),
      domesticTrackingNo: (form.domesticTrackingNo || '').trim(),
      supplierName: form.supplierName.trim(),
      purchaseAccount: form.purchaseAccount.trim(),
      purchaseTime: form.purchaseTime.trim(),
      remark: form.remark.trim(),
    });
  };

  const renderInput = (
    key: FieldKey,
    label: string,
    options?: { required?: boolean; placeholder?: string; amount?: boolean; qty?: boolean; wide?: boolean; textarea?: boolean; datetime?: boolean; supplier?: boolean },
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
          ) : options?.supplier ? (
            <SupplierCombobox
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
      title={title}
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
        {renderInput('platformOrderNo', '平台订单号')}
        {renderInput('productCode', '线上产品编码')}
        {renderInput('skuCode', 'SKU规格型号')}
        {renderInput('platformName', '采购渠道', { required: true })}
        {renderInput('productSpec', '采购产品规格', { required: true })}
        {renderInput('purchaseQty', '采购数量', { required: true, qty: true })}
        {renderInput('totalAmount', '采购总额', { required: true, amount: true })}
        {renderInput('goodsCost', '商品成本', { amount: true })}
        {renderInput('shippingFee', '采购运费', { amount: true })}
        {renderInput('domesticTrackingNo', '国内运单号')}
        {renderInput('supplierName', '供应商名称', { supplier: true })}
        {renderInput('purchaseTime', '采购时间', { datetime: true })}
        {renderInput('remark', '备注', { textarea: true })}
      </div>
    </Modal>
  );
}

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
  return (
    <VirtualFormDialog
      title="编辑手工采购单"
      initialRow={row}
      editingId={row.id}
      allRows={allRows}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}

export function VirtualCreateDialog({
  allRows,
  onClose,
  onSubmit,
}: {
  allRows: VirtualPurchaseRow[];
  onClose: () => void;
  onSubmit: (next: VirtualPurchaseRow) => void;
}) {
  return (
    <VirtualFormDialog
      title="手动创建手工采购单"
      initialRow={EMPTY_VIRTUAL_ROW}
      editingId={null}
      allRows={allRows}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}
