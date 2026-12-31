import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ExternalLink, HelpCircle, Info, X, ZoomIn } from 'lucide-react';
import type { Order, OrderPurchaseMethod, OrderPurchaseSelection, Product } from '../data/orders';
import { ORDER_PURCHASE_METHOD_LABELS, summarizePurchase } from '../data/orders';
import type { ToastType } from './ui';
import NumberInput from '../../purchase-order-tracking-copy/components/NumberInput';
import { SelectBox } from './SelectBox';
import './order-purchase.css';

export interface OrderPurchaseItem {
  order: Order;
  product: Product;
  productIndex: number;
}

const METHODS: OrderPurchaseMethod[] = ['online', 'invite', 'manual'];
const METHOD_DESC: Record<OrderPurchaseMethod, string> = {
  online: '去 1688 等平台下单，由接口同步采购进度',
  invite: '发送给系统供应商，由供应商确认并发货',
  manual: '生成手工采购单，手动维护成本等数据',
};
const SUPPLIERS = ['测试供应商', '李灿荣供应商', '广州箱包工厂', '深圳皮具供应商', '义乌箱包厂', '杭州服饰供应商', '义乌饰品厂', '东莞市长安迈泽服装厂', '义乌市晨光服饰有限公司', '广州白云区皮具厂', '温州市瓯海区鞋业有限公司', '杭州市临平区服饰厂'];

type OnlinePlatform = '1688' | '淘宝' | '拼多多' | '其他平台';
const ONLINE_PLATFORMS: OnlinePlatform[] = ['1688', '淘宝', '拼多多', '其他平台'];

interface CandidateSize {
  name: string;
  price: number;
  stock: number;
}

interface CandidateColor {
  name: string;
  img: string;
  sizes: CandidateSize[];
}

interface OnlineCandidate {
  itemId: string;
  title: string;
  supplier: string;
  colors: CandidateColor[];
}

interface CandidateDef {
  itemId: string;
  title: string;
  price: number;
  stock: number;
  supplier: string;
}

const ONLINE_CANDIDATE_DEFS: Record<string, CandidateDef[]> = {
  'p-tote': [
    { itemId: '991661479247', title: "Women's Black Large-Capacity Tote Bag with Long Shoulder Strap", price: 5.4, stock: 43835, supplier: '东莞市长安迈泽服装厂' },
    { itemId: '762314890215', title: "Women's Black Large-Capacity Tote Bag with Long Shoulder Strap", price: 5.1, stock: 21600, supplier: '广州白云区皮具厂' },
    { itemId: '883920117645', title: "Women's Black Large-Capacity Tote Bag with Long Shoulder Strap", price: 5.8, stock: 8600, supplier: '义乌市晨光服饰有限公司' },
  ],
  'p-brush': [
    { itemId: '838582300239', title: "Men's White Graphic Print Crew Neck T-Shirt with Short Sleeves", price: 3.8, stock: 25680, supplier: '义乌市晨光服饰有限公司' },
    { itemId: '839104512766', title: "Men's White Graphic Print Crew Neck T-Shirt with Short Sleeves", price: 4.1, stock: 15200, supplier: '杭州市临平区服饰厂' },
    { itemId: '812345678901', title: "Men's White Graphic Print Crew Neck T-Shirt with Short Sleeves", price: 3.6, stock: 48200, supplier: '东莞市长安迈泽服装厂' },
  ],
  'p-chain': [
    { itemId: '679012345678', title: 'Ivory Soft Leather Underarm Bag with Circular Clasp', price: 8.6, stock: 12350, supplier: '广州白云区皮具厂' },
    { itemId: '690123456789', title: 'Ivory Soft Leather Underarm Bag with Circular Clasp', price: 8.2, stock: 6400, supplier: '义乌市晨光服饰有限公司' },
    { itemId: '671234567890', title: 'Ivory Soft Leather Underarm Bag with Circular Clasp', price: 9.0, stock: 9300, supplier: '温州市瓯海区鞋业有限公司' },
  ],
  'p-clogs': [
    { itemId: '821556703341', title: 'Khaki Closed-Toe Clogs with Buckle Strap and Non-Slip Sole', price: 6.9, stock: 18640, supplier: '温州市瓯海区鞋业有限公司' },
    { itemId: '832156709988', title: 'Khaki Closed-Toe Clogs with Buckle Strap and Non-Slip Sole', price: 7.1, stock: 7200, supplier: '东莞市长安迈泽服装厂' },
    { itemId: '809876543210', title: 'Khaki Closed-Toe Clogs with Buckle Strap and Non-Slip Sole', price: 6.6, stock: 32100, supplier: '义乌市晨光服饰有限公司' },
  ],
  'p-burgundy': [
    { itemId: '831204567890', title: "Women's Grey Two-Piece Set with Zip Front Top and Wide-Leg Pants", price: 7.2, stock: 9640, supplier: '杭州市临平区服饰厂' },
    { itemId: '849876543219', title: "Women's Grey Two-Piece Set with Zip Front Top and Wide-Leg Pants", price: 7.0, stock: 5400, supplier: '广州白云区皮具厂' },
    { itemId: '801234567890', title: "Women's Grey Two-Piece Set with Zip Front Top and Wide-Leg Pants", price: 7.6, stock: 11500, supplier: '温州市瓯海区鞋业有限公司' },
  ],
};

interface SpecPreset {
  colors: string[];
  sizes: { name: string; extra: number; ratio: number }[];
}

const SPEC_PRESETS: Record<string, SpecPreset> = {
  'p-tote': {
    colors: ['黑色', '棕色', '米白色'],
    sizes: [{ name: '均码', extra: 0, ratio: 1 }],
  },
  'p-brush': {
    colors: ['白色', '黑色', '藏青色'],
    sizes: [
      { name: 'S', extra: 0, ratio: 0.25 },
      { name: 'M', extra: 0.1, ratio: 0.35 },
      { name: 'L', extra: 0.1, ratio: 0.25 },
      { name: 'XL', extra: 0.2, ratio: 0.15 },
    ],
  },
  'p-chain': {
    colors: ['象牙白', '黑色', '杏色'],
    sizes: [{ name: '均码', extra: 0, ratio: 1 }],
  },
  'p-clogs': {
    colors: ['卡其', '黑色', '米色'],
    sizes: [
      { name: 'EU 40', extra: -0.1, ratio: 0.22 },
      { name: 'EU 41', extra: 0, ratio: 0.34 },
      { name: 'EU 42', extra: 0.1, ratio: 0.28 },
      { name: 'EU 43', extra: 0.1, ratio: 0.16 },
    ],
  },
  'p-burgundy': {
    colors: ['灰色', '藏青色', '酒红色'],
    sizes: [
      { name: 'S', extra: 0, ratio: 0.25 },
      { name: 'M', extra: 0.1, ratio: 0.35 },
      { name: 'L', extra: 0.1, ratio: 0.25 },
      { name: 'XL', extra: 0.2, ratio: 0.15 },
    ],
  },
};
const FALLBACK_PRESET: SpecPreset = {
  colors: ['默认'],
  sizes: [{ name: '均码', extra: 0, ratio: 1 }],
};

function sourcesFor(product: Product, platform: string): string[] {
  const seen = new Set<string>();
  const list: string[] = [];
  (product.sources || []).forEach((source) => {
    if (source.platform !== platform || seen.has(source.url)) return;
    seen.add(source.url);
    list.push(source.url);
  });
  return list;
}

function extractItemId(sourceUrl: string): string {
  const match = sourceUrl.match(/(?:offer\/|id=)(\d+)/) || sourceUrl.match(/(\d{6,})/);
  return match ? match[1] : '';
}

function sourceCandidate(product: Product, sourceUrl: string): OnlineCandidate {
  const sourceItemId = extractItemId(sourceUrl);
  const defs = ONLINE_CANDIDATE_DEFS[product.id] || [];
  const def = defs.find((item) => item.itemId === sourceItemId);
  const base: CandidateDef = def || {
    itemId: sourceItemId || defs[0]?.itemId || '991661479247',
    title: product.itemName,
    price: 5.4,
    stock: 43835,
    supplier: '东莞市长安迈泽服装厂',
  };
  const preset = SPEC_PRESETS[product.id] || FALLBACK_PRESET;
  return {
    itemId: base.itemId,
    title: base.title,
    supplier: base.supplier,
    colors: preset.colors.map((colorName) => ({
      name: colorName,
      img: product.img,
      sizes: preset.sizes.map((size) => ({
        name: size.name,
        price: Math.round((base.price + size.extra) * 100) / 100,
        stock: Math.max(1, Math.round(base.stock * size.ratio)),
      })),
    })),
  };
}

function candidatePriceRange(candidate: OnlineCandidate): { min: number; max: number } {
  let min = Infinity;
  let max = 0;
  candidate.colors.forEach((color) => {
    color.sizes.forEach((size) => {
      min = Math.min(min, size.price);
      max = Math.max(max, size.price);
    });
  });
  if (!Number.isFinite(min)) return { min: 0, max: 0 };
  return { min, max };
}

const DAIFA_ACCOUNTS = ['李灿荣-18575595171', '赵梦佳-17200919884', '李涛-17895493642'];
const DAIFA_ADDRESSES = [
  '陕西省 / 咸阳市 / 渭城区 / 新兴街道 东风路名仕雅居东区 / 赵梦佳 / 17200919884-2346 / 712000',
  '重庆 / 重庆市 / 渝中区 / 经纬大道789号虎头岩总部城美源·美源大厦15F / 李灿荣 / 18575595171 / 400012',
  '山东省 / 临沂市 / 郯城县 / 东城新区未来城20号楼2单元 / 李涛 / 17895493642-8143 / 276100',
];
const DEFAULT_ADDRESS = DAIFA_ADDRESSES[1];

function lookupPlatformOrder(orderNo: string): boolean {
  return /^[1-9]\d{9,19}$/.test(orderNo);
}

interface SkuMapping {
  color: string;
  size: string;
  qty: number;
}

interface SpecRow {
  key: string;
  product: Product;
  specLabel: string;
  skuCode: string;
  qty: number;
  items: OrderPurchaseSelection[];
}

function itemKey(item: OrderPurchaseItem): string {
  return `${item.order.id}-${item.productIndex}`;
}

function specText(product: Product): string {
  return product.attrs.map((attr) => `${attr.label}: ${attr.value}`).join(' ') || '-';
}

interface SpecGroup {
  key: string;
  product: Product;
  need: number;
  items: OrderPurchaseSelection[];
  candidates: OnlineCandidate[];
}

function buildSpecGroups(
  rows: { item: OrderPurchaseItem; key: string; summary: ReturnType<typeof summarizePurchase> }[],
  qtyMap: Record<string, string>,
  platform: string,
  sourceMap: Record<string, string>,
): SpecGroup[] {
  const map = new Map<string, SpecGroup>();
  rows.forEach((row) => {
    const summary = row.summary;
    if (summary.remaining <= 0) return;
    const qty = Math.floor(Number(qtyMap[row.key]) || 0);
    if (qty <= 0) return;
    const sources = sourcesFor(row.item.product, platform);
    const chosenSource = sources.includes(sourceMap[row.key] || '') ? sourceMap[row.key] : sources[0] || '';
    if (!chosenSource) return;
    const productKey = `${row.item.product.id}||${row.item.product.itemCode || row.item.product.itemName}`;
    const key = `${productKey}||${chosenSource}`;
    let group = map.get(key);
    if (!group) {
      const candidate = sourceCandidate(row.item.product, chosenSource);
      group = { key, product: row.item.product, need: 0, items: [], candidates: [candidate] };
      map.set(key, group);
    }
    group.need += qty;
    group.items.push({
      orderId: row.item.order.id,
      orderNo: row.item.order.platOrderNo,
      productIndex: row.item.productIndex,
      product: row.item.product,
      qty,
    });
  });
  return Array.from(map.values());
}

function entryKeyOf(entry: { orderId: number; productIndex: number }): string {
  return `${entry.orderId}-${entry.productIndex}`;
}

function applyDetachedGroups(groups: SpecGroup[], detachedKeys: Set<string>): SpecGroup[] {
  if (detachedKeys.size === 0) return groups;
  const result: SpecGroup[] = [];
  groups.forEach((group) => {
    const kept: OrderPurchaseSelection[] = [];
    const detached: OrderPurchaseSelection[] = [];
    group.items.forEach((entry) => {
      if (detachedKeys.has(entryKeyOf(entry))) detached.push(entry);
      else kept.push(entry);
    });
    if (kept.length > 0) {
      result.push({
        ...group,
        items: kept,
        need: kept.reduce((sum, entry) => sum + entry.qty, 0),
      });
    }
    detached.forEach((entry) => {
      result.push({
        ...group,
        key: `split#${entryKeyOf(entry)}#${group.key}`,
        items: [entry],
        need: entry.qty,
      });
    });
  });
  return result;
}

function specRowsOf(group: SpecGroup): SpecRow[] {
  const map = new Map<string, SpecRow>();
  group.items.forEach((item) => {
    const specLabel = specText(item.product);
    const skuCode = item.product.skuCode || '-';
    const key = `${skuCode}||${specLabel}`;
    let row = map.get(key);
    if (!row) {
      row = { key, product: item.product, specLabel, skuCode, qty: 0, items: [] };
      map.set(key, row);
    }
    row.qty += item.qty;
    row.items.push(item);
  });
  return Array.from(map.values());
}

function mappingKey(groupKey: string, rowKey: string): string {
  return `${groupKey}::${rowKey}`;
}

function resolveCandidateSize(candidate: OnlineCandidate, mapping?: SkuMapping) {
  if (!mapping?.color || !mapping.size) return null;
  const color = candidate.colors.find((item) => item.name === mapping.color);
  return color?.sizes.find((item) => item.name === mapping.size) || null;
}

function SupplierSelect({
  mode,
  value,
  onChange,
  options,
  placeholder = '',
}: {
  mode: 'invite' | 'manual';
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [menuPos, setMenuPos] = useState<{ left: number; top: number; width: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setKeyword('');
      return undefined;
    }
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (wrapRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown, true);
    return () => document.removeEventListener('mousedown', onDown, true);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const anchor = mode === 'invite' ? triggerRef.current : wrapRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const estimatedHeight = 270;
      const below = window.innerHeight - rect.bottom - 8;
      const top =
        below < estimatedHeight && rect.top > below
          ? Math.max(8, rect.top - estimatedHeight - 4)
          : rect.bottom + 4;
      setMenuPos({ left: rect.left, top, width: Math.max(rect.width, 320) });
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, mode]);

  useEffect(() => {
    if (!open || mode !== 'invite') return undefined;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open, mode]);

  const keywordTrimmed = keyword.trim();
  const filtered =
    mode === 'invite'
      ? options.filter((name) => !keywordTrimmed || name.includes(keywordTrimmed))
      : options.filter((name) => !value.trim() || name.includes(value.trim()));

  const menu =
    open && menuPos ? (
      <div
        ref={menuRef}
        className="mo-po-supplier-menu"
        style={{ left: menuPos.left, top: menuPos.top, width: menuPos.width }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {mode === 'invite' ? (
          <div className="mo-po-supplier-search">
            <input
              ref={searchRef}
              className="mo-po-input"
              placeholder="搜索系统供应商"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </div>
        ) : null}
        <div className="mo-po-supplier-options">
          {filtered.map((name) => (
            <button
              key={name}
              type="button"
              className={`mo-po-supplier-option${name === value ? ' is-selected' : ''}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange(name);
                setOpen(false);
              }}
            >
              <span>{name}</span>
              {name === value ? <Check size={13} /> : null}
            </button>
          ))}
          {filtered.length === 0 ? (
            <div className="mo-po-supplier-empty">
              {mode === 'manual' && value.trim()
                ? '未找到系统内供应商，可直接使用输入的名称'
                : '未找到匹配的系统供应商'}
            </div>
          ) : null}
        </div>
      </div>
    ) : null;

  if (mode === 'invite') {
    return (
      <div className="mo-po-supplier-select" ref={wrapRef}>
        <button
          type="button"
          ref={triggerRef}
          className={`mo-po-supplier-btn${open ? ' is-open' : ''}`}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className={`mo-po-supplier-btn-value${!value ? ' is-placeholder' : ''}`}>
            {value || placeholder}
          </span>
          <ChevronDown size={14} className="mo-po-supplier-caret" />
        </button>
        {menu ? createPortal(menu, document.body) : null}
      </div>
    );
  }

  return (
    <div className="mo-po-supplier-field" ref={wrapRef}>
      <input
        className="mo-po-input mo-po-supplier-input"
        placeholder={placeholder}
        value={value}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
        }}
      />
      {value ? (
        <button
          type="button"
          className="mo-po-supplier-icon-btn mo-po-supplier-clear"
          aria-label="清空供应商"
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            event.stopPropagation();
            onChange('');
          }}
        >
          <X size={12} />
        </button>
      ) : null}
      <button
        type="button"
        className="mo-po-supplier-icon-btn mo-po-supplier-toggle"
        aria-label="选择系统供应商"
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        <ChevronDown size={14} className={`mo-po-supplier-caret${open ? ' is-open' : ''}`} />
      </button>
      {menu ? createPortal(menu, document.body) : null}
    </div>
  );
}

function BindOrderControl({ onOpen }: { onOpen: () => void }) {
  const [below, setBelow] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const place = () => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const scroller = wrap.closest('.mo-po-body');
    const topBound = scroller ? scroller.getBoundingClientRect().top : 0;
    setBelow(rect.top - topBound < 64);
  };
  return (
    <span
      className={`mo-po-bind-wrap${below ? ' is-below' : ''}`}
      ref={wrapRef}
      onMouseEnter={place}
      onFocus={place}
    >
      <button type="button" className="mo-po-bind-btn" onClick={onOpen}>
        绑定采购订单
        <HelpCircle size={13} className="mo-po-bind-btn-help" />
      </button>
      <span className="mo-po-bind-bubble" role="tooltip">
        如果已在采购平台下过单，可绑定该平台订单号并同步订单信息，不会重复下单
      </span>
    </span>
  );
}

export function OrderPurchaseDialog({
  items,
  initialMethod,
  onClose,
  onSubmit,
  onExportManual,
  notify,
}: {
  items: OrderPurchaseItem[];
  initialMethod?: OrderPurchaseMethod;
  onClose: () => void;
  onSubmit: (payload: {
    method: OrderPurchaseMethod;
    supplier: string;
    address?: string;
    selections: OrderPurchaseSelection[];
    platform?: OnlinePlatform;
    paid?: boolean;
    boundOrders?: Record<string, string>;
    keepOpen?: boolean;
  }) => string | void;
  onExportManual?: () => void;
  notify: (type: ToastType, text: string) => void;
}) {
  const [step, setStep] = useState<'pick' | 'order' | 'manual-done'>('pick');
  const [manualDone, setManualDone] = useState<{
    purchaseNo: string;
    productCount: number;
    supplier: string;
  } | null>(null);
  const [method, setMethod] = useState<OrderPurchaseMethod>(initialMethod ?? 'online');
  const [platform, setPlatform] = useState<OnlinePlatform>('1688');
  const [sourceMap, setSourceMap] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Record<string, boolean>>(() => {
    const next: Record<string, boolean> = {};
    items.forEach((item) => {
      if (summarizePurchase(item.product).remaining > 0) next[itemKey(item)] = true;
    });
    return next;
  });
  const [qtyMap, setQtyMap] = useState<Record<string, string>>(() => {
    const next: Record<string, string> = {};
    items.forEach((item) => {
      const remaining = summarizePurchase(item.product).remaining;
      if (remaining > 0) next[itemKey(item)] = String(remaining);
    });
    return next;
  });
  const [inviteSupplier, setInviteSupplier] = useState(SUPPLIERS[0]);
  const [supplier, setSupplier] = useState('');
  const [account, setAccount] = useState(DAIFA_ACCOUNTS[0]);
  const [quoteMode, setQuoteMode] = useState<'fenxiao' | 'general'>('general');
  const [address, setAddress] = useState(DEFAULT_ADDRESS);
  const [error, setError] = useState('');
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [skuMap, setSkuMap] = useState<Record<string, SkuMapping>>({});
  const [specDialog, setSpecDialog] = useState<{
    groupKey: string;
    rowKey: string;
    color: string;
    size: string;
    qty: string;
  } | null>(null);
  const [detachedKeys, setDetachedKeys] = useState<Set<string>>(() => new Set());
  const [splitDialog, setSplitDialog] = useState<{
    groupKey: string;
    selected: Record<string, boolean>;
  } | null>(null);
  const [boundEntryKeys, setBoundEntryKeys] = useState<Set<string>>(() => new Set());
  const [boundOrderNos, setBoundOrderNos] = useState<string[]>([]);
  const [bindDialog, setBindDialog] = useState<{
    groupKey: string;
    account: string;
    orderNo: string;
    stage: 'form' | 'confirm';
    checking: boolean;
    error: string;
  } | null>(null);
  const [orderConfirm, setOrderConfirm] = useState<{
    paid: boolean;
    selections: OrderPurchaseSelection[];
    count: number;
    qty: number;
    amount: number;
  } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const rows = useMemo(
    () =>
      items
        .filter((item) => !boundEntryKeys.has(itemKey(item)))
        .map((item) => ({
          item,
          key: itemKey(item),
          summary: summarizePurchase(item.product),
        })),
    [items, boundEntryKeys],
  );

  const chosenRows = rows.filter((row) => {
    if (!selected[row.key] || row.summary.remaining <= 0) return false;
    if (method === 'online' && sourcesFor(row.item.product, platform).length === 0) return false;
    return true;
  });

  const specGroups = applyDetachedGroups(buildSpecGroups(chosenRows, qtyMap, platform, sourceMap), detachedKeys);
  const candidateKey = (groupKey: string, itemId: string) => `${groupKey}::${itemId}`;
  const groupViews = specGroups.map((group) => ({ group, rows: specRowsOf(group) }));
  const bindDialogView = bindDialog
    ? groupViews.find(({ group }) => group.key === bindDialog.groupKey)
    : undefined;
  const specDialogView = specDialog
    ? groupViews.find(({ group }) => group.key === specDialog.groupKey)
    : undefined;
  const splitDialogGroup = splitDialog
    ? groupViews.find(({ group }) => group.key === splitDialog.groupKey)?.group
    : undefined;
  const splitDialogItemKeys = splitDialogGroup ? splitDialogGroup.items.map(entryKeyOf) : [];
  const splitDialogHasSelection =
    !!splitDialog && splitDialogItemKeys.some((key) => splitDialog.selected[key]);
  const specDialogRow = specDialogView?.rows.find((row) => row.key === specDialog?.rowKey);
  const specDialogCandidate = specDialogView?.group.candidates[0];
  const specDialogColor = specDialogCandidate?.colors.find(
    (item) => item.name === specDialog?.color,
  );
  const specDialogSize = specDialogColor?.sizes.find((item) => item.name === specDialog?.size) || null;
  const specDialogQtyNum = Math.floor(Number(specDialog?.qty) || 0);
  const specDialogMaxQty = specDialogSize
    ? Math.min(specDialogSize.stock, specDialogRow?.qty || 0)
    : 0;
  const specDialogQtyValid =
    !!specDialogSize && specDialogQtyNum >= 1 && specDialogQtyNum <= specDialogMaxQty;
  const specDialogHeroImg =
    specDialogColor?.img ||
    specDialogCandidate?.colors[0]?.img ||
    specDialogView?.group.product.img ||
    '';
  const groupStats = groupViews.map(({ group, rows }) => {
    const candidate = group.candidates[0];
    let qty = 0;
    let amount = 0;
    rows.forEach((row) => {
      const mapping = skuMap[mappingKey(group.key, row.key)];
      const qtyValue = mapping?.qty ?? row.qty;
      qty += qtyValue;
      const size = candidate ? resolveCandidateSize(candidate, mapping) : null;
      if (size) amount += size.price * qtyValue;
    });
    return { qty, amount: Math.round(amount * 100) / 100 };
  });
  const selectedQtyTotal = groupStats.reduce((sum, stat) => sum + stat.qty, 0);
  const selectedAmountTotal = Math.round(groupStats.reduce((sum, stat) => sum + stat.amount, 0) * 100) / 100;

  const toggleRow = (key: string, selectable: boolean) => {
    if (!selectable) return;
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
    setError('');
  };

  const patchQty = (key: string, raw: string) => {
    setQtyMap((prev) => ({ ...prev, [key]: raw }));
    setError('');
  };

  const patchSkuMapping = (groupKey: string, rowKey: string, next: SkuMapping) => {
    setSkuMap((prev) => ({ ...prev, [mappingKey(groupKey, rowKey)]: next }));
    setError('');
  };

  const openSplitDialog = (groupKey: string) => {
    setSplitDialog({ groupKey, selected: {} });
    setError('');
  };

  const toggleSplitItem = (entryKey: string) => {
    setSplitDialog((prev) =>
      prev ? { ...prev, selected: { ...prev.selected, [entryKey]: !prev.selected[entryKey] } } : prev,
    );
  };

  const toggleSplitAll = (itemKeys: string[]) => {
    setSplitDialog((prev) => {
      if (!prev) return prev;
      const allChecked = itemKeys.length > 0 && itemKeys.every((key) => prev.selected[key]);
      const selected: Record<string, boolean> = {};
      itemKeys.forEach((key) => {
        selected[key] = !allChecked;
      });
      return { ...prev, selected };
    });
  };

  const confirmSplit = () => {
    if (!splitDialog || !splitDialogGroup) return;
    const detachKeys = splitDialogGroup.items
      .map(entryKeyOf)
      .filter((key) => splitDialog.selected[key]);
    if (detachKeys.length === 0) return;
    const groupKey = splitDialog.groupKey;
    setDetachedKeys((prev) => {
      const next = new Set(prev);
      detachKeys.forEach((key) => next.add(key));
      return next;
    });
    setSkuMap((prev) => {
      const prefix = `${groupKey}::`;
      const next: Record<string, SkuMapping> = {};
      Object.keys(prev).forEach((key) => {
        if (!key.startsWith(prefix)) next[key] = prev[key];
      });
      return next;
    });
    setSplitDialog(null);
    setError('');
  };

  const openSpecDialog = (group: SpecGroup, row: SpecRow) => {
    const candidate = group.candidates[0];
    if (!candidate) return;
    const mapping = skuMap[mappingKey(group.key, row.key)];
    const color = candidate.colors.find((item) => item.name === mapping?.color);
    const size =
      color && mapping?.size && color.sizes.some((item) => item.name === mapping.size)
        ? mapping.size
        : '';
    const sizeEntry = color?.sizes.find((item) => item.name === size);
    const baseQty = mapping?.qty || row.qty;
    setSpecDialog({
      groupKey: group.key,
      rowKey: row.key,
      color: color?.name || '',
      size,
      qty: String(sizeEntry ? Math.max(1, Math.min(baseQty, sizeEntry.stock, row.qty)) : baseQty),
    });
  };

  const chooseDialogColor = (color: CandidateColor) => {
    setSpecDialog((prev) => {
      if (!prev) return prev;
      const keepSize = color.sizes.find((item) => item.name === prev.size);
      const nextSize = keepSize ? keepSize.name : color.sizes.length === 1 ? color.sizes[0].name : '';
      const nextEntry = color.sizes.find((item) => item.name === nextSize);
      const current = Math.floor(Number(prev.qty) || 0);
      const base = current >= 1 ? current : specDialogRow?.qty || 1;
      return {
        ...prev,
        color: color.name,
        size: nextSize,
        qty: nextEntry
          ? String(Math.max(1, Math.min(base, nextEntry.stock, specDialogRow?.qty || base)))
          : prev.qty,
      };
    });
  };

  const chooseDialogSize = (size: CandidateSize) => {
    setSpecDialog((prev) => {
      if (!prev) return prev;
      const current = Math.floor(Number(prev.qty) || 0);
      const base = current >= 1 ? current : specDialogRow?.qty || 1;
      return {
        ...prev,
        size: size.name,
        qty: String(Math.max(1, Math.min(base, size.stock, specDialogRow?.qty || base))),
      };
    });
  };

  const confirmSpecDialog = () => {
    if (!specDialog || !specDialogSize || !specDialog.color || !specDialogQtyValid) return;
    patchSkuMapping(specDialog.groupKey, specDialog.rowKey, {
      color: specDialog.color,
      size: specDialog.size,
      qty: specDialogQtyNum,
    });
    setSpecDialog(null);
  };

  const fail = (msg: string) => {
    setError(msg);
    notify('warning', msg);
  };

  const buildSelections = (qtyWord: '计划数量'): OrderPurchaseSelection[] | null => {
    if (chosenRows.length === 0) {
      fail('请至少选择一个需要采购的商品');
      return null;
    }
    const selections: OrderPurchaseSelection[] = [];
    for (let i = 0; i < chosenRows.length; i += 1) {
      const row = chosenRows[i];
      const planQty = Math.floor(Number(qtyMap[row.key]) || 0);
      if (planQty <= 0) {
        fail(`第 ${i + 1} 个商品的${qtyWord}须为大于 0 的正整数`);
        return null;
      }
      if (planQty > row.summary.remaining) {
        fail(`${qtyWord}不能超过未采购数量（${row.item.product.itemName} 待采购 ${row.summary.remaining} 件）`);
        return null;
      }
      selections.push({
        orderId: row.item.order.id,
        orderNo: row.item.order.platOrderNo,
        productIndex: row.item.productIndex,
        product: row.item.product,
        qty: planQty,
      });
    }
    return selections;
  };

  const scrollBodyTop = () => {
    window.setTimeout(() => bodyRef.current?.scrollTo({ top: 0 }), 0);
  };

  const submitPick = () => {
    const selections = buildSelections('计划数量');
    if (!selections) return;
    if (method === 'online') {
      setSkuMap({});
      setError('');
      setPreviewImg(null);
      setStep('order');
      scrollBodyTop();
      return;
    }
    if (method === 'invite' && !inviteSupplier) {
      fail('请选择邀约供应商');
      return;
    }
    if (method === 'invite' && !address) {
      fail('请选择收货地址');
      return;
    }
    const supplierName = method === 'manual' ? supplier.trim() : '';
    const purchaseNo = onSubmit({
      method,
      supplier: method === 'invite' ? inviteSupplier : method === 'manual' ? supplierName : '',
      address: method === 'invite' ? address : undefined,
      selections,
    });
    if (method === 'manual') {
      setError('');
      setManualDone({
        purchaseNo: typeof purchaseNo === 'string' ? purchaseNo : '',
        productCount: selections.length,
        supplier: supplierName,
      });
      setStep('manual-done');
      scrollBodyTop();
    }
  };

  const buildOrderSelections = (): OrderPurchaseSelection[] | null => {
    if (specGroups.length === 0) {
      fail('请至少选择一个需要采购的商品');
      return null;
    }
    const selections: OrderPurchaseSelection[] = [];
    for (let gi = 0; gi < specGroups.length; gi += 1) {
      const group = specGroups[gi];
      const candidate = group.candidates[0];
      if (!candidate) {
        fail(`第 ${gi + 1} 个合并采购商品暂无可下单的 ${platform} 商品`);
        return null;
      }
      const key = candidateKey(group.key, candidate.itemId);
      const specRows = specRowsOf(group);
      for (const row of specRows) {
        const mapping = skuMap[mappingKey(group.key, row.key)];
        if (!mapping?.color || !mapping.size) {
          fail(`第 ${gi + 1} 个合并采购商品「${row.specLabel}」请选择对应的 ${platform} 规格`);
          return null;
        }
        const size = resolveCandidateSize(candidate, mapping);
        if (!size) {
          fail(`第 ${gi + 1} 个合并采购商品「${row.specLabel}」请选择对应的 ${platform} 规格`);
          return null;
        }
        const purchaseQty = mapping.qty;
        if (!Number.isFinite(purchaseQty) || purchaseQty < 1) {
          fail(`第 ${gi + 1} 个合并采购商品「${row.specLabel}」的采购数量须为大于 0 的正整数`);
          return null;
        }
        if (purchaseQty > size.stock) {
          fail(
            `${row.product.itemName} ${mapping.color} ${mapping.size} 下单数量不能超过库存（${size.stock} 件）`,
          );
          return null;
        }
        let itemIndex = 0;
        let itemLeft = row.items[0]?.qty || 0;
        let left = purchaseQty;
        const platformSku = `${mapping.color} / ${mapping.size}`;
        while (left > 0 && itemIndex < row.items.length) {
          const isLast = itemIndex === row.items.length - 1;
          const take = isLast ? left : Math.min(left, itemLeft);
          const item = row.items[itemIndex];
          selections.push({
            orderId: item.orderId,
            orderNo: item.orderNo,
            productIndex: item.productIndex,
            product: item.product,
            qty: take,
            unitPrice: size.price,
            purchaseKey: key,
            platformSku,
          });
          left -= take;
          itemLeft -= take;
          if (itemLeft <= 0) {
            itemIndex += 1;
            itemLeft = row.items[itemIndex]?.qty || 0;
          }
        }
      }
    }
    if (!account) {
      fail('请选择采购账号');
      return null;
    }
    if (!address) {
      fail('请选择收货地址');
      return null;
    }
    return selections;
  };

  const requestSubmitOrder = (paid: boolean) => {
    const selections = buildOrderSelections();
    if (!selections) return;
    setOrderConfirm({
      paid,
      selections,
      count: specGroups.length,
      qty: selectedQtyTotal,
      amount: selectedAmountTotal,
    });
    setError('');
  };

  const confirmOrderSubmit = () => {
    if (!orderConfirm) return;
    onSubmit({
      method: 'online',
      supplier: '',
      address,
      selections: orderConfirm.selections,
      platform,
      paid: orderConfirm.paid,
    });
    setOrderConfirm(null);
  };

  const openBindDialog = (groupKey: string) => {
    setBindDialog({
      groupKey,
      account,
      orderNo: '',
      stage: 'form',
      checking: false,
      error: '',
    });
    setError('');
  };

  const runBindCheck = () => {
    if (!bindDialog || !bindDialogView) return;
    if (bindDialog.checking) return;
    if (!bindDialog.account) {
      setBindDialog((prev) => (prev ? { ...prev, error: '请选择采购账号' } : prev));
      return;
    }
    const orderNo = bindDialog.orderNo.trim();
    if (!orderNo) {
      setBindDialog((prev) => (prev ? { ...prev, error: '请输入平台订单号' } : prev));
      return;
    }
    if (boundOrderNos.includes(orderNo)) {
      setBindDialog((prev) => (prev ? { ...prev, error: '该平台订单号已绑定，请勿重复绑定' } : prev));
      return;
    }
    setBindDialog((prev) => (prev ? { ...prev, checking: true, error: '' } : prev));
    window.setTimeout(() => {
      setBindDialog((prev) => {
        if (!prev || prev.stage !== 'form') return prev;
        if (!lookupPlatformOrder(orderNo)) {
          return {
            ...prev,
            checking: false,
            error: '未查询到该订单号，请检查采购账号和订单号是否有误',
          };
        }
        return { ...prev, checking: false, stage: 'confirm', error: '' };
      });
    }, 400);
  };

  const confirmBind = () => {
    if (!bindDialog || bindDialog.stage !== 'confirm' || !bindDialogView) return;
    const group = bindDialogView.group;
    const candidate = group.candidates[0];
    const color = candidate?.colors[0];
    const specRows = specRowsOf(group);
    if (!candidate || !color || specRows.length === 0) {
      setBindDialog((prev) =>
        prev ? { ...prev, stage: 'form', error: `该商品暂无可同步的 ${platform} 规格信息` } : prev,
      );
      return;
    }
    const key = candidateKey(group.key, candidate.itemId);
    const selections: OrderPurchaseSelection[] = [];
    specRows.forEach((row) => {
      const sortedSizes = [...color.sizes].sort((a, b) => b.stock - a.stock);
      const size = sortedSizes.find((item) => item.stock >= row.qty) || sortedSizes[0];
      if (!size) return;
      const qty = Math.min(row.qty, size.stock);
      if (qty <= 0) return;
      const platformSku = `${color.name} / ${size.name}`;
      let itemIndex = 0;
      let itemLeft = row.items[0]?.qty || 0;
      let left = qty;
      while (left > 0 && itemIndex < row.items.length) {
        const isLast = itemIndex === row.items.length - 1;
        const take = isLast ? left : Math.min(left, itemLeft);
        const item = row.items[itemIndex];
        selections.push({
          orderId: item.orderId,
          orderNo: item.orderNo,
          productIndex: item.productIndex,
          product: item.product,
          qty: take,
          unitPrice: size.price,
          purchaseKey: key,
          platformSku,
        });
        left -= take;
        itemLeft -= take;
        if (itemLeft <= 0) {
          itemIndex += 1;
          itemLeft = row.items[itemIndex]?.qty || 0;
        }
      }
    });
    if (selections.length === 0) {
      setBindDialog((prev) =>
        prev ? { ...prev, stage: 'form', error: `该商品暂无可同步的 ${platform} 规格信息` } : prev,
      );
      return;
    }
    const orderNo = bindDialog.orderNo.trim();
    const entries = group.items.map(entryKeyOf);
    const remainingGroups = groupViews.filter(({ group: item }) => item.key !== group.key).length;
    setBoundEntryKeys((prev) => {
      const next = new Set(prev);
      entries.forEach((entryKey) => next.add(entryKey));
      return next;
    });
    setBoundOrderNos((prev) => [...prev, orderNo]);
    setSkuMap((prev) => {
      const prefix = `${group.key}::`;
      const next: Record<string, SkuMapping> = {};
      Object.keys(prev).forEach((mapKey) => {
        if (!mapKey.startsWith(prefix)) next[mapKey] = prev[mapKey];
      });
      return next;
    });
    setBindDialog(null);
    setError('');
    onSubmit({
      method: 'online',
      supplier: '',
      address,
      selections,
      platform,
      boundOrders: { [key]: orderNo },
      keepOpen: remainingGroups > 0,
    });
  };

  const syncAddress = () => {
    if (!account) {
      fail('请先选择采购账号');
      return;
    }
    setAddress(DEFAULT_ADDRESS);
    notify('success', '同步收货地址成功');
  };

  return (
    <div className="mo-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-po-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={
          step === 'order' ? '选择商品下单' : step === 'manual-done' ? '手工采购单创建成功' : '发起采购'
        }
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">
            {step === 'order' ? '选择商品下单' : step === 'manual-done' ? '手工采购单创建成功' : '发起采购'}
          </span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {step === 'manual-done' ? (
          <>
            <div className="mo-dialog-body mo-po-done-body" ref={bodyRef}>
              <span className="mo-po-done-icon" aria-hidden="true">
                <Check size={26} strokeWidth={2.4} />
              </span>
              <div className="mo-po-done-title">手工采购单已创建成功</div>
              <div className="mo-po-done-desc">
                已创建 1 张手工采购单
                {manualDone?.purchaseNo ? `（采购单号 ${manualDone.purchaseNo}）` : ''}，包含{' '}
                {manualDone?.productCount ?? 0} 个商品
                {manualDone?.supplier ? `，供应商：${manualDone.supplier}` : ''}
                ，可在订单的采购信息中查看并维护采购成本。
              </div>
              <div className="mo-po-done-export">
                <div className="mo-po-done-export-title">导出公共采购表格</div>
                <div className="mo-po-done-export-desc">
                  使用系统模板「手工采购单导入模板」导出采购表格，发送给供应商填写价格与物流信息后，可导入回填采购单数据。
                </div>
              </div>
            </div>
            <div className="mo-dialog-foot">
              <div className="mo-dialog-actions mo-dialog-actions--right">
                <button type="button" className="mo-btn" onClick={onClose}>
                  关闭
                </button>
                <button
                  type="button"
                  className="mo-btn mo-btn--primary"
                  onClick={() => onExportManual?.()}
                >
                  导出采购表格
                </button>
              </div>
            </div>
          </>
        ) : step === 'order' ? (
          <>
            <div className="mo-dialog-body mo-po-body" ref={bodyRef}>
              <div className="mo-po-group-list">
                {groupViews.map(({ group, rows: specRows }, gi) => {
                  const stat = groupStats[gi];
                  const isMergedPurchase = new Set(group.items.map((entry) => entry.orderId)).size > 1;
                  return (
                    <div
                      className={`mo-po-group${isMergedPurchase ? ' mo-po-group--merged' : ''}`}
                      key={group.key}
                    >
                      <div className="mo-po-group-head">
                        <div className="mo-po-group-heading">
                          <button
                            type="button"
                            className="mo-po-thumb-btn mo-po-group-thumb-btn"
                            aria-label="查看大图"
                            onClick={() => setPreviewImg(group.product.img)}
                          >
                            <img
                              className="mo-po-thumb mo-po-group-thumb"
                              src={group.product.img}
                              alt=""
                            />
                          </button>
                          {isMergedPurchase ? (
                            <span className="mo-po-group-tag">合并采购</span>
                          ) : null}
                          <span className="mo-po-group-title" title={group.product.itemName}>
                            {group.product.itemName}
                          </span>
                        </div>
                        <div className="mo-po-group-head-right">
                          <span className="mo-po-group-need">计划采购 {group.need} 件</span>
                          <BindOrderControl onOpen={() => openBindDialog(group.key)} />
                        </div>
                      </div>
                      {isMergedPurchase ? (
                        <div className="mo-po-merge-tip">
                          <Info size={14} className="mo-po-merge-tip-icon" />
                          <span className="mo-po-merge-tip-text">
                            系统按「同一商品 + 同一采购源」将多个订单的商品合并采购；如需分开下单，可解除合并后单独采购。
                          </span>
                          <button
                            type="button"
                            className="mo-po-merge-split"
                            onClick={() => openSplitDialog(group.key)}
                          >
                            解除合并
                          </button>
                        </div>
                      ) : null}
                      <div className="mo-po-order-list">
                        {group.candidates.map((candidate) => {
                          const range = candidatePriceRange(candidate);
                          return (
                            <div key={candidate.itemId} className="mo-po-cand is-checked">
                              <div className="mo-po-cand-head">
                                <button
                                  type="button"
                                  className="mo-po-thumb-btn"
                                  aria-label="查看大图"
                                  onClick={() => setPreviewImg(group.product.img)}
                                >
                                  <img className="mo-po-thumb" src={group.product.img} alt="" />
                                </button>
                                <div className="mo-po-cand-main">
                                  <div className="mo-po-cand-title" title={candidate.title}>
                                    {candidate.title}
                                  </div>
                                  <div className="mo-po-cand-meta">
                                    <span>采购平台 {platform}</span>
                                    <span>采购源 itemID {candidate.itemId}</span>
                                    <span>供应商名称 {candidate.supplier}</span>
                                  </div>
                                </div>
                                <div className="mo-po-cand-buy">
                                  <div className="mo-po-cand-price">
                                    单价{' '}
                                    <em>
                                      ¥{' '}
                                      {range.min === range.max
                                        ? range.min.toFixed(2)
                                        : `${range.min.toFixed(2)} - ${range.max.toFixed(2)}`}
                                    </em>
                                  </div>
                                  <div className="mo-po-cand-stock">已选 {stat.qty} 件</div>
                                </div>
                              </div>
                              <div className="mo-po-map">
                                <div className="mo-po-map-head">
                                  <span>订单商品规格</span>
                                  <span>计划数量</span>
                                  <span>对应 {platform} 规格</span>
                                  <span className="is-right">小计</span>
                                </div>
                                {specRows.map((row) => {
                                  const mapping = skuMap[mappingKey(group.key, row.key)];
                                  const size = resolveCandidateSize(candidate, mapping);
                                  const orderMeta = row.items
                                    .map((entry) => `${entry.orderNo} × ${entry.qty}`)
                                    .join('、');
                                  return (
                                    <div className="mo-po-map-row" key={row.key}>
                                      <div className="mo-po-map-sys">
                                        <div className="mo-po-map-spec">{row.specLabel}</div>
                                        <div className="mo-po-map-meta">
                                          SKU {row.skuCode} · 订单 {orderMeta}
                                        </div>
                                      </div>
                                      <div className="mo-po-map-qty">{row.qty} 件</div>
                                      <div className="mo-po-map-select">
                                        <button
                                          type="button"
                                          className={`mo-po-map-trigger${
                                            mapping?.color && mapping?.size ? ' is-set' : ''
                                          }`}
                                          onClick={() => openSpecDialog(group, row)}
                                        >
                                          <span
                                            className={`mo-po-map-trigger-value${
                                              mapping?.color && mapping?.size ? '' : ' is-placeholder'
                                            }`}
                                          >
                                            {mapping?.color && mapping?.size
                                              ? `${mapping.color} / ${mapping.size} × ${mapping.qty ?? row.qty} 件`
                                              : `选择 ${platform} 规格`}
                                          </span>
                                          <ChevronDown size={14} className="mo-po-map-trigger-caret" />
                                        </button>
                                        {size ? (
                                          <div className="mo-po-map-sel-meta">
                                            ¥ {size.price.toFixed(2)} · 库存 {size.stock} 件
                                          </div>
                                        ) : null}
                                      </div>
                                      <div className="mo-po-map-amount">
                                        {size ? `¥ ${(size.price * (mapping?.qty ?? row.qty)).toFixed(2)}` : '-'}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="mo-po-group-foot">
                        <span className="mo-po-group-sum">
                          {isMergedPurchase && specRows.length > 1
                            ? `${specRows.length} 个系统规格合并为 1 笔平台订单，`
                            : ''}
                          已选 {stat.qty} 件，小计 <em>¥ {stat.amount.toFixed(2)}</em>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mo-po-order-total">
                共选 {selectedQtyTotal} 件，商品金额合计 <em>¥ {selectedAmountTotal.toFixed(2)}</em>
              </div>
              <div className="mo-po-order-form">
                <div className="mo-po-order-row">
                  <div className="mo-po-order-field">
                    <div className="mo-po-label">
                      <em>*</em>采购账号
                    </div>
                    <SelectBox
                      value={account}
                      options={DAIFA_ACCOUNTS}
                      width={280}
                      portal
                      placeholder="请选择采购账号"
                      onChange={(value) => {
                        setAccount(value);
                        setError('');
                      }}
                    />
                  </div>
                  <div className="mo-po-order-field">
                    <div className="mo-po-label">
                      <em>*</em>报价方式
                    </div>
                    <div className="mo-po-quote-opts">
                      {(
                        [
                          ['fenxiao', '分销价'],
                          ['general', '批发价'],
                        ] as const
                      ).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          className={`mo-po-quote-opt${quoteMode === value ? ' is-active' : ''}`}
                          onClick={() => setQuoteMode(value)}
                        >
                          <span className="mo-po-quote-dot" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mo-po-order-field">
                  <div className="mo-po-label">
                    <em>*</em>收货地址
                  </div>
                  <div className="mo-po-order-address">
                    <SelectBox
                      value={address}
                      options={DAIFA_ADDRESSES}
                      width={520}
                      portal
                      placeholder="请选择收货地址"
                      onChange={(value) => {
                        setAddress(value);
                        setError('');
                      }}
                    />
                    <button
                      type="button"
                      className="mo-btn mo-btn--primary mo-po-sync-address"
                      onClick={syncAddress}
                    >
                      同步采购平台收货地址
                    </button>
                  </div>
                  <div className="mo-po-hint">
                    仅可选择已完成账号授权的采购账号下单；下单后系统自动回填平台订单号。
                  </div>
                </div>
              </div>
              {error ? <div className="mo-po-error">{error}</div> : null}
            </div>
            <div className="mo-dialog-foot mo-dialog-foot--split">
              <div className="mo-dialog-actions mo-dialog-actions--right">
                <button
                  type="button"
                  className="mo-btn"
                  onClick={() => {
                    setStep('pick');
                    setError('');
                    scrollBodyTop();
                  }}
                >
                  上一步
                </button>
                <button type="button" className="mo-btn" onClick={onClose}>
                  关闭
                </button>
                <button type="button" className="mo-btn" onClick={() => requestSubmitOrder(false)}>
                  仅下单
                </button>
                <button
                  type="button"
                  className="mo-btn mo-btn--primary"
                  onClick={() => requestSubmitOrder(true)}
                >
                  下单并支付
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="mo-dialog-body mo-po-body" ref={bodyRef}>
              <div className="mo-po-field">
                <div className="mo-po-label">
                  <em>*</em>采购方式
                </div>
                <div className="mo-po-methods">
                  {METHODS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={`mo-po-method${method === value ? ' is-active' : ''}`}
                      onClick={() => {
                        setMethod(value);
                        setError('');
                      }}
                    >
                      <span className={`mo-po-method-badge is-${value}`}>
                        {ORDER_PURCHASE_METHOD_LABELS[value]}
                      </span>
                      <span className="mo-po-method-desc">{METHOD_DESC[value]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {method === 'online' ? (
                <div className="mo-po-order-row">
                  <div className="mo-po-field">
                    <div className="mo-po-label">
                      <em>*</em>选择下单平台
                    </div>
                    <SelectBox
                      value={platform}
                      options={ONLINE_PLATFORMS}
                      width={260}
                      portal
                      placeholder="请选择下单平台"
                      onChange={(value) => {
                        setPlatform(value as OnlinePlatform);
                        setError('');
                      }}
                    />
                  </div>
                </div>
              ) : null}

              {method === 'invite' ? (
                <div className="mo-po-field">
                  <div className="mo-po-label">
                    <em>*</em>邀约供应商
                  </div>
                  <SupplierSelect
                    mode="invite"
                    value={inviteSupplier}
                    options={SUPPLIERS}
                    placeholder="请选择系统供应商"
                    onChange={(value) => {
                      setInviteSupplier(value);
                      setError('');
                    }}
                  />
                  <div className="mo-po-hint">仅可选择系统内的供应商，提交后由供应商确认并发货。</div>
                  <div className="mo-po-field">
                    <div className="mo-po-label">
                      <em>*</em>收货地址
                    </div>
                    <SelectBox
                      value={address}
                      options={DAIFA_ADDRESSES}
                      width={520}
                      portal
                      placeholder="请选择收货地址"
                      onChange={(value) => {
                        setAddress(value);
                        setError('');
                      }}
                    />
                  </div>
                </div>
              ) : null}

              {method === 'manual' ? (
                <div className="mo-po-field">
                  <label className="mo-po-label">供应商（选填）</label>
                  <SupplierSelect
                    mode="manual"
                    value={supplier}
                    options={SUPPLIERS}
                    placeholder="请选择系统供应商，或直接输入系统外供应商"
                    onChange={(value) => {
                      setSupplier(value);
                      setError('');
                    }}
                  />
                  <div className="mo-po-hint">
                    可选择系统内供应商，也可直接输入系统外未入驻的供应商名称；生成手工采购单后，可在采购信息中手动维护采购成本等数据。
                  </div>
                </div>
              ) : null}

              <div className="mo-po-field">
                <div className="mo-po-label">
                  <em>*</em>选择订单商品
                </div>
                <div className="mo-po-items">
                  {rows.map(({ item, key, summary }) => {
                    const eligible = summary.remaining > 0;
                    const rowSources = method === 'online' ? sourcesFor(item.product, platform) : [];
                    const missingSource = method === 'online' && rowSources.length === 0;
                    const selectable = eligible && !missingSource;
                    const checked = !!selected[key] && selectable;
                    const sourceValue = rowSources.includes(sourceMap[key] || '')
                      ? sourceMap[key]
                      : rowSources[0] || '';
                    return (
                      <div
                        key={key}
                        className={`mo-po-item${checked ? ' is-checked' : ''}${selectable ? '' : ' is-disabled'}`}
                        onClick={() => toggleRow(key, selectable)}
                      >
                        <span className={`mo-po-check${checked ? ' is-checked' : ''}`} aria-hidden="true">
                          {checked ? <Check size={11} strokeWidth={3} /> : null}
                        </span>
                        <button
                          type="button"
                          className="mo-po-thumb-btn"
                          aria-label="查看大图"
                          onClick={(event) => {
                            event.stopPropagation();
                            setPreviewImg(item.product.img);
                          }}
                        >
                          <img className="mo-po-thumb" src={item.product.img} alt="" />
                        </button>
                        <div className="mo-po-item-main">
                          <div className="mo-po-item-title" title={item.product.itemName}>
                            {item.product.itemName}
                          </div>
                          <div className="mo-po-item-meta">
                            <span>平台订单 {item.order.platOrderNo}</span>
                            <span>线上产品编码 {item.product.itemCode || '-'}</span>
                            <span>SKU {item.product.skuCode || '-'}</span>
                            <span>{specText(item.product)}</span>
                          </div>
                          {method === 'online' ? (
                            <div className="mo-po-item-source" onClick={(event) => event.stopPropagation()}>
                              <span className="mo-po-item-source-label">采购源</span>
                              {rowSources.length > 0 ? (
                                <>
                                  <SelectBox
                                    value={sourceValue}
                                    options={rowSources}
                                    width={420}
                                    size="small"
                                    portal
                                    placeholder="请选择采购源"
                                    onChange={(value) => {
                                      setSourceMap((prev) => ({ ...prev, [key]: value }));
                                      setError('');
                                    }}
                                  />
                                  {sourceValue ? (
                                    <button
                                      type="button"
                                      className="mo-po-source-jump"
                                      title="跳转到采购源页面"
                                      onClick={() =>
                                        window.open(sourceValue, '_blank', 'noopener,noreferrer')
                                      }
                                    >
                                      跳转
                                      <ExternalLink size={12} />
                                    </button>
                                  ) : null}
                                </>
                              ) : (
                                <span className="mo-po-item-source-empty">
                                  当前商品没有对应平台的采购源，无法采购
                                </span>
                              )}
                            </div>
                          ) : null}
                          <div className="mo-po-item-state">
                            <span
                              className={`mo-po-state is-${
                                summary.state === '已采购'
                                  ? 'done'
                                  : summary.state === '未采购'
                                    ? 'none'
                                    : 'doing'
                              }`}
                            >
                              {summary.state}
                            </span>
                            <span className="mo-po-remain">
                              {eligible ? `未采购 ${summary.remaining} 件` : '已采购完成，无需发起采购'}
                            </span>
                          </div>
                        </div>
                        {checked ? (
                          <div className="mo-po-qty" onClick={(event) => event.stopPropagation()}>
                            <span>计划数量</span>
                            <NumberInput
                              compact
                              value={qtyMap[key] ?? ''}
                              min={1}
                              max={summary.remaining}
                              ariaLabel="计划数量"
                              onChange={(value) => patchQty(key, value)}
                            />
                            <span>件</span>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>

              {error ? <div className="mo-po-error">{error}</div> : null}
            </div>
            <div className="mo-dialog-foot">
              <div className="mo-dialog-actions mo-dialog-actions--right">
                <button type="button" className="mo-btn" onClick={onClose}>
                  关闭
                </button>
                <button type="button" className="mo-btn mo-btn--primary" onClick={submitPick}>
                  确认发起采购
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {splitDialog && splitDialogGroup ? (
        <div
          className="mo-overlay mo-overlay--po-spec"
          onMouseDown={(event) => {
            event.stopPropagation();
            setSplitDialog(null);
          }}
        >
          <div
            className="mo-dialog mo-po-split-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="解除合并"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mo-dialog-head">
              <span className="mo-dialog-title">解除合并</span>
              <button
                type="button"
                className="mo-dialog-close"
                aria-label="关闭"
                onClick={() => setSplitDialog(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="mo-dialog-body mo-po-split-body">
              <div className="mo-po-split-hint">
                勾选要拆出单独采购的订单商品，勾选全部即全部解除合并。拆出后原组已选的 {platform}{' '}
                规格与数量将清空，需重新选择。
              </div>
              <div
                className="mo-po-split-all"
                role="checkbox"
                aria-checked={
                  splitDialogItemKeys.length > 0 &&
                  splitDialogItemKeys.every((key) => splitDialog.selected[key])
                }
                onClick={() => toggleSplitAll(splitDialogItemKeys)}
              >
                <span
                  className={`mo-po-check${
                    splitDialogItemKeys.length > 0 &&
                    splitDialogItemKeys.every((key) => splitDialog.selected[key])
                      ? ' is-checked'
                      : ''
                  }`}
                  aria-hidden="true"
                >
                  {splitDialogItemKeys.length > 0 &&
                  splitDialogItemKeys.every((key) => splitDialog.selected[key]) ? (
                    <Check size={11} strokeWidth={3} />
                  ) : null}
                </span>
                <span>全选（全部解除合并）</span>
              </div>
              <div className="mo-po-split-list">
                {splitDialogGroup.items.map((entry) => {
                  const key = entryKeyOf(entry);
                  const checked = !!splitDialog.selected[key];
                  return (
                    <div
                      key={key}
                      className={`mo-po-split-item${checked ? ' is-checked' : ''}`}
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleSplitItem(key)}
                    >
                      <span className={`mo-po-check${checked ? ' is-checked' : ''}`} aria-hidden="true">
                        {checked ? <Check size={11} strokeWidth={3} /> : null}
                      </span>
                      <div className="mo-po-split-item-main">
                        <div className="mo-po-split-item-title">订单 {entry.orderNo}</div>
                        <div className="mo-po-split-item-meta">
                          {specText(entry.product)} · SKU {entry.product.skuCode || '-'}
                        </div>
                      </div>
                      <span className="mo-po-split-item-qty">计划 {entry.qty} 件</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mo-dialog-foot">
              <div className="mo-dialog-actions mo-dialog-actions--right">
                <button type="button" className="mo-btn" onClick={() => setSplitDialog(null)}>
                  取消
                </button>
                <button
                  type="button"
                  className="mo-btn mo-btn--primary"
                  disabled={!splitDialogHasSelection}
                  onClick={confirmSplit}
                >
                  解除合并
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {specDialog && specDialogView && specDialogRow && specDialogCandidate ? (
        <div
          className="mo-overlay mo-overlay--po-spec"
          onMouseDown={(event) => {
            event.stopPropagation();
            setSpecDialog(null);
          }}
        >
          <div
            className="mo-dialog mo-po-spec-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`选择 ${platform} 规格`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mo-dialog-head">
              <span className="mo-dialog-title">选择 {platform} 规格</span>
              <button
                type="button"
                className="mo-dialog-close"
                aria-label="关闭"
                onClick={() => setSpecDialog(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="mo-dialog-body mo-po-spec-body">
              <div className="mo-po-spec-ctx">
                <div className="mo-po-spec-ctx-main">
                  <span className="mo-po-spec-ctx-label">订单商品规格</span>
                  <span className="mo-po-spec-ctx-val">{specDialogRow.specLabel}</span>
                </div>
                <span className="mo-po-spec-ctx-meta">
                  SKU {specDialogRow.skuCode} · 计划 {specDialogRow.qty} 件
                </span>
              </div>
              <div className="mo-po-spec-product">
                <button
                  type="button"
                  className="mo-po-spec-hero-btn"
                  aria-label="查看大图"
                  onClick={() => setPreviewImg(specDialogHeroImg)}
                >
                  <img className="mo-po-spec-hero" src={specDialogHeroImg} alt="" />
                  <span className="mo-po-spec-hero-zoom">
                    <ZoomIn size={12} />
                    查看大图
                  </span>
                </button>
                <div className="mo-po-spec-info">
                  <div className="mo-po-spec-title" title={specDialogCandidate.title}>
                    {specDialogCandidate.title}
                  </div>
                  <div className="mo-po-spec-rows">
                    <div>
                      <span className="k">采购平台</span>
                      <span className="v">{platform}</span>
                    </div>
                    <div>
                      <span className="k">采购源 itemID</span>
                      <span className="v">{specDialogCandidate.itemId}</span>
                    </div>
                    <div>
                      <span className="k">供应商名称</span>
                      <span className="v">{specDialogCandidate.supplier}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mo-po-spec-section-label">
                颜色<em>*</em>
              </div>
              <div className="purchase-color-grid mo-po-spec-colors">
                {specDialogCandidate.colors.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`purchase-color-item${
                      specDialog.color === item.name ? ' selected' : ''
                    }`}
                    onClick={() => chooseDialogColor(item)}
                  >
                    <div className="purchase-color-thumb-wrap">
                      <img className="purchase-color-thumb" src={item.img} alt="" />
                    </div>
                    <div className="purchase-color-caption" title={item.name}>
                      {item.name}
                    </div>
                  </button>
                ))}
              </div>
              <div className="mo-po-spec-section-label">
                规格<em>*</em>
              </div>
              {specDialogColor ? (
                <div className="mo-po-spec-list">
                  {specDialogColor.sizes.map((item) => {
                    const selected = specDialog.size === item.name;
                    return (
                      <div
                        key={item.name}
                        className={`mo-po-spec-row${selected ? ' is-selected' : ''}`}
                        role="radio"
                        aria-checked={selected}
                        tabIndex={0}
                        onClick={() => chooseDialogSize(item)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            chooseDialogSize(item);
                          }
                        }}
                      >
                        <span className="mo-po-spec-row-name">{item.name}</span>
                        <span className="mo-po-spec-row-price">¥ {item.price.toFixed(2)}</span>
                        <span className="mo-po-spec-row-stock">库存 {item.stock} 件</span>
                        <span
                          className="mo-po-spec-row-qty"
                          onClick={(event) => event.stopPropagation()}
                          onKeyDown={(event) => event.stopPropagation()}
                        >
                          {selected ? (
                            <>
                              <NumberInput
                                compact
                                value={specDialog.qty}
                                min={1}
                                max={Math.min(item.stock, specDialogRow.qty)}
                                ariaLabel="采购数量"
                                onChange={(value) =>
                                  setSpecDialog((prev) => (prev ? { ...prev, qty: value } : prev))
                                }
                              />
                              <span>件</span>
                            </>
                          ) : null}
                        </span>
                        <span className="mo-po-spec-radio">
                          {selected ? <Check size={13} /> : null}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mo-po-spec-empty">请先选择颜色</div>
              )}
            </div>
            <div className="mo-dialog-foot mo-po-spec-foot">
              <div className="mo-po-spec-selected">
                {specDialogSize ? (
                  <>
                    已选{' '}
                    <strong>
                      {specDialog.color} / {specDialog.size}
                    </strong>{' '}
                    ·{' '}
                    {specDialogQtyValid ? (
                      <>
                        <em>¥ {specDialogSize.price.toFixed(2)}</em> × {specDialogQtyNum} 件 · 小计{' '}
                        <em>¥ {(specDialogSize.price * specDialogQtyNum).toFixed(2)}</em>
                      </>
                    ) : (
                      <span className="mo-po-spec-qty-error">
                        采购数量须为 1 ~ {specDialogMaxQty} 的整数
                      </span>
                    )}
                  </>
                ) : specDialog.color ? (
                  `已选颜色「${specDialog.color}」，请选择规格`
                ) : (
                  '请选择颜色与规格'
                )}
              </div>
              <div className="mo-dialog-actions mo-dialog-actions--right">
                <button type="button" className="mo-btn" onClick={() => setSpecDialog(null)}>
                  取消
                </button>
                <button
                  type="button"
                  className="mo-btn mo-btn--primary"
                  disabled={!specDialogSize || !specDialogQtyValid}
                  onClick={confirmSpecDialog}
                >
                  确定
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {bindDialog && bindDialogView ? (
        <div
          className="mo-overlay mo-overlay--po-spec"
          onMouseDown={(event) => {
            event.stopPropagation();
            if (!bindDialog.checking) setBindDialog(null);
          }}
        >
          <div
            className="mo-dialog mo-po-bind-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="绑定采购订单"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mo-dialog-head">
              <span className="mo-dialog-title">绑定采购订单</span>
              <button
                type="button"
                className="mo-dialog-close"
                aria-label="关闭"
                onClick={() => {
                  if (!bindDialog.checking) setBindDialog(null);
                }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="mo-dialog-body mo-po-bind-body">
              <div className="mo-po-bind-group">
                <button
                  type="button"
                  className="mo-po-thumb-btn"
                  aria-label="查看大图"
                  onClick={() => setPreviewImg(bindDialogView.group.product.img)}
                >
                  <img className="mo-po-thumb" src={bindDialogView.group.product.img} alt="" />
                </button>
                <div className="mo-po-bind-group-main">
                  <div className="mo-po-bind-group-title" title={bindDialogView.group.product.itemName}>
                    {bindDialogView.group.product.itemName}
                  </div>
                  <div className="mo-po-bind-group-meta">
                    采购平台 {platform} · 计划采购 {bindDialogView.group.need} 件
                  </div>
                </div>
              </div>
              {bindDialog.stage === 'form' ? (
                <>
                  <div className="mo-po-bind-hint">
                    已在{platform}
                    下过单？选择采购账号并填写该账号下的平台订单号，系统只绑定订单号并同步订单信息，不再重复下单。
                  </div>
                  <div className="mo-po-bind-field">
                    <div className="mo-po-label">
                      <em>*</em>采购账号
                    </div>
                    <SelectBox
                      value={bindDialog.account}
                      options={DAIFA_ACCOUNTS}
                      width={360}
                      portal
                      placeholder="请选择采购账号"
                      onChange={(value) =>
                        setBindDialog((prev) => (prev ? { ...prev, account: value, error: '' } : prev))
                      }
                    />
                  </div>
                  <div className="mo-po-bind-field">
                    <div className="mo-po-label">
                      <em>*</em>平台订单号
                    </div>
                    <input
                      className="mo-po-bind-input"
                      type="text"
                      value={bindDialog.orderNo}
                      placeholder={`请输入${platform}订单号`}
                      disabled={bindDialog.checking}
                      onChange={(event) =>
                        setBindDialog((prev) =>
                          prev ? { ...prev, orderNo: event.target.value, error: '' } : prev,
                        )
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') runBindCheck();
                      }}
                    />
                  </div>
                  {bindDialog.error ? <div className="mo-po-error">{bindDialog.error}</div> : null}
                </>
              ) : (
                <>
                  <div className="mo-po-bind-confirm">
                    <div className="mo-po-bind-confirm-row">
                      <span className="k">采购账号</span>
                      <span className="v">{bindDialog.account}</span>
                    </div>
                    <div className="mo-po-bind-confirm-row">
                      <span className="k">平台订单号</span>
                      <span className="v">{bindDialog.orderNo.trim()}</span>
                    </div>
                    <div className="mo-po-bind-confirm-row">
                      <span className="k">订单商品</span>
                      <span className="v">
                        {bindDialogView.group.product.itemName}（计划采购 {bindDialogView.group.need}{' '}
                        件）
                      </span>
                    </div>
                  </div>
                  <div className="mo-po-bind-confirm-note">
                    已在该采购账号下查询到平台订单。确认后将绑定到当前分组并同步订单信息，不再重复下单；绑定后该分组将从当前待采购列表中移除。
                  </div>
                  {bindDialog.error ? <div className="mo-po-error">{bindDialog.error}</div> : null}
                </>
              )}
            </div>
            <div className="mo-dialog-foot">
              <div className="mo-dialog-actions mo-dialog-actions--right">
                {bindDialog.stage === 'form' ? (
                  <>
                    <button
                      type="button"
                      className="mo-btn"
                      disabled={bindDialog.checking}
                      onClick={() => setBindDialog(null)}
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      className="mo-btn mo-btn--primary"
                      disabled={bindDialog.checking}
                      onClick={runBindCheck}
                    >
                      {bindDialog.checking ? '校验中…' : '绑定'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="mo-btn"
                      onClick={() =>
                        setBindDialog((prev) => (prev ? { ...prev, stage: 'form', error: '' } : prev))
                      }
                    >
                      返回修改
                    </button>
                    <button type="button" className="mo-btn mo-btn--primary" onClick={confirmBind}>
                      确认绑定
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {orderConfirm ? (
        <div
          className="mo-overlay mo-overlay--po-spec"
          onMouseDown={(event) => {
            event.stopPropagation();
            setOrderConfirm(null);
          }}
        >
          <div
            className="mo-dialog mo-po-confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="确认下单"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mo-dialog-head">
              <span className="mo-dialog-title">确认下单</span>
              <button
                type="button"
                className="mo-dialog-close"
                aria-label="关闭"
                onClick={() => setOrderConfirm(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="mo-dialog-body mo-po-confirm-body">
              <div className="mo-po-confirm-count">
                本次共下 <strong>{orderConfirm.count}</strong> 单（生成 {orderConfirm.count}{' '}
                个平台订单号）
              </div>
              <div className="mo-po-confirm-line">
                共采购 {orderConfirm.qty} 件商品，商品金额合计{' '}
                <em>¥ {orderConfirm.amount.toFixed(2)}</em>
              </div>
              <div className="mo-po-confirm-desc">
                {orderConfirm.paid ? '确认后将向平台提交下单并完成支付。' : '确认后将向平台提交下单。'}
              </div>
              {boundEntryKeys.size > 0 ? (
                <div className="mo-po-confirm-note">已绑定平台订单的分组不在此次下单范围内。</div>
              ) : null}
            </div>
            <div className="mo-dialog-foot">
              <div className="mo-dialog-actions mo-dialog-actions--right">
                <button type="button" className="mo-btn" onClick={() => setOrderConfirm(null)}>
                  取消
                </button>
                <button type="button" className="mo-btn mo-btn--primary" onClick={confirmOrderSubmit}>
                  {orderConfirm.paid ? '确认下单并支付' : '确认下单'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {previewImg ? (
        <div
          className="mo-po-lightbox"
          onMouseDown={(event) => event.stopPropagation()}
          onClick={() => setPreviewImg(null)}
        >
          <img src={previewImg} alt="" />
        </div>
      ) : null}
    </div>
  );
}
