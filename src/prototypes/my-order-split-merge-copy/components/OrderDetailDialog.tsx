import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { DeclareRow, Order, OrderCosts, OrderDelivery, OrderRowRef, OtherCostItem } from '../data/orders';
import {
  USD_CNY_RATE,
  VIRTUAL_PURCHASES,
  ORDER_PURCHASE_METHOD_LABELS,
  isCountedPurchase,
  isMergedOrder,
  money,
  orderPurchaseCost,
  summarizePurchase,
  sumQty,
} from '../data/orders';
import { ConfirmDialog, Copyable, type ToastType } from './ui';
import { SelectBox } from './SelectBox';

const CHANNEL_OPTIONS = [
  'Seller-Defined STD Logitstics',
  'Seller-Defined Expedited Shipping',
  'DHL eCommerce Packet Plus',
];

type DetailTab = 'basic' | 'edit' | 'package' | 'finance' | 'remark' | 'time' | 'log' | 'logistics' | 'international';

const DETAIL_TABS: { key: DetailTab; label: string }[] = [
  { key: 'basic', label: '基础信息' },
  { key: 'edit', label: '信息编辑' },
  { key: 'package', label: '包裹' },
  { key: 'finance', label: '财务' },
  { key: 'remark', label: '备注' },
  { key: 'time', label: '时间' },
  { key: 'log', label: '日志跟踪' },
  { key: 'logistics', label: '采购单' },
  { key: 'international', label: '国际物流' },
];

const STATUS_LABELS: Record<Order['statusKey'], string> = {
  new: '新订单',
  picking: '采购配货',
  warehouse: '仓库处理',
  shipping: '已发货',
  completed: '已完成',
  void: '已作废',
};

const FEATURE_OPTIONS = [
  { value: 'spec', label: '特货' },
  { value: 'metal', label: '金属' },
  { value: 'food', label: '食物' },
  { value: 'full-battery', label: '纯电池' },
  { value: 'battery', label: '带电池' },
  { value: 'water', label: '液体' },
];

const FEATURE_LABEL: Record<string, string> = Object.fromEntries(FEATURE_OPTIONS.map((o) => [o.value, o.label]));

const DECLARE_COPY: Record<
  string,
  { en: string; zh: string; weight: string; material: string; use: string; code: string; dims: [string, string, string] }
> = {
  'p-brush': {
    en: "Men's White T-Shirt",
    zh: '男士白色短袖T恤',
    weight: '0.32',
    material: '棉',
    use: '日常穿着',
    code: '6109100021',
    dims: ['28', '20', '4'],
  },
  'p-tote': {
    en: "Women's Tote Bag",
    zh: '女士托特包',
    weight: '0.48',
    material: 'PU',
    use: '日常收纳',
    code: '4202220000',
    dims: ['36', '28', '8'],
  },
  'p-chain': {
    en: "Women's Underarm Bag",
    zh: '女士腋下包',
    weight: '0.38',
    material: 'PU皮革',
    use: '日常搭配',
    code: '4202210090',
    dims: ['26', '16', '8'],
  },
  'p-clogs': {
    en: "Men's Clogs",
    zh: '男士洞洞鞋',
    weight: '0.55',
    material: 'EVA',
    use: '日常穿着',
    code: '6403990090',
    dims: ['32', '22', '12'],
  },
  'p-burgundy': {
    en: "Women's Two-Piece Set",
    zh: '女士两件套',
    weight: '0.68',
    material: '聚酯纤维',
    use: '日常穿着',
    code: '6204130090',
    dims: ['34', '26', '6'],
  },
};

const EN_TO_ZH: Record<string, string> = {};
const ZH_TO_EN: Record<string, string> = {};
Object.values(DECLARE_COPY).forEach((copy) => {
  EN_TO_ZH[copy.en.trim().toLowerCase()] = copy.zh;
  ZH_TO_EN[copy.zh.trim()] = copy.en;
});

function buildDefaultDeclares(order: Order): DeclareRow[] {
  return order.products.map((product, index) => {
    const copy = DECLARE_COPY[product.id];
    return {
      id: `${product.id}-${index}`,
      imgUrl: product.img,
      englishName: copy ? copy.en : product.itemName.slice(0, 48),
      chineseName: copy ? copy.zh : '',
      quantity: String(product.quantity),
      unitValue: money(product.price),
      unitWeight: copy ? copy.weight : '0.50',
      nsPid: `GEN-${product.itemCode}-V${index + 1}`,
      sPid: '',
      mPid: '',
      length: copy ? copy.dims[0] : '',
      width: copy ? copy.dims[1] : '',
      height: copy ? copy.dims[2] : '',
      customCode: copy ? copy.code : '',
      meterial: copy ? copy.material : '',
      use: copy ? copy.use : '',
      feature: [],
    };
  });
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function slashTime(value: string | undefined): string {
  if (!value || value === '-') return '-';
  return value.replace(/-/g, '/');
}

function nowText(): string {
  const d = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function platformStatus(order: Order): string {
  const priority = ['等待买家付款', '已退款', '已作废', '已签收', '部分发货', '已发货', '等待发货'];
  const hit = priority.find((tag) => order.tags.includes(tag));
  if (hit) return hit;
  if (order.tags.includes('已支付')) return '等待发货';
  if (order.statusKey === 'completed') return '已签收';
  if (order.statusKey === 'void') return '已作废';
  if (order.statusKey === 'shipping') return '已发货';
  return '等待发货';
}

function sortingLabel(order: Order): string {
  if (order.products.length > 1) return '多品混合';
  return sumQty(order.products) > 1 ? '单品多数' : '单品单数';
}

function colorAndOptions(order: Order, index: number): { color: string; options: string } {
  const attrs = order.products[index]?.attrs || [];
  const colorAttr = attrs.find((a) => a.label === '颜色' || a.label.toLowerCase() === 'color');
  const rest = attrs.filter((a) => a !== colorAttr).map((a) => `${a.label} ${a.value}`);
  return {
    color: colorAttr ? colorAttr.value : '-',
    options: rest.length > 0 ? rest.join(', ') : '-',
  };
}

function pickProductRemark(order: Order, field: 'remarkSeller' | 'pickingRemark' | 'remarkBuyer'): string {
  const hit = order.products.map((p) => p[field]).find((v) => v && v !== '-');
  return hit || '';
}

function formatSellerRemark(text: string): string {
  return text ? text.replace(/\r\n|\r|\n/g, '#') : '-';
}

function relativeTime(time: string): string {
  const parsed = new Date(time.replace(/-/g, '/'));
  if (Number.isNaN(parsed.getTime())) return '';
  const diff = Date.now() - parsed.getTime();
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  return hours < 24 ? `${Math.max(hours, 0)}小时前` : `${days}天前`;
}

interface PromptState {
  title: string;
  tip?: string;
  notice?: string;
  label?: string;
  initial: string;
  placeholder?: string;
  numeric?: boolean;
  multiline?: boolean;
  options?: string[];
  onSave: (value: string) => void;
}

function PromptDialog({
  prompt,
  onClose,
  onSave,
}: {
  prompt: PromptState;
  onClose: () => void;
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(prompt.initial);
  const [error, setError] = useState('');

  useEffect(() => {
    setValue(prompt.initial);
    setError('');
  }, [prompt]);

  const submit = () => {
    if (prompt.options) {
      onSave(value || prompt.options[0]);
      return;
    }
    if (prompt.numeric && !/^$|^-?\d+(\.\d+)?$/.test(value)) {
      setError('请输入数字（包括负数）');
      return;
    }
    onSave(value);
  };

  return (
    <div className="mo-overlay mo-od-sub-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-small-dialog mo-od-prompt"
        role="dialog"
        aria-modal="true"
        aria-label={prompt.title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">{prompt.title}</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          {prompt.notice ? <div className="mo-od-prompt-notice">{prompt.notice}</div> : null}
          {prompt.options ? (
            <div className="channel-options">
              {prompt.options.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={`channel-option${value === item ? ' is-checked' : ''}`}
                  onClick={() => setValue(item)}
                >
                  <span className="merge-radio-dot" />
                  <span>{item}</span>
                </button>
              ))}
            </div>
          ) : prompt.multiline ? (
            <textarea
              className="mo-od-textarea"
              value={value}
              autoFocus
              placeholder={prompt.placeholder || '请输入'}
              onChange={(event) => setValue(event.target.value)}
            />
          ) : (
            <>
              {prompt.tip ? <div className="mo-od-prompt-tip">{prompt.tip}</div> : null}
              <input
                className="mo-input"
                value={value}
                autoFocus
                placeholder={prompt.placeholder || '请输入'}
                onChange={(event) => {
                  setValue(event.target.value);
                  if (error) setError('');
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') submit();
                }}
              />
              {error ? <div className="mo-od-field-error">{error}</div> : null}
            </>
          )}
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="mo-btn mo-btn--primary" onClick={submit}>
              确定
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface OtherCostDraft {
  name: string;
  mode: 'add' | 'minus';
  value: string;
}

const PURCHASE_STATUS_TONE: Record<string, string> = {
  待采购: 'warn',
  待确认: 'warn',
  待发货: 'warn',
  运输中: 'blue',
  已签收待入库: 'blue',
  已入库: 'success',
  已出库: 'success',
  已拒绝: 'danger',
  已作废: 'gray',
};

interface PurchaseCostRow {
  key: string;
  purchaseNo: string;
  virtual: boolean;
  img?: string;
  productName: string;
  skuText: string;
  platform: string;
  supplier: string;
  quantity: string;
  status: string;
  statusTone: string;
  createdAt: string;
  amount: number;
  counted: boolean;
}

function PurchaseCostDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const rows: PurchaseCostRow[] = [];
  order.products.forEach((product, index) => {
    const co = colorAndOptions(order, index);
    const spec = [co.color && co.color !== '-' ? `颜色 ${co.color}` : '', co.options && co.options !== '-' ? co.options : '']
      .filter(Boolean)
      .join(' ');
    (product.purchases || []).forEach((record, recordIndex) => {
      const poStatusLabels: Record<string, string> = {
        pending: '待采购',
        purchasing: '采购中',
        completed: '已完成',
        archived: '已归档',
        void: '已作废',
      };
      const poTone: Record<string, string> = {
        pending: 'warn',
        purchasing: 'blue',
        completed: 'success',
        archived: 'gray',
        void: 'gray',
      };
      const hasMethod = !!record.method && !!record.poStatus;
      rows.push({
        key: `${product.id}-${record.purchaseNo}-${recordIndex}`,
        purchaseNo: record.purchaseNo,
        virtual: false,
        img: product.img,
        productName: product.itemName,
        skuText: `SkuCode: ${product.skuCode || '-'}${spec ? ` · ${spec}` : ''}`,
        platform: record.method ? ORDER_PURCHASE_METHOD_LABELS[record.method] : record.platform,
        supplier: record.supplier,
        quantity: hasMethod ? String(record.actualQty ?? 0) : String(record.quantity),
        status: hasMethod ? poStatusLabels[record.poStatus as string] || record.status : record.status,
        statusTone: hasMethod
          ? poTone[record.poStatus as string] || 'gray'
          : PURCHASE_STATUS_TONE[record.status] || 'gray',
        createdAt: record.createdAt,
        amount: record.totalAmount || 0,
        counted: hasMethod ? record.poStatus !== 'void' : isCountedPurchase(record),
      });
    });
  });
  const virtuals = VIRTUAL_PURCHASES.filter((item) => item.platformOrderNo === order.platOrderNo);
  virtuals.forEach((item) => {
    rows.push({
      key: item.purchaseNo,
      purchaseNo: item.purchaseNo,
      virtual: true,
      productName: '补录采购单',
      skuText: '整单补录',
      platform: '补录',
      supplier: '-',
      quantity: '-',
      status: '有效',
      statusTone: 'success',
      createdAt: item.createdAt,
      amount: item.totalAmount,
      counted: true,
    });
  });
  const validCount = rows.filter((row) => row.counted).length;
  const totalCost = round2(rows.reduce((sum, row) => sum + (row.counted ? row.amount : 0), 0));

  return (
    <div className="mo-overlay mo-od-sub-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-oc-pc-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="采购成本明细"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">采购成本明细</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          <div className="mo-oc-pc-stats">
            <div className="mo-oc-pc-stat">
              <span className="mo-oc-pc-stat-label">采购单总数</span>
              <span className="mo-oc-pc-stat-value">
                {rows.length} 笔
                {virtuals.length > 0 ? <em className="mo-oc-pc-stat-note">含补录 {virtuals.length} 笔</em> : null}
              </span>
            </div>
            <div className="mo-oc-pc-stat">
              <span className="mo-oc-pc-stat-label">有效采购单</span>
              <span className="mo-oc-pc-stat-value">{validCount} 笔</span>
            </div>
            <div className="mo-oc-pc-stat mo-oc-pc-stat--total">
              <span className="mo-oc-pc-stat-label">采购成本合计</span>
              <span className="mo-oc-pc-stat-value">{yuanText(totalCost)}</span>
            </div>
          </div>
          {rows.length === 0 ? (
            <div className="purchase-empty">暂无采购单</div>
          ) : (
            <table className="purchase-table mo-oc-pc-table">
              <colgroup>
                <col style={{ width: 148 }} />
                <col />
                <col style={{ width: 112 }} />
                <col style={{ width: 44 }} />
                <col style={{ width: 112 }} />
                <col style={{ width: 148 }} />
                <col style={{ width: 96 }} />
              </colgroup>
              <thead>
                <tr>
                  <th>采购单号</th>
                  <th>商品/SKU</th>
                  <th>采购方式/供应商</th>
                  <th>数量</th>
                  <th>状态</th>
                  <th>采购时间</th>
                  <th className="is-right">采购成本</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} className={row.counted ? '' : 'is-excluded'}>
                    <td className="purchase-no">
                      {row.virtual ? (
                        <span className="mo-oc-pc-no">{row.purchaseNo}</span>
                      ) : (
                        <a
                          className="purchase-no-link"
                          href="/prototypes/purchase-order-tracking-copy/?page=purchase-order-management"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {row.purchaseNo}
                        </a>
                      )}
                    </td>
                    <td>
                      <div className="mo-oc-pc-prod">
                        {row.virtual ? (
                          <span className="mo-oc-sku-virtual-icon mo-oc-pc-img">补</span>
                        ) : (
                          <img className="mo-oc-pc-img" src={row.img} alt="" />
                        )}
                        <div className="mo-oc-pc-prod-text">
                          <div className="mo-oc-pc-prod-name">{row.productName}</div>
                          <div className="mo-oc-pc-prod-sub">{row.skuText}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="mo-oc-pc-cell">{row.platform}</div>
                      <div className="mo-oc-pc-prod-sub">{row.supplier}</div>
                    </td>
                    <td>{row.quantity}</td>
                    <td>
                      <span className={`o-tag o-tag--${row.statusTone}`}>{row.status}</span>
                    </td>
                    <td className="purchase-time">{row.createdAt}</td>
                    <td className="is-right">
                      <span className="mo-oc-pc-amount">{yuanText(row.amount)}</span>
                      {row.counted ? null : <div className="mo-oc-pc-excl">不计入</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose}>
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const formatMoney = (value: number) => round2(value).toFixed(2);

const filterAmountInput = (raw: string): string => {
  let text = String(raw ?? '').replace(/[^\d.]/g, '');
  const dot = text.indexOf('.');
  if (dot !== -1) text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  if (text.startsWith('.')) text = `0${text}`;
  return text;
};

const yuanText = (value: number) => (value < 0 ? `-¥ ${formatMoney(Math.abs(value))}` : `¥ ${formatMoney(value)}`);

function OtherCostDialog({
  initial,
  onClose,
  onConfirm,
}: {
  initial: OtherCostItem[];
  onClose: () => void;
  onConfirm: (items: OtherCostItem[]) => void;
}) {
  const [rows, setRows] = useState<OtherCostDraft[]>(() =>
    initial.length
      ? initial.map((item) => ({ name: item.name, mode: item.mode, value: String(item.value || '') }))
      : [{ name: '', mode: 'add', value: '' }],
  );

  const net = round2(
    rows.reduce(
      (sum, row) => sum + (row.mode === 'minus' ? -(Number(row.value) || 0) : Number(row.value) || 0),
      0,
    ),
  );
  const totalText = net === 0 ? '¥ 0.00' : `${net > 0 ? '+' : '−'} ¥ ${formatMoney(Math.abs(net))}`;

  const patchRow = (index: number, patch: Partial<OtherCostDraft>) =>
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const stepValue = (index: number, delta: number) =>
    setRows((prev) =>
      prev.map((row, i) =>
        i === index ? { ...row, value: String(Math.max(0, round2((Number(row.value) || 0) + delta))) } : row,
      ),
    );

  const confirm = () => {
    const cleaned: OtherCostItem[] = rows
      .map((row) => ({ name: row.name.trim(), mode: row.mode, value: round2(Number(row.value) || 0) }))
      .filter((item) => item.name || item.value > 0);
    onConfirm(cleaned);
  };

  return (
    <div className="mo-overlay mo-od-sub-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-oc-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="编辑其他成本"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">编辑其他成本</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          <div className="mo-oc-list">
            {rows.map((row, index) => (
              <div className="mo-oc-row" key={index}>
                <input
                  className="mo-input mo-oc-name"
                  placeholder="请输入成本项名称"
                  value={row.name}
                  onChange={(event) => patchRow(index, { name: event.target.value })}
                />
                <div className="mo-oc-mode">
                  <SelectBox
                    value={row.mode === 'minus' ? '减' : '加'}
                    options={['加', '减']}
                    width={72}
                    portal
                    onChange={(v) => patchRow(index, { mode: v === '减' ? 'minus' : 'add' })}
                  />
                </div>
                <div className="mo-oc-value">
                  <div className="mo-oc-stepper">
                    <button
                      type="button"
                      className="mo-oc-step-btn"
                      aria-label="减少金额"
                      disabled={(Number(row.value) || 0) <= 0}
                      onClick={() => stepValue(index, -1)}
                    >
                      −
                    </button>
                    <input
                      className="mo-oc-step-input"
                      placeholder="金额"
                      value={row.value}
                      onChange={(event) => patchRow(index, { value: filterAmountInput(event.target.value) })}
                      onBlur={(event) => {
                        if (event.target.value.endsWith('.')) {
                          patchRow(index, { value: event.target.value.slice(0, -1) });
                        }
                      }}
                    />
                    <span className="mo-oc-step-unit">RMB</span>
                    <button
                      type="button"
                      className="mo-oc-step-btn"
                      aria-label="增加金额"
                      onClick={() => stepValue(index, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="mo-oc-remove"
                  aria-label="删除成本项"
                  onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="mo-oc-add"
            onClick={() => setRows((prev) => [...prev, { name: '', mode: 'add', value: '' }])}
          >
            + 添加一项
          </button>
          <div className="mo-oc-total">
            <span>其他成本合计</span>
            <span className="mo-oc-total-value">{totalText}</span>
          </div>
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="mo-btn mo-btn--primary" onClick={confirm}>
              确定
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureSelect({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; minWidth: number } | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuHeight = Math.min(FEATURE_OPTIONS.length * 30 + 12, 220);
    const below = window.innerHeight - rect.bottom - 8;
    const top = below >= menuHeight || rect.top < below ? rect.bottom + 4 : Math.max(8, rect.top - menuHeight - 4);
    setPos({ left: rect.left, top, minWidth: Math.max(rect.width, 168) });
    setOpen(true);
  };

  const text = value.length > 0 ? value.map((v) => FEATURE_LABEL[v] || v).join('、') : '请选择';
  const toggleOption = (val: string) => {
    onChange(value.includes(val) ? value.filter((v) => v !== val) : [...value, val]);
  };

  return (
    <div className="mo-od-multi">
      <button
        type="button"
        ref={btnRef}
        className={`mo-od-multi-btn${value.length === 0 ? ' is-placeholder' : ''}`}
        onClick={toggle}
        title={value.length > 0 ? text : undefined}
      >
        <span className="mo-od-multi-text">{text}</span>
        <ChevronDown size={12} />
      </button>
      {open && pos
        ? createPortal(
            <div
              className="mo-od-multi-menu"
              ref={menuRef}
              style={{ left: pos.left, top: pos.top, minWidth: pos.minWidth }}
            >
              {FEATURE_OPTIONS.map((option) => {
                const checked = value.includes(option.value);
                return (
                  <button
                    type="button"
                    key={option.value}
                    className={`mo-od-multi-opt${checked ? ' is-checked' : ''}`}
                    onClick={() => toggleOption(option.value)}
                  >
                    <span className="mo-od-multi-check">{checked ? <Check size={10} /> : null}</span>
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

interface LogEntry {
  time: string;
  title: string;
  content: string;
  account: string;
}

const LOG_PAGE_SIZE = 10;

export type OrderDetailInitialDialog =
  | 'edit'
  | 'purchase-cost'
  | 'other-cost'
  | 'apply-track'
  | 'confirm-again'
  | 'alert'
  | 'preview-image';

export function OrderDetailDialog({
  row,
  onClose,
  onCopy,
  notify,
  onUpdateOrder,
  onOpenPurchase,
  packageOrders = [],
  onUpdatePackage,
  initialDialog,
  dialogToken,
}: {
  row: OrderRowRef | null;
  onClose: () => void;
  onCopy: (value: string) => void;
  notify: (type: ToastType, text: string) => void;
  onUpdateOrder: (orderId: number, updater: (order: Order) => Order) => void;
  onOpenPurchase: (orderId: number, productIndex: number) => void;
  packageOrders?: Order[];
  onUpdatePackage?: (packageNo: string, updater: (order: Order) => Order) => void;
  initialDialog?: OrderDetailInitialDialog;
  dialogToken?: number;
}) {
  if (!row) return null;
  return (
    <OrderDetailContent
      key={row.order.id}
      row={row}
      onClose={onClose}
      onCopy={onCopy}
      notify={notify}
      onUpdateOrder={onUpdateOrder}
      onOpenPurchase={onOpenPurchase}
      packageOrders={packageOrders}
      onUpdatePackage={onUpdatePackage}
      initialDialog={initialDialog}
      dialogToken={dialogToken}
    />
  );
}

function OrderDetailContent({
  row,
  onClose,
  onCopy,
  notify,
  onUpdateOrder,
  onOpenPurchase,
  packageOrders = [],
  onUpdatePackage,
  initialDialog,
  dialogToken,
}: {
  row: OrderRowRef;
  onClose: () => void;
  onCopy: (value: string) => void;
  notify: (type: ToastType, text: string) => void;
  onUpdateOrder: (orderId: number, updater: (order: Order) => Order) => void;
  onOpenPurchase: (orderId: number, productIndex: number) => void;
  packageOrders?: Order[];
  onUpdatePackage?: (packageNo: string, updater: (order: Order) => Order) => void;
  initialDialog?: OrderDetailInitialDialog;
  dialogToken?: number;
}) {
  const order = row.order;
  const [tab, setTab] = useState<DetailTab>('basic');
  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const [otherCostEdit, setOtherCostEdit] = useState<OtherCostItem[] | null>(null);
  const [purchaseCostOpen, setPurchaseCostOpen] = useState(false);
  const [confirmAgainNo, setConfirmAgainNo] = useState<string | null>(null);
  const [alertText, setAlertText] = useState<string | null>(null);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [declares, setDeclares] = useState<DeclareRow[]>(() =>
    order.declares
      ? order.declares.map((d) => ({ ...d, feature: [...d.feature] }))
      : buildDefaultDeclares(order),
  );
  const [logPage, setLogPage] = useState(1);
  const [refreshingLog, setRefreshingLog] = useState(false);

  const buyer = order.buyer;
  const delivery: OrderDelivery = order.delivery || {};
  const costs: OrderCosts = {
    shipping: 0,
    packaging: 0,
    ...(order.costs || {}),
  };
  const pkgNo = delivery.packageNo !== undefined ? delivery.packageNo : order.packageNo || '';
  const deliveryNo = delivery.deliveryNo !== undefined ? delivery.deliveryNo : order.logistics.deliveryNos[0] || '';
  const shippingChannel = delivery.shippingChannel !== undefined ? delivery.shippingChannel : order.logistics.provider || '';
  const hasPdf = Boolean(order.packageNo && order.logistics.deliveryNos.length > 0);

  const sellerMemo = order.orderRemark !== undefined ? order.orderRemark : pickProductRemark(order, 'remarkSeller');
  const pickingMemo = order.pickingRemark !== undefined ? order.pickingRemark : pickProductRemark(order, 'pickingRemark');
  const buyerMemo = order.buyerRemark !== undefined ? order.buyerRemark : pickProductRemark(order, 'remarkBuyer');

  const updateOrder = (updater: (o: Order) => Order) => onUpdateOrder(order.id, updater);
  const packageMerged = isMergedOrder(order) && packageOrders.length > 1;
  const updateOrderWide = (updater: (o: Order) => Order) => {
    if (packageMerged && order.packageNo && onUpdatePackage) onUpdatePackage(order.packageNo, updater);
    else updateOrder(updater);
  };
  const updateBuyer = (patch: Partial<Order['buyer']>) => {
    updateOrder((o) => ({ ...o, buyer: { ...o.buyer, ...patch } }));
  };
  const updateDelivery = (patch: Partial<OrderDelivery>) => {
    updateOrder((o) => ({ ...o, delivery: { ...(o.delivery || {}), ...patch } }));
  };

  const openFieldEdit = (label: string, initial: string, apply: (value: string) => void) => {
    setPrompt({
      title: '编辑',
      tip: `请输入新的${label}`,
      initial,
      onSave: (value) => {
        apply(value);
        notify('success', `编辑${label}成功`);
      },
    });
  };

  const openNumericEdit = (label: string, initial: string, apply: (value: string) => void) => {
    setPrompt({
      title: '编辑',
      tip: `请输入新的${label}`,
      initial,
      numeric: true,
      onSave: (value) => {
        apply(value);
        notify('success', `编辑${label}成功`);
      },
    });
  };

  // ---- 信息编辑：申报信息 ----
  const translateDeclares = (source: 'en' | 'zh') => {
    if (declares.length === 0) {
      notify('warning', '暂无申报数据');
      return;
    }
    let count = 0;
    const next = declares.map((item) => {
      if (source === 'en') {
        const src = item.englishName.trim();
        if (!src) return item;
        const hit = EN_TO_ZH[src.toLowerCase()];
        if (!hit) return item;
        count += 1;
        return { ...item, chineseName: hit };
      }
      const src = item.chineseName.trim();
      if (!src) return item;
      const hit = ZH_TO_EN[src];
      if (!hit) return item;
      count += 1;
      return { ...item, englishName: hit };
    });
    setDeclares(next);
    if (count > 0) {
      notify('success', `已翻译 ${count} 条`);
    } else {
      notify('warning', source === 'en' ? '没有可翻译的英文名' : '没有可翻译的中文名');
    }
  };

  const patchDeclare = (id: string, patch: Partial<DeclareRow>) => {
    setDeclares((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const deleteDeclare = (id: string) => {
    setDeclares((prev) => prev.filter((item) => item.id !== id));
  };

  const declareSummary = {
    qty: declares.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0),
    value: declares.reduce((sum, item) => sum + (parseFloat(item.unitValue) || 0), 0),
    weight: declares.reduce((sum, item) => sum + (parseFloat(item.unitWeight) || 0), 0),
  };

  const saveDeclares = () => {
    if (declares.length === 0) return;
    const payload = declares.map((item) => ({
      ...item,
      nsPid: item.nsPid || '',
      sPid: item.sPid || '',
      mPid: item.mPid || '',
    }));
    updateOrder((o) => ({ ...o, declares: payload }));
    setDeclares(payload);
    notify('success', '更新申报信息成功');
  };

  // ---- 财务 ----
  const purchaseCost = orderPurchaseCost(order);
  const virtualPurchaseRows = VIRTUAL_PURCHASES.filter((item) => item.platformOrderNo === order.platOrderNo);
  const skuPurchaseRows = order.products.map((product, index) => {
    const records = (product.purchases || []).filter(isCountedPurchase);
    return {
      key: `${product.id}-${index}`,
      product,
      co: colorAndOptions(order, index),
      count: records.length,
      total: round2(records.reduce((sum, record) => sum + (record.totalAmount || 0), 0)),
    };
  });
  const otherCostItems = order.otherCosts || [];
  const otherCostNet = round2(
    otherCostItems.reduce((sum, item) => sum + (item.mode === 'minus' ? -item.value : item.value), 0),
  );
  const totalCost = round2(purchaseCost + costs.shipping + costs.packaging + otherCostNet).toFixed(2);
  const income = order.incomeUsd || 0;
  const initialAmount = order.salesUsd || 0;
  const gatewayFee = round2(income * 0.0417);
  const commission = round2(income * 0.1488);
  const cpsCommission = round2(income * 0.0374);
  const shippingFee = round2(income * 0.5679);
  const profit = round2(income - gatewayFee - commission - cpsCommission - shippingFee);
  const profitRateIncome = income > 0 ? `${((profit / income) * 100).toFixed(2)}%` : '0.00%';
  const profitRateSales = initialAmount > 0 ? `${((profit / initialAmount) * 100).toFixed(2)}%` : '0.00%';
  const negAmount = (value: number) => (value ? `-${money(value)}` : '0');

  const editCost = (key: 'shipping' | 'packaging', label: string) => {
    openNumericEdit(label, costs[key] ? String(costs[key]) : '', (value) => {
      const num = value === '' ? 0 : Number(value);
      updateOrder((o) => ({ ...o, costs: { ...costs, [key]: num } }));
    });
  };

  const saveOtherCosts = (items: OtherCostItem[]) => {
    updateOrder((o) => ({ ...o, otherCosts: items }));
    setOtherCostEdit(null);
    notify('success', '编辑其他成本成功');
  };

  // ---- 备注 ----
  const openMemoEdit = (type: 'seller' | 'picking') => {
    const label = type === 'seller' ? '卖家备注' : '拣货备注';
    const current = type === 'seller' ? sellerMemo : pickingMemo;
    setPrompt({
      title: `编辑${label}`,
      initial: current,
      multiline: true,
      placeholder: `请输入${label}`,
      onSave: (value) => {
        if (type === 'seller') {
          updateOrder((o) => ({
            ...o,
            orderRemark: value,
            products: o.products.map((p) => ({ ...p, remarkSeller: value || '-' })),
          }));
        } else {
          updateOrder((o) => ({
            ...o,
            pickingRemark: value,
            products: o.products.map((p) => ({ ...p, pickingRemark: value || '-' })),
          }));
        }
        notify('success', `编辑${label}成功`);
      },
    });
  };

  // ---- 日志跟踪 ----
  const logs: LogEntry[] = [];
  if (order.times.create !== '-') {
    logs.push({
      time: order.times.create,
      title: '创建订单',
      content: `订单 ${order.platOrderNo} 已创建`,
      account: '系统',
    });
  }
  if (order.times.pay !== '-') {
    logs.push({
      time: order.times.pay,
      title: '订单付款',
      content: `买家已完成付款，实收金额 USD ${money(income)}`,
      account: '买家',
    });
  }
  if (order.times.audit !== '-') {
    logs.push({
      time: order.times.audit,
      title: '线路审核',
      content: `订单已通过线路审核，物流渠道 ${order.logistics.provider || '-'}`,
      account: '运营',
    });
  }
  order.products.forEach((product) => {
    (product.purchases || []).forEach((record) => {
      if (record.method) {
        const methodLabel = ORDER_PURCHASE_METHOD_LABELS[record.method];
        const planQty = record.totalPlanQty ?? record.planQty ?? 0;
        logs.push({
          time: record.createdAt,
          title: '发起采购',
          content: `创建采购单 ${record.purchaseNo}，${methodLabel}，计划采购 ${planQty} 件`,
          account: '采购员',
        });
        return;
      }
      const legacyMethod = record.platform === '线下采购' ? '手工采购' : '线上采购';
      logs.push({
        time: record.createdAt,
        title: '发起采购',
        content: `采购单 ${record.purchaseNo}，${legacyMethod}，采购数量 ${record.quantity}`,
        account: '采购员',
      });
    });
  });
  if (order.times.tracking !== '-') {
    logs.push({
      time: order.times.tracking,
      title: '提交到平台',
      content: `运单信息已提交到平台，运单号 ${order.logistics.deliveryNos.join(' / ') || '-'}`,
      account: '运营',
    });
  }
  if (order.times.ship !== '-') {
    logs.push({
      time: order.times.ship,
      title: '订单发货',
      content: `订单已发货，运单号 ${order.logistics.deliveryNos.join(' / ') || '-'}`,
      account: '仓库',
    });
  }
  if (order.times.outbound !== '-') {
    logs.push({
      time: order.times.outbound,
      title: '订单出库',
      content: `订单已完成出库，包裹号 ${order.packageNo || '-'}`,
      account: '仓库',
    });
  }
  if (order.times.online !== '-') {
    logs.push({
      time: order.times.online,
      title: '物流上网',
      content: '物流轨迹已上网，可查看最新物流节点',
      account: '系统',
    });
  }
  logs.sort((a, b) => b.time.localeCompare(a.time));
  const logTotalPages = Math.max(1, Math.ceil(logs.length / LOG_PAGE_SIZE));
  const safeLogPage = Math.min(logPage, logTotalPages);
  const pagedLogs = logs.slice((safeLogPage - 1) * LOG_PAGE_SIZE, safeLogPage * LOG_PAGE_SIZE);

  const refreshLog = () => {
    if (refreshingLog) return;
    setRefreshingLog(true);
    window.setTimeout(() => {
      setRefreshingLog(false);
      setLogPage(1);
    }, 320);
  };

  // ---- 采购单 ----
  const packageRows = order.products.flatMap((product, productIndex) =>
    (product.purchases || []).map((record, recordIndex) => {
      const poStatusLabels: Record<string, string> = {
        pending: '待采购',
        purchasing: '采购中',
        completed: '已完成',
        archived: '已归档',
        void: '已作废',
      };
      const hasMethod = !!record.method && !!record.poStatus;
      return {
        key: `${product.id}-${productIndex}-${recordIndex}-${record.purchaseNo}`,
        img: product.img,
        purchaseNo: record.purchaseNo,
        amount: hasMethod ? money(record.totalAmount || 0) : money(product.price * 0.3 * record.quantity),
        fee: '0',
        buyerAccount: hasMethod
          ? record.method === 'online'
            ? '骆驼队长1688采购'
            : '-'
          : record.platform === '线下采购'
            ? '-'
            : '骆驼队长1688采购',
        supplier: record.supplier || '-',
        status: hasMethod
          ? poStatusLabels[record.poStatus as string] || record.status
          : ['运输中', '已签收待入库', '已入库', '已出库'].includes(record.status)
            ? '已发货'
            : '未发货',
        createdAt: slashTime(record.createdAt),
      };
    }),
  );

  const openPurchaseTracking = (purchaseNo: string) => {
    if (!purchaseNo || purchaseNo === '-') {
      notify('warning', '暂无采购单号');
      return;
    }
    window.open(
      '/prototypes/purchase-order-tracking-copy/?page=purchase-order-management',
      '_blank',
      'noopener,noreferrer',
    );
    onClose();
  };

  // ---- 国际物流 ----
  const hasDelivery = order.logistics.deliveryNos.length > 0;
  const traceTitle = `${order.logistics.deliveryNos[0] || '-'}-物流轨迹`;
  const intlLastDesc =
    order.statusKey === 'completed'
      ? '已妥投，签收成功'
      : order.statusKey === 'shipping'
        ? '运输途中，已到达目的国处理中心'
        : '订单已生成物流单号，等待揽收';
  const intlStateLabel =
    order.statusKey === 'completed' ? '已妥投' : order.statusKey === 'shipping' ? '运输途中' : '已下单';
  const intlPayDate = slashTime(order.times.pay !== '-' ? order.times.pay : order.times.create);
  const intlSubmitDate = slashTime(
    order.times.online !== '-' ? order.times.online : order.times.ship !== '-' ? order.times.ship : order.times.pay !== '-' ? order.times.pay : order.times.create,
  );
  const intlRows = order.logistics.deliveryNos.map((no, index) => ({
    key: `${no}-${index}`,
    orderNo: order.platOrderNo,
    deliveryNo: no,
    productImage: order.products[0]?.img || '',
    storeName: order.storeName,
    country: `${buyer.countryName}(${buyer.countryCode})`,
    contactName: buyer.name,
    shippingProvider: order.logistics.provider || '-',
    shippingChannel: 'DHLink 标准挂号',
    lastTrackDesc: intlLastDesc,
    transitDays: order.statusKey === 'completed' ? 12 : order.statusKey === 'shipping' ? 5 : 0,
    payDate: intlPayDate,
    submitDate: intlSubmitDate,
    lastTrackDate: intlSubmitDate,
    stateLabel: intlStateLabel,
    onNet: order.warnings.onlineStatus === '已上网' ? 1 : 0,
    trackStatus: '-',
    weight: order.products[0] ? (order.products[0].quantity * 0.45).toFixed(2) : '0.45',
    actureCost: order.statusKey === 'completed' ? '38.50' : '0',
  }));
  const traceSteps = hasDelivery
    ? order.statusKey === 'completed'
      ? [
          { evtDate: intlSubmitDate, evtDesc: '【已妥投】快件已签收，签收人：本人' },
          { evtDate: intlSubmitDate, evtDesc: '【派送中】快件已安排派送' },
          { evtDate: intlSubmitDate, evtDesc: '【运输中】快件已到达目的国处理中心' },
          { evtDate: slashTime(order.times.ship), evtDesc: '【已揽收】物流商已揽收快件' },
        ]
      : order.statusKey === 'shipping'
        ? [
            { evtDate: intlSubmitDate, evtDesc: '【运输中】快件已到达目的国处理中心' },
            { evtDate: intlSubmitDate, evtDesc: '【运输中】快件已离开发货地处理中心' },
            { evtDate: slashTime(order.times.ship), evtDesc: '【已揽收】物流商已揽收快件' },
          ]
        : [
            { evtDate: intlSubmitDate, evtDesc: '【已下单】订单已生成物流单号' },
          ]
    : [];

  // ---- 底部操作 ----
  const openTrackPrompt = () => {
    setPrompt({
      title: '申请运单号',
      notice: packageMerged
        ? `本订单已与另外 ${packageOrders.length - 1} 个订单合包，确认后将为包裹内全部 ${
            packageOrders.length
          } 个订单统一分配同一个运单号，并在各订单同步生效。\n合包订单：${packageOrders
            .map((member) => member.platOrderNo)
            .join('、')}`
        : undefined,
      options: CHANNEL_OPTIONS,
      initial: shippingChannel || CHANNEL_OPTIONS[0],
      onSave: (value) => {
        const generated = order.logistics.deliveryNos[0] || `LP${String(Date.now()).slice(-9)}CN`;
        updateOrderWide((o) => ({
          ...o,
          delivery: { ...(o.delivery || {}), deliveryNo: generated, shippingChannel: value },
          logistics: {
            ...o.logistics,
            provider: value,
            deliveryNos: o.logistics.deliveryNos.length > 0 ? [generated, ...o.logistics.deliveryNos.slice(1)] : [generated],
          },
        }));
        notify(
          'success',
          packageMerged ? `申请运单号成功，已为包裹内 ${packageOrders.length} 个订单统一分配` : '申请运单号成功',
        );
        onClose();
      },
    });
  };

  const handleApplyTrackNo = () => {
    const existing = order.logistics.deliveryNos[0];
    if (existing) {
      setConfirmAgainNo(existing);
      return;
    }
    openTrackPrompt();
  };

  const handleMarkComplete = () => {
    const stamp = nowText();
    updateOrder((o) => ({
      ...o,
      statusKey: 'completed',
      tags: Array.from(
        new Set([...o.tags.filter((t) => !['等待发货', '已发货', '等待买家付款', '部分发货'].includes(t)), '已支付', '已签收']),
      ),
      times: {
        ...o.times,
        outbound: o.times.outbound === '-' ? stamp : o.times.outbound,
        ship: o.times.ship === '-' ? stamp : o.times.ship,
      },
    }));
    notify('success', '出库成功');
    onClose();
  };

  const handleDaifaPurchase = () => {
    const targetIndex = order.products.findIndex((product) => summarizePurchase(product).remaining > 0);
    onOpenPurchase(order.id, targetIndex >= 0 ? targetIndex : 0);
  };

  const handleSubmitToPlatform = () => {
    const stamp = nowText();
    updateOrderWide((o) => ({
      ...o,
      logistics: { ...o.logistics, trackSubmitted: true },
      times: { ...o.times, tracking: o.times.tracking === '-' ? stamp : o.times.tracking },
    }));
    notify(
      'success',
      packageMerged ? `提交成功，已同步包裹内 ${packageOrders.length} 个订单` : '提交成功',
    );
    onClose();
  };

  const handleApplyMoney = () => {
    updateOrder((o) => ({ ...o, applyRequested: true }));
    setAlertText('请款申请已提交，请前往请款记录查看详细结果');
  };

  const handleSyncMoney = () => {
    notify('success', '同步请款状态成功');
    onClose();
  };

  const footerActions: { key: string; label: string; onClick: () => void }[] = [];
  if (order.statusKey === 'new' && order.times.audit === '-') {
    footerActions.push({
      key: 'route',
      label: '线路审核',
      onClick: () => {
        notify('success', '已提交线路审核');
        onClose();
      },
    });
  }
  if ((order.statusKey === 'picking' || order.statusKey === 'warehouse') && order.times.audit !== '-') {
    footerActions.push({ key: 'track', label: '申请运单号', onClick: handleApplyTrackNo });
  }
  if (order.statusKey === 'shipping') {
    footerActions.push({ key: 'complete', label: '标记已完成', onClick: handleMarkComplete });
  }
  if (order.statusKey === 'picking') {
    footerActions.push({ key: 'purchase', label: '发起采购', onClick: handleDaifaPurchase });
  }
  if (['picking', 'warehouse', 'shipping'].includes(order.statusKey)) {
    footerActions.push({
      key: 'submit',
      label: '提交到平台',
      onClick: handleSubmitToPlatform,
    });
  }
  if (order.statusKey === 'completed' && !order.applyRequested) {
    footerActions.push({ key: 'money', label: '请款', onClick: handleApplyMoney });
  }
  if (order.statusKey === 'completed') {
    footerActions.push({ key: 'sync', label: '同步请款状态', onClick: handleSyncMoney });
  }

  useEffect(() => {
    if (!initialDialog) return;
    setPrompt(null);
    setOtherCostEdit(null);
    setPurchaseCostOpen(false);
    setConfirmAgainNo(null);
    setAlertText(null);
    setPreviewImg(null);
    if (initialDialog === 'edit') {
      openFieldEdit('名称', buyer.contactName || '', (value) => updateBuyer({ contactName: value }));
    } else if (initialDialog === 'purchase-cost') {
      setPurchaseCostOpen(true);
    } else if (initialDialog === 'other-cost') {
      setOtherCostEdit([...otherCostItems]);
    } else if (initialDialog === 'apply-track') {
      openTrackPrompt();
    } else if (initialDialog === 'confirm-again') {
      setConfirmAgainNo(deliveryNo || 'LP425834280CN');
    } else if (initialDialog === 'alert') {
      setAlertText('请款申请已提交，请前往请款记录查看详细结果');
    } else if (initialDialog === 'preview-image') {
      setPreviewImg(order.products[0]?.img || '');
    }
  }, [dialogToken]);

  return (
    <>
      <div className="mo-overlay mo-od-overlay" onMouseDown={onClose}>
        <div
          className="mo-dialog mo-od-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="订单详情"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="mo-dialog-head">
            <span className="mo-dialog-title">订单详情</span>
            <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
              <X size={18} />
            </button>
          </div>

          <div className="mo-od-body">
            <div className="mo-od-summary">
              <div className="mo-od-sum-item">
                <span className="mo-od-sum-label">平台订单号</span>
                <Copyable className="mo-od-sum-val mo-od-sum-no" value={order.platOrderNo} onCopied={onCopy}>
                  {order.platOrderNo}
                </Copyable>
              </div>
              <div className="mo-od-sum-item">
                <span className="mo-od-sum-label">实收金额</span>
                <span className="mo-od-sum-val mo-od-sum-money">
                  <em>USD</em> {money(order.incomeUsd)}
                </span>
              </div>
              <div className="mo-od-sum-item">
                <span className="mo-od-sum-label">店铺</span>
                <span className="mo-od-sum-val mo-od-sum-store">
                  <span className="dh-badge">DH</span>
                  <span>{order.storeName}</span>
                </span>
              </div>
              <div className="mo-od-sum-item">
                <span className="mo-od-sum-label">订单状态</span>
                <span className="mo-od-sum-val">{STATUS_LABELS[order.statusKey]}</span>
              </div>
            </div>

            <div className="mo-od-tabs" role="tablist" aria-label="订单详情页签">
              {DETAIL_TABS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.key}
                  className={`mo-od-tab${tab === item.key ? ' is-active' : ''}`}
                  onClick={() => setTab(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mo-od-content">
              {tab === 'basic' ? (
                <>
                  <div className="mo-od-info-row mo-od-info-row--3">
                    <div className="mo-od-info-item">
                      <span className="mo-od-label">平台订单号</span>
                      <span className="mo-od-value">
                        <Copyable value={order.platOrderNo} onCopied={onCopy}>
                          {order.platOrderNo}
                        </Copyable>
                      </span>
                    </div>
                    <div className="mo-od-info-item">
                      <span className="mo-od-label">状态</span>
                      <span className="mo-od-value">{platformStatus(order)}</span>
                    </div>
                    <div className="mo-od-info-item">
                      <span className="mo-od-label">分拣种类</span>
                      <span className="mo-od-value">{sortingLabel(order)}</span>
                    </div>
                  </div>
                  <div className="mo-od-info-row mo-od-info-row--2">
                    <div className="mo-od-info-item">
                      <span className="mo-od-label">买家选择的物流</span>
                      <span className="mo-od-value">{order.logistics.provider || '-'}</span>
                    </div>
                    <div className="mo-od-info-item">
                      <span className="mo-od-label">卖家选择的物流</span>
                      <span className="mo-od-value">-</span>
                    </div>
                  </div>
                  <div className="mo-od-table-wrap mo-od-table-wrap--basic">
                    <table className="mo-od-table mo-od-table--basic">
                      <colgroup>
                        <col style={{ width: 108 }} />
                        <col />
                        <col style={{ width: 150 }} />
                        <col style={{ width: 220 }} />
                      </colgroup>
                      <thead>
                        <tr>
                          <th>图片</th>
                          <th>产品名称/规格</th>
                          <th>价格/数量</th>
                          <th>物流</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.products.map((product, index) => {
                          const co = colorAndOptions(order, index);
                          return (
                            <tr key={`${product.id}-${index}`}>
                              <td>
                                <img
                                  className="mo-od-thumb mo-od-thumb--lg"
                                  src={product.img}
                                  alt=""
                                  onClick={() => setPreviewImg(product.img)}
                                />
                              </td>
                              <td>
                                <div className="mo-od-prod-name">{product.itemName}</div>
                                <div className="mo-od-prod-sub">线上产品编号: {product.itemCode || '-'}</div>
                                <div className="mo-od-prod-sub">SkuCode: {product.skuCode || '-'}</div>
                                <div className="mo-od-prod-sub">
                                  Color: {co.color} Options: {co.options}
                                </div>
                              </td>
                              <td>
                                <div className="mo-od-prod-sub">USD {money(product.price)}</div>
                                <div className="mo-od-prod-sub">{product.quantity}</div>
                              </td>
                              <td>
                                <div className="mo-od-prod-sub">{order.logistics.provider || '-'}</div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}

              {tab === 'edit' ? (
                <>
                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">基本信息</h4>
                    <div className="mo-od-info-row mo-od-info-row--1">
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">名称</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('名称', buyer.contactName || '', (value) =>
                              updateBuyer({ contactName: value, name: value }),
                            )
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.contactName || '-'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">联系方式</h4>
                    <div className="mo-od-info-row mo-od-info-row--4">
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">手机号码</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() => openFieldEdit('手机号码', buyer.mobile || '', (value) => updateBuyer({ mobile: value }))}
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.mobile || '-'}</span>
                        </button>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">电话号码</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('电话号码', buyer.telephone || '', (value) => updateBuyer({ telephone: value }))
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.telephone || '-'}</span>
                        </button>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">电子邮箱</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('电子邮箱', buyer.email || '', (value) => updateBuyer({ email: value }))
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.email || '-'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">地址</h4>
                    <div className="mo-od-info-row mo-od-info-row--4">
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">国家/地区</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() => {
                            const display = buyer.countryName ? `${buyer.countryName}(${buyer.countryCode})` : '';
                            openFieldEdit('国家/地区', display, (value) => {
                              const match = value.match(/^(.*?)[（(]([A-Za-z]{2})[)）]$/);
                              if (match) {
                                const code = match[2].toUpperCase();
                                updateBuyer({ countryName: match[1].trim() || value, countryCode: code, countryKey: code });
                              } else {
                                updateBuyer({ countryName: value });
                              }
                            });
                          }}
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.countryName ? `${buyer.countryName}(${buyer.countryCode})` : '-'}</span>
                        </button>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">省/州</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() => openFieldEdit('省/州', buyer.state || '', (value) => updateBuyer({ state: value }))}
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.state || '-'}</span>
                        </button>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">城市</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() => openFieldEdit('城市', buyer.city || '', (value) => updateBuyer({ city: value }))}
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.city || '-'}</span>
                        </button>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">邮编</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('邮编', buyer.postalcode || buyer.zip || '', (value) =>
                              updateBuyer({ postalcode: value, zip: value }),
                            )
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.postalcode || buyer.zip || '-'}</span>
                        </button>
                      </div>
                    </div>
                    <div className="mo-od-info-row mo-od-info-row--4">
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">区/街道</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() => openFieldEdit('区/街道', buyer.street || '', (value) => updateBuyer({ street: value }))}
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.street || '-'}</span>
                        </button>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">门牌号</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('门牌号', buyer.houseNumber || '', (value) => updateBuyer({ houseNumber: value }))
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.houseNumber || '-'}</span>
                        </button>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">买家税号</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('买家税号', buyer.vatNumber || '', (value) => updateBuyer({ vatNumber: value }))
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.vatNumber || '-'}</span>
                        </button>
                      </div>
                    </div>
                    <div className="mo-od-info-row mo-od-info-row--1">
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">详细地址1</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('详细地址1', buyer.addressLine1 || '', (value) => updateBuyer({ addressLine1: value }))
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.addressLine1 || '-'}</span>
                        </button>
                      </div>
                    </div>
                    <div className="mo-od-info-row mo-od-info-row--1">
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">详细地址2</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('详细地址2', buyer.addressLine2 || '', (value) => updateBuyer({ addressLine2: value }))
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.addressLine2 || '-'}</span>
                        </button>
                      </div>
                    </div>
                    <div className="mo-od-info-row mo-od-info-row--1">
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">详细地址3</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('详细地址3', buyer.shortAddress || '', (value) => updateBuyer({ shortAddress: value }))
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{buyer.shortAddress || '-'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mo-od-table-wrap mo-od-declare-wrap">
                    <table className="mo-od-table mo-od-declare-table">
                      <thead>
                        <tr>
                          <th style={{ width: 168, minWidth: 168 }}>序号/操作</th>
                          <th style={{ minWidth: 172 }}>
                            <span className="mo-od-declare-head">
                              英文名
                              <button
                                type="button"
                                className="mo-od-translate"
                                aria-label="批量将英文名翻译为中文"
                                title="批量将英文名翻译为中文"
                                onClick={() => translateDeclares('en')}
                              >
                                译
                              </button>
                            </span>
                          </th>
                          <th style={{ minWidth: 172 }}>
                            <span className="mo-od-declare-head">
                              中文名
                              <button
                                type="button"
                                className="mo-od-translate"
                                aria-label="批量将中文名翻译为英文"
                                title="批量将中文名翻译为英文"
                                onClick={() => translateDeclares('zh')}
                              >
                                译
                              </button>
                            </span>
                          </th>
                          <th style={{ width: 104, minWidth: 104 }}>数量</th>
                          <th style={{ width: 118, minWidth: 118 }}>单位价值USD</th>
                          <th style={{ width: 112, minWidth: 112 }}>单位重量kg</th>
                          <th style={{ minWidth: 176 }}>制造商产品识别码(nsPid)</th>
                          <th style={{ minWidth: 176 }}>国际标准商品编码(sPid)</th>
                          <th style={{ minWidth: 168 }}>商家产品识别码(mPid)</th>
                          <th style={{ width: 92, minWidth: 92 }}>长(CM)</th>
                          <th style={{ width: 92, minWidth: 92 }}>宽(CM)</th>
                          <th style={{ width: 92, minWidth: 92 }}>高(CM)</th>
                          <th style={{ minWidth: 156 }}>海关编码</th>
                          <th style={{ minWidth: 140 }}>材质</th>
                          <th style={{ minWidth: 140 }}>用途</th>
                          <th style={{ minWidth: 180 }}>特征</th>
                        </tr>
                      </thead>
                      <tbody>
                        {declares.length === 0 ? (
                          <tr>
                            <td colSpan={16} className="mo-od-declare-empty">
                              暂无申报数据
                            </td>
                          </tr>
                        ) : (
                          declares.map((item, index) => (
                            <tr key={item.id}>
                              <td>
                                <div className="mo-od-declare-ops">
                                  <span className="mo-od-declare-seq">{index + 1}</span>
                                  <img
                                    className="mo-od-thumb mo-od-thumb--sm"
                                    src={item.imgUrl}
                                    alt=""
                                    onClick={() => setPreviewImg(item.imgUrl)}
                                  />
                                  <button
                                    type="button"
                                    className="mo-od-del-btn"
                                    onClick={() => deleteDeclare(item.id)}
                                  >
                                    删除
                                  </button>
                                </div>
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.englishName}
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { englishName: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.chineseName}
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { chineseName: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.quantity}
                                  inputMode="decimal"
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { quantity: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.unitValue}
                                  inputMode="decimal"
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { unitValue: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.unitWeight}
                                  inputMode="decimal"
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { unitWeight: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.nsPid}
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { nsPid: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.sPid}
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { sPid: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.mPid}
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { mPid: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.length}
                                  inputMode="decimal"
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { length: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.width}
                                  inputMode="decimal"
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { width: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.height}
                                  inputMode="decimal"
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { height: event.target.value })}
                                />
                              </td>
                              <td>
                                <div className="mo-od-input-affix">
                                  <input
                                    className="mo-od-cell-input"
                                    value={item.customCode}
                                    placeholder="请输入"
                                    onChange={(event) => patchDeclare(item.id, { customCode: event.target.value })}
                                  />
                                  <button
                                    type="button"
                                    className="mo-od-input-affix-btn"
                                    aria-label="查询海关编码"
                                    title="查询海关编码"
                                    onClick={() => {
                                      const name = item.chineseName.trim();
                                      if (!name) {
                                        notify('warning', '请先填写中文名');
                                        return;
                                      }
                                      window.open(
                                        `https://www.hsbianma.com/search?keywords=${encodeURIComponent(name)}`,
                                        '_blank',
                                        'noopener,noreferrer',
                                      );
                                    }}
                                  >
                                    <Search size={13} />
                                  </button>
                                </div>
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.meterial}
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { meterial: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  className="mo-od-cell-input"
                                  value={item.use}
                                  placeholder="请输入"
                                  onChange={(event) => patchDeclare(item.id, { use: event.target.value })}
                                />
                              </td>
                              <td>
                                <FeatureSelect
                                  value={item.feature}
                                  onChange={(next) => patchDeclare(item.id, { feature: next })}
                                />
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                      {declares.length > 0 ? (
                        <tfoot>
                          <tr>
                            <td>合计</td>
                            <td />
                            <td />
                            <td>{declareSummary.qty}</td>
                            <td>{declareSummary.value.toFixed(2)}</td>
                            <td>{declareSummary.weight.toFixed(2)}</td>
                            <td />
                            <td />
                            <td />
                            <td />
                            <td />
                            <td />
                            <td />
                            <td />
                            <td />
                            <td />
                          </tr>
                        </tfoot>
                      ) : null}
                    </table>
                  </div>
                  <button
                    type="button"
                    className="mo-btn mo-btn--primary mo-od-declare-save"
                    disabled={declares.length === 0}
                    onClick={saveDeclares}
                  >
                    更新申报信息
                  </button>
                </>
              ) : null}

              {tab === 'package' ? (
                <>
                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">基本信息</h4>
                    <div className="mo-od-info-row mo-od-info-row--3">
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">包裹号</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('包裹号', pkgNo, (value) => {
                              updateOrderWide((o) => ({
                                ...o,
                                packageNo: value,
                                delivery: { ...(o.delivery || {}), packageNo: value },
                              }));
                            })
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{pkgNo || '-'}</span>
                        </button>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">发货渠道</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            setPrompt({
                              title: '修改发货渠道',
                              options: CHANNEL_OPTIONS,
                              initial: shippingChannel || CHANNEL_OPTIONS[0],
                              onSave: (value) => {
                                updateOrderWide((o) => ({
                                  ...o,
                                  logistics: { ...o.logistics, provider: value },
                                  delivery: { ...(o.delivery || {}), shippingChannel: value },
                                }));
                                notify('success', '编辑发货渠道成功');
                              },
                            })
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{shippingChannel || '-'}</span>
                        </button>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">运单</span>
                        <button
                          type="button"
                          className="mo-od-edit-val"
                          onClick={() =>
                            openFieldEdit('运单', deliveryNo, (value) => {
                              updateOrderWide((o) => {
                                const rest = o.logistics.deliveryNos.slice(1);
                                return {
                                  ...o,
                                  delivery: { ...(o.delivery || {}), deliveryNo: value },
                                  logistics: {
                                    ...o.logistics,
                                    deliveryNos: value ? [value, ...rest] : rest,
                                  },
                                };
                              });
                            })
                          }
                        >
                          <Pencil size={12} className="mo-od-edit-icon" />
                          <span>{deliveryNo || '-'}</span>
                        </button>
                      </div>
                    </div>
                    <div className="mo-od-info-row mo-od-info-row--3">
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">pdf文件下载</span>
                        <span className="mo-od-value">{hasPdf ? '有' : '无'}</span>
                      </div>
                      <div className="mo-od-info-item">
                        <span className="mo-od-label">分拣种类</span>
                        <span className="mo-od-value">{sortingLabel(order)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">重量</h4>
                    <div className="mo-od-info-row mo-od-info-row--3">
                      {(
                        [
                          ['estimateWeight', '预估重量kg'],
                          ['logisticWeight', '物流商称重kg'],
                          ['sellerWeight', '卖家称重'],
                        ] as [keyof OrderDelivery, string][]
                      ).map(([key, label]) => (
                        <div className="mo-od-info-item" key={key}>
                          <span className="mo-od-label">{label}</span>
                          <button
                            type="button"
                            className="mo-od-edit-val"
                            onClick={() =>
                              openNumericEdit(label, delivery[key] || '', (value) => updateDelivery({ [key]: value }))
                            }
                          >
                            <Pencil size={12} className="mo-od-edit-icon" />
                            <span>{delivery[key] || '0.0'}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">尺寸</h4>
                    <div className="mo-od-info-row mo-od-info-row--3">
                      {(
                        [
                          ['length', '长'],
                          ['width', '宽'],
                          ['height', '高'],
                        ] as [keyof OrderDelivery, string][]
                      ).map(([key, label]) => (
                        <div className="mo-od-info-item" key={key}>
                          <span className="mo-od-label">{label}</span>
                          <button
                            type="button"
                            className="mo-od-edit-val"
                            onClick={() =>
                              openNumericEdit(label, delivery[key] || '', (value) => updateDelivery({ [key]: value }))
                            }
                          >
                            <Pencil size={12} className="mo-od-edit-icon" />
                            <span>{delivery[key] || '0'}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : null}

              {tab === 'finance' ? (
                <>
                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">币种</h4>
                    <div className="mo-od-fin-grid">
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">平台币种</span>
                        <span className="mo-od-fin-value">USD</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">当前币种</span>
                        <span className="mo-od-fin-value">CNY</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">汇率</span>
                        <span className="mo-od-fin-value">{USD_CNY_RATE}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">收入USD</h4>
                    <div className="mo-od-fin-grid">
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">合计收入</span>
                        <span className="mo-od-fin-value">{money(income)}</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">初始订单金额</span>
                        <span className="mo-od-fin-value">{money(initialAmount)}</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate网关手续费</span>
                        <span className="mo-od-fin-value">{negAmount(gatewayFee)}</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate佣金金额</span>
                        <span className="mo-od-fin-value">{negAmount(commission)}</span>
                      </div>
                    </div>
                    <div className="mo-od-fin-grid">
                      <div className="mo-od-fin-item" />
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate订单涨价金额</span>
                        <span className="mo-od-fin-value">0</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate订单降价金额</span>
                        <span className="mo-od-fin-value">0</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate订单联盟佣金</span>
                        <span className="mo-od-fin-value">{negAmount(cpsCommission)}</span>
                      </div>
                    </div>
                    <div className="mo-od-fin-grid">
                      <div className="mo-od-fin-item" />
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate订单补货金额</span>
                        <span className="mo-od-fin-value">0</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate卖家优惠券</span>
                        <span className="mo-od-fin-value">0</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate订单联盟补贴佣金</span>
                        <span className="mo-od-fin-value">0</span>
                      </div>
                    </div>
                    <div className="mo-od-fin-grid">
                      <div className="mo-od-fin-item" />
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate订单退款金额</span>
                        <span className="mo-od-fin-value">0</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">Dhgate运费</span>
                        <span className="mo-od-fin-value">{negAmount(shippingFee)}</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">其他</span>
                        <span className="mo-od-fin-value">0</span>
                      </div>
                    </div>
                  </div>

                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">支出RMB</h4>
                    <div className="mo-oc-formula">
                      <div className="mo-oc-formula-result">
                        <span className="mo-oc-formula-label">合计支出</span>
                        <span className="mo-oc-formula-value">{totalCost}</span>
                      </div>
                      <span className="mo-oc-formula-eq">=</span>
                      <div className="mo-oc-formula-parts">
                        <div className="mo-oc-formula-part mo-oc-formula-part--fixed">
                          <span className="mo-oc-formula-part-label">采购成本</span>
                          <div className="mo-oc-formula-part-row">
                            <span className="mo-oc-formula-part-value">{yuanText(purchaseCost)}</span>
                            <button
                              type="button"
                              className="mo-oc-formula-edit"
                              aria-label="查看采购成本明细"
                              onClick={() => setPurchaseCostOpen(true)}
                            >
                              <ChevronRight size={16} />
                            </button>
                          </div>
                        </div>
                        <span className="mo-oc-formula-op">+</span>
                        <div className="mo-oc-formula-part">
                          <span className="mo-oc-formula-part-label">物流成本</span>
                          <div className="mo-oc-formula-part-row">
                            <span className="mo-oc-formula-part-value">{yuanText(costs.shipping)}</span>
                            <button
                              type="button"
                              className="mo-oc-formula-edit"
                              aria-label="编辑物流成本"
                              onClick={() => editCost('shipping', '物流成本')}
                            >
                              <Pencil size={12} />
                            </button>
                          </div>
                        </div>
                        <span className="mo-oc-formula-op">+</span>
                        <div className="mo-oc-formula-part">
                          <span className="mo-oc-formula-part-label">包装成本</span>
                          <div className="mo-oc-formula-part-row">
                            <span className="mo-oc-formula-part-value">{yuanText(costs.packaging)}</span>
                            <button
                              type="button"
                              className="mo-oc-formula-edit"
                              aria-label="编辑包装成本"
                              onClick={() => editCost('packaging', '包装成本')}
                            >
                              <Pencil size={12} />
                            </button>
                          </div>
                        </div>
                        <span className="mo-oc-formula-op">+</span>
                        <div className="mo-oc-formula-part">
                          <span className="mo-oc-formula-part-label">其他成本</span>
                          <div className="mo-oc-formula-part-row">
                            <span className="mo-oc-formula-part-value">{yuanText(otherCostNet)}</span>
                            <button
                              type="button"
                              className="mo-oc-formula-edit"
                              aria-label="编辑其他成本"
                              onClick={() => setOtherCostEdit(otherCostItems)}
                            >
                              <Pencil size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mo-oc-sku-section">
                      <div className="mo-oc-sku-title">商品采购成本</div>
                      <div className="mo-oc-sku-list">
                        {skuPurchaseRows.map((row) => (
                          <div className="mo-oc-sku-row" key={row.key}>
                            <img
                              className="mo-oc-sku-img"
                              src={row.product.img}
                              alt=""
                              onClick={() => setPreviewImg(row.product.img)}
                            />
                            <div className="mo-oc-sku-main">
                              <div className="mo-oc-sku-name">{row.product.itemName}</div>
                              <div className="mo-oc-sku-sub">
                                <span>Color: {row.co.color}</span>
                                <span>Options: {row.co.options}</span>
                                <span>SkuCode: {row.product.skuCode || '-'}</span>
                              </div>
                            </div>
                            <div className="mo-oc-sku-amount">
                              <span className="mo-oc-sku-total">{yuanText(row.total)}</span>
                              <span className="mo-oc-sku-count">{row.count > 0 ? `${row.count} 笔采购` : '暂无采购'}</span>
                            </div>
                          </div>
                        ))}
                        {virtualPurchaseRows.map((item) => (
                          <div className="mo-oc-sku-row mo-oc-sku-row--virtual" key={item.purchaseNo}>
                            <div className="mo-oc-sku-virtual-icon">补</div>
                            <div className="mo-oc-sku-main">
                              <div className="mo-oc-sku-name">补录采购单</div>
                              <div className="mo-oc-sku-sub">
                                <span>采购单号 {item.purchaseNo}</span>
                              </div>
                            </div>
                            <div className="mo-oc-sku-amount">
                              <span className="mo-oc-sku-total">{yuanText(item.totalAmount)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mo-od-block">
                    <h4 className="mo-od-section-title">利润</h4>
                    <div className="mo-od-fin-grid">
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">合计利润USD</span>
                        <span className="mo-od-fin-value mo-od-fin-value--strong">{money(income)}</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">回款额利润率</span>
                        <span className="mo-od-fin-value">{profitRateIncome}</span>
                      </div>
                      <div className="mo-od-fin-item">
                        <span className="mo-od-fin-label">销售额利润率</span>
                        <span className="mo-od-fin-value">{profitRateSales}</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}

              {tab === 'remark' ? (
                <>
                  <div className="mo-od-memo-row">
                    <span className="mo-od-label">卖家备注</span>
                    <button type="button" className="mo-od-edit-val" onClick={() => openMemoEdit('seller')}>
                      <Pencil size={12} className="mo-od-edit-icon" />
                      <span>{formatSellerRemark(sellerMemo)}</span>
                    </button>
                  </div>
                  <div className="mo-od-memo-row">
                    <span className="mo-od-label">拣货备注</span>
                    <button type="button" className="mo-od-edit-val" onClick={() => openMemoEdit('picking')}>
                      <Pencil size={12} className="mo-od-edit-icon" />
                      <span>{pickingMemo || '-'}</span>
                    </button>
                  </div>
                  <div className="mo-od-memo-row">
                    <span className="mo-od-label">客户备注</span>
                    <span className="mo-od-memo-readonly">{buyerMemo || '-'}</span>
                  </div>
                </>
              ) : null}

              {tab === 'time' ? (
                <>
                  <div className="mo-od-info-row mo-od-info-row--1">
                    <div className="mo-od-info-item">
                      <span className="mo-od-label">创建时间</span>
                      <span className="mo-od-value">{slashTime(order.times.create)}</span>
                    </div>
                  </div>
                  <div className="mo-od-info-row mo-od-info-row--1">
                    <div className="mo-od-info-item">
                      <span className="mo-od-label">付款时间</span>
                      <span className="mo-od-value">{slashTime(order.times.pay)}</span>
                    </div>
                  </div>
                  <div className="mo-od-info-row mo-od-info-row--1">
                    <div className="mo-od-info-item">
                      <span className="mo-od-label">截止时间</span>
                      <span className="mo-od-value">{slashTime(order.times.deadline)}</span>
                    </div>
                  </div>
                  <div className="mo-od-info-row mo-od-info-row--1">
                    <div className="mo-od-info-item">
                      <span className="mo-od-label">审核时间</span>
                      <span className="mo-od-value">{slashTime(order.times.audit)}</span>
                    </div>
                  </div>
                </>
              ) : null}

              {tab === 'log' ? (
                <div className="mo-od-log-box">
                  <div className="mo-od-log-head">
                    <h4>日志</h4>
                    <button
                      type="button"
                      className="mo-od-log-refresh"
                      aria-label="刷新日志"
                      onClick={refreshLog}
                    >
                      <RefreshCw size={14} className={refreshingLog ? 'is-spinning' : ''} />
                    </button>
                  </div>
                  <div className="mo-od-log-list">
                    {pagedLogs.length === 0 ? (
                      <div className="mo-od-log-empty">暂无日志记录</div>
                    ) : (
                      pagedLogs.map((item, index) => (
                        <div className="mo-od-log-item" key={`${item.time}-${item.title}-${index}`}>
                          <div className="mo-od-log-time">
                            <div>{slashTime(item.time)}</div>
                            <div className="mo-od-log-relative">{relativeTime(item.time)}</div>
                          </div>
                          <div className="mo-od-log-body">
                            <span className="mo-od-log-dot" />
                            <div className="mo-od-log-main">
                              <div className="mo-od-log-title">{item.title}</div>
                              <div className="mo-od-log-desc">{item.content}</div>
                            </div>
                            <div className="mo-od-log-operator">
                              <User size={12} />
                              <span>{item.account || '-'}</span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="mo-od-log-pagination">
                    <button
                      type="button"
                      className="mo-od-pager-btn"
                      aria-label="上一页"
                      disabled={safeLogPage <= 1}
                      onClick={() => setLogPage(Math.max(1, safeLogPage - 1))}
                    >
                      <ChevronLeft size={13} />
                    </button>
                    {Array.from({ length: logTotalPages }, (_, idx) => idx + 1).map((page) => (
                      <button
                        type="button"
                        key={page}
                        className={`mo-od-pager-btn${page === safeLogPage ? ' is-active' : ''}`}
                        onClick={() => setLogPage(page)}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="mo-od-pager-btn"
                      aria-label="下一页"
                      disabled={safeLogPage >= logTotalPages}
                      onClick={() => setLogPage(Math.min(logTotalPages, safeLogPage + 1))}
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              ) : null}

              {tab === 'logistics' ? (
                <div className="mo-od-table-wrap mo-od-table-wrap--tall">
                  <table className="mo-od-table mo-od-pkg-table">
                    <thead>
                      <tr>
                        <th style={{ width: 54 }}>序号</th>
                        <th style={{ width: 84 }}>图片</th>
                        <th style={{ minWidth: 176 }}>采购单号</th>
                        <th style={{ minWidth: 140 }}>运单号</th>
                        <th style={{ width: 96 }}>采购金额</th>
                        <th style={{ width: 90 }}>采购运费</th>
                        <th style={{ minWidth: 110 }}>买手号</th>
                        <th style={{ minWidth: 150 }}>供应商</th>
                        <th style={{ width: 88 }}>采购状态</th>
                        <th style={{ width: 150 }}>创建时间</th>
                        <th style={{ width: 70 }}>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {packageRows.length === 0 ? (
                        <tr>
                          <td colSpan={11} className="mo-od-empty-cell">
                            暂无数据
                          </td>
                        </tr>
                      ) : (
                        packageRows.map((rowItem, index) => (
                          <tr key={rowItem.key}>
                            <td className="is-center">{index + 1}</td>
                            <td className="is-center">
                              <img
                                className="mo-od-thumb mo-od-thumb--sm"
                                src={rowItem.img}
                                alt=""
                                onClick={() => setPreviewImg(rowItem.img)}
                              />
                            </td>
                            <td>
                              <span className="mo-od-link">{rowItem.purchaseNo || '-'}</span>
                            </td>
                            <td>-</td>
                            <td className="is-center">{rowItem.amount}</td>
                            <td className="is-center">{rowItem.fee}</td>
                            <td>{rowItem.buyerAccount}</td>
                            <td>{rowItem.supplier}</td>
                            <td className="is-center">{rowItem.status}</td>
                            <td className="is-center">{rowItem.createdAt}</td>
                            <td className="is-center">
                              <button
                                type="button"
                                className="mo-od-link-btn"
                                onClick={() => openPurchaseTracking(rowItem.purchaseNo)}
                              >
                                查看
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {tab === 'international' ? (
                <>
                  <div className="mo-od-table-wrap mo-od-intl-wrap">
                    <table className="mo-od-table mo-od-intl-table">
                      <colgroup>
                        <col style={{ width: 128 }} />
                        <col style={{ width: 146 }} />
                        <col style={{ width: 70 }} />
                        <col style={{ width: 110 }} />
                        <col style={{ width: 140 }} />
                        <col style={{ width: 170 }} />
                        <col style={{ width: 200 }} />
                        <col style={{ width: 76 }} />
                        <col style={{ width: 156 }} />
                        <col style={{ width: 92 }} />
                        <col style={{ width: 88 }} />
                        <col style={{ width: 120 }} />
                        <col style={{ width: 106 }} />
                        <col style={{ width: 90 }} />
                      </colgroup>
                      <thead>
                        <tr>
                          <th>订单号</th>
                          <th>运单号</th>
                          <th>产品</th>
                          <th>店铺</th>
                          <th>
                            国家地区
                            <br />
                            收件人
                          </th>
                          <th>
                            物流商
                            <br />
                            物流渠道
                          </th>
                          <th>最新轨迹</th>
                          <th className="is-center">运输天数</th>
                          <th>
                            付款
                            <br />
                            提交
                            <br />
                            更新
                          </th>
                          <th>节点</th>
                          <th className="is-center">上网状态</th>
                          <th>轨迹未更新天数</th>
                          <th className="is-center">实际重量KG</th>
                          <th className="is-center">计费RMB</th>
                        </tr>
                      </thead>
                      <tbody>
                        {intlRows.length === 0 ? (
                          <tr>
                            <td colSpan={14} className="mo-od-empty-cell">
                              暂无数据
                            </td>
                          </tr>
                        ) : (
                          intlRows.map((rowItem) => (
                            <tr key={rowItem.key}>
                              <td>{rowItem.orderNo || '-'}</td>
                              <td>{rowItem.deliveryNo || '-'}</td>
                              <td>
                                {rowItem.productImage ? (
                                  <img
                                    className="mo-od-thumb mo-od-thumb--sm"
                                    src={rowItem.productImage}
                                    alt=""
                                    onClick={() => setPreviewImg(rowItem.productImage)}
                                  />
                                ) : (
                                  '-'
                                )}
                              </td>
                              <td>{rowItem.storeName || '-'}</td>
                              <td>
                                <div>{rowItem.country || '-'}</div>
                                <div>{rowItem.contactName || '-'}</div>
                              </td>
                              <td>
                                <div>{rowItem.shippingProvider || '-'}</div>
                                <div>{rowItem.shippingChannel || '-'}</div>
                              </td>
                              <td>{rowItem.lastTrackDesc || '-'}</td>
                              <td className="is-center">{rowItem.transitDays}</td>
                              <td>
                                <div>{rowItem.payDate || '-'}</div>
                                <div>{rowItem.submitDate || '-'}</div>
                                <div>{rowItem.lastTrackDate || '-'}</div>
                              </td>
                              <td>{rowItem.stateLabel}</td>
                              <td className="is-center">
                                {rowItem.onNet === 1 ? '已上网' : '未上网'}
                              </td>
                              <td>{rowItem.trackStatus || '-'}</td>
                              <td className="is-center">{rowItem.weight}</td>
                              <td className="is-center">{rowItem.actureCost}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  <div className="mo-od-trace">
                    <div className="mo-od-trace-title">{traceTitle}</div>
                    {traceSteps.length > 0 ? (
                      <ul className="mo-od-trace-list">
                        {traceSteps.map((step, index) => (
                          <li
                            key={`${step.evtDesc}-${index}`}
                            className={`mo-od-trace-item${index === 0 ? ' is-latest' : ''}`}
                          >
                            <span className="mo-od-trace-dot" />
                            <div className="mo-od-trace-desc">{step.evtDesc}</div>
                            <div className="mo-od-trace-time">{step.evtDate}</div>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          </div>

          <div className="mo-od-foot">
            <button type="button" className="mo-btn" onClick={onClose}>
              关闭
            </button>
            {tab === 'basic'
              ? footerActions.map((action, index) => (
                  <button
                    key={action.key}
                    type="button"
                    className={`mo-btn ${index === 0 ? 'mo-btn--primary' : 'mo-btn--outline-primary'}`}
                    onClick={action.onClick}
                  >
                    {action.label}
                  </button>
                ))
              : null}
          </div>
        </div>
      </div>

      {prompt ? (
        <PromptDialog
          prompt={prompt}
          onClose={() => setPrompt(null)}
          onSave={(value) => {
            const current = prompt;
            setPrompt(null);
            current.onSave(value);
          }}
        />
      ) : null}

      {otherCostEdit ? (
        <OtherCostDialog
          initial={otherCostEdit}
          onClose={() => setOtherCostEdit(null)}
          onConfirm={saveOtherCosts}
        />
      ) : null}

      {purchaseCostOpen ? (
        <PurchaseCostDialog order={order} onClose={() => setPurchaseCostOpen(false)} />
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmAgainNo)}
        title="提示"
        content={
          packageMerged
            ? `该订单已申请过运单号（${confirmAgainNo || ''}），再次申请将为包裹内 ${
                packageOrders.length
              } 个订单一并重新分配，是否继续？`
            : `该订单已申请过运单号（${confirmAgainNo || ''}），是否再次申请？`
        }
        confirmText="再次申请"
        cancelText="取消"
        onCancel={() => setConfirmAgainNo(null)}
        onConfirm={() => {
          setConfirmAgainNo(null);
          openTrackPrompt();
        }}
      />

      {alertText ? (
        <div className="mo-overlay mo-od-alert-overlay">
          <div className="mo-od-alert" role="dialog" aria-modal="true" aria-label="提示">
            <div className="mo-od-alert-head">
              <CheckCircle2 size={20} color="#0BB861" />
              <span>提示</span>
            </div>
            <div className="mo-od-alert-body">{alertText}</div>
            <div className="mo-od-alert-foot">
              <button
                type="button"
                className="mo-btn mo-btn--primary"
                onClick={() => {
                  setAlertText(null);
                  onClose();
                }}
              >
                知道了
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {previewImg ? (
        <div className="mo-od-lightbox" onClick={() => setPreviewImg(null)}>
          <img src={previewImg} alt="" />
        </div>
      ) : null}
    </>
  );
}
