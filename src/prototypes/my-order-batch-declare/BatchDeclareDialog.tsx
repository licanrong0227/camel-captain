/**
 * 批处理申报信息弹窗（我的订单 / 批处理申报信息与拆单合单共用）
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './style.css';
import { buildXlsx, downloadBlob, readTableFile } from './xlsx';
import { HsCodeDialog, findFirstHsCodeByKeyword } from './hs-code-picker';
import type { HsCode } from './hs-codes';
import bag1 from './assets/bag-1.jpg';
import bag2 from './assets/bag-2.jpg';
import bag3 from './assets/bag-3.jpg';
import bag4 from './assets/bag-4.jpg';
import bag5 from './assets/bag-5.jpg';
import shoe from './assets/product-shoe.jpg';
import tee from './assets/goods-tee.jpg';
import goodsBag from './assets/goods-bag.jpg';

type FeatureKey = 'spec' | 'metal' | 'food' | 'full-battery' | 'battery' | 'water';

const FEATURE_OPTIONS: { label: string; value: FeatureKey }[] = [
  { label: '特货', value: 'spec' },
  { label: '金属', value: 'metal' },
  { label: '食物', value: 'food' },
  { label: '纯电池', value: 'full-battery' },
  { label: '带电池', value: 'battery' },
  { label: '液体', value: 'water' },
];

const FEATURE_LABELS: Record<FeatureKey, string> = FEATURE_OPTIONS.reduce(
  (acc, item) => ({ ...acc, [item.value]: item.label }),
  {} as Record<FeatureKey, string>,
);

const REFRESH_PID_TIP =
  '保存申报信息后，如果您修改了商品信息或渠道配置中的Pid码，请刷新Pid码并重新保存。按系统规则刷新按Pid码配置中的规则生成，仅开启系统生成时可选。';

type RefreshSource = 'channel' | 'product' | 'system';

const REFRESH_SOURCE_LABELS: Record<RefreshSource, string> = {
  channel: '渠道',
  product: '商品',
  system: '系统规则',
};

// 系统生成是否开启由 Pid 码配置决定，原型演示态为已开启
const SYSTEM_GENERATE_ENABLED = true;

type DeclareRow = {
  key: string;
  orderNo: string;
  channel: string;
  skuId: string;
  productName: string;
  spec: string;
  nameEn: string;
  nameCn: string;
  qty: string;
  unitValue: string;
  nspid: string;
  spid: string;
  mpid: string;
  unitWeight: string;
  length: string;
  width: string;
  height: string;
  customCode: string;
  material: string;
  use: string;
  feature: FeatureKey[];
  img: string;
};

const PID_TEMPLATE_HEADERS = [
  '商品标题',
  'SKU',
  'sku_id（请勿修改）',
  '制造商产品识别码（nsPid）',
  '国际标准商品编码（sPid）',
  '商家产品识别码（mPid）',
];

const ROWS: DeclareRow[] = [
  {
    key: 'r1',
    orderNo: '323171910636',
    channel: 'DHL',
    skuId: '100235821',
    productName:
      "2026 Top Designer Bag New Classic Croc-Embossed Handbag Lightweight Luxury Simple Shoulder and Crossbody Bag Fashionable Women's Chain Small Square Bag 10A",
    spec: '4#,China,20*11*5cm',
    nameEn: 'Shoulder Bags',
    nameCn: '单肩包',
    qty: '1',
    unitValue: '40.00',
    nspid: 'NS20261001',
    spid: '',
    mpid: 'MP20261001',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '4202210090',
    material: '真皮',
    use: '日常使用',
    feature: ['metal'],
    img: bag1,
  },
  {
    key: 'r2',
    orderNo: '323174336292',
    channel: 'DHLink',
    skuId: '100235822',
    productName:
      'Designer Mens Tracksuits tech fleece Men Hoodies pant sports Pants Jogger suits zipper Thick sportswear sportsuit mens coats winter coat techfleece Man Joggers',
    spec: 'Khaki,L',
    nameEn: "Men's Hoodies & Sweatshirts",
    nameCn: '男士卫衣(有帽, 无帽)',
    qty: '1',
    unitValue: '55.91',
    nspid: '',
    spid: '6901234567892',
    mpid: '',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '6110200090',
    material: '棉',
    use: '保暖',
    feature: ['water'],
    img: tee,
  },
  {
    key: 'r3',
    orderNo: '323180909559',
    channel: '',
    skuId: '100235823',
    productName: 'Mens Black Patent Leather Loafers With Triangle Logo Durable And Chunky Sole',
    spec: 'Men-US 7 - EU 40- Foot Length 9.8",China,1black',
    nameEn: 'Dress Shoes',
    nameCn: '正装鞋',
    qty: '1',
    unitValue: '48.16',
    nspid: 'NS20261003',
    spid: '6901234567890',
    mpid: 'MP20261003',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '6403990090',
    material: '牛皮',
    use: '日常穿着',
    feature: [],
    img: shoe,
  },
  {
    key: 'r4',
    orderNo: '323171910636',
    channel: 'DHL',
    skuId: '100235824',
    productName:
      '2026 New Small Square Bag Classic Print Shoulder Crossbody Bag Women Chain Bag High Quality Leather Handbag 5A',
    spec: '5#,China,22*12*6cm',
    nameEn: 'Shoulder Bags',
    nameCn: '单肩包',
    qty: '1',
    unitValue: '42.00',
    nspid: '',
    spid: '',
    mpid: '',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '4202210090',
    material: '真皮',
    use: '日常使用',
    feature: ['metal', 'spec'],
    img: bag4,
  },
  {
    key: 'r5',
    orderNo: '323196982374',
    channel: 'DHL',
    skuId: '100235825',
    productName:
      "Men's Print Clogs Slip-on Footbed Mules popular couple's winter closed-toe cork-soled slippers women's Korean-style fashionable outdoor half-slippers",
    spec: '1Brown,Eur45',
    nameEn: 'Clogs',
    nameCn: '木屐',
    qty: '1',
    unitValue: '35.10',
    nspid: 'NS20261005',
    spid: '',
    mpid: '',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '6402992900',
    material: 'EVA',
    use: '日常穿着',
    feature: ['battery'],
    img: shoe,
  },
  {
    key: 'r6',
    orderNo: '323204879082',
    channel: 'DHLink',
    skuId: '100235826',
    productName:
      'Womens Black Leather Penny Loafers Gold Metal Buckle Slip On For Office Casual Daily Wear',
    spec: '1Black,Women-US 10 - EU 40- Foot Length 9.8"',
    nameEn: 'Loafers',
    nameCn: '乐福鞋',
    qty: '1',
    unitValue: '39.72',
    nspid: '',
    spid: '',
    mpid: '',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '6403990090',
    material: '牛皮',
    use: '日常穿着',
    feature: [],
    img: shoe,
  },
  {
    key: 'r7',
    orderNo: '323214218162',
    channel: '',
    skuId: '100235827',
    productName:
      'CUUS DUUS White Patent Leather Platform Combat Boots Detachable Triangle Metal Logo Pocket Side Zip Lace Up Lug Sole Women Fashion Ankle Boots',
    spec: 'EUR42,Black matte finish',
    nameEn: 'Boots',
    nameCn: '靴子',
    qty: '1',
    unitValue: '36.50',
    nspid: 'NS20261007',
    spid: '6909876543210',
    mpid: 'MP20261007',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '6403911190',
    material: '真皮',
    use: '日常穿着',
    feature: ['full-battery'],
    img: shoe,
  },
  {
    key: 'r8',
    orderNo: '323217591484',
    channel: 'DHL',
    skuId: '100235828',
    productName:
      '2025 Vintage Pink Mini Bag for Women: Retro Shoulder Bag, Small Crossbody Handbag, Cute Underarm Purse, Elegant Evening Clutch',
    spec: '#4,China',
    nameEn: 'Shoulder Bags',
    nameCn: '单肩包',
    qty: '1',
    unitValue: '53.34',
    nspid: '',
    spid: '',
    mpid: '',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '4202210090',
    material: 'PU',
    use: '日常使用',
    feature: [],
    img: bag2,
  },
  {
    key: 'r9',
    orderNo: '323218453719',
    channel: 'DHLink',
    skuId: '100235829',
    productName:
      '5A Mens Jeans 2025 - Black Straight Fit Denim Pants - Retro Casual Streetwear Joggers',
    spec: 'A11,28',
    nameEn: 'Jeans',
    nameCn: '牛仔裤',
    qty: '1',
    unitValue: '58.39',
    nspid: '',
    spid: '',
    mpid: '',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '6203420090',
    material: '牛仔布',
    use: '日常穿着',
    feature: ['water'],
    img: tee,
  },
  {
    key: 'r10',
    orderNo: '323226396029',
    channel: 'DHL',
    skuId: '100235830',
    productName:
      '2026 Designer Leather Crossbody Bags for Women - Oversized Gold Logo Chain Strap, Multi-Color Rectangular Style for Daily, Leisure, and Date Use',
    spec: 'White,Size: 11 * 19 * 5cm',
    nameEn: 'Crossbody Bags',
    nameCn: '斜挎包',
    qty: '1',
    unitValue: '118.00',
    nspid: '',
    spid: '',
    mpid: '',
    unitWeight: '1.00',
    length: '0',
    width: '0',
    height: '0',
    customCode: '4202220090',
    material: 'PU',
    use: '日常使用',
    feature: ['spec', 'metal'],
    img: goodsBag,
  },
];

const EN_TO_CN = new Map<string, string>();
const CN_TO_EN = new Map<string, string>();
ROWS.forEach((row) => {
  if (row.nameEn && row.nameCn) {
    if (!EN_TO_CN.has(row.nameEn)) EN_TO_CN.set(row.nameEn, row.nameCn);
    if (!CN_TO_EN.has(row.nameCn)) CN_TO_EN.set(row.nameCn, row.nameEn);
  }
});

type ToastItem = { id: number; type: 'success' | 'warning'; text: string };

type TextPromptConfig = {
  kind?: 'text';
  title: string;
  placeholder: string;
  pattern: RegExp;
  errorText: string;
  query?: { onQuery: () => void };
  onConfirm: (value: string) => void;
};

type PromptConfig = TextPromptConfig | {
  kind: 'feature';
  title: string;
  onConfirm: (value: FeatureKey[]) => void;
};

function IconClose() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path
        d="M4.2 3.1 8 6.9l3.8-3.8 1.1 1.1L9.1 8l3.8 3.8-1.1 1.1L8 9.1l-3.8 3.8-1.1-1.1L6.9 8 3.1 4.2z"
        fill="currentColor"
      />
    </svg>
  );
}

function IconChevron({ up }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
      <path
        d={up ? 'M2 6.5 5 3.5l3 3' : 'M2 3.5 5 6.5l3-3'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
      <path
        d="M9.2 8.1a3.7 3.7 0 1 0-1.1 1.1l2.3 2.3a.8.8 0 0 0 1.1-1.1zM6.1 9.2a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2z"
        fill="currentColor"
      />
    </svg>
  );
}

function IconCaret() {
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
      <path d="M2.5 4.5 6 8l3.5-3.5z" fill="currentColor" />
    </svg>
  );
}

function IconEdit() {
  return (
    <svg viewBox="0 0 14 14" width="12" height="12" aria-hidden="true">
      <path
        d="M11.4 1.9a1.4 1.4 0 0 1 2 2L4.8 12.4l-3 .8.8-3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconInfo() {
  return (
    <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
      <circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M7 6.4v3.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="7" cy="4.3" r="0.85" fill="currentColor" />
    </svg>
  );
}

function IconTranslate() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
      <text x="0" y="12" fontSize="11" fontWeight="600" fill="currentColor">
        文
      </text>
      <text x="9" y="13" fontSize="8" fontWeight="700" fill="currentColor">
        A
      </text>
    </svg>
  );
}

function IconCheck({ size = 12 }: { size?: number }) {
  return (
    <svg viewBox="0 0 12 12" width={size} height={size} aria-hidden="true">
      <path
        d="M2.2 6.2 4.8 8.8l5-5.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconUpload() {
  return (
    <svg className="mobd-upload__icon" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <path
        d="M16 5v15m0-15 5.5 5.5M16 5l-5.5 5.5M6 21v4.5A1.5 1.5 0 0 0 7.5 27h17a1.5 1.5 0 0 0 1.5-1.5V21"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Hint({ text, children }: { text: string; children: React.ReactNode }) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const below = rect ? rect.top < 70 : false;

  useEffect(() => {
    if (!rect) return;
    const close = () => setRect(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [rect]);

  return (
    <span
      className="mobd-hint"
      onMouseEnter={(event) => setRect(event.currentTarget.getBoundingClientRect())}
      onMouseLeave={() => setRect(null)}
    >
      {children}
      {rect
        ? createPortal(
            <span
              className={`mobd-floating-tip mobd-portal${below ? ' mobd-floating-tip--below' : ''}`}
              style={{
                left: Math.min(Math.max(rect.left + rect.width / 2, 150), window.innerWidth - 150),
                top: below ? rect.bottom + 8 : rect.top - 8,
              }}
              role="tooltip"
            >
              {text}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}

function Checkbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={label}
      className={`mobd-checkbox${checked ? ' is-checked' : ''}${indeterminate ? ' is-indeterminate' : ''}`}
      onClick={onChange}
    >
      {checked ? <IconCheck /> : indeterminate ? <span className="mobd-checkbox__dash" /> : null}
    </button>
  );
}

function TextCell({
  value,
  onChange,
  placeholder = '请输入',
  search,
  onSearch,
  annotationId,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  search?: boolean;
  onSearch?: () => void;
  annotationId?: string;
}) {
  const input = (
    <input
      className={`mobd-input${search ? ' mobd-input--suffix' : ''}`}
      type="text"
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      data-annotation-id={annotationId}
    />
  );
  if (!search) return input;
  return (
    <span className="mobd-input-wrapper">
      {input}
      <span
        className="mobd-input__suffix mobd-input__suffix--action"
        role="button"
        aria-label="查询海关编码"
        onClick={onSearch}
      >
        <IconSearch />
      </span>
    </span>
  );
}

function NumberCell({
  value,
  precision = 0,
  onChange,
}: {
  value: string;
  precision?: number;
  onChange: (value: string) => void;
}) {
  const bump = (delta: number) => {
    const next = Math.max(0, (Number(value) || 0) + delta);
    onChange(precision > 0 ? next.toFixed(precision) : String(next));
  };
  return (
    <span className="mobd-input-number">
      <input
        className="mobd-input mobd-input-number__inner"
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="mobd-input-number__controls">
        <span className="mobd-input-number__increase" role="button" aria-label="增加" onClick={() => bump(1)}>
          <IconChevron up />
        </span>
        <span className="mobd-input-number__decrease" role="button" aria-label="减少" onClick={() => bump(-1)}>
          <IconChevron />
        </span>
      </span>
    </span>
  );
}

function FeatureSelect({
  value,
  onChange,
}: {
  value: FeatureKey[];
  onChange: (value: FeatureKey[]) => void;
}) {
  const controlRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<{ left: number; top: number; bottom: number; width: number } | null>(null);

  useEffect(() => {
    if (!rect) return;
    const reposition = () => {
      const el = controlRef.current;
      if (!el) return;
      const next = el.getBoundingClientRect();
      if (next.bottom < 0 || next.top > window.innerHeight) {
        setRect(null);
        return;
      }
      setRect({ left: next.left, top: next.top, bottom: next.bottom, width: next.width });
    };
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (controlRef.current?.contains(target)) return;
      setRect(null);
    };
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    document.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
      document.removeEventListener('mousedown', onDown);
    };
  }, [rect]);

  const toggle = () => {
    if (rect) {
      setRect(null);
      return;
    }
    const el = controlRef.current;
    if (!el) return;
    const next = el.getBoundingClientRect();
    setRect({ left: next.left, top: next.top, bottom: next.bottom, width: next.width });
  };

  const toggleValue = (item: FeatureKey) => {
    onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item]);
  };

  return (
    <>
      <span
        ref={controlRef}
        className={`mobd-multi-select${rect ? ' is-open' : ''}`}
        role="combobox"
        aria-expanded={Boolean(rect)}
        aria-label="特征"
        tabIndex={0}
        onClick={toggle}
      >
        <span className="mobd-multi-select__values">
          {value.length ? (
            <>
              {value.slice(0, 2).map((item) => (
                <span className="mobd-tag" key={item}>
                  {FEATURE_LABELS[item]}
                  <span
                    className="mobd-tag__close"
                    role="button"
                    aria-label={`移除${FEATURE_LABELS[item]}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onChange(value.filter((v) => v !== item));
                    }}
                  >
                    ×
                  </span>
                </span>
              ))}
              {value.length > 2 ? <span className="mobd-tag">+{value.length - 2}</span> : null}
            </>
          ) : (
            <span className="mobd-multi-select__placeholder">请选择</span>
          )}
        </span>
        <span className="mobd-select-caret">
          <IconCaret />
        </span>
      </span>
      {rect
        ? createPortal(
            <div
              ref={panelRef}
              className="mobd-select-panel mobd-portal"
              style={{
                left: rect.left,
                top: rect.bottom + 4,
                width: Math.max(rect.width, 170),
              }}
            >
              {FEATURE_OPTIONS.map((option) => {
                const active = value.includes(option.value);
                return (
                  <div
                    key={option.value}
                    className={`mobd-select-option${active ? ' is-selected' : ''}`}
                    onClick={() => toggleValue(option.value)}
                  >
                    <span>{option.label}</span>
                    {active ? <IconCheck /> : null}
                  </div>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function RefreshPidControl({
  refreshing,
  onRefresh,
  annotationIds = true,
}: {
  refreshing: boolean;
  onRefresh: (source: RefreshSource) => void;
  annotationIds?: boolean;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<{ left: number; top: number; bottom: number; width: number } | null>(null);

  useEffect(() => {
    if (!rect) return;
    const reposition = () => {
      const el = buttonRef.current;
      if (!el) return;
      const next = el.getBoundingClientRect();
      if (next.bottom < 0 || next.top > window.innerHeight) {
        setRect(null);
        return;
      }
      setRect({ left: next.left, top: next.top, bottom: next.bottom, width: next.width });
    };
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (buttonRef.current?.contains(target)) return;
      setRect(null);
    };
    window.addEventListener('scroll', reposition, true);
    window.addEventListener('resize', reposition);
    document.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('scroll', reposition, true);
      window.removeEventListener('resize', reposition);
      document.removeEventListener('mousedown', onDown);
    };
  }, [rect]);

  const toggle = () => {
    if (rect) {
      setRect(null);
      return;
    }
    const el = buttonRef.current;
    if (!el) return;
    const next = el.getBoundingClientRect();
    setRect({ left: next.left, top: next.top, bottom: next.bottom, width: next.width });
  };

  const options: { value: RefreshSource; label: string; disabled: boolean }[] = [
    { value: 'product', label: '按商品刷新', disabled: false },
    { value: 'channel', label: '按渠道刷新', disabled: false },
    { value: 'system', label: '按系统规则刷新', disabled: !SYSTEM_GENERATE_ENABLED },
  ];

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="mobd-btn mobd-btn--outline mobd-refresh"
        data-annotation-id={annotationIds ? 'declare-refresh-pid' : undefined}
        aria-haspopup="menu"
        aria-expanded={Boolean(rect)}
        disabled={refreshing}
        onClick={toggle}
      >
        {refreshing ? <span className="mobd-spinner" aria-hidden="true" /> : null}
        <span className="mobd-refresh__label">{refreshing ? '刷新中' : '刷新Pid码'}</span>
        <span className="mobd-refresh__caret" aria-hidden="true">
          <IconCaret />
        </span>
        <span className="mobd-refresh__help" aria-hidden="true">
          <IconInfo />
        </span>
      </button>
      {rect ? null : (
        <span className="mobd-tooltip" role="tooltip">
          {REFRESH_PID_TIP}
        </span>
      )}
      {rect
        ? createPortal(
            <div
              ref={panelRef}
              className="mobd-select-panel mobd-portal"
              role="menu"
              style={{
                left: rect.left,
                top: rect.bottom + 4,
                width: Math.max(rect.width, 152),
              }}
            >
              {options.map((option) => (
                <div
                  key={option.value}
                  className={`mobd-select-option${option.disabled ? ' is-disabled' : ''}`}
                  role="menuitem"
                  aria-disabled={option.disabled}
                  onClick={() => {
                    if (option.disabled) return;
                    setRect(null);
                    onRefresh(option.value);
                  }}
                >
                  <span>{option.label}</span>
                  {option.disabled ? <span className="mobd-option-tag">未开启</span> : null}
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function ImportPidDialog({
  open,
  onClose,
  onDownloadTemplate,
  onImport,
  annotationIds = true,
}: {
  open: boolean;
  onClose: () => void;
  onDownloadTemplate: () => void;
  onImport: (file: File) => Promise<number>;
  annotationIds?: boolean;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setError('');
    setDragging(false);
    setBusy(false);
  }, [open]);

  if (!open) return null;

  const pick = (next: File | null) => {
    setError('');
    if (!next) {
      setFile(null);
      return;
    }
    if (!/\.(xlsx|csv)$/i.test(next.name)) {
      setError('仅支持 xlsx / csv 格式的文件');
      return;
    }
    if (next.size > 10 * 1024 * 1024) {
      setError('文件大小不能超过 10MB');
      return;
    }
    setFile(next);
  };

  const confirm = async () => {
    if (!file) {
      setError('请先选择要导入的文件');
      return;
    }
    setBusy(true);
    try {
      const updated = await onImport(file);
      if (updated > 0) {
        onClose();
        return;
      }
      setError('没有匹配到可导入的 Pid 码，请检查 sku_id 是否与当前商品一致');
    } catch {
      setError('文件解析失败，请使用下载的模板填写后上传');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="mobd-import-mask"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="mobd-import" role="dialog" aria-modal="true" aria-label="导入Pid码">
        <header className="mobd-import__header">
          <h3 className="mobd-import__title">导入Pid码</h3>
          <button type="button" className="mobd-dialog__close" aria-label="关闭" onClick={onClose}>
            <IconClose />
          </button>
        </header>
        <div className="mobd-import__body">
          <p className="mobd-import__hint">
            模板会自动导出当前已填写 Pid 码的商品信息，按模板填写后上传即可导入。
          </p>
          <div className="mobd-import__template">
            <button
              type="button"
              className="mobd-btn mobd-btn--outline mobd-btn--small"
              data-annotation-id={annotationIds ? 'declare-template-skuid' : undefined}
              onClick={onDownloadTemplate}
            >
              下载模板
            </button>
            <span className="mobd-import__note">支持 xlsx / csv，单文件不超过 10MB</span>
          </div>
          <div
            className={`mobd-upload${dragging ? ' is-dragging' : ''}`}
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              pick(event.dataTransfer.files[0] || null);
            }}
          >
            <IconUpload />
            <span className="mobd-upload__text">点击或拖拽文件到此区域上传</span>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.csv"
              hidden
              onChange={(event) => {
                pick(event.target.files?.[0] || null);
                event.target.value = '';
              }}
            />
          </div>
          {file ? (
            <div className="mobd-upload__file">
              <span className="mobd-upload__name" title={file.name}>
                {file.name}
              </span>
              <span className="mobd-upload__size">{(file.size / 1024).toFixed(1)} KB</span>
              <button type="button" className="mobd-upload__remove" onClick={() => setFile(null)}>
                移除
              </button>
            </div>
          ) : null}
          {error ? <p className="mobd-import__error">{error}</p> : null}
        </div>
        <footer className="mobd-import__footer">
          <button type="button" className="mobd-btn mobd-btn--medium mobd-btn--default" onClick={onClose}>
            取消
          </button>
          <button type="button" className="mobd-btn mobd-btn--medium mobd-btn--primary" onClick={confirm} disabled={busy}>
            {busy ? '导入中…' : '确定'}
          </button>
        </footer>
      </section>
    </div>
  );
}

function applyPidTable(rows: DeclareRow[], table: string[][]) {
  const headerIndex = table.findIndex((row) => row.some((cell) => /商品标题|标题|sku|nspid|spid|mpid/i.test(cell)));
  if (headerIndex < 0) return { rows, updated: 0 };

  const header = table[headerIndex].map((cell) => cell.trim());
  const titleCol = header.findIndex((cell) => /标题/.test(cell));
  const skuIdCol = header.findIndex((cell) => /sku[_\s-]?id/i.test(cell));
  const skuCol = header.findIndex((cell) => !/sku[_\s-]?id/i.test(cell) && /sku|规格/i.test(cell));
  const nspidCol = header.findIndex((cell) => /nspid/i.test(cell));
  const spidCol = header.findIndex((cell) => !/nspid/i.test(cell) && /spid/i.test(cell));
  const mpidCol = header.findIndex((cell) => /mpid/i.test(cell));

  const keyOf = (title: string, sku: string) => `${title.trim()}\u0000${sku.trim()}`;
  const useSkuId = skuIdCol >= 0;
  const incoming = new Map<string, { nspid: string; spid: string; mpid: string }>();
  table.slice(headerIndex + 1).forEach((row) => {
    const title = titleCol >= 0 ? row[titleCol] || '' : '';
    const sku = skuCol >= 0 ? row[skuCol] || '' : '';
    const skuId = useSkuId ? (row[skuIdCol] || '').trim() : '';
    if (useSkuId ? !skuId : !title.trim()) return;
    incoming.set(useSkuId ? `id:${skuId}` : keyOf(title, sku), {
      nspid: nspidCol >= 0 ? (row[nspidCol] || '').trim() : '',
      spid: spidCol >= 0 ? (row[spidCol] || '').trim() : '',
      mpid: mpidCol >= 0 ? (row[mpidCol] || '').trim() : '',
    });
  });

  let updated = 0;
  const next = rows.map((row) => {
    const hit = incoming.get(useSkuId ? `id:${row.skuId.trim()}` : keyOf(row.productName, row.spec));
    if (!hit) return row;
    const merged = {
      ...row,
      nspid: hit.nspid || row.nspid,
      spid: hit.spid || row.spid,
      mpid: hit.mpid || row.mpid,
    };
    if (merged.nspid !== row.nspid || merged.spid !== row.spid || merged.mpid !== row.mpid) updated += 1;
    return merged;
  });

  return { rows: next, updated };
}


const DECLARE_STORE_KEY = 'axhub:my-order-batch-declare:rows:v1';

function readStoredRows(): DeclareRow[] {
  try {
    const raw = window.localStorage.getItem(DECLARE_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as DeclareRow[];
    }
  } catch {
    // localStorage may be unavailable
  }
  return ROWS;
}

function writeStoredRows(rows: DeclareRow[]) {
  try {
    window.localStorage.setItem(DECLARE_STORE_KEY, JSON.stringify(rows));
  } catch {
    // ignore quota / privacy mode errors
  }
}

function useSharedDeclareRows() {
  const [rows, setRowsState] = useState<DeclareRow[]>(readStoredRows);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === DECLARE_STORE_KEY) setRowsState(readStoredRows());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setRows: React.Dispatch<React.SetStateAction<DeclareRow[]>> = useCallback((action) => {
    setRowsState((current) => {
      const next =
        typeof action === 'function'
          ? (action as (prev: DeclareRow[]) => DeclareRow[])(current)
          : action;
      writeStoredRows(next);
      return next;
    });
  }, []);

  return [rows, setRows] as const;
}

export type { DeclareRow };

export type BatchDeclareInitialDialog =
  | 'import'
  | 'batch-name'
  | 'batch-feature'
  | 'hs-code'
  | 'refresh-channel'
  | 'preview';

export function BatchDeclareDialog({
  onClose,
  annotationIds = true,
  initialDialog,
  dialogToken,
}: {
  onClose?: () => void;
  annotationIds?: boolean;
  initialDialog?: BatchDeclareInitialDialog;
  dialogToken?: number;
}) {

  const [rows, setRows] = useSharedDeclareRows();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showDuplicatesOnly, setShowDuplicatesOnly] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [channelPrompt, setChannelPrompt] = useState<{ count: number } | null>(null);
  const [translating, setTranslating] = useState<'en' | 'zh' | null>(null);
  const [prompt, setPrompt] = useState<PromptConfig | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const [promptError, setPromptError] = useState('');
  const [promptFeature, setPromptFeature] = useState<FeatureKey[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [preview, setPreview] = useState<string | null>(null);
  const [hsDialog, setHsDialog] = useState<{
    open: boolean;
    keyword: string;
    mode: 'row' | 'batch';
    rowKey?: string;
  }>({ open: false, keyword: '', mode: 'row' });
  const promptInputRef = useRef<HTMLInputElement>(null);
  const refreshTimer = useRef<number | null>(null);
  const toastSeed = useRef(0);

  useEffect(
    () => () => {
      if (refreshTimer.current !== null) window.clearTimeout(refreshTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (prompt) promptInputRef.current?.focus();
  }, [prompt]);

  const pushToast = (type: ToastItem['type'], text: string) => {
    toastSeed.current += 1;
    const id = toastSeed.current;
    setToasts((current) => [...current, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 2200);
  };

  const displayRows = useMemo(() => {
    if (!showDuplicatesOnly) return rows;
    const counts = new Map<string, number>();
    rows.forEach((row) => counts.set(row.orderNo, (counts.get(row.orderNo) || 0) + 1));
    return rows.filter((row) => row.orderNo && (counts.get(row.orderNo) || 0) >= 2);
  }, [rows, showDuplicatesOnly]);

  const visibleKeys = displayRows.map((row) => row.key);
  const allSelected = visibleKeys.length > 0 && visibleKeys.every((key) => selected.has(key));
  const someSelected = visibleKeys.some((key) => selected.has(key));

  const updateRow = (key: string, patch: Partial<DeclareRow>) => {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  const updateNameCn = (key: string, value: string) => {
    const matched = value.trim() ? findFirstHsCodeByKeyword(value) : null;
    updateRow(key, matched ? { nameCn: value, customCode: matched.code } : { nameCn: value });
  };

  const toggleRow = (key: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((current) => {
      const next = new Set(current);
      if (allSelected) visibleKeys.forEach((key) => next.delete(key));
      else visibleKeys.forEach((key) => next.add(key));
      return next;
    });
  };

  const openPrompt = (config: PromptConfig) => {
    setPromptValue('');
    setPromptError('');
    setPromptFeature([]);
    setPrompt(config);
  };

  const submitPrompt = () => {
    if (!prompt) return;
    if (prompt.kind === 'feature') {
      prompt.onConfirm(promptFeature);
      setPrompt(null);
      setPromptFeature([]);
      return;
    }
    if (!prompt.pattern.test(promptValue)) {
      setPromptError(prompt.errorText);
      return;
    }
    prompt.onConfirm(promptValue);
    setPrompt(null);
    setPromptValue('');
    setPromptError('');
  };

  const applyBatchValue = (field: keyof DeclareRow, value: string, successText: string) => {
    setRows((current) => current.map((row) => ({ ...row, [field]: value })));
    pushToast('success', successText);
  };

  const applyBatchFeature = (value: FeatureKey[]) => {
    setRows((current) => current.map((row) => ({ ...row, feature: [...value] })));
    pushToast('success', '批量修改特征成功');
  };

  const translateNames = (direction: 'en' | 'zh') => {
    if (translating) return;
    const sourceField: 'nameEn' | 'nameCn' = direction === 'en' ? 'nameEn' : 'nameCn';
    const targetField: 'nameEn' | 'nameCn' = direction === 'en' ? 'nameCn' : 'nameEn';
    const visibleRows = displayRows;
    const sources = visibleRows.filter((row) => row[sourceField].trim());
    if (!sources.length) {
      pushToast('warning', direction === 'en' ? '没有可翻译的英文名' : '没有可翻译的中文名');
      return;
    }
    setTranslating(direction);
    window.setTimeout(() => {
      const visibleKeySet = new Set(visibleRows.map((row) => row.key));
      setRows((current) =>
        current.map((row) => {
          if (!visibleKeySet.has(row.key)) return row;
          const source = (row[sourceField] || '').trim();
          if (!source) return row;
          const dictionary = direction === 'en' ? EN_TO_CN : CN_TO_EN;
          const fallback = direction === 'en' ? row.nameCn : row.nameEn;
          return { ...row, [targetField]: dictionary.get(source) || fallback || source };
        }),
      );
      setTranslating(null);
      pushToast('success', `已翻译 ${sources.length} 条`);
    }, 900);
  };

  const toggleDuplicateFilter = () => {
    setShowDuplicatesOnly((current) => !current);
    setSelected(new Set());
  };

  const batchDeleteRows = () => {
    if (!selected.size) return;
    const totalByOrder = new Map<string, number>();
    rows.forEach((row) => totalByOrder.set(row.orderNo, (totalByOrder.get(row.orderNo) || 0) + 1));
    const selectedByOrder = new Map<string, number>();
    rows.forEach((row) => {
      if (selected.has(row.key)) {
        selectedByOrder.set(row.orderNo, (selectedByOrder.get(row.orderNo) || 0) + 1);
      }
    });
    const wouldEmpty = Array.from(selectedByOrder.entries()).some(
      ([orderNo, count]) => (totalByOrder.get(orderNo) || 0) - count < 1,
    );
    if (wouldEmpty) {
      pushToast('warning', '每个订单至少需要保留一个商品，无法删除');
      return;
    }
    setRows((current) => current.filter((row) => !selected.has(row.key)));
    setSelected(new Set());
    if (showDuplicatesOnly) setShowDuplicatesOnly(false);
  };

  const openHsForRow = (row: DeclareRow) => {
    setHsDialog({ open: true, keyword: row.nameCn.trim(), mode: 'row', rowKey: row.key });
  };

  const openHsForBatch = () => {
    setHsDialog({ open: true, keyword: '', mode: 'batch' });
  };

  const closeHsDialog = () => {
    setHsDialog((current) => ({ ...current, open: false }));
  };

  const importHsCode = (code: HsCode) => {
    if (hsDialog.mode === 'batch') {
      setPromptValue(code.code);
      setPromptError('');
    } else if (hsDialog.rowKey) {
      updateRow(hsDialog.rowKey, { customCode: code.code });
      pushToast('success', `已导入海关编码 ${code.code}`);
    }
    closeHsDialog();
  };

  useEffect(() => {
    if (!initialDialog) return;
    setImportOpen(false);
    setPrompt(null);
    setChannelPrompt(null);
    setPreview(null);
    setHsDialog((current) => ({ ...current, open: false }));
    if (initialDialog === 'import') {
      setImportOpen(true);
    } else if (initialDialog === 'batch-name') {
      openPrompt({
        title: '批量修改英文名',
        placeholder: '请输入批量修改的英文名',
        pattern: /\S+/,
        errorText: '请输入有效的英文名',
        onConfirm: (value) => applyBatchValue('nameEn', value, '批量修改英文名成功'),
      });
    } else if (initialDialog === 'batch-feature') {
      openPrompt({ kind: 'feature', title: '批量修改特征', onConfirm: applyBatchFeature });
    } else if (initialDialog === 'hs-code') {
      openHsForBatch();
    } else if (initialDialog === 'refresh-channel') {
      const missing = new Set(rows.filter((row) => !row.channel).map((row) => row.orderNo));
      setChannelPrompt({ count: Math.max(1, missing.size) });
    } else if (initialDialog === 'preview') {
      const img = rows.find((row) => row.img)?.img;
      if (img) setPreview(img);
    }
  }, [initialDialog, dialogToken]);

  const downloadTemplate = () => {
    const filled = rows.filter((row) => row.nspid.trim() || row.spid.trim() || row.mpid.trim());
    const table = [
      PID_TEMPLATE_HEADERS,
      ...filled.map((row) => [row.productName, row.spec, row.skuId, row.nspid, row.spid, row.mpid]),
    ];
    downloadBlob('Pid码导入模板.xlsx', buildXlsx(table, 'Pid码'));
  };

  const importFile = async (file: File) => {
    const table = await readTableFile(file);
    const result = applyPidTable(rows, table);
    if (result.updated > 0) setRows(result.rows);
    return result.updated;
  };

  const runRefresh = (source: RefreshSource, missingChannelPid: 'clear' | 'keep') => {
    if (refreshing) return;
    setRefreshing(true);
    refreshTimer.current = window.setTimeout(() => {
      let refreshed = 0;
      const nextRows = rows.map((row, index) => {
        const product = ROWS.find((item) => item.skuId === row.skuId);
        if (source === 'product') {
          if (!product) return row;
          return { ...row, nspid: product.nspid, spid: product.spid, mpid: product.mpid };
        }
        if (source === 'channel') {
          if (!row.channel) {
            return missingChannelPid === 'clear' ? { ...row, nspid: '', spid: '' } : row;
          }
          refreshed += 1;
          return {
            ...row,
            nspid: `CH${String(index + 1).padStart(4, '0')}`,
            spid: product ? product.spid : row.spid,
            mpid: product ? product.mpid : row.mpid,
          };
        }
        return { ...row, nspid: `NS2026${String(index + 1).padStart(4, '0')}` };
      });
      setRows(nextRows);
      setRefreshing(false);
      refreshTimer.current = null;
      if (source === 'channel' && refreshed === 0) {
        pushToast('warning', '没有已选择渠道的订单，暂无法按渠道刷新');
        return;
      }
      pushToast('success', `已按${REFRESH_SOURCE_LABELS[source]}刷新Pid码`);
    }, 700);
  };

  const refreshPid = (source: RefreshSource) => {
    if (refreshing) return;
    if (source === 'channel') {
      const missingOrders = new Set(rows.filter((row) => !row.channel).map((row) => row.orderNo));
      if (missingOrders.size > 0) {
        setChannelPrompt({ count: missingOrders.size });
        return;
      }
    }
    runRefresh(source, 'keep');
  };

  const renderHeader = (label: string, config?: TextPromptConfig) => (
    <div className="mobd-cell">
      {config ? (
        <span className="mobd-batch-header" role="button" onClick={() => openPrompt(config)}>
          <span className="mobd-batch-header__label">
            {label}
            <IconEdit />
          </span>
        </span>
      ) : (
        <span className="mobd-batch-header mobd-batch-header--plain">{label}</span>
      )}
    </div>
  );

  return (
      <div className="mobd-root">
        <div className="mobd-mask">
          <section
            className="mobd-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="批处理申报信息"
            data-annotation-id={annotationIds ? 'declare-required-fields' : undefined}
          >
            <header className="mobd-dialog__header">
              <h2 className="mobd-dialog__title">批处理申报信息</h2>
              <button type="button" className="mobd-dialog__close" aria-label="关闭" onClick={onClose}>
                <IconClose />
              </button>
            </header>
            <div className="mobd-dialog__body">
              <div className="mobd-toolbar">
                <button
                  type="button"
                  className={`mobd-btn mobd-btn--danger${selected.size ? '' : ' is-disabled'}`}
                  disabled={!selected.size}
                  onClick={batchDeleteRows}
                >
                  批量删除
                </button>
                <button type="button" className="mobd-btn mobd-btn--outline" onClick={toggleDuplicateFilter}>
                  {showDuplicatesOnly ? '取消查看重复订单' : '查看重复订单'}
                </button>
                <button
                  type="button"
                  className="mobd-btn mobd-btn--outline"
                  data-annotation-id={annotationIds ? 'declare-import-mpid' : undefined}
                  onClick={() => setImportOpen(true)}
                >
                  导入Pid码
                </button>
                <span className="mobd-toolbar__item">
                  <RefreshPidControl refreshing={refreshing} onRefresh={refreshPid} annotationIds={annotationIds} />
                </span>
              </div>
              <div className="mobd-table-frame">
                <div className="mobd-table-scroll">
                  <table className="mobd-table">
                    <colgroup>
                      <col style={{ width: 45 }} />
                      <col style={{ width: 60 }} />
                      <col style={{ width: 140 }} />
                      <col style={{ width: 220 }} />
                      <col style={{ width: 140 }} />
                      <col style={{ width: 160 }} />
                      <col style={{ width: 160 }} />
                      <col style={{ width: 130 }} />
                      <col style={{ width: 140 }} />
                      <col style={{ width: 180 }} />
                      <col style={{ width: 200 }} />
                      <col style={{ width: 170 }} />
                      <col style={{ width: 140 }} />
                      <col style={{ width: 120 }} />
                      <col style={{ width: 120 }} />
                      <col style={{ width: 120 }} />
                      <col style={{ width: 130 }} />
                      <col style={{ width: 120 }} />
                      <col style={{ width: 120 }} />
                      <col style={{ width: 180 }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th className="mobd-th mobd-th--center mobd-th--selection">
                          <div className="mobd-cell">
                            <Checkbox
                              checked={allSelected}
                              indeterminate={!allSelected && someSelected}
                              onChange={toggleAll}
                              label="全选"
                            />
                          </div>
                        </th>
                        <th className="mobd-th mobd-th--center">
                          <div className="mobd-cell">序号</div>
                        </th>
                        <th className="mobd-th">
                          <div className="mobd-cell">平台订单号</div>
                        </th>
                        <th className="mobd-th">
                          <div className="mobd-cell">产品信息</div>
                        </th>
                        <th className="mobd-th">
                          <div className="mobd-cell">规格</div>
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          <div className="mobd-cell">
                            <span className="mobd-batch-header">
                              <span
                                className="mobd-batch-header__label"
                                role="button"
                                onClick={() =>
                                  openPrompt({
                                    title: '批量修改英文名',
                                    placeholder: '请输入批量修改的英文名',
                                    pattern: /\S+/,
                                    errorText: '请输入有效的英文名',
                                    onConfirm: (value) =>
                                      applyBatchValue('nameEn', value, '批量修改英文名成功'),
                                  })
                                }
                              >
                                英文名
                                <IconEdit />
                              </span>
                              <Hint text="批量将英文名翻译为中文">
                                <span
                                  className="mobd-translate-icon"
                                  role="button"
                                  aria-label="批量将英文名翻译为中文"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    translateNames('en');
                                  }}
                                >
                                  {translating === 'en' ? <span className="mobd-spinner" /> : <IconTranslate />}
                                </span>
                              </Hint>
                            </span>
                          </div>
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          <div className="mobd-cell">
                            <span className="mobd-batch-header">
                              <span
                                className="mobd-batch-header__label"
                                role="button"
                                onClick={() =>
                                  openPrompt({
                                    title: '批量修改中文名',
                                    placeholder: '请输入批量修改的中文名',
                                    pattern: /\S+/,
                                    errorText: '请输入有效的中文名',
                                    onConfirm: (value) =>
                                      applyBatchValue('nameCn', value, '批量修改中文名成功'),
                                  })
                                }
                              >
                                中文名
                                <IconEdit />
                              </span>
                              <Hint text="批量将中文名翻译为英文">
                                <span
                                  className="mobd-translate-icon"
                                  role="button"
                                  aria-label="批量将中文名翻译为英文"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    translateNames('zh');
                                  }}
                                >
                                  {translating === 'zh' ? <span className="mobd-spinner" /> : <IconTranslate />}
                                </span>
                              </Hint>
                            </span>
                          </div>
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          {renderHeader('数量', {
                            title: '批量修改数量',
                            placeholder: '请输入批量修改的数量',
                            pattern: /^\d+$/,
                            errorText: '请输入有效的数字',
                            onConfirm: (value) => applyBatchValue('qty', String(Number(value)), '批量修改数量成功'),
                          })}
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          {renderHeader('单位价值USD', {
                            title: '批量修改单位价值USD',
                            placeholder: '请输入批量修改的单位价值USD',
                            pattern: /^(0|[1-9]\d*)(\.\d{1,2})?$/,
                            errorText: '请输入有效的数字，最多两位小数',
                            onConfirm: (value) =>
                              applyBatchValue('unitValue', value, '批量修改单位价值USD成功'),
                          })}
                        </th>
                        <th className="mobd-th" data-annotation-id={annotationIds ? 'declare-col-nspid' : undefined}>
                          <div className="mobd-cell">制造商产品识别码(nsPid)</div>
                        </th>
                        <th className="mobd-th mobd-th--editable" data-annotation-id={annotationIds ? 'declare-col-spid' : undefined}>
                          {renderHeader('国际标准商品编码(sPid)', {
                            title: '批量修改国际标准商品编码(sPid)',
                            placeholder: '请输入批量修改的国际标准商品编码(sPid)',
                            pattern: /\S+/,
                            errorText: '请输入有效的国际标准商品编码',
                            onConfirm: (value) =>
                              applyBatchValue('spid', value.trim(), '批量修改国际标准商品编码成功'),
                          })}
                        </th>
                        <th className="mobd-th" data-annotation-id={annotationIds ? 'declare-col-mpid' : undefined}>
                          <div className="mobd-cell">商家产品识别码(mPid)</div>
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          {renderHeader('单位重量kg', {
                            title: '批量修改单位重量kg',
                            placeholder: '请输入批量修改的单位重量kg',
                            pattern: /^(0|[1-9]\d*)(\.\d{1,2})?$/,
                            errorText: '请输入有效的数字，最多两位小数',
                            onConfirm: (value) =>
                              applyBatchValue('unitWeight', value, '批量修改单位重量kg成功'),
                          })}
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          {renderHeader('长(CM)', {
                            title: '批量修改长(CM)',
                            placeholder: '请输入批量修改的长(CM)',
                            pattern: /^\d+$/,
                            errorText: '请输入有效的数字',
                            onConfirm: (value) => applyBatchValue('length', String(Number(value)), '批量修改长(CM)成功'),
                          })}
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          {renderHeader('宽(CM)', {
                            title: '批量修改宽(CM)',
                            placeholder: '请输入批量修改的宽(CM)',
                            pattern: /^\d+$/,
                            errorText: '请输入有效的数字',
                            onConfirm: (value) => applyBatchValue('width', String(Number(value)), '批量修改宽(CM)成功'),
                          })}
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          {renderHeader('高(CM)', {
                            title: '批量修改高(CM)',
                            placeholder: '请输入批量修改的高(CM)',
                            pattern: /^\d+$/,
                            errorText: '请输入有效的数字',
                            onConfirm: (value) => applyBatchValue('height', String(Number(value)), '批量修改高(CM)成功'),
                          })}
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          {renderHeader('海关编码', {
                            title: '批量修改海关编码',
                            placeholder: '请输入批量修改的海关编码',
                            pattern: /\S+/,
                            errorText: '请输入有效的海关编码',
                            query: { onQuery: openHsForBatch },
                            onConfirm: (value) =>
                              applyBatchValue('customCode', value.trim(), '批量修改海关编码成功'),
                          })}
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          {renderHeader('材质', {
                            title: '批量修改材质',
                            placeholder: '请输入批量修改的材质',
                            pattern: /\S+/,
                            errorText: '请输入有效的材质',
                            onConfirm: (value) => applyBatchValue('material', value.trim(), '批量修改材质成功'),
                          })}
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          {renderHeader('用途', {
                            title: '批量修改用途',
                            placeholder: '请输入批量修改的用途',
                            pattern: /\S+/,
                            errorText: '请输入有效的用途',
                            onConfirm: (value) => applyBatchValue('use', value.trim(), '批量修改用途成功'),
                          })}
                        </th>
                        <th className="mobd-th mobd-th--editable">
                          <div className="mobd-cell">
                            <span className="mobd-batch-header" role="button" onClick={() => openPrompt({ kind: 'feature', title: '批量修改特征', onConfirm: applyBatchFeature })}>
                              <span className="mobd-batch-header__label">
                                特征
                                <IconEdit />
                              </span>
                            </span>
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayRows.map((row, index) => (
                        <tr key={row.key} className="mobd-tr">
                          <td className="mobd-td mobd-td--center mobd-td--selection">
                            <div className="mobd-cell">
                              <Checkbox
                                checked={selected.has(row.key)}
                                onChange={() => toggleRow(row.key)}
                                label={`选择第 ${index + 1} 行`}
                              />
                            </div>
                          </td>
                          <td className="mobd-td mobd-td--center">
                            <div className="mobd-cell">{index + 1}</div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell mobd-cell--num">{row.orderNo}</div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell mobd-cell--product">
                              <img
                                className="mobd-product-img"
                                src={row.img}
                                alt={row.productName}
                                onClick={() => setPreview(row.img)}
                              />
                              <span className="mobd-product-name">{row.productName}</span>
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell mobd-cell--ellipsis" title={row.spec}>
                              {row.spec}
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <TextCell value={row.nameEn} onChange={(value) => updateRow(row.key, { nameEn: value })} />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <TextCell value={row.nameCn} onChange={(value) => updateNameCn(row.key, value)} />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <NumberCell value={row.qty} onChange={(value) => updateRow(row.key, { qty: value })} />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <NumberCell
                                value={row.unitValue}
                                precision={2}
                                onChange={(value) => updateRow(row.key, { unitValue: value })}
                              />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <TextCell value={row.nspid} onChange={(value) => updateRow(row.key, { nspid: value })} />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <TextCell value={row.spid} onChange={(value) => updateRow(row.key, { spid: value })} />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <TextCell
                                value={row.mpid}
                                onChange={(value) => updateRow(row.key, { mpid: value })}
                                annotationId={annotationIds && row.key === 'r1' ? 'declare-mpid-disabled' : undefined}
                              />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <NumberCell
                                value={row.unitWeight}
                                precision={2}
                                onChange={(value) => updateRow(row.key, { unitWeight: value })}
                              />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <NumberCell value={row.length} onChange={(value) => updateRow(row.key, { length: value })} />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <NumberCell value={row.width} onChange={(value) => updateRow(row.key, { width: value })} />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <NumberCell value={row.height} onChange={(value) => updateRow(row.key, { height: value })} />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <TextCell
                                value={row.customCode}
                                onChange={(value) => updateRow(row.key, { customCode: value })}
                                search
                                onSearch={() => openHsForRow(row)}
                              />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <TextCell
                                value={row.material}
                                onChange={(value) => updateRow(row.key, { material: value })}
                              />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <TextCell value={row.use} onChange={(value) => updateRow(row.key, { use: value })} />
                            </div>
                          </td>
                          <td className="mobd-td">
                            <div className="mobd-cell">
                              <FeatureSelect
                                value={row.feature}
                                onChange={(value) => updateRow(row.key, { feature: value })}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <footer className="mobd-dialog__footer">
              <button type="button" className="mobd-btn mobd-btn--medium mobd-btn--default" onClick={onClose}>
                取消
              </button>
              <button
                type="button"
                className="mobd-btn mobd-btn--medium mobd-btn--primary"
                onClick={() => pushToast('success', '保存成功')}
              >
                保存
              </button>
            </footer>
          </section>
        </div>
        <ImportPidDialog
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onDownloadTemplate={downloadTemplate}
          onImport={importFile}
          annotationIds={annotationIds}
        />
        <HsCodeDialog
          open={hsDialog.open}
          initialKeyword={hsDialog.keyword}
          onClose={closeHsDialog}
          onImport={importHsCode}
        />
        {prompt
          ? createPortal(
              <div
                className="mobd-msgbox-mask mobd-portal"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) setPrompt(null);
                }}
              >
                <section className="mobd-msgbox" role="dialog" aria-modal="true" aria-label={prompt.title}>
                  <header className="mobd-msgbox__header">
                    <h3 className="mobd-msgbox__title">{prompt.title}</h3>
                    <button
                      type="button"
                      className="mobd-msgbox__close"
                      aria-label="关闭"
                      onClick={() => setPrompt(null)}
                    >
                      <IconClose />
                    </button>
                  </header>
                  <div className="mobd-msgbox__body">
                    {prompt.kind === 'feature' ? (
                      <div className="mobd-msgbox__features">
                        {FEATURE_OPTIONS.map((option) => {
                          const checked = promptFeature.includes(option.value);
                          return (
                            <label key={option.value} className="mobd-msgbox__feature">
                              <Checkbox
                                checked={checked}
                                onChange={() =>
                                  setPromptFeature((current) =>
                                    checked
                                      ? current.filter((item) => item !== option.value)
                                      : [...current, option.value],
                                  )
                                }
                                label={option.label}
                              />
                              <span>{option.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <>
                        <div className="mobd-msgbox__input-row">
                          <input
                            ref={promptInputRef}
                            className={`mobd-input${promptError ? ' is-error' : ''}`}
                            type="text"
                            placeholder={prompt.placeholder}
                            value={promptValue}
                            onChange={(event) => {
                              setPromptValue(event.target.value);
                              setPromptError('');
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') {
                                event.preventDefault();
                                submitPrompt();
                              }
                            }}
                          />
                          {prompt.query ? (
                            <button
                              type="button"
                              className="mobd-btn mobd-btn--outline mobd-msgbox__query"
                              onClick={() => prompt.query?.onQuery()}
                            >
                              查询编码
                            </button>
                          ) : null}
                        </div>
                        {promptError ? <p className="mobd-msgbox__error">{promptError}</p> : null}
                      </>
                    )}
                  </div>
                  <footer className="mobd-msgbox__footer">
                    <button
                      type="button"
                      className="mobd-btn mobd-btn--medium mobd-btn--default"
                      onClick={() => setPrompt(null)}
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      className="mobd-btn mobd-btn--medium mobd-btn--primary"
                      onClick={submitPrompt}
                    >
                      确定
                    </button>
                  </footer>
                </section>
              </div>,
              document.body,
            )
          : null}
        {channelPrompt
          ? createPortal(
              <div
                className="mobd-msgbox-mask mobd-portal"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) setChannelPrompt(null);
                }}
              >
                <section className="mobd-msgbox" role="dialog" aria-modal="true" aria-label="按渠道刷新Pid码">
                  <header className="mobd-msgbox__header">
                    <h3 className="mobd-msgbox__title">刷新Pid码</h3>
                    <button
                      type="button"
                      className="mobd-msgbox__close"
                      aria-label="关闭"
                      onClick={() => setChannelPrompt(null)}
                    >
                      <IconClose />
                    </button>
                  </header>
                  <div className="mobd-msgbox__body">
                    <p className="mobd-msgbox__text">
                      有 {channelPrompt.count} 个订单尚未选择渠道，无法按渠道刷新Pid码。这些订单的Pid码要如何处理？
                    </p>
                    <p className="mobd-msgbox__hint">清空Pid将清除nsPid和sPid，保留mPid。</p>
                  </div>
                  <footer className="mobd-msgbox__footer">
                    <button
                      type="button"
                      className="mobd-btn mobd-btn--medium mobd-btn--default"
                      onClick={() => {
                        setChannelPrompt(null);
                        runRefresh('channel', 'keep');
                      }}
                    >
                      保留原值
                    </button>
                    <button
                      type="button"
                      className="mobd-btn mobd-btn--medium mobd-btn--danger"
                      onClick={() => {
                        setChannelPrompt(null);
                        runRefresh('channel', 'clear');
                      }}
                    >
                      清空Pid
                    </button>
                  </footer>
                </section>
              </div>,
              document.body,
            )
          : null}
        {preview
          ? createPortal(
              <div className="mobd-lightbox mobd-portal" onClick={() => setPreview(null)}>
                <img src={preview} alt="" />
              </div>,
              document.body,
            )
          : null}
        {toasts.length
          ? createPortal(
              <div className="mobd-toasts mobd-portal">
                {toasts.map((toast) => (
                  <div key={toast.id} className={`mobd-toast mobd-toast--${toast.type}`}>
                    {toast.type === 'success' ? (
                      <span className="mobd-toast__icon">
                        <IconCheck size={14} />
                      </span>
                    ) : (
                      <span className="mobd-toast__icon mobd-toast__icon--warn">!</span>
                    )}
                    <span>{toast.text}</span>
                  </div>
                ))}
              </div>,
              document.body,
            )
          : null}
      </div>
  );
}

export default BatchDeclareDialog;
