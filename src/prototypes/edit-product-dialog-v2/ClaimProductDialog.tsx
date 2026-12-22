/**
 * 认领前「编辑产品」弹窗（认领中心列表 → 行展开 → 编辑）。
 * 对照测试环境 ClaimProductForm 还原：90% 宽模态、左商品列表、基本/详情/日志三页签。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleCheck,
  CloudUpload,
  Coins,
  FileText,
  FolderCheck,
  Image as ImageIcon,
  Info,
  Italic,
  LayoutGrid,
  Link2,
  List,
  ListOrdered,
  Package,
  Pencil,
  Plus,
  RemoveFormatting,
  Settings,
  Tag,
  Trash2,
  Underline,
  Upload,
  Video,
  X,
} from 'lucide-react';
import BatchImageWhiteBg from '../batch-image-white-bg-copy';
import CollageDialog from '../main-image-collage/components/CollageDialog';
import './claim-product-dialog.css';

import nav1 from './assets/nav-1.jpg';
import nav2 from './assets/nav-2.jpg';
import nav3 from './assets/nav-3.jpg';
import nav4 from './assets/nav-4.jpg';
import nav5 from './assets/nav-5.png';
import nav6 from './assets/nav-6.jpg';
import nav7 from './assets/nav-7.jpg';
import nav8 from './assets/nav-8.png';
import nav9 from './assets/nav-9.jpg';
import nav10 from './assets/nav-10.jpg';
import main1 from './assets/main-1.jpg';
import main2 from './assets/main-2.jpg';
import main3 from './assets/main-3.jpg';
import main4 from './assets/main-4.jpg';
import main5 from './assets/main-5.jpg';
import spec6 from './assets/spec-6.png';
import spec7 from './assets/spec-7.png';
import detail1 from './assets/detail-1.jpg';
import detail2 from './assets/detail-2.jpg';

const PAGE_SIZE = 10;

type ClaimToast = { message: string; type: 'success' | 'warning' | 'error' | 'info' };

const PRODUCT_SEED: { title: string; thumb: string }[] = [
  { title: '适用苹果17promax16por15plus手机壳新款硅胶女全包边贵妇香肠狗', thumb: nav1 },
  { title: '美式爱马餐厅桌垫西餐垫防水防油骏马印花杯碟垫 咖啡杯垫', thumb: nav2 },
  { title: 'Dewalt DCG405NT 125mm Grinder 18V Brushless Angle Grinder Tool Only', thumb: nav3 },
  { title: 'Wave Momentum 3 Basketball Shoes Mens Sports Sneakers Breathable', thumb: nav4 },
  { title: '新款防水夜光多功能男士手表学生运动电子表跨境爆款', thumb: nav5 },
  { title: '海宁男士皮夹克2025新款秋冬立领机车短款潮流外套', thumb: nav6 },
  { title: '新款复古雕花工艺欧美跨境爆款镂空男士石英手表', thumb: nav7 },
  { title: '牛钢王牛皮工作鞋钢头防砸防刺劳保鞋男工地耐磨安全鞋', thumb: nav8 },
  { title: '男鞋2025新款冬季男士休闲皮鞋加绒保暖商务正装鞋', thumb: nav9 },
  { title: 'Luxury Colorful Kevlar Carbon Fiber Magnetic Phone Case for iPhone', thumb: nav10 },
  { title: 'Hot Selling S26 5G Smartphone 16GB+1TB Unlocked Android HD Camera GPS Dual SIM', thumb: nav1 },
  { title: 'Running Shoes Men Star Emblem Low Top Lace Suede Look Skate Sneakers Grey Purple', thumb: nav2 },
  { title: 'Portable Mini Electric Fan USB Rechargeable Desk Handheld Cooling Fan', thumb: nav3 },
  { title: 'Stainless Steel Insulated Water Bottle 500ml Vacuum Flask Custom Logo', thumb: nav4 },
  { title: 'Wireless Bluetooth Headphones TWS Noise Cancelling Earbuds LED Display', thumb: nav5 },
  { title: 'Crossbody Bag Women Fashion PU Leather Small Sling Shoulder Bag', thumb: nav6 },
  { title: 'Pet Dog Automatic Food Feeder Smart Timing Bowl Anti-Slip', thumb: nav7 },
  { title: 'LED Solar Garden Light Outdoor Waterproof Landscape Lamp', thumb: nav8 },
  { title: 'Kids Educational Toy Building Blocks ABS Creative DIY Bricks Set', thumb: nav9 },
  { title: 'Car Phone Holder Magnetic Air Vent Mount Stand Universal', thumb: nav10 },
];

type ClaimProduct = { id: number; title: string; thumb: string; edited: boolean };

const INITIAL_PRODUCTS: ClaimProduct[] = PRODUCT_SEED.map((item, index) => ({
  id: index + 1,
  title: item.title,
  thumb: item.thumb,
  edited: false,
}));

type AttrItem = { id: string; name: string; value: string };

const INITIAL_ATTRS: AttrItem[] = [
  ['品牌', '锐播'],
  ['款式', '保护壳'],
  ['材质', '硅胶'],
  ['流行元素', '卡通图案'],
  ['工艺', '彩绘'],
  ['颜色', '贵妇香肠狗,贵妇香肠狗+支架'],
  ['适用型号', 'iPhone 17,iPhone 17 Pro,iPhone 17 Pro Max,iPhone Air,iPhone 16,iPhone 16 pro,iPhone 16 plus,iPhone 16 Pro Max,iPhone 15,iPhone 15 Pro,iPhone 15 Plus,iPhone 15 Pro Max,iPhone 14,iPhone 14 Pro,iPhone 14 Plus,iPhone 14 Pro Max,iPhone 13,iPhone 13 Pro,iPhone 13 Pro Max,iPhone 13 mini,iPhone 12,iPhone 12 Pro,iPhone 12 Pro Max,iPhone 12 mini,iPhone 11,iPhone 11 Pro,iPhone 11 Pro Max,iPhone XR,iPhone X,iPhone XS Max,iPhone XS'],
  ['主要下游平台', 'ebay,亚马逊,wish,速卖通,独立站,LAZADA'],
  ['是否跨境出口专供货源', '是'],
  ['支持订制', '支持'],
  ['是否专利货源', '否'],
  ['风格', '个性,创意'],
  ['功能', '防摔'],
  ['适用机型', '通用'],
  ['是否IP授权', '否'],
  ['颜色分类', '白色,黄色,红色,酒红色,银色,灰色,蓝色,透明,玫红色,古董白'],
].map(([name, value], index) => ({ id: `attr-${index + 1}`, name, value }));

type SpecValue = { id: string; name: string; image?: string; size?: string };
type SpecGroup = { id: string; name: string; imageMode: boolean; values: SpecValue[] };

const IPHONE_MODELS = [
  'iPhone 17', 'iPhone 17 Pro', 'iPhone 17 Pro Max', 'iPhone Air',
  'iPhone 16', 'iPhone 16 pro', 'iPhone 16 plus', 'iPhone 16 Pro Max',
  'iPhone 15', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15 Pro Max',
  'iPhone 14', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14 Pro Max',
  'iPhone 13', 'iPhone 13 Pro', 'iPhone 13 Pro Max', 'iPhone 13 mini',
  'iPhone 12', 'iPhone 12 Pro', 'iPhone 12 Pro Max', 'iPhone 12 mini',
  'iPhone 11', 'iPhone 11 Pro', 'iPhone 11 Pro Max',
  'iPhone XR', 'iPhone X', 'iPhone XS Max', 'iPhone XS',
];

const INITIAL_SPECS: SpecGroup[] = [
  {
    id: 'spec-color',
    name: '颜色',
    imageMode: true,
    values: [
      { id: 'color-1', name: '贵妇香肠狗', image: spec6, size: '1440*1440' },
      { id: 'color-2', name: '贵妇香肠狗+支架', image: spec7, size: '1440*1440' },
    ],
  },
  {
    id: 'spec-model',
    name: '适用型号',
    imageMode: false,
    values: IPHONE_MODELS.map((name, index) => ({ id: `model-${index + 1}`, name })),
  },
];

type MainImage = { id: string; src: string; size: string };

const INITIAL_MAIN_IMAGES: MainImage[] = [
  { id: 'main-1', src: main1, size: '1440*1440' },
  { id: 'main-2', src: main2, size: '1440*1440' },
  { id: 'main-3', src: main3, size: '1440*1440' },
  { id: 'main-4', src: main4, size: '1440*1440' },
  { id: 'main-5', src: main5, size: '1440*1440' },
];

type SkuData = { code: string; stock: string; price: string; weight: string };
type SkuField = keyof SkuData;

const SKU_FIELDS: { field: SkuField; label: string; modalTitle: string; kind: 'code' | 'number'; step: number; min: number; max: number; precision: number }[] = [
  { field: 'code', label: 'SKU编码', modalTitle: '批量修改SKU编码', kind: 'code', step: 0, min: 0, max: 0, precision: 0 },
  { field: 'stock', label: '库存', modalTitle: '批量修改库存', kind: 'number', step: 1, min: 0, max: 999999, precision: 0 },
  { field: 'price', label: '价格', modalTitle: '批量修改价格', kind: 'number', step: 0.01, min: 0, max: 999999, precision: 2 },
  { field: 'weight', label: '重量', modalTitle: '批量修改重量', kind: 'number', step: 0.01, min: 0.05, max: 50000, precision: 3 },
];

const DEFAULT_SKU_DATA: SkuData = { code: '', stock: '9999', price: '14.80', weight: '0.050' };

const MENU = [
  { id: 'productInfo', label: '产品信息', icon: <FileText size={16} /> },
  { id: 'source', label: '来源', icon: <Link2 size={16} /> },
  { id: 'category', label: '类目', icon: <LayoutGrid size={16} /> },
  { id: 'productAttributes', label: '产品属性', icon: <LayoutGrid size={16} /> },
  { id: 'keywords', label: '关键词', icon: <Tag size={16} /> },
  { id: 'mainImage', label: '主图', icon: <ImageIcon size={16} /> },
  { id: 'skuSpec', label: 'SKU规格', icon: <Package size={16} /> },
  { id: 'skuPrice', label: 'SKU价格', icon: <Coins size={16} /> },
  { id: 'video', label: '视频', icon: <Video size={16} /> },
  { id: 'weight', label: '重量/体积', icon: <ArrowUp size={16} /> },
  { id: 'otherInfo', label: '其他信息', icon: <FileText size={16} /> },
  { id: 'systemInfo', label: '系统信息', icon: <Settings size={16} /> },
];

const WEBSITE_OPTIONS = ['未选择', '亚马逊', '1688', 'Temu', '速卖通', '敦煌网', 'SHEIN'];
const CURRENCY_OPTIONS = ['人民币', '美元', '欧元', '英镑'];
const LANG_OPTIONS = ['CN', 'EN'];
const SIZE_OPTIONS = ['默认大小', '12px', '14px', '16px', '18px', '24px'];
const SHIPPING_CURRENCY = 'USD';
const SHIPPING_REGIONS: { region: string; amount: number }[] = [
  { region: 'United States', amount: 35 },
  { region: 'Europe', amount: 42 },
  { region: 'Southeast Asia', amount: 28 },
  { region: 'Japan & South Korea', amount: 30 },
  { region: 'China', amount: 10 },
];

let uidSeq = 0;
const uid = (prefix: string) => {
  uidSeq += 1;
  return `${prefix}-${uidSeq}`;
};

const seededCode = (seed: string) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  let out = '';
  for (let i = 0; i < 32; i += 1) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    out += ((h >>> ((i % 8) * 4)) & 0xf).toString(16);
  }
  return out;
};

const randomCode = () => {
  let out = '';
  for (let i = 0; i < 32; i += 1) out += Math.floor(Math.random() * 16).toString(16);
  return out;
};

const formatNum = (value: number, min: number, max: number, precision: number) => {
  const safe = Number.isFinite(value) ? value : min;
  return Math.min(max, Math.max(min, safe)).toFixed(precision);
};

/* ---------- shared controls ---------- */

function CpSelect({
  value,
  options,
  onChange,
  width,
  placeholder,
  className,
}: {
  value: string;
  options: string[];
  onChange: (next: string) => void;
  width?: number | string;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    if (!open) return;
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) setPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (btnRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  return (
    <span className={`clm-select-wrap ${className || ''}`.trim()} style={{ width }}>
      <button
        ref={btnRef}
        type="button"
        className={open ? 'clm-select is-open' : 'clm-select'}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={value ? 'clm-select__val' : 'clm-select__ph'}>{value || placeholder || ''}</span>
        <ChevronDown size={12} className="clm-select__caret" />
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            className="clm-select-menu"
            role="listbox"
            style={{ top: pos.top, left: pos.left, minWidth: pos.width }}
          >
            {options.map((option) => (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={option === value}
                className={option === value ? 'clm-select-menu__item is-selected' : 'clm-select-menu__item'}
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                {option}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </span>
  );
}

function CpNumInput({
  value,
  onChange,
  min = 0,
  max = 999999999,
  step = 1,
  precision = 0,
  width,
  ariaLabel,
}: {
  value: string;
  onChange: (next: string) => void;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  width?: number | string;
  ariaLabel?: string;
}) {
  const num = Number(value);
  const finite = Number.isFinite(num);
  const atMin = finite && num <= min + 1e-9;
  const atMax = finite && num >= max - 1e-9;
  const fire = (next: number) => {
    onChange(Number(Math.min(max, Math.max(min, Number.isFinite(next) ? next : min)).toFixed(precision)).toFixed(precision));
  };
  const stepBy = (dir: number) => {
    const base = finite ? num : min;
    fire(Number((base + dir * step).toFixed(precision)));
  };
  return (
    <div className="clm-num" style={{ width }}>
      <button
        type="button"
        className="clm-num__btn"
        aria-label={ariaLabel ? `${ariaLabel}减少` : '减少'}
        disabled={atMin}
        onClick={() => stepBy(-1)}
      >
        −
      </button>
      <input
        className="clm-num__input"
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => {
          const next = Number(value);
          if (value.trim() === '' || !Number.isFinite(next)) fire(min);
          else fire(next);
        }}
      />
      <button
        type="button"
        className="clm-num__btn"
        aria-label={ariaLabel ? `${ariaLabel}增加` : '增加'}
        disabled={atMax}
        onClick={() => stepBy(1)}
      >
        +
      </button>
    </div>
  );
}

function CpModal({
  title,
  width = 480,
  onClose,
  children,
  footer,
}: {
  title: string;
  width?: number;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return createPortal(
    <div
      className="clm-modal-mask"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="clm-modal" role="dialog" aria-modal="true" aria-label={title} style={{ width }}>
        <header className="clm-modal__head">
          <h3>{title}</h3>
          <button type="button" className="clm-modal__close" aria-label="关闭" onClick={onClose}>
            <X size={16} />
          </button>
        </header>
        <div className="clm-modal__body">{children}</div>
        {footer && <div className="clm-modal__foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

type ConfirmLeaveAction =
  | { kind: 'switch'; id: number }
  | { kind: 'page'; page: number; id: number }
  | { kind: 'close' };

export default function ClaimProductDialog({ onClose }: { onClose: () => void }) {
  const [products, setProducts] = useState<ClaimProduct[]>(INITIAL_PRODUCTS);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(1);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [tab, setTab] = useState<'basic' | 'detail' | 'log'>('basic');
  const [activeMenu, setActiveMenu] = useState(MENU[0].id);
  const [dirty, setDirty] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollLockRef = useRef(0);

  const [title, setTitle] = useState(PRODUCT_SEED[0].title);
  const [mainCode, setMainCode] = useState('20261125000005');
  const [website, setWebsite] = useState('1688');
  const [sourceUrl, setSourceUrl] = useState('https://detail.1688.com/offer/1077370747956.html?offerId=1077370747956');
  const [categoryId, setCategoryId] = useState('1042207');
  const [categoryName, setCategoryName] = useState('手机保护套');
  const [attrs, setAttrs] = useState<AttrItem[]>(INITIAL_ATTRS);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [keywordInputOpen, setKeywordInputOpen] = useState(false);
  const [keywordDraft, setKeywordDraft] = useState('');
  const [mainImages, setMainImages] = useState<MainImage[]>(INITIAL_MAIN_IMAGES);
  const [specGroups, setSpecGroups] = useState<SpecGroup[]>(INITIAL_SPECS);
  const [skuEdits, setSkuEdits] = useState<Record<string, Partial<SkuData>>>({});
  const [productWeight, setProductWeight] = useState('0.050');
  const [dims, setDims] = useState({ length: '10.00', width: '10.00', height: '10.00' });
  const [currency, setCurrency] = useState('人民币');
  const [language, setLanguage] = useState('CN');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInputOpen, setTagInputOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [videoName, setVideoName] = useState<string | null>(null);
  const [shippingOpen, setShippingOpen] = useState(false);

  const [detailTpl, setDetailTpl] = useState('');
  const [templates, setTemplates] = useState<string[]>(['手机壳详情模板 A', '通用简约详情模板', '节日促销详情模板']);
  const [createTplOpen, setCreateTplOpen] = useState(false);
  const [tplName, setTplName] = useState('');
  const [manageTplOpen, setManageTplOpen] = useState(false);
  const [toolActive, setToolActive] = useState<Record<string, boolean>>({ image: true });
  const [rtSize, setRtSize] = useState('默认大小');
  const editorScrollRef = useRef<HTMLDivElement>(null);

  const [batchField, setBatchField] = useState<SkuField | null>(null);
  const [batchOp, setBatchOp] = useState('');
  const [batchValue, setBatchValue] = useState('');
  const [textBatchOpen, setTextBatchOpen] = useState(false);
  const [textBatchDraft, setTextBatchDraft] = useState('');
  const [imageBatchOpen, setImageBatchOpen] = useState(false);
  const [batchImageOpen, setBatchImageOpen] = useState(false);
  const [collageOpen, setCollageOpen] = useState(false);

  const [leaveConfirm, setLeaveConfirm] = useState<ConfirmLeaveAction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [toast, setToast] = useState<ClaimToast | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const videoFileRef = useRef<HTMLInputElement>(null);
  const specFileRef = useRef<HTMLInputElement>(null);
  const [specUploadTarget, setSpecUploadTarget] = useState<{ groupId: string; valueId: string } | null>(null);

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    },
    [],
  );

  const showToast = (message: string, type: ClaimToast['type'] = 'info') => {
    setToast({ message, type });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  };

  const touch = () => setDirty(true);

  const pageCount = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const pageItems = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const applySelection = (id: number) => {
    const target = products.find((item) => item.id === id);
    setSelectedId(id);
    setTitle(target?.title ?? '');
    setDirty(false);
    setActiveMenu(MENU[0].id);
    scrollRef.current?.scrollTo({ top: 0 });
  };

  const requestSelect = (id: number) => {
    if (id === selectedId) return;
    if (dirty) {
      setLeaveConfirm({ kind: 'switch', id });
      return;
    }
    applySelection(id);
  };

  const requestPage = (nextPage: number) => {
    if (nextPage === page || nextPage < 1 || nextPage > pageCount) return;
    const first = products[(nextPage - 1) * PAGE_SIZE];
    if (!first) return;
    if (dirty) {
      setLeaveConfirm({ kind: 'page', page: nextPage, id: first.id });
      return;
    }
    setPage(nextPage);
    applySelection(first.id);
  };

  const confirmLeave = () => {
    const action = leaveConfirm;
    setLeaveConfirm(null);
    if (!action) return;
    if (action.kind === 'close') {
      setDirty(false);
      onClose();
      return;
    }
    if (action.kind === 'page') setPage(action.page);
    applySelection(action.id);
  };

  const handleClose = () => {
    if (dirty) {
      setLeaveConfirm({ kind: 'close' });
      return;
    }
    onClose();
  };

  const confirmDelete = () => {
    const id = deleteTarget;
    setDeleteTarget(null);
    if (id == null) return;
    const remaining = products.filter((item) => item.id !== id);
    setProducts(remaining);
    if (id === selectedId) {
      const nextPageCount = Math.max(1, Math.ceil(remaining.length / PAGE_SIZE));
      const nextPage = Math.min(page, nextPageCount);
      setPage(nextPage);
      const first = remaining[(nextPage - 1) * PAGE_SIZE];
      if (first) applySelection(first.id);
      else {
        setSelectedId(0);
        setTitle('');
      }
    }
    showToast('删除成功', 'success');
  };

  const handleSave = () => {
    setDirty(false);
    setProducts((prev) => prev.map((item) => (item.id === selectedId ? { ...item, edited: true } : item)));
    showToast('编辑成功', 'success');
  };

  const handleNavSave = (id: number) => {
    setProducts((prev) => prev.map((item) => (item.id === id ? { ...item, edited: true } : item)));
    if (id === selectedId) setDirty(false);
    showToast('保存成功', 'success');
  };

  const handleRightScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    if (Date.now() < scrollLockRef.current) return;
    let current = MENU[0].id;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 3) {
      current = MENU[MENU.length - 1].id;
    } else {
      const marker = el.scrollTop + 40;
      for (const item of MENU) {
        const sec = el.querySelector<HTMLElement>(`#${item.id}`);
        if (sec && sec.offsetTop <= marker) current = item.id;
      }
    }
    setActiveMenu((prev) => (prev === current ? prev : current));
  };

  const gotoSection = (id: string) => {
    const el = scrollRef.current;
    if (!el) return;
    const sec = el.querySelector<HTMLElement>(`#${id}`);
    if (!sec) return;
    setActiveMenu(id);
    scrollLockRef.current = Date.now() + 540;
    el.scrollTo({ top: Math.max(0, sec.offsetTop - 21), behavior: 'smooth' });
  };

  const activeSpecGroups = useMemo(
    () => specGroups.map((group) => ({ ...group, values: group.values.filter((value) => value.name.trim() !== '') })),
    [specGroups],
  );

  const skuRows = useMemo(() => {
    if (!activeSpecGroups.length || activeSpecGroups.some((group) => group.values.length === 0)) return [];
    let combos: { keys: string[]; cells: { group: SpecGroup; value: SpecValue }[] }[] = [{ keys: [], cells: [] }];
    for (const group of activeSpecGroups) {
      const next: typeof combos = [];
      for (const combo of combos) {
        for (const value of group.values) {
          next.push({ keys: [...combo.keys, value.id], cells: [...combo.cells, { group, value }] });
        }
      }
      combos = next;
    }
    return combos.map((combo) => {
      const key = combo.keys.join('|');
      const defaults: SkuData = { ...DEFAULT_SKU_DATA, code: seededCode(key) };
      const data: SkuData = { ...defaults, ...(skuEdits[key] || {}) };
      const img = combo.cells.find((cell) => cell.value.image)?.value.image || main1;
      return { key, cells: combo.cells, data, img };
    });
  }, [activeSpecGroups, skuEdits]);

  const setSkuField = (key: string, field: SkuField, value: string) => {
    setSkuEdits((prev) => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
    touch();
  };

  const openBatch = (field: SkuField) => {
    const meta = SKU_FIELDS.find((item) => item.field === field);
    if (!meta) return;
    setBatchField(field);
    setBatchOp(meta.kind === 'code' ? 'auto' : 'set');
    setBatchValue('');
  };

  const applyBatch = () => {
    if (!batchField) return;
    const meta = SKU_FIELDS.find((item) => item.field === batchField);
    if (!meta) return;
    const val = batchValue.trim();
    if (meta.kind === 'code') {
      if (batchOp !== 'auto' && !val) {
        showToast(batchOp === 'prefix' ? '请输入前缀' : '请输入后缀', 'warning');
        return;
      }
      setSkuEdits((prev) => {
        const next = { ...prev };
        for (const row of skuRows) {
          const current = next[row.key]?.code ?? row.data.code;
          let out = current;
          if (batchOp === 'auto') out = randomCode();
          else if (batchOp === 'prefix') out = `${val}${current}`;
          else out = `${current}${val}`;
          next[row.key] = { ...next[row.key], code: out };
        }
        return next;
      });
    } else {
      const delta = Number(val);
      if (val === '' || !Number.isFinite(delta)) {
        showToast('请输入正确的数值', 'warning');
        return;
      }
      setSkuEdits((prev) => {
        const next = { ...prev };
        for (const row of skuRows) {
          const current = Number(next[row.key]?.[batchField] ?? row.data[batchField]);
          const base = Number.isFinite(current) ? current : meta.min;
          let out = base;
          if (batchOp === 'set') out = delta;
          else if (batchOp === 'add') out = base + delta;
          else out = base - delta;
          next[row.key] = { ...next[row.key], [batchField]: formatNum(out, meta.min, meta.max, meta.precision) };
        }
        return next;
      });
    }
    touch();
    setBatchField(null);
    showToast('批量修改成功', 'success');
  };

  const updateSpecName = (groupId: string, name: string) => {
    setSpecGroups((prev) => prev.map((group) => (group.id === groupId ? { ...group, name } : group)));
    touch();
  };

  const addSpecGroup = () => {
    if (specGroups.length >= 4) {
      showToast('最多只能添加4个规格', 'warning');
      return;
    }
    setSpecGroups((prev) => [...prev, { id: uid('spec'), name: '', imageMode: false, values: [] }]);
    touch();
  };

  const removeSpecGroup = (groupId: string) => {
    if (specGroups.length <= 1) {
      showToast('至少保留一个规格', 'warning');
      return;
    }
    setSpecGroups((prev) => prev.filter((group) => group.id !== groupId));
    touch();
  };

  const toggleImageMode = (groupId: string) => {
    setSpecGroups((prev) => prev.map((group) => (group.id === groupId ? { ...group, imageMode: !group.imageMode } : group)));
    touch();
  };

  const clearSpecImages = (groupId: string) => {
    setSpecGroups((prev) =>
      prev.map((group) =>
        group.id === groupId
          ? { ...group, values: group.values.map((value) => ({ ...value, image: undefined, size: undefined })) }
          : group,
      ),
    );
    touch();
  };

  const addSpecValue = (groupId: string) => {
    setSpecGroups((prev) =>
      prev.map((group) => (group.id === groupId ? { ...group, values: [...group.values, { id: uid('val'), name: '' }] } : group)),
    );
    touch();
  };

  const removeSpecValue = (groupId: string, valueId: string) => {
    setSpecGroups((prev) =>
      prev.map((group) =>
        group.id === groupId ? { ...group, values: group.values.filter((value) => value.id !== valueId) } : group,
      ),
    );
    touch();
  };

  const updateSpecValueName = (groupId: string, valueId: string, name: string) => {
    setSpecGroups((prev) =>
      prev.map((group) =>
        group.id === groupId
          ? { ...group, values: group.values.map((value) => (value.id === valueId ? { ...value, name } : value)) }
          : group,
      ),
    );
    touch();
  };

  const setSpecValueImage = (groupId: string, valueId: string, image?: string, size = '1440*1440') => {
    setSpecGroups((prev) =>
      prev.map((group) =>
        group.id === groupId
          ? { ...group, values: group.values.map((value) => (value.id === valueId ? { ...value, image, size } : value)) }
          : group,
      ),
    );
    touch();
  };

  const requestSpecUpload = (groupId: string, valueId: string) => {
    setSpecUploadTarget({ groupId, valueId });
    specFileRef.current?.click();
  };

  const openTextBatch = () => {
    setTextBatchDraft(
      specGroups
        .map((group) => `${group.name || '规格名称'}：${group.values.map((value) => value.name).filter((name) => name.trim()).join(', ')}`)
        .join('\n'),
    );
    setTextBatchOpen(true);
  };

  const applyTextBatch = () => {
    const lines = textBatchDraft.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length) {
      showToast('请输入规格内容', 'warning');
      return;
    }
    const next: SpecGroup[] = [];
    let valid = true;
    lines.forEach((line, index) => {
      const parts = line.split(/[：:]/);
      if (parts.length < 2) {
        valid = false;
        return;
      }
      const name = parts[0].trim();
      const values = parts.slice(1).join(':').split(/[,，]/).map((value) => value.trim()).filter(Boolean);
      const existing = specGroups[index];
      const oldByName = new Map((existing?.values || []).map((value) => [value.name, value]));
      next.push({
        id: existing?.id || uid('spec'),
        name: name || existing?.name || '',
        imageMode: existing?.imageMode ?? false,
        values: values.map((valueName, valueIndex) => oldByName.get(valueName) || {
          id: existing?.values[valueIndex]?.id || uid('val'),
          name: valueName,
        }),
      });
    });
    if (!valid || !next.length) {
      showToast('格式不正确，请按「规格名称：规格值1, 规格值2」填写', 'warning');
      return;
    }
    setSpecGroups(next);
    touch();
    setTextBatchOpen(false);
    showToast('批量编辑成功', 'success');
  };

  const handleMainUpload = (files: FileList | null) => {
    if (!files || !files.length) return;
    const added = Array.from(files).map((file) => ({ id: uid('img'), src: URL.createObjectURL(file), size: '1440*1440' }));
    setMainImages((prev) => [...prev, ...added]);
    touch();
  };

  const handleSpecUploadChange = (files: FileList | null) => {
    const file = files?.[0];
    const target = specUploadTarget;
    setSpecUploadTarget(null);
    if (!file || !target) return;
    setSpecValueImage(target.groupId, target.valueId, URL.createObjectURL(file));
  };

  const handleVideoChange = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setVideoName(file.name);
    touch();
  };

  const handleDownloadMain = () => {
    if (!mainImages.length) {
      showToast('暂无可下载的图片', 'warning');
      return;
    }
    mainImages.forEach((image, index) => {
      const anchor = document.createElement('a');
      anchor.href = image.src;
      anchor.download = `主图-${index + 1}.jpg`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    });
    showToast(`已开始下载 ${mainImages.length} 张图片`, 'success');
  };

  const handleDownloadSpec = () => {
    const list = specGroups.flatMap((group) =>
      group.imageMode
        ? group.values.filter((value) => value.image).map((value) => ({ name: value.name, src: value.image as string }))
        : [],
    );
    if (!list.length) {
      showToast('暂无可下载的图片', 'warning');
      return;
    }
    list.forEach((item, index) => {
      const anchor = document.createElement('a');
      anchor.href = item.src;
      anchor.download = `${item.name || '规格图'}-${index + 1}.png`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    });
    showToast(`已开始下载 ${list.length} 张图片`, 'success');
  };

  const removeMainImage = (id: string) => {
    setMainImages((prev) => prev.filter((image) => image.id !== id));
    touch();
  };

  const updateAttr = (id: string, field: 'name' | 'value', value: string) => {
    setAttrs((prev) => prev.map((attr) => (attr.id === id ? { ...attr, [field]: value } : attr)));
    touch();
  };

  const removeAttr = (id: string) => {
    setAttrs((prev) => prev.filter((attr) => attr.id !== id));
    touch();
  };

  const addAttr = () => {
    if (attrs.length >= 10) {
      showToast('最多只能添加10个属性', 'warning');
      return;
    }
    setAttrs((prev) => [...prev, { id: uid('attr'), name: '', value: '' }]);
    touch();
  };

  const confirmKeyword = () => {
    const text = keywordDraft.trim();
    if (!text) {
      showToast('关键词不能为空', 'warning');
      return;
    }
    if (keywords.length >= 20) {
      showToast('最多只能添加20个关键词', 'warning');
      return;
    }
    setKeywords((prev) => [...prev, text]);
    setKeywordDraft('');
    setKeywordInputOpen(false);
    touch();
  };

  const removeKeyword = (index: number) => {
    setKeywords((prev) => prev.filter((_, idx) => idx !== index));
    touch();
  };

  const confirmTag = () => {
    const text = tagDraft.trim();
    if (!text) {
      setTagInputOpen(false);
      return;
    }
    if (!tags.includes(text)) {
      setTags((prev) => [...prev, text]);
      touch();
    }
    setTagDraft('');
    setTagInputOpen(false);
  };

  const removeTag = (name: string) => {
    setTags((prev) => prev.filter((item) => item !== name));
    touch();
  };

  const openCreateTpl = () => {
    setTplName(`详情模板${templates.length + 1}`);
    setCreateTplOpen(true);
  };

  const confirmCreateTpl = () => {
    const name = tplName.trim();
    if (!name) {
      showToast('请输入模板名称', 'warning');
      return;
    }
    setTemplates((prev) => [...prev, name]);
    setDetailTpl(name);
    setCreateTplOpen(false);
    showToast(`已创建详情模板「${name}」`, 'success');
  };

  const applyTemplate = (name: string) => {
    if (!name) return;
    setDetailTpl(name);
    showToast(`已应用详情模板「${name}」`, 'success');
  };

  const removeTemplate = (name: string) => {
    if (templates.length <= 1) return;
    setTemplates((prev) => prev.filter((item) => item !== name));
    if (detailTpl === name) setDetailTpl('');
    showToast('已删除详情模板', 'success');
  };

  const scrollEditor = (dir: number) => {
    const el = editorScrollRef.current;
    if (!el) return;
    el.scrollBy({ top: dir * 320, behavior: 'smooth' });
  };

  const ToastIcon = toast?.type === 'success' ? CircleCheck : Info;
  const batchMeta = batchField ? SKU_FIELDS.find((item) => item.field === batchField) : null;

  const skuGrid = `60px repeat(${Math.max(1, activeSpecGroups.length)}, minmax(90px, 140px)) minmax(180px, 1.8fr) minmax(160px, 1.6fr) minmax(160px, 1.6fr) minmax(160px, 1.6fr)`;
  const skuMinWidth = Math.max(1000, 620 + activeSpecGroups.length * 140);
  const imageModeGroups = specGroups
    .filter((group) => group.imageMode)
    .map((group) => ({ group, values: group.values.filter((value) => value.name.trim() !== '') }));

  return (
    <>
      <div className="clm-overlay" role="presentation">
        <div className="clm-dialog" role="dialog" aria-modal="true" aria-label="编辑产品">
          <div className="clm-dialog__head">
            <h2 className="clm-dialog__title">编辑产品</h2>
            <button type="button" className="clm-dialog__close" aria-label="关闭" onClick={handleClose}>
              <X size={18} />
            </button>
          </div>
          <div className="clm-dialog__body">
            <div className="clm-container">
              <div className={`clm-body-row${navCollapsed ? ' is-collapsed' : ''}`}>
                <aside className="clm-nav">
                  <div className="clm-nav__list">
                    {pageItems.map((item) => (
                      <div
                        key={item.id}
                        className={`clm-nav-item${item.id === selectedId ? ' is-active' : ''}`}
                        onClick={() => requestSelect(item.id)}
                      >
                        <img className="clm-nav-item__thumb" src={item.thumb} alt="" />
                        <div className="clm-nav-item__main">
                          <p className="clm-nav-item__title" title={item.title}>
                            {item.title}
                          </p>
                          <div className="clm-nav-item__foot">
                            <span className={`clm-nav-item__status${item.edited ? ' is-edited' : ''}`}>
                              {item.edited ? '已编辑' : '未编辑'}
                            </span>
                          </div>
                        </div>
                        <span className="clm-nav-item__actions">
                          <button
                            type="button"
                            className="clm-nav-item__icon is-trash"
                            aria-label="删除商品"
                            onClick={(event) => {
                              event.stopPropagation();
                              setDeleteTarget(item.id);
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="clm-nav-item__icon is-check"
                            aria-label="保存商品"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleNavSave(item.id);
                            }}
                          >
                            <FolderCheck size={14} />
                          </button>
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="clm-nav__pager">
                    <button
                      type="button"
                      className="clm-pager__btn"
                      aria-label="上一页"
                      disabled={page <= 1}
                      onClick={() => requestPage(page - 1)}
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      className="clm-pager__btn"
                      aria-label="下一页"
                      disabled={page >= pageCount}
                      onClick={() => requestPage(page + 1)}
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </aside>
                <div className="clm-main">
                  <div className="clm-topbar">
                    <button
                      type="button"
                      className="clm-collapse"
                      aria-label={navCollapsed ? '展开商品列表' : '收起商品列表'}
                      onClick={() => setNavCollapsed((prev) => !prev)}
                    >
                      {navCollapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
                    </button>
                    <div className="clm-tabs">
                      <button
                        type="button"
                        className={`clm-tab${tab === 'basic' ? ' is-active' : ''}`}
                        onClick={() => setTab('basic')}
                      >
                        基本
                      </button>
                      <span className="clm-tabs__sep" />
                      <button
                        type="button"
                        className={`clm-tab${tab === 'detail' ? ' is-active' : ''}`}
                        onClick={() => setTab('detail')}
                      >
                        详情
                      </button>
                      <span className="clm-tabs__sep" />
                      <button
                        type="button"
                        className={`clm-tab${tab === 'log' ? ' is-active' : ''}`}
                        onClick={() => setTab('log')}
                      >
                        日志
                      </button>
                    </div>
                  </div>
                  {tab === 'basic' && (
                    <div className="clm-tab-panel">
                      <nav className="clm-menu">
                        {MENU.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className={`clm-menu__item${activeMenu === item.id ? ' is-active' : ''}`}
                            onClick={() => gotoSection(item.id)}
                          >
                            <span className="clm-menu__icon">{item.icon}</span>
                            {item.label}
                          </button>
                        ))}
                      </nav>
                      <div className="clm-right" ref={scrollRef} onScroll={handleRightScroll}>
                        <section className="clm-section" id="productInfo">
                          <h3>产品信息</h3>
                          <div className="clm-row">
                            <div className="clm-item">
                              <span className="clm-label">主编码</span>
                              <div className="clm-content">
                                <span className="clm-input-wrap is-fixed">
                                  <input
                                    className="clm-input"
                                    placeholder="请输入主编码"
                                    value={mainCode}
                                    onChange={(event) => {
                                      setMainCode(event.target.value);
                                      touch();
                                    }}
                                  />
                                </span>
                              </div>
                            </div>
                            <div className="clm-item is-grow">
                              <span className="clm-label">
                                <span className="clm-req">*</span>标题
                              </span>
                              <div className="clm-content">
                                <span className="clm-input-wrap has-count">
                                  <input
                                    className="clm-input"
                                    placeholder="请输入标题"
                                    maxLength={400}
                                    value={title}
                                    onChange={(event) => {
                                      setTitle(event.target.value);
                                      touch();
                                    }}
                                  />
                                  <span className="clm-input-count">{title.length}/400</span>
                                </span>
                              </div>
                            </div>
                          </div>
                        </section>

                        <section className="clm-section" id="source">
                          <h3>来源</h3>
                          <div className="clm-row">
                            <div className="clm-item">
                              <span className="clm-label">网站</span>
                              <div className="clm-content">
                                <CpSelect
                                  value={website}
                                  options={WEBSITE_OPTIONS}
                                  width={220}
                                  placeholder="请选择网站"
                                  onChange={(next) => {
                                    setWebsite(next);
                                    touch();
                                  }}
                                />
                              </div>
                            </div>
                            <div className="clm-item is-grow">
                              <span className="clm-label">采集网址</span>
                              <div className="clm-content">
                                <div className="clm-inline">
                                  <span className="clm-input-wrap">
                                    <input
                                      className="clm-input"
                                      placeholder="https://"
                                      value={sourceUrl}
                                      onChange={(event) => {
                                        setSourceUrl(event.target.value);
                                        touch();
                                      }}
                                    />
                                  </span>
                                  <button
                                    type="button"
                                    className="clm-link-btn"
                                    aria-label="打开采集网址"
                                    onClick={() => {
                                      if (sourceUrl.trim()) window.open(sourceUrl, '_blank', 'noopener');
                                    }}
                                  >
                                    <Link2 size={15} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </section>

                        <section className="clm-section" id="category">
                          <h3>类目</h3>
                          <div className="clm-row">
                            <div className="clm-item">
                              <span className="clm-label">类目ID</span>
                              <div className="clm-content">
                                <CpNumInput
                                  value={categoryId}
                                  onChange={(next) => {
                                    setCategoryId(next);
                                    touch();
                                  }}
                                  min={0}
                                  max={999999999}
                                  step={1}
                                  precision={0}
                                  width={160}
                                  ariaLabel="类目ID"
                                />
                              </div>
                            </div>
                            <div className="clm-item is-grow">
                              <span className="clm-label">类目名称</span>
                              <div className="clm-content">
                                <span className="clm-input-wrap">
                                  <input
                                    className="clm-input"
                                    placeholder="请输入类目名称"
                                    value={categoryName}
                                    onChange={(event) => {
                                      setCategoryName(event.target.value);
                                      touch();
                                    }}
                                  />
                                </span>
                              </div>
                            </div>
                          </div>
                        </section>

                        <section className="clm-section" id="productAttributes">
                          <h3>
                            产品属性 <span className="clm-count">{attrs.length}/10</span>
                          </h3>
                          <div className="clm-attr-grid">
                            {attrs.map((attr, index) => (
                              <div className="clm-item" key={attr.id}>
                                <span className="clm-label">自定义属性{index + 1}</span>
                                <div className="clm-content">
                                  <div className="clm-attr-inline">
                                    <input
                                      className="clm-input"
                                      placeholder="请输入属性名"
                                      value={attr.name}
                                      onChange={(event) => updateAttr(attr.id, 'name', event.target.value)}
                                    />
                                    <input
                                      className="clm-input"
                                      placeholder="请输入属性值"
                                      value={attr.value}
                                      onChange={(event) => updateAttr(attr.id, 'value', event.target.value)}
                                    />
                                    <button
                                      type="button"
                                      className="clm-attr-del"
                                      aria-label={`删除自定义属性${index + 1}`}
                                      onClick={() => removeAttr(attr.id)}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                            {attrs.length < 10 && (
                              <button type="button" className="clm-btn clm-attr-add" onClick={addAttr}>
                                <Plus size={14} />
                                新增属性
                              </button>
                            )}
                          </div>
                        </section>

                        <section className="clm-section" id="keywords">
                          <h3>
                            关键词 <span className="clm-count">{keywords.length}/20</span>
                          </h3>
                          <div className="clm-item">
                            <span className="clm-label">关键词</span>
                            <div className="clm-content">
                              {keywords.map((keyword, index) => (
                                <span className="clm-tag" key={`${keyword}-${index}`}>
                                  {keyword}
                                  <button
                                    type="button"
                                    className="clm-tag__x"
                                    aria-label={`删除关键词${keyword}`}
                                    onClick={() => removeKeyword(index)}
                                  >
                                    <X size={12} />
                                  </button>
                                </span>
                              ))}
                              {keywordInputOpen ? (
                                <span className="clm-input-wrap clm-keyword-input">
                                  <input
                                    className="clm-input"
                                    placeholder="关键词"
                                    autoFocus
                                    value={keywordDraft}
                                    onChange={(event) => setKeywordDraft(event.target.value)}
                                    onKeyDown={(event) => {
                                      if (event.key === 'Enter') {
                                        event.preventDefault();
                                        confirmKeyword();
                                      } else if (event.key === 'Escape') {
                                        setKeywordInputOpen(false);
                                        setKeywordDraft('');
                                      }
                                    }}
                                    onBlur={() => {
                                      if (keywordDraft.trim()) confirmKeyword();
                                      else setKeywordInputOpen(false);
                                    }}
                                  />
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="clm-btn is-mini"
                                  onClick={() => {
                                    setKeywordDraft('');
                                    setKeywordInputOpen(true);
                                  }}
                                >
                                  <Plus size={13} />
                                  新增关键词
                                </button>
                              )}
                            </div>
                          </div>
                        </section>

                        <section className="clm-section" id="mainImage">
                          <h3>
                            主图 <span className="clm-count">{mainImages.length}/100</span>
                          </h3>
                          <div className="clm-tools">
                            <button type="button" className="clm-btn is-mini" onClick={() => setBatchImageOpen(true)}>
                              批量美图
                            </button>
                            <button type="button" className="clm-btn is-mini" onClick={() => setCollageOpen(true)}>
                              主图拼图
                            </button>
                            <button type="button" className="clm-btn is-mini" onClick={handleDownloadMain}>
                              下载图片
                            </button>
                          </div>
                          <div className="clm-images">
                            <label className="clm-image-upload">
                              <CloudUpload size={24} />
                              <span>点击/Ctrl+V粘贴</span>
                              <input
                                type="file"
                                accept="image/*"
                                multiple
                                hidden
                                onChange={(event) => {
                                  handleMainUpload(event.target.files);
                                  event.currentTarget.value = '';
                                }}
                              />
                            </label>
                            {mainImages.map((image, index) => (
                              <div className="clm-image-item" key={image.id}>
                                <div className="clm-image-box" onClick={() => setPreviewSrc(image.src)}>
                                  <img src={image.src} alt={`主图${index + 1}`} />
                                </div>
                                <span className="clm-image-size">{image.size}</span>
                                <button
                                  type="button"
                                  className="clm-hover-del"
                                  aria-label={`删除主图${index + 1}`}
                                  onClick={() => removeMainImage(image.id)}
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </section>

                        <section className="clm-section" id="skuSpec">
                          <h3>
                            SKU规格 <span className="clm-count">{specGroups.length}/4</span>
                          </h3>
                          <div className="clm-tools">
                            <button type="button" className="clm-btn is-mini" onClick={addSpecGroup}>
                              <Plus size={13} />
                              添加自定义规格
                            </button>
                            <button type="button" className="clm-btn is-mini" onClick={openTextBatch}>
                              批量编辑文本
                            </button>
                            <button type="button" className="clm-btn is-mini" onClick={() => setImageBatchOpen(true)}>
                              批量编辑图片
                            </button>
                            <button type="button" className="clm-btn is-mini" onClick={handleDownloadSpec}>
                              下载图片
                            </button>
                          </div>
                          {specGroups.map((group) => (
                            <div className="clm-spec" key={group.id}>
                              <div className="clm-item clm-spec-name-row">
                                <span className="clm-label">规格名称</span>
                                <div className="clm-content clm-spec-name-content">
                                  <span className="clm-input-wrap clm-spec-name-wrap has-count">
                                    <input
                                      className="clm-input"
                                      placeholder="请输入规格名称"
                                      maxLength={200}
                                      value={group.name}
                                      onChange={(event) => updateSpecName(group.id, event.target.value)}
                                    />
                                    <span className="clm-input-count">{group.name.length}/200</span>
                                    <button
                                      type="button"
                                      className="clm-spec-del"
                                      aria-label={`删除规格${group.name || ''}`}
                                      onClick={() => removeSpecGroup(group.id)}
                                    >
                                      <X size={12} />
                                    </button>
                                  </span>
                                  <span className="clm-spec-actions">
                                    <span className="clm-switch-label">图片模式</span>
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={group.imageMode}
                                      aria-label={`${group.name || '规格'}图片模式`}
                                      className={`clm-switch${group.imageMode ? ' is-on' : ''}`}
                                      onClick={() => toggleImageMode(group.id)}
                                    >
                                      <span className="clm-switch__knob" />
                                    </button>
                                    {group.imageMode && (
                                      <button
                                        type="button"
                                        className="clm-clear-btn"
                                        onClick={() => clearSpecImages(group.id)}
                                      >
                                        <Trash2 size={13} />
                                        清空图片
                                      </button>
                                    )}
                                  </span>
                                </div>
                              </div>
                              <div className="clm-item" style={{ marginBottom: 0 }}>
                                <span className="clm-label">规格值</span>
                                <div className="clm-content">
                                  <div className="clm-spec-values">
                                    {group.imageMode ? (
                                      <button
                                        type="button"
                                        className="clm-add-value"
                                        onClick={() => addSpecValue(group.id)}
                                      >
                                        <Plus size={20} />
                                        <span>添加规格值</span>
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        className="clm-add-value is-text"
                                        onClick={() => addSpecValue(group.id)}
                                      >
                                        <span className="clm-add-value__plus">+</span>
                                        <span>添加规格值</span>
                                      </button>
                                    )}
                                    {group.values.map((value) => {
                                      if (group.imageMode) {
                                        return (
                                          <div className="clm-spec-value" key={value.id}>
                                            <div className="clm-input-wrap has-count">
                                              <input
                                                className="clm-input"
                                                placeholder="请输入规格值"
                                                maxLength={40}
                                                value={value.name}
                                                onChange={(event) =>
                                                  updateSpecValueName(group.id, value.id, event.target.value)
                                                }
                                              />
                                              <span className="clm-input-count">{value.name.length}/40</span>
                                            </div>
                                            <div className="clm-spec-media">
                                              <div className="clm-spec-thumb">
                                                {value.image ? (
                                                  <>
                                                    <img
                                                      src={value.image}
                                                      alt={value.name}
                                                      onClick={() => setPreviewSrc(value.image as string)}
                                                    />
                                                    <button
                                                      type="button"
                                                      className="clm-hover-del"
                                                      aria-label="删除规格图片"
                                                      onClick={() =>
                                                        setSpecValueImage(group.id, value.id, undefined, undefined)
                                                      }
                                                    >
                                                      <X size={12} />
                                                    </button>
                                                  </>
                                                ) : (
                                                  <ImageIcon size={20} />
                                                )}
                                              </div>
                                              <div className="clm-spec-side">
                                                <button
                                                  type="button"
                                                  className="clm-spec-upload"
                                                  aria-label="上传规格图片"
                                                  onClick={() => requestSpecUpload(group.id, value.id)}
                                                >
                                                  <Upload size={15} />
                                                </button>
                                                <span className="clm-spec-size">{value.size || '1440*1440'}</span>
                                              </div>
                                            </div>
                                            <button
                                              type="button"
                                              className="clm-spec-del"
                                              aria-label="删除规格值"
                                              onClick={() => removeSpecValue(group.id, value.id)}
                                            >
                                              <X size={12} />
                                            </button>
                                          </div>
                                        );
                                      }
                                      return (
                                        <div className="clm-spec-value is-text" key={value.id}>
                                          <div className="clm-input-wrap has-count">
                                            <input
                                              className="clm-input"
                                              placeholder="请输入规格值"
                                              maxLength={40}
                                              value={value.name}
                                              onChange={(event) =>
                                                updateSpecValueName(group.id, value.id, event.target.value)
                                              }
                                            />
                                            <span className="clm-input-count">{value.name.length}/40</span>
                                          </div>
                                          <button
                                            type="button"
                                            className="clm-spec-del"
                                            aria-label="删除规格值"
                                            onClick={() => removeSpecValue(group.id, value.id)}
                                          >
                                            <X size={12} />
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </section>

                        <section className="clm-section" id="skuPrice">
                          <h3>
                            <span className="clm-req">*</span> SKU价格
                          </h3>
                          {skuRows.length ? (
                            <div className="clm-sku-scroll">
                              <div className="clm-sku-inner" style={{ minWidth: skuMinWidth }}>
                                <div className="clm-sku-head" style={{ gridTemplateColumns: skuGrid }}>
                                  <div className="clm-sku-cell">图片</div>
                                  {activeSpecGroups.map((group) => (
                                    <div className="clm-sku-cell" key={group.id}>
                                      {group.name}
                                    </div>
                                  ))}
                                  {SKU_FIELDS.map((meta) => (
                                    <div className="clm-sku-cell" key={meta.field}>
                                      <button
                                        type="button"
                                        className="clm-sku-th-edit"
                                        onClick={() => openBatch(meta.field)}
                                      >
                                        {meta.label}
                                        <Pencil size={12} />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                                {skuRows.map((row) => (
                                  <div className="clm-sku-row" key={row.key} style={{ gridTemplateColumns: skuGrid }}>
                                    <div className="clm-sku-cell is-thumb">
                                      <img src={row.img} alt="" onClick={() => setPreviewSrc(row.img)} />
                                    </div>
                                    {row.cells.map((cell) => (
                                      <div className="clm-sku-cell" key={cell.group.id} title={cell.value.name}>
                                        {cell.value.name}
                                      </div>
                                    ))}
                                    <div className="clm-sku-cell">
                                      <input
                                        className="clm-sku-code"
                                        maxLength={100}
                                        aria-label="SKU编码"
                                        value={row.data.code}
                                        onChange={(event) => setSkuField(row.key, 'code', event.target.value)}
                                      />
                                    </div>
                                    {SKU_FIELDS.filter((meta) => meta.kind === 'number').map((meta) => (
                                      <div className="clm-sku-cell" key={meta.field}>
                                        <CpNumInput
                                          value={row.data[meta.field]}
                                          onChange={(next) => setSkuField(row.key, meta.field, next)}
                                          min={meta.min}
                                          max={meta.max}
                                          step={meta.step}
                                          precision={meta.precision}
                                          ariaLabel={`${meta.label}-${row.key}`}
                                        />
                                      </div>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="clm-sku-placeholder">请先填写完整的规格名称和规格值，系统将自动生成 SKU 列表</div>
                          )}
                        </section>

                        <div className="clm-row-sections">
                          <section className="clm-section" id="video">
                            <h3>视频</h3>
                            {videoName ? (
                              <div className="clm-video-card is-uploaded">
                                <Video size={24} />
                                <span title={videoName}>{videoName}</span>
                                <button
                                  type="button"
                                  className="clm-video-remove"
                                  aria-label="删除视频"
                                  onClick={() => {
                                    setVideoName(null);
                                    touch();
                                  }}
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ) : (
                              <button type="button" className="clm-video-card" onClick={() => videoFileRef.current?.click()}>
                                <Video size={24} />
                                <span>上传视频</span>
                              </button>
                            )}
                            <input
                              ref={videoFileRef}
                              type="file"
                              accept="video/*"
                              hidden
                              onChange={(event) => {
                                handleVideoChange(event.target.files);
                                event.currentTarget.value = '';
                              }}
                            />
                          </section>
                          <section className="clm-section" id="weight">
                            <h3>重量/体积</h3>
                            <div className="clm-item">
                              <span className="clm-label">产品重量</span>
                              <div className="clm-content">
                                <CpNumInput
                                  value={productWeight}
                                  onChange={(next) => {
                                    setProductWeight(next);
                                    touch();
                                  }}
                                  min={0.05}
                                  max={50000}
                                  step={0.01}
                                  precision={3}
                                  width={160}
                                  ariaLabel="产品重量"
                                />
                                <span className="clm-unit">kg</span>
                              </div>
                            </div>
                            <div className="clm-item" style={{ marginBottom: 0 }}>
                              <span className="clm-label">包装尺寸</span>
                              <div className="clm-content">
                                <div className="clm-volume">
                                  <div className="clm-volume-item">
                                    <CpNumInput
                                      value={dims.length}
                                      onChange={(next) => {
                                        setDims((prev) => ({ ...prev, length: next }));
                                        touch();
                                      }}
                                      min={0}
                                      max={50000}
                                      step={1}
                                      precision={2}
                                      width={120}
                                      ariaLabel="包装长"
                                    />
                                    <span>长 CM</span>
                                  </div>
                                  <div className="clm-volume-item">
                                    <CpNumInput
                                      value={dims.width}
                                      onChange={(next) => {
                                        setDims((prev) => ({ ...prev, width: next }));
                                        touch();
                                      }}
                                      min={0}
                                      max={50000}
                                      step={1}
                                      precision={2}
                                      width={120}
                                      ariaLabel="包装宽"
                                    />
                                    <span>宽 CM</span>
                                  </div>
                                  <div className="clm-volume-item">
                                    <CpNumInput
                                      value={dims.height}
                                      onChange={(next) => {
                                        setDims((prev) => ({ ...prev, height: next }));
                                        touch();
                                      }}
                                      min={0}
                                      max={50000}
                                      step={1}
                                      precision={2}
                                      width={120}
                                      ariaLabel="包装高"
                                    />
                                    <span>高 CM</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </section>
                        </div>

                        <div className="clm-row-sections">
                          <section className="clm-section" id="otherInfo">
                            <h3>其他信息</h3>
                            <div className="clm-row">
                              <div className="clm-item">
                                <span className="clm-label">货币类型</span>
                                <div className="clm-content">
                                  <CpSelect
                                    value={currency}
                                    options={CURRENCY_OPTIONS}
                                    width={215}
                                    placeholder="请选择货币类型"
                                    onChange={(next) => {
                                      setCurrency(next);
                                      touch();
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="clm-item">
                                <span className="clm-label">语种</span>
                                <div className="clm-content">
                                  <CpSelect
                                    value={language}
                                    options={LANG_OPTIONS}
                                    width={215}
                                    placeholder="请选择语种"
                                    onChange={(next) => {
                                      setLanguage(next);
                                      touch();
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                            <div className="clm-item clm-ship-item">
                              <span className="clm-label">运费信息</span>
                              <div className="clm-content clm-ship-content">
                                <div className="clm-ship-grid">
                                  <div className="clm-ship-row is-head">
                                    <span>配送区域</span>
                                    <span>运费金额（{SHIPPING_CURRENCY}）</span>
                                  </div>
                                  {SHIPPING_REGIONS.slice(0, 3).map((item) => (
                                    <div className="clm-ship-row" key={item.region}>
                                      <span>{item.region}</span>
                                      <span>${item.amount.toFixed(2)}</span>
                                    </div>
                                  ))}
                                </div>
                                {SHIPPING_REGIONS.length > 3 && (
                                  <button
                                    type="button"
                                    className="clm-ship-more"
                                    onClick={() => setShippingOpen(true)}
                                  >
                                    查看全部 {SHIPPING_REGIONS.length} 个区域
                                  </button>
                                )}
                              </div>
                            </div>
                          </section>
                          <section className="clm-section" id="systemInfo">
                            <h3>系统信息</h3>
                            <div className="clm-item" style={{ marginBottom: 0 }}>
                              <span className="clm-label">标签</span>
                              <div className="clm-content">
                                {tags.map((tag) => (
                                  <span className="clm-tag" key={tag}>
                                    {tag}
                                    <button
                                      type="button"
                                      className="clm-tag__x"
                                      aria-label={`删除标签${tag}`}
                                      onClick={() => removeTag(tag)}
                                    >
                                      <X size={12} />
                                    </button>
                                  </span>
                                ))}
                                {tagInputOpen ? (
                                  <span className="clm-input-wrap clm-keyword-input">
                                    <input
                                      className="clm-input"
                                      placeholder="请输入标签"
                                      autoFocus
                                      value={tagDraft}
                                      onChange={(event) => setTagDraft(event.target.value)}
                                      onKeyDown={(event) => {
                                        if (event.key === 'Enter') {
                                          event.preventDefault();
                                          confirmTag();
                                        } else if (event.key === 'Escape') {
                                          setTagInputOpen(false);
                                          setTagDraft('');
                                        }
                                      }}
                                      onBlur={confirmTag}
                                    />
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    className="clm-plus-btn"
                                    aria-label="新增标签"
                                    onClick={() => {
                                      setTagDraft('');
                                      setTagInputOpen(true);
                                    }}
                                  >
                                    <Plus size={16} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </section>
                        </div>

                      </div>
                    </div>
                  )}
                  {tab === 'detail' && (
                    <div className="clm-detail-panel">
                      <div className="clm-rt-toolbar">
                        {(
                          [
                            ['bold', <Bold size={15} key="b" />, '加粗'],
                            ['italic', <Italic size={15} key="i" />, '斜体'],
                            ['underline', <Underline size={15} key="u" />, '下划线'],
                          ] as [string, React.ReactNode, string][]
                        ).map(([key, icon, label]) => (
                          <button
                            key={key}
                            type="button"
                            className={`clm-rt-btn${toolActive[key] ? ' is-active' : ''}`}
                            aria-label={label}
                            aria-pressed={!!toolActive[key]}
                            onClick={() => setToolActive((prev) => ({ ...prev, [key]: !prev[key] }))}
                          >
                            {icon}
                          </button>
                        ))}
                        <span className="clm-rt-sep" />
                        <CpSelect className="clm-rt-select" value={rtSize} options={SIZE_OPTIONS} width={104} onChange={setRtSize} />
                        <span className="clm-rt-sep" />
                        <button type="button" className="clm-rt-btn" aria-label="字体颜色">
                          <span className="clm-rt-a">A</span>
                        </button>
                        <span className="clm-rt-sep" />
                        <button
                          type="button"
                          className={`clm-rt-btn${toolActive.ol ? ' is-active' : ''}`}
                          aria-label="有序列表"
                          onClick={() => setToolActive((prev) => ({ ...prev, ol: !prev.ol }))}
                        >
                          <ListOrdered size={16} />
                        </button>
                        <button
                          type="button"
                          className={`clm-rt-btn${toolActive.ul ? ' is-active' : ''}`}
                          aria-label="无序列表"
                          onClick={() => setToolActive((prev) => ({ ...prev, ul: !prev.ul }))}
                        >
                          <List size={16} />
                        </button>
                        <button
                          type="button"
                          className={`clm-rt-btn${toolActive.align ? ' is-active' : ''}`}
                          aria-label="对齐方式"
                          onClick={() => setToolActive((prev) => ({ ...prev, align: !prev.align }))}
                        >
                          <AlignLeft size={16} />
                        </button>
                        <button
                          type="button"
                          className={`clm-rt-btn${toolActive.image ? ' is-active' : ''}`}
                          aria-label="插入图片"
                          onClick={() => setToolActive((prev) => ({ ...prev, image: !prev.image }))}
                        >
                          <ImageIcon size={16} />
                        </button>
                        <button
                          type="button"
                          className="clm-rt-btn"
                          aria-label="清除格式"
                          onClick={() => setToolActive({ image: true })}
                        >
                          <RemoveFormatting size={16} />
                        </button>
                        <div className="clm-rt-right">
                          <CpSelect
                            value={detailTpl}
                            options={templates}
                            width={200}
                            placeholder="选择已有详情模板快速替换"
                            onChange={applyTemplate}
                          />
                          <button type="button" className="clm-rt-tpl-btn" onClick={openCreateTpl}>
                            创建详情模板
                          </button>
                          <button type="button" className="clm-rt-tpl-btn" onClick={() => setManageTplOpen(true)}>
                            管理详情模板
                          </button>
                        </div>
                      </div>
                      <div className="clm-editor-scroll" ref={editorScrollRef}>
                        <div className="clm-editor-body">
                          <img src={detail1} alt="详情图1" />
                          <img src={detail2} alt="详情图2" />
                          <img src={detail1} alt="详情图3" />
                        </div>
                      </div>
                      <div className="clm-editor-fabs">
                        <button type="button" className="clm-editor-fab" aria-label="上移" onClick={() => scrollEditor(-1)}>
                          <ArrowUp size={15} />
                        </button>
                        <button type="button" className="clm-editor-fab" aria-label="下移" onClick={() => scrollEditor(1)}>
                          <ArrowDown size={15} />
                        </button>
                      </div>
                    </div>
                  )}
                  {tab === 'log' && (
                    <div className="clm-log-panel">
                      <div className="clm-log-empty">暂无日志记录</div>
                    </div>
                  )}
                </div>
              </div>
              <div className="clm-footer">
                <button type="button" className="clm-footer__btn is-default" onClick={handleClose}>
                  关闭
                </button>
                <button type="button" className="clm-footer__btn is-primary" onClick={handleSave}>
                  保存
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <input
        ref={specFileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          handleSpecUploadChange(event.target.files);
          event.currentTarget.value = '';
        }}
      />

      {leaveConfirm && (
        <CpModal
          title="提示"
          width={420}
          onClose={() => setLeaveConfirm(null)}
          footer={
            <>
              <button type="button" className="clm-modal__btn" onClick={() => setLeaveConfirm(null)}>
                取消
              </button>
              <button type="button" className="clm-modal__btn is-primary" onClick={confirmLeave}>
                确定
              </button>
            </>
          }
        >
          <p className="clm-modal__text">您当前未保存编辑过的产品，是否继续离开？</p>
        </CpModal>
      )}

      {deleteTarget != null && (
        <CpModal
          title="提示"
          width={420}
          onClose={() => setDeleteTarget(null)}
          footer={
            <>
              <button type="button" className="clm-modal__btn" onClick={() => setDeleteTarget(null)}>
                取消
              </button>
              <button type="button" className="clm-modal__btn is-primary" onClick={confirmDelete}>
                确定
              </button>
            </>
          }
        >
          <p className="clm-modal__text">确认删除该产品吗？</p>
        </CpModal>
      )}

      {batchField && batchMeta && (
        <CpModal
          title={batchMeta.modalTitle}
          width={460}
          onClose={() => setBatchField(null)}
          footer={
            <>
              <button type="button" className="clm-modal__btn" onClick={() => setBatchField(null)}>
                取消
              </button>
              <button type="button" className="clm-modal__btn is-primary" onClick={applyBatch}>
                确定
              </button>
            </>
          }
        >
          <p className="clm-modal__hint">将应用至当前全部 {skuRows.length} 条 SKU</p>
          <div className="clm-radio-row">
            {(batchMeta.kind === 'code'
              ? ([
                  ['auto', '自动生成'],
                  ['prefix', '加前缀'],
                  ['suffix', '加后缀'],
                ] as [string, string][])
              : ([
                  ['set', '替换'],
                  ['add', '增加'],
                  ['sub', '减少'],
                ] as [string, string][])
            ).map(([op, label]) => (
              <label className="clm-radio" key={op}>
                <input
                  type="radio"
                  name="clm-batch-op"
                  checked={batchOp === op}
                  onChange={() => setBatchOp(op)}
                />
                {label}
              </label>
            ))}
          </div>
          {batchOp !== 'auto' && (
            <div className="clm-form-line">
              <span>
                {batchMeta.kind === 'code'
                  ? batchOp === 'prefix'
                    ? '前缀'
                    : '后缀'
                  : batchOp === 'set'
                    ? '修改值'
                    : batchOp === 'add'
                      ? '增加数量'
                      : '减少数量'}
              </span>
              <input
                className="clm-input"
                value={batchValue}
                autoFocus
                inputMode={batchMeta.kind === 'number' ? 'decimal' : 'text'}
                placeholder={
                  batchMeta.kind === 'code'
                    ? batchOp === 'prefix'
                      ? '请输入前缀'
                      : '请输入后缀'
                    : '请输入数值'
                }
                onChange={(event) => setBatchValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    applyBatch();
                  }
                }}
              />
            </div>
          )}
        </CpModal>
      )}

      {textBatchOpen && (
        <CpModal
          title="批量编辑规格文本"
          width={520}
          onClose={() => setTextBatchOpen(false)}
          footer={
            <>
              <button type="button" className="clm-modal__btn" onClick={() => setTextBatchOpen(false)}>
                取消
              </button>
              <button type="button" className="clm-modal__btn is-primary" onClick={applyTextBatch}>
                确定
              </button>
            </>
          }
        >
          <p className="clm-modal__hint">每行填写一个规格，格式为「规格名称：规格值1, 规格值2」，多个规格值用逗号分隔。</p>
          <textarea
            className="clm-textarea"
            value={textBatchDraft}
            onChange={(event) => setTextBatchDraft(event.target.value)}
          />
        </CpModal>
      )}

      {imageBatchOpen && (
        <CpModal
          title="批量编辑规格图片"
          width={520}
          onClose={() => setImageBatchOpen(false)}
          footer={
            <button type="button" className="clm-modal__btn is-primary" onClick={() => setImageBatchOpen(false)}>
              完成
            </button>
          }
        >
          {imageModeGroups.length ? (
            <>
              <p className="clm-modal__hint">为开启图片模式的规格值上传或替换图片，图片将同步到 SKU 列表。</p>
              {imageModeGroups.map(({ group, values }) =>
                values.map((value) => (
                  <div className="clm-bimg-row" key={`${group.id}-${value.id}`}>
                    <div className="clm-bimg-thumb">
                      {value.image ? <img src={value.image} alt={value.name} /> : <ImageIcon size={16} />}
                    </div>
                    <div className="clm-bimg-name">
                      {value.name}
                      <em>{group.name}</em>
                    </div>
                    <label className="clm-upload-mini">
                      <Upload size={12} />
                      上传图片
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) setSpecValueImage(group.id, value.id, URL.createObjectURL(file));
                          event.currentTarget.value = '';
                        }}
                      />
                    </label>
                  </div>
                )),
              )}
            </>
          ) : (
            <p className="clm-modal__hint">当前没有开启图片模式的规格，请先在规格名称右侧开启「图片模式」。</p>
          )}
        </CpModal>
      )}

      {createTplOpen && (
        <CpModal
          title="创建详情模板"
          width={420}
          onClose={() => setCreateTplOpen(false)}
          footer={
            <>
              <button type="button" className="clm-modal__btn" onClick={() => setCreateTplOpen(false)}>
                取消
              </button>
              <button type="button" className="clm-modal__btn is-primary" onClick={confirmCreateTpl}>
                创建
              </button>
            </>
          }
        >
          <div className="clm-form-line">
            <span>模板名称</span>
            <input
              className="clm-input"
              value={tplName}
              autoFocus
              placeholder="请输入模板名称"
              onChange={(event) => setTplName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  confirmCreateTpl();
                }
              }}
            />
          </div>
        </CpModal>
      )}

      {manageTplOpen && (
        <CpModal
          title="管理详情模板"
          width={460}
          onClose={() => setManageTplOpen(false)}
          footer={
            <button type="button" className="clm-modal__btn is-primary" onClick={() => setManageTplOpen(false)}>
              关闭
            </button>
          }
        >
          {templates.map((name) => (
            <div className="clm-tpl-row" key={name}>
              <span>{name}</span>
              <button
                type="button"
                className="clm-tpl-del"
                aria-label={`删除详情模板${name}`}
                disabled={templates.length <= 1}
                onClick={() => removeTemplate(name)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </CpModal>
      )}

      {shippingOpen && (
        <CpModal
          title="运费信息"
          width={460}
          onClose={() => setShippingOpen(false)}
          footer={
            <button type="button" className="clm-modal__btn is-primary" onClick={() => setShippingOpen(false)}>
              关闭
            </button>
          }
        >
          <div className="clm-ship-grid is-modal">
            <div className="clm-ship-row is-head">
              <span>配送区域</span>
              <span>运费金额（{SHIPPING_CURRENCY}）</span>
            </div>
            {SHIPPING_REGIONS.map((item) => (
              <div className="clm-ship-row" key={item.region}>
                <span>{item.region}</span>
                <span>${item.amount.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </CpModal>
      )}

      {batchImageOpen && (
        <div className="clm-embed-layer">
          <BatchImageWhiteBg embedded onClose={() => setBatchImageOpen(false)} />
        </div>
      )}

      {collageOpen && (
        <div className="clm-embed-layer">
          <CollageDialog
            open={collageOpen}
            onClose={() => setCollageOpen(false)}
            mainCount={mainImages.length}
            mainLimit={100}
          />
        </div>
      )}

      {previewSrc &&
        createPortal(
          <div className="clm-lightbox" onClick={() => setPreviewSrc(null)}>
            <img src={previewSrc} alt="预览" />
          </div>,
          document.body,
        )}

      {toast &&
        createPortal(
          <div className={`clm-toast is-${toast.type}`} role="status">
            <ToastIcon size={16} />
            {toast.message}
          </div>,
          document.body,
        )}

    </>
  );
}


