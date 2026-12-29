/**
 * @name 编辑产品弹窗
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BarChart3,
  Check,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Coins,
  FileText,
  Filter,
  FolderCheck,
  GripVertical,
  Headphones,
  HelpCircle,
  Image as ImageIcon,
  ImagePlus,
  Info,
  LayoutGrid,
  Link2,
  List,
  Package,
  Pencil,
  PenLine,
  Plus,
  RefreshCw,
  Send,
  ShoppingBag,
  Table2,
  Tag,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import './style.css';
import './compliance.css';
import ClaimProductDialog from './ClaimProductDialog';
import AiVideoDialog, { type AiVideoParams } from './components/AiVideoDialog';
import ComplianceEntry from './components/ComplianceEntry';
import ComplianceDialog from './components/ComplianceDialog';
import CreditTip from './components/CreditTip';
import SkuBatchEditDialog, { type SkuBatchField, type SkuRow } from './components/SkuBatchEditDialog';
import SkuImageUpdateDialog from './components/SkuImageUpdateDialog';
import BatchImageWhiteBg from '../batch-image-white-bg-copy';
import { TaskManagerDialog } from '../task-manager-dialog';
import SystemSpecValueDialog, { type SystemSpecOption } from './components/SystemSpecValueDialog';
import SpecValueEditDialog from './components/SpecValueEditDialog';
import BatchAddSpecValueDialog, { INITIAL_SPEC_TEMPLATES, type SpecTemplate } from './components/BatchAddSpecValueDialog';
import SkuPidEditDialog from './components/SkuPidEditDialog';
import BatchEditSpecTextDialog, { type BatchTextPayload } from './components/BatchEditSpecTextDialog';
import type { StockSplitMap } from './components/SkuStockSplitDialog';
import RelateTemplateDialog from './components/RelateTemplateDialog';
import CategorySelectDialog from './components/CategorySelectDialog';
import CategorySwitchConfirmDialog from './components/CategorySwitchConfirmDialog';
import { getCategoryTemplate, rematchAttributes, rematchSpecValues } from './lib/category-rematch';
import SizeTemplateCreateDialog from '../../common/SizeTemplateCreateDialog';
import TemplateImageEditor, { type TemplateImageEditorGroup } from '../common/TemplateImageEditor';
import { AnnotationViewer, setProtoDevState, useProtoDevState, type AnnotationSourceDocument } from '@axhub/annotation';
import { ITEM_DEFS, type ComplianceItemCode, type ComplianceScenario, type ItemPreview } from './lib/compliance';
import { useCompliance } from './lib/useCompliance';
import annotationSourceDocument from './annotation-source.json';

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
import main6 from './assets/main-6.jpg';
import main7 from './assets/main-7.jpg';
import main8 from './assets/main-8.jpg';
import promo1 from './assets/promo-1.jpg';

import skuBlack from './assets/sku-black.png';
import skuWhite from './assets/sku-white.png';
import skuPink from './assets/sku-pink.png';
import skuBlue from './assets/sku-blue.png';
import skuGrey from './assets/sku-grey.png';
import spec6 from './assets/spec-6.png';
import spec7 from './assets/spec-7.png';
import spec8 from './assets/spec-8.png';
import spec9 from './assets/spec-9.png';
import opt1 from './assets/opt-1.jpg';
import opt2 from './assets/opt-2.jpg';
import opt3 from './assets/opt-3.jpg';
import opt4 from './assets/opt-4.jpg';
import detail1 from './assets/detail-1.jpg';
import detail2 from './assets/detail-2.jpg';

type NavProduct = {
  id: number;
  title: string;
  thumb: string;
  edited: boolean;
};

const NAV_PRODUCTS: NavProduct[] = [
  {
    id: 1,
    title: 'Hot Selling S26 5G Smartphone 16GB+1TB Unlocked Android HD Camera GPS Dual SIM Cheap Mobile Phone S25 Ultra',
    thumb: nav1,
    edited: false,
  },
  {
    id: 2,
    title: 'Running Shoes Men Star Emblem Low Top Lace Suede Look Skate Sneakers Grey Purple Daily Commute Casual Streetwear',
    thumb: nav2,
    edited: false,
  },
  {
    id: 3,
    title: 'see see10niuzi Running Shoes Star Emblem Low Top Lace Suede Look Skate Sneakers Grey Purple Daily Wear For Men sese10xixi',
    thumb: nav3,
    edited: false,
  },
  {
    id: 4,
    title: 'Running Shoes Men Grey Purple Star Applique Low Top Lace Suede Look Skate Sneakers Daily Commute Casual Streetwear',
    thumb: nav4,
    edited: false,
  },
  {
    id: 5,
    title: 'Running Shoe Classic Star Motif Low Top Lace Suede Look Skate Sneakers Grey Purple Daily Commute Casual Streetwear For Men',
    thumb: nav5,
    edited: false,
  },
  {
    id: 6,
    title: 'see10niuzi Purple Skate Sneakers Emblem Star Low Look Grey Men Running Daily Shoes see For Suede Lace Top Wear s',
    thumb: nav6,
    edited: false,
  },
  {
    id: 7,
    title: 'Running Shoe Grey Purple Star Low Top Lace Suede Look Skate Sneakers Daily Commute Casual Streetwear For Men',
    thumb: nav7,
    edited: false,
  },
  {
    id: 8,
    title: 'Running Shoe Classic Star Motif Low Top Lace Suede Look Skate Sneakers Grey Purple Daily Commute Casual Streetwear For Men',
    thumb: nav8,
    edited: false,
  },
  {
    id: 9,
    title: 'see10niuzi Purple Skate Sneakers Emblem Star Low Look Grey Men Running Daily Shoes see For Suede Lace Top Wear s',
    thumb: nav9,
    edited: false,
  },
  {
    id: 10,
    title: 'Running Shoe Grey Purple Star Low Top Lace Suede Look Skate Sneakers Daily Commute Casual Streetwear For Men',
    thumb: nav10,
    edited: false,
  },
];

type MenuItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
  target?: string;
  disabled?: boolean;
};

const MENU: MenuItem[] = [
  { id: 'status', label: '状态/类目', icon: <LayoutGrid size={14} />, target: 'status' },
  { id: 'info', label: '产品信息', icon: <FileText size={14} />, target: 'info' },
  { id: 'keywords', label: '关键词', icon: <Tag size={14} />, target: 'keywords' },
  { id: 'short', label: '短描', icon: <PenLine size={14} />, target: 'short' },
  { id: 'attrs', label: '产品属性', icon: <Table2 size={14} />, target: 'attrs' },
  { id: 'video', label: '视频', icon: <Video size={14} />, target: 'video' },
  { id: 'main', label: '主图', icon: <ImageIcon size={14} />, target: 'main' },
  { id: 'promo', label: '站外推广图', icon: <ImagePlus size={14} />, target: 'promo' },
  { id: 'spec', label: '产品规格', icon: <List size={14} />, target: 'spec' },
  { id: 'sales', label: '销售方案', icon: <BarChart3 size={14} />, target: 'sales' },
  { id: 'custom', label: '定制商品', icon: <ShoppingBag size={14} />, target: 'custom' },
  { id: 'price', label: '价格 USD', icon: <Coins size={14} />, target: 'price' },
  { id: 'service', label: '服务', icon: <Headphones size={14} />, target: 'service' },
  { id: 'weight', label: '重量/包装', icon: <Package size={14} />, target: 'weight' },
  { id: 'source', label: '货源/系统信息', icon: <Link2 size={14} />, target: 'source' },
];

const MAIN_IMAGES = [
  { src: main1, size: '750*708' },
  { src: main2, size: '1600*1600' },
  { src: main3, size: '1500*1500' },
  { src: main4, size: '1500*1500' },
  { src: main5, size: '1000*1000' },
  { src: main6, size: '689*630' },
  { src: main7, size: '698*682' },
  { src: main8, size: '704*633' },
];

const MAIN_IMAGE_MENU = ['AI图像编辑', '高级图像翻译', '替换站外推广图', '快速裁剪'];
const PROMO_IMAGE_MENU = ['AI图像编辑', '高级图像翻译', '快速裁剪'];

const SHORT_TEXTS = [
  'Incorporates cutting-edge hardware featuring an advanced processor designed specifically for high-performance tasks while maintaining optimal power efficiency.',
  'Embrace superior durability engineered into every component offering resistance against drops, scratches, water damage ensuring longevity under diverse usage conditions.',
  'Elevate your visual experience with vibrant OLED display technology delivering true-to-life colors vivid imagery essential whether watching movies or browsing web pages',
  'Excellent performance, brand-new factory-checked device, great cost-performance ratio.',
  'Should you have any questions or issues, our team is ready to help promptly to ensure your satisfaction.',
];

type AttrOption = { en: string; cn?: string };

type AttrDef = {
  label: string;
  required?: boolean;
  value: string;
  kind?: 'select' | 'input' | 'tag';
  options: AttrOption[];
};

const ATTRIBUTES: AttrDef[] = [
  {
    label: 'Chinese Brand 国产品牌',
    value: 'No Brand',
    options: [
      { en: 'No Brand', cn: '无品牌' },
      { en: 'Huawei', cn: '华为' },
      { en: 'Xiaomi', cn: '小米' },
      { en: 'OPPO' },
      { en: 'vivo' },
      { en: 'HONOR', cn: '荣耀' },
      { en: 'Transsion', cn: '传音' },
    ],
  },
  {
    label: 'Operation System 操作系统',
    required: true,
    value: 'Android',
    options: [
      { en: 'Android' },
      { en: 'iOS' },
      { en: 'HarmonyOS', cn: '鸿蒙' },
      { en: 'Other', cn: '其他' },
    ],
  },
  {
    label: 'CPU CPU',
    value: 'Octa-core',
    options: [
      { en: 'Quad-core', cn: '四核' },
      { en: 'Octa-core', cn: '八核' },
      { en: 'Deca-core', cn: '十核' },
    ],
  },
  { label: 'RAM RAM', value: '3GB', options: [{ en: '2GB' }, { en: '3GB' }, { en: '4GB' }, { en: '6GB' }, { en: '8GB' }, { en: '12GB' }] },
  { label: 'ROM ROM', value: '64GB', options: [{ en: '16GB' }, { en: '32GB' }, { en: '64GB' }, { en: '128GB' }, { en: '256GB' }, { en: '512GB' }] },
  { label: 'Display Size 屏幕尺寸', value: '1.8', options: [{ en: '1.8' }, { en: '4.7' }, { en: '5.5' }, { en: '6.1' }, { en: '6.7' }] },
  {
    label: 'Display Resolution 屏幕分辨率',
    value: '800x480',
    options: [{ en: '800x480' }, { en: '1280x720' }, { en: '1920x1080' }, { en: '2340x1080' }],
  },
  {
    label: 'Camera Pixels 摄像头像素',
    value: 'No Camera',
    options: [
      { en: 'No Camera', cn: '没有摄像头' },
      { en: '5MP', cn: '500万' },
      { en: '13MP', cn: '1300万' },
      { en: '48MP', cn: '4800万' },
      { en: '64MP', cn: '6400万' },
    ],
  },
  {
    label: 'Feature 功能',
    value: 'USB OTG',
    kind: 'tag',
    options: [
      { en: 'USB OTG' },
      { en: 'Bluetooth', cn: '蓝牙' },
      { en: 'Wi-Fi', cn: '无线网络' },
      { en: 'NFC', cn: '近场通信' },
      { en: 'Fingerprint', cn: '指纹识别' },
      { en: 'Face Unlock', cn: '人脸识别' },
    ],
  },
  { label: 'Battery(mAh) 电池容量(毫安)', required: true, value: '11111', kind: 'input', options: [] },
  {
    label: 'Recording Definition 视频拍摄画质',
    value: '1080I',
    options: [{ en: '480P' }, { en: '720P' }, { en: '1080I' }, { en: '1080P' }, { en: '4K' }],
  },
  { label: 'Network 网络', value: 'GSM1800', kind: 'tag', options: [{ en: 'GSM900' }, { en: 'GSM1800' }, { en: 'WCDMA' }, { en: 'LTE' }, { en: '5G' }] },
  {
    label: 'Language 语言',
    value: 'Hindi',
    kind: 'tag',
    options: [
      { en: 'English', cn: '英语' },
      { en: 'Hindi', cn: '印度语' },
      { en: 'Arabic', cn: '阿拉伯语' },
      { en: 'Spanish', cn: '西班牙语' },
      { en: 'French', cn: '法语' },
    ],
  },
  {
    label: 'TV Standard 电视模式',
    value: 'Analog TV',
    options: [
      { en: 'Analog TV', cn: '模拟电视' },
      { en: 'Digital TV', cn: '数字电视' },
      { en: 'Not Supported', cn: '不支持' },
    ],
  },
  {
    label: 'Memory Card up to 最大插卡容量',
    value: '16G',
    options: [{ en: '16G' }, { en: '32G' }, { en: '64G' }, { en: '128G' }, { en: 'Not Supported', cn: '不支持' }],
  },
  {
    label: 'Sim Card 支持的SIM卡',
    value: 'SIM Card',
    kind: 'tag',
    options: [
      { en: 'SIM Card', cn: 'SIM卡' },
      { en: 'Micro SIM', cn: '小卡' },
      { en: 'Nano SIM', cn: '微型卡' },
      { en: 'eSIM', cn: '电子卡' },
    ],
  },
  {
    label: 'Design 外观样式',
    value: 'Bar Phone',
    options: [
      { en: 'Bar Phone', cn: '直板手机' },
      { en: 'Flip Phone', cn: '翻盖手机' },
      { en: 'Slider Phone', cn: '滑盖手机' },
    ],
  },
];

const COLOR_VALUES = [
  { name: 'Black', img: skuBlack },
  { name: 'White', img: skuWhite },
  { name: 'Pink', img: skuPink },
  { name: 'Blue', img: skuBlue },
  { name: 'Grey', img: skuGrey },
  { name: 'Orange', img: spec6 },
  { name: 'Gold', img: spec7 },
  { name: 'Purple', img: spec8 },
  { name: 'Green', img: spec9 },
  { name: 'Beige', img: promo1 },
];

const SYSTEM_COLOR_OPTIONS: SystemSpecOption[] = [
  { cn: '黑色', name: 'Black', hex: '#000000' },
  { cn: '白色', name: 'White', hex: '#ffffff' },
  { cn: '红色', name: 'Red', hex: '#f5222d' },
  { cn: '粉色', name: 'Pink', hex: '#f78fb3' },
  { cn: '橙色', name: 'Orange', hex: '#fa8c16' },
  { cn: '黄色', name: 'Yellow', hex: '#fadb14' },
  { cn: '绿色', name: 'Green', hex: '#52c41a' },
  { cn: '蓝色', name: 'Blue', hex: '#1677ff' },
  { cn: '紫色', name: 'Purple', hex: '#722ed1' },
  { cn: '灰色', name: 'Grey', hex: '#8c8c8c' },
  { cn: '金色', name: 'Gold', hex: '#d4af37' },
  { cn: '银色', name: 'Silver', hex: '#c0c4cc' },
  { cn: '米色', name: 'Beige', hex: '#f5e6c8' },
  { cn: '棕色', name: 'Brown', hex: '#8b5a2b' },
  { cn: '藏青色', name: 'Navy', hex: '#1f2d5a' },
  { cn: '卡其色', name: 'Khaki', hex: '#c3b091' },
  { cn: '透明', name: 'Transparent', hex: '', swatch: 'transparent' },
  { cn: '多色', name: 'Multicolor', hex: '', swatch: 'multicolor' },
];

const OPTION_VALUES = [
  { name: 'AU 16+1TB', img: opt1 },
  { name: 'EU 16+1TB', img: opt2 },
  { name: 'UK 16+1TB', img: opt3 },
  { name: 'US 16+1TB', img: opt4 },
];

const SKU_CODES = [
  '1ehzyh7qw2',
  'l363teucx4',
  'j8ylfebm5e',
  'qffv7fy6b5',
  'vpb96kdmcd',
  'o344mat4za',
  'f0l532bbch',
  '0bryurm7ac',
  'nj9ki4npyx',
  'k0o2xzvxtt',
  '1pq7slfg0r',
  'dl9n3ghz9l',
  'mel2rwt7qj',
  'gk2thloz13',
  'qwn1lq16am',
  'ap8at8a08w',
  'gjmnvptiql',
  '0bryurm7ac',
  'l363teucx4',
  '1ehzyh7qw2',
];

const SKU_ROWS = COLOR_VALUES.flatMap((color, colorIndex) =>
  OPTION_VALUES.map((option, optionIndex) => ({
    color: color.name,
    img: color.img,
    option: option.name,
    sku: SKU_CODES[colorIndex * 4 + optionIndex] ?? '1ehzyh7qw2',
    row: colorIndex * 4 + optionIndex,
  })),
);

const INITIAL_SKU_ROWS: SkuRow[] = SKU_ROWS.map((item) => ({
  row: item.row,
  color: item.color,
  img: item.img,
  option: item.option,
  skuCode: item.sku,
  saleStatus: 1,
  inventory: '999',
  packageWeight: '0.050',
  retailPrice: '103.27',
  purchasePrice: '',
  nsPid: '',
  sPid: '',
}));

const INITIAL_SKU_SPLITS: StockSplitMap = Object.fromEntries(
  INITIAL_SKU_ROWS.map((row) => [row.row, { 'loc-cn': row.inventory }]),
);

type SpecKey = 'color' | 'option';

type StockStatus = 'stock' | 'incoming' | 'none';

type StockLocation = {
  id: string;
  country: string;
  leadTime: string;
};

type PriceTier = {
  id: string;
  qty: string;
  discount: string;
};

type CustomConfig = {
  leadTime: string;
  minQty: string;
  maxQty: string;
  price: string;
  saleStatus: number;
  skuCode: string;
};

const DEFAULT_CUSTOM_CONFIG: CustomConfig = {
  leadTime: '15',
  minQty: '10',
  maxQty: '1000',
  price: '',
  saleStatus: 1,
  skuCode: '',
};

const COUNTRY_OPTIONS = ['中国', '美国', '英国', '德国', '加拿大', '澳大利亚'];

const CUSTOM_TYPE_OPTIONS = ['定制logo', '定制包装', '定制外形', '定制颜色', '定制尺寸', '定制款式'];

const STOCK_STATUS_HINT: Record<StockStatus, string> = {
  stock: '有备货：按实物库存销售，承诺 1–4 个工作日发货',
  incoming: '备货中：库存仍在途中，按 5–10 个工作日承诺发货',
  none: '待备货：接单后采购，不提交实物库存',
};

const LEAD_TIME_HINT: Record<StockStatus, string> = {
  stock: '有备货 1–4 个工作日；海外仓不超过 3 个工作日',
  incoming: '备货中 5–10 个工作日',
  none: '非定制 1–10 个工作日；定制类目 1–45 个工作日；指定类目最多 90 个工作日',
};

const stockLeadTimeMax = (country: string) => (country === '中国' ? 4 : 3);

type SpecTag = {
  id: string;
  name: string;
  values: string[];
};

const EMPTY_SPEC_TAGS: Record<SpecKey, SpecTag[]> = { color: [], option: [] };

type SpecImages = Record<SpecKey, Record<string, string | null>>;

const INITIAL_SPEC_IMAGES: SpecImages = {
  color: Object.fromEntries(COLOR_VALUES.map((item) => [item.name, item.img])),
  option: Object.fromEntries(OPTION_VALUES.map((item) => [item.name, item.img])),
};

function Req() {
  return <span className="ep-req">*</span>;
}

function Section({
  title,
  count,
  required,
  extra,
  children,
  className = '',
  innerRef,
}: {
  title: string;
  count?: React.ReactNode;
  required?: boolean;
  extra?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  innerRef?: React.Ref<HTMLElement>;
}) {
  return (
    <section className={`ep-section ${className}`.trim()} ref={innerRef}>
      <div className="ep-section__head">
        <h3 className="ep-section__title">
          {required && <Req />}
          {title}
        </h3>
        {count !== undefined && <span className="ep-section__count">{count}</span>}
        {extra}
      </div>
      {children}
    </section>
  );
}

function PriceSubmitButton({ onToast }: { onToast: (message: string) => void }) {
  const [tip, setTip] = useState<{ right: number; bottom: number } | null>(null);
  const helpRef = useRef<HTMLSpanElement>(null);

  const showTip = () => {
    const rect = helpRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTip({ right: window.innerWidth - rect.right + 2, bottom: window.innerHeight - rect.top + 8 });
  };

  return (
    <span className="ep-price-submit">
      <button
        type="button"
        className="ep-btn ep-btn--primary"
        data-annotation-id="price-submit"
        onClick={() => onToast('已提交并更新价格')}
      >
        提交并更新价格
        <span
          className="ep-price-submit__help"
          role="img"
          aria-label="提交价格更新说明"
          ref={helpRef}
          onMouseEnter={showTip}
          onMouseLeave={() => setTip(null)}
          onClick={(event) => event.stopPropagation()}
        >
          <HelpCircle size={12} />
          {tip && (
            <span className="ep-price-tip" role="tooltip" style={tip}>
              仅提交并更新价格信息，无需审核；如果有调整价格以外的其他信息，仍需重新发布审核
            </span>
          )}
        </span>
      </button>
    </span>
  );
}

function SkuFilterButton({
  label,
  values,
  selected,
  onChange,
}: {
  label: string;
  values: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const closeOnOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (popRef.current?.contains(target) || btnRef.current?.contains(target)) return;
      setPos(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPos(null);
    };
    const closeOnScroll = () => setPos(null);
    document.addEventListener('mousedown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    window.addEventListener('scroll', closeOnScroll, true);
    return () => {
      document.removeEventListener('mousedown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('scroll', closeOnScroll, true);
    };
  }, [pos]);

  const toggle = (value: string) => {
    onChange(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  };

  return (
    <>
      <button
        type="button"
        ref={btnRef}
        className={selected.length ? 'ep-sku-filter-btn is-active' : 'ep-sku-filter-btn'}
        aria-label={`筛选${label}`}
        aria-expanded={Boolean(pos)}
        onClick={() => {
          const rect = btnRef.current?.getBoundingClientRect();
          if (!rect) return;
          setPos(
            pos
              ? null
              : { top: rect.bottom + 6, left: Math.max(8, Math.min(rect.left, window.innerWidth - 216)) },
          );
        }}
      >
        <Filter size={12} />
        {selected.length > 0 && <span className="ep-sku-filter-btn__count">{selected.length}</span>}
      </button>
      {pos &&
        createPortal(
          <div
            className="ep-sku-filter-pop"
            ref={popRef}
            style={{ top: pos.top, left: pos.left }}
            role="dialog"
            aria-label={`筛选${label}`}
          >
            <div className="ep-sku-filter-pop__head">
              <span>筛选{label}</span>
              <button
                type="button"
                className="ep-sku-filter-pop__reset"
                disabled={selected.length === 0}
                onClick={() => onChange([])}
              >
                重置
              </button>
            </div>
            <div className="ep-sku-filter-pop__list">
              {values.map((value) => (
                <label className="ep-sku-filter-pop__item" key={value}>
                  <input
                    type="checkbox"
                    checked={selected.includes(value)}
                    onChange={() => toggle(value)}
                  />
                  <span>{value}</span>
                </label>
              ))}
            </div>
            <div className="ep-sku-filter-pop__foot">
              <button type="button" className="ep-sku-filter-pop__link" onClick={() => onChange(values)}>
                全选
              </button>
              <button
                type="button"
                className="ep-sku-filter-pop__done"
                onClick={() => setPos(null)}
              >
                完成
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function SkuHeadTip({ text, label }: { text: string; label: string }) {
  const [pos, setPos] = useState<{ right: number; bottom: number } | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  const show = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({ right: window.innerWidth - rect.right + 2, bottom: window.innerHeight - rect.top + 8 });
  };
  return (
    <span
      className="ep-sku-head__help"
      role="img"
      aria-label={label}
      ref={ref}
      onMouseEnter={show}
      onMouseLeave={() => setPos(null)}
    >
      <HelpCircle size={12} />
      {pos && (
        <span className="ep-price-tip" role="tooltip" style={pos}>
          {text}
        </span>
      )}
    </span>
  );
}

function SelectBox({
  value,
  placeholder,
  disabled,
  className = '',
}: {
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <span className={`ep-select ${disabled ? 'is-disabled' : ''} ${className}`.trim()}>
      <span className={value ? 'ep-select__value' : 'ep-select__ph'}>{value || placeholder}</span>
      <ChevronDown size={12} className="ep-select__caret" />
    </span>
  );
}

function AttrSelect({
  options,
  values,
  multi,
  onChange,
}: {
  options: AttrOption[];
  values: string[];
  multi?: boolean;
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [rect, setRect] = useState<{ left: number; top: number; width: number; above: boolean } | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const optionEns = useMemo(() => options.map((option) => option.en), [options]);
  const allEntries = useMemo<AttrOption[]>(
    () => [...options, ...values.filter((value) => !optionEns.includes(value)).map((value) => ({ en: value }))],
    [options, optionEns, values],
  );
  const keyword = query.trim();
  const keywordLower = keyword.toLowerCase();
  const hasChinese = /[一-龥]/.test(keyword);
  const filtered = allEntries.filter(
    (entry) =>
      !keywordLower ||
      entry.en.toLowerCase().includes(keywordLower) ||
      (entry.cn || '').toLowerCase().includes(keywordLower),
  );
  const canCreate =
    keyword.length > 0 && !hasChinese && !allEntries.some((entry) => entry.en.toLowerCase() === keywordLower);
  const hasCustom = values.some((value) => !optionEns.includes(value));
  const allSelected =
    !hasCustom && optionEns.length > 0 && optionEns.every((option) => values.includes(option));

  const syncRect = () => {
    const el = triggerRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const width = Math.max(box.width, 220);
    const above = box.bottom + 280 > window.innerHeight && box.top > 280;
    setRect({
      left: Math.min(box.left, window.innerWidth - width - 12),
      top: above ? box.top - 6 : box.bottom + 6,
      width,
      above,
    });
  };

  useEffect(() => {
    if (!open) return;
    syncRect();
    const onScroll = () => syncRect();
    const scrollers: HTMLElement[] = [];
    let node = triggerRef.current?.parentElement ?? null;
    while (node) {
      const overflowY = getComputedStyle(node).overflowY;
      if (overflowY === 'auto' || overflowY === 'scroll') scrollers.push(node);
      node = node.parentElement;
    }
    scrollers.push(document.documentElement);
    scrollers.forEach((el) => el.addEventListener('scroll', onScroll, { passive: true }));
    window.addEventListener('resize', onScroll);
    const onDocDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDocDown, true);
    const focusTimer = window.setTimeout(() => searchRef.current?.focus(), 0);
    return () => {
      scrollers.forEach((el) => el.removeEventListener('scroll', onScroll));
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('mousedown', onDocDown, true);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const pick = (value: string) => {
    if (multi) {
      if (hasCustom) {
        onChange([value]);
      } else {
        onChange(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
      }
      setQuery('');
      searchRef.current?.focus();
      return;
    }
    onChange([value]);
    setOpen(false);
  };

  const toggleAll = () => {
    onChange(allSelected ? [] : [...optionEns]);
    setQuery('');
    searchRef.current?.focus();
  };

  const create = () => {
    if (!keyword || hasChinese) return;
    if (multi) {
      const customs = values.filter((value) => !optionEns.includes(value));
      if (!customs.includes(keyword)) onChange([...customs, keyword]);
      setQuery('');
      searchRef.current?.focus();
      return;
    }
    onChange([keyword]);
    setOpen(false);
  };

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (canCreate) create();
      else if (filtered.length > 0) pick(filtered[0].en);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    }
  };

  return (
    <>
      <span
        ref={triggerRef}
        className={`ep-select ep-attr-select${multi ? ' ep-select--tag' : ''}${open ? ' is-open' : ''}`}
        role="button"
        tabIndex={0}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {values.length === 0 && <span className="ep-select__ph">请选择</span>}
        {!multi && values[0] && (
          <>
            <span className="ep-select__value">{values[0]}</span>
            {!optionEns.includes(values[0]) && <span className="ep-attr-badge">自定义</span>}
          </>
        )}
        {multi &&
          values.map((value) => (
            <span
              key={value}
              className={optionEns.includes(value) ? 'ep-tag' : 'ep-tag ep-tag--custom'}
              title={optionEns.includes(value) ? undefined : '自定义'}
            >
              {value}
              <X
                size={10}
                onClick={(event) => {
                  event.stopPropagation();
                  onChange(values.filter((item) => item !== value));
                }}
              />
            </span>
          ))}
        <ChevronDown size={12} className="ep-select__caret" />
      </span>

      {open &&
        rect &&
        createPortal(
          <div
            className="ep-attr-panel"
            ref={panelRef}
            role="listbox"
            aria-label="选择属性值"
            style={{
              left: rect.left,
              top: rect.top,
              width: rect.width,
              transform: rect.above ? 'translateY(-100%)' : undefined,
            }}
          >
            <input
              ref={searchRef}
              className="ep-attr-panel__search"
              placeholder="输入或选择"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onSearchKeyDown}
            />
            <div className="ep-attr-panel__list">
              {multi && !keyword && (
                <span
                  className={allSelected ? 'ep-attr-opt ep-attr-opt--all is-active' : 'ep-attr-opt ep-attr-opt--all'}
                  role="option"
                  aria-selected={allSelected}
                  onClick={toggleAll}
                >
                  <span className="ep-attr-opt__text">全选</span>
                  {allSelected && <Check size={12} className="ep-attr-opt__tick" />}
                </span>
              )}
              {filtered.map((entry) => {
                const active = values.includes(entry.en);
                const custom = !optionEns.includes(entry.en);
                return (
                  <span
                    key={entry.en}
                    className={active ? 'ep-attr-opt is-active' : 'ep-attr-opt'}
                    role="option"
                    aria-selected={active}
                    onClick={() => pick(entry.en)}
                  >
                    <span className="ep-attr-opt__text">
                      <span className="ep-attr-opt__en">{entry.en}</span>
                      {entry.cn && <span className="ep-attr-opt__cn">{entry.cn}</span>}
                    </span>
                    {custom && <span className="ep-attr-badge">自定义</span>}
                    {active && <Check size={12} className="ep-attr-opt__tick" />}
                  </span>
                );
              })}
              {keyword && hasChinese && filtered.length === 0 && (
                <span className="ep-attr-opt ep-attr-opt--error">不能包含中文</span>
              )}
              {canCreate && (
                <span className="ep-attr-opt ep-attr-opt--create" onClick={create}>
                  创建「{keyword}」
                  <span className="ep-attr-badge">自定义</span>
                </span>
              )}
              {filtered.length === 0 && !canCreate && !(keyword && hasChinese) && (
                <span className="ep-attr-empty">暂无匹配项</span>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function Stepper({
  value = '',
  unit,
  onChange,
  step = 1,
  precision,
  disabled,
  placeholder,
  min = 0,
}: {
  value?: string;
  unit?: string;
  onChange?: (next: string) => void;
  step?: number;
  precision?: number;
  disabled?: boolean;
  placeholder?: string;
  min?: number;
}) {
  const bump = (direction: number) => {
    if (!onChange || disabled) return;
    const current = Number(value);
    const base = Number.isFinite(current) ? current : 0;
    const next = Math.max(min, base + direction * step);
    onChange(precision === undefined ? String(next) : next.toFixed(precision));
  };

  return (
    <span className={disabled ? 'ep-stepper is-disabled' : 'ep-stepper'}>
      <button
        type="button"
        className="ep-stepper__btn"
        aria-label="减少"
        disabled={disabled}
        onClick={() => bump(-1)}
      >
        −
      </button>
      {onChange ? (
        <input
          className="ep-stepper__input"
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input className="ep-stepper__input" defaultValue={value} disabled={disabled} />
      )}
      <button
        type="button"
        className="ep-stepper__btn"
        aria-label="增加"
        disabled={disabled}
        onClick={() => bump(1)}
      >
        +
      </button>
      {unit && <span className="ep-stepper__unit">{unit}</span>}
    </span>
  );
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={checked ? 'ep-toggle is-on' : 'ep-toggle'}
      onClick={onChange}
    >
      <span className="ep-toggle__dot" />
    </button>
  );
}

function HelpTip({
  text,
  align = 'left',
  sections,
}: {
  text: string;
  align?: 'left' | 'right';
  sections?: string[];
}) {
  return (
    <span
      className={align === 'right' ? 'ep-help ep-help--right' : 'ep-help'}
      role="img"
      aria-label={text}
      tabIndex={0}
    >
      <HelpCircle size={13} />
      <span className="ep-help__tip" role="tooltip">
        {sections
          ? sections.map((section) => (
              <span className="ep-help__line" key={section}>
                {section}
              </span>
            ))
          : text}
      </span>
    </span>
  );
}

function DeleteSkuConfirmDialog({
  specLabel,
  count,
  onCancel,
  onConfirm,
}: {
  specLabel: string;
  count: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div
      className="ep-confirm-mask"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="ep-confirm" role="dialog" aria-modal="true" aria-labelledby="delete-sku-title">
        <h4 className="ep-confirm__title" id="delete-sku-title">
          删除已勾选的规格值？
        </h4>
        <p className="ep-confirm__text">
          将删除「{specLabel}」下勾选的 {count} 个规格值，价格表中对应的 SKU 会一并删除，删除后不可恢复。
        </p>
        <div className="ep-confirm__actions">
          <button type="button" className="ep-btn ep-btn--default" onClick={onCancel}>
            取消
          </button>
          <button type="button" className="ep-btn ep-btn--primary" onClick={onConfirm}>
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteSpecConfirmDialog({
  specLabel,
  valueCount,
  last,
  onCancel,
  onConfirm,
}: {
  specLabel: string;
  valueCount: number;
  last: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div
      className="ep-confirm-mask"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="ep-confirm" role="dialog" aria-modal="true" aria-labelledby="delete-spec-title">
        <h4 className="ep-confirm__title" id="delete-spec-title">
          删除规格「{specLabel}」？
        </h4>
        <p className="ep-confirm__text">
          {last
            ? `将删除最后一个规格「${specLabel}」及其 ${valueCount} 个规格值，价格表将只保留 1 个默认 SKU 行，删除后不可恢复。`
            : `将删除「${specLabel}」规格及其 ${valueCount} 个规格值，价格表会移除该规格列并按剩余规格合并保留 SKU，删除后不可恢复。`}
        </p>
        <div className="ep-confirm__actions">
          <button type="button" className="ep-btn ep-btn--default" onClick={onCancel}>
            取消
          </button>
          <button type="button" className="ep-btn ep-btn--primary" onClick={onConfirm}>
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

function Radio({
  label,
  checked,
  name,
  onChange,
}: {
  label: string;
  checked?: boolean;
  name: string;
  onChange?: () => void;
}) {
  return (
    <label className={checked ? 'ep-radio is-checked' : 'ep-radio'}>
      <input
        type="radio"
        name={name}
        checked={onChange ? Boolean(checked) : undefined}
        defaultChecked={onChange ? undefined : checked}
        onChange={onChange ? () => onChange() : undefined}
      />
      <span className="ep-radio__dot" />
      <span className="ep-radio__label">{label}</span>
    </label>
  );
}

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked?: boolean;
  onChange?: () => void;
}) {
  return (
    <label className="ep-check">
      <input
        type="checkbox"
        checked={onChange ? Boolean(checked) : undefined}
        defaultChecked={onChange ? undefined : checked}
        onChange={onChange ? () => onChange() : undefined}
      />
      <span className="ep-check__box" />
      <span className="ep-check__label">{label}</span>
    </label>
  );
}

function MiniSelect({
  value,
  options,
  onChange,
  placeholder,
  className = '',
}: {
  value?: string;
  options: string[];
  onChange: (next: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <span className={`ep-select ep-mini-select ${className}`.trim()} ref={rootRef}>
      <button type="button" className="ep-mini-select__trigger" aria-haspopup="listbox" onClick={() => setOpen((next) => !next)}>
        <span className={value ? 'ep-select__value' : 'ep-select__ph'}>{value || placeholder}</span>
        <ChevronDown size={12} className="ep-select__caret" />
      </button>
      {open && (
        <span className="ep-mini-select__menu" role="listbox">
          {options.map((option) => (
            <button
              type="button"
              role="option"
              aria-selected={option === value}
              key={option}
              className={option === value ? 'ep-mini-select__item is-active' : 'ep-mini-select__item'}
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
            >
              {option}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

export function EditProductDialogV2({
  onClose,
  initialProductId,
  initialComplianceOpen = false,
  initialComplianceChecking = false,
  showAnnotations = true,
}: {
  onClose?: () => void;
  initialProductId?: number;
  initialComplianceOpen?: boolean;
  initialComplianceChecking?: boolean;
  showAnnotations?: boolean;
} = {}) {
  const [visible, setVisible] = useState(true);
  const handleClose = () => {
    if (onClose) onClose();
    else setVisible(false);
  };
  const [products, setProducts] = useState(NAV_PRODUCTS);
  const [selectedId, setSelectedId] = useState(() =>
    initialProductId !== undefined && NAV_PRODUCTS.some((item) => item.id === initialProductId)
      ? initialProductId
      : 1,
  );
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<'basic' | 'detail' | 'log'>('basic');
  const [activeMenu, setActiveMenu] = useState('status');
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [shortTexts, setShortTexts] = useState(SHORT_TEXTS);
  const [toast, setToast] = useState<{
    message: string;
    target?: string;
    type: 'error' | 'success' | 'info';
  } | null>(null);
  const [skuRows, setSkuRows] = useState<SkuRow[]>(INITIAL_SKU_ROWS);
  const [batchField, setBatchField] = useState<SkuBatchField | null>(null);
  const [pidOpen, setPidOpen] = useState(false);
  const [stockStatus, setStockStatus] = useState<StockStatus>('incoming');
  const [stockLocations, setStockLocations] = useState<StockLocation[]>([
    { id: 'loc-cn', country: '中国', leadTime: '4' },
  ]);
  const [productLeadTime, setProductLeadTime] = useState('7');
  const [stockCut, setStockCut] = useState(1);
  const [maxSaleQty, setMaxSaleQty] = useState('1000');
  const [customWeight, setCustomWeight] = useState(false);
  const [weightBaseQty, setWeightBaseQty] = useState('');
  const [weightStepQty, setWeightStepQty] = useState('');
  const [weightStepWeight, setWeightStepWeight] = useState('');
  const [priceTiers, setPriceTiers] = useState<PriceTier[]>([{ id: 'tier-1', qty: '1', discount: '' }]);
  const [customEnabled, setCustomEnabled] = useState(false);
  const [customTypes, setCustomTypes] = useState<string[]>([]);
  const [customConfig, setCustomConfig] = useState<CustomConfig>(DEFAULT_CUSTOM_CONFIG);
  const [skuSplits, setSkuSplits] = useState<StockSplitMap>(INITIAL_SKU_SPLITS);
  const [skuLocPrices, setSkuLocPrices] = useState<Record<number, Record<string, string>>>({});
  const [skuLocCodes, setSkuLocCodes] = useState<Record<number, Record<string, string>>>({});
  const [skuColorFilter, setSkuColorFilter] = useState<string[]>([]);
  const [skuOptionFilter, setSkuOptionFilter] = useState<string[]>([]);
  const [skuLocFilter, setSkuLocFilter] = useState<string[]>([]);
  const [productTags, setProductTags] = useState<Record<number, Record<SpecKey, SpecTag[]>>>({});
  const [specPicked, setSpecPicked] = useState<Record<SpecKey, string[]>>({ color: [], option: [] });
  const [specImages, setSpecImages] = useState<SpecImages>(INITIAL_SPEC_IMAGES);
  const [imageDialogKey, setImageDialogKey] = useState<SpecKey | null>(null);
  const [systemValueDialogKey, setSystemValueDialogKey] = useState<SpecKey | null>(null);
  const [specValueNames, setSpecValueNames] = useState<Record<SpecKey, string[]>>(() => ({
    color: COLOR_VALUES.map((item) => item.name),
    option: OPTION_VALUES.map((item) => item.name),
  }));
  const [specEnabled, setSpecEnabled] = useState<Record<SpecKey, boolean>>({ color: true, option: true });
  const [batchAddKey, setBatchAddKey] = useState<SpecKey | null>(null);
  const [batchTextOpen, setBatchTextOpen] = useState(false);
  const [batchImageOpen, setBatchImageOpen] = useState(false);
  const [batchTaskNoticeOpen, setBatchTaskNoticeOpen] = useState(false);
  const [taskManagerOpen, setTaskManagerOpen] = useState(false);
  const [mainImages, setMainImages] = useState(MAIN_IMAGES);
  const [promoImages, setPromoImages] = useState([{ src: promo1, size: '750*708' }]);
  const [hoveredMainImg, setHoveredMainImg] = useState(-1);
  const [hoveredPromoImg, setHoveredPromoImg] = useState(-1);
  const [imageEditor, setImageEditor] = useState<{ groups: TemplateImageEditorGroup[]; activeId: string } | null>(null);
  const [dragImg, setDragImg] = useState<{ list: 'main' | 'promo'; index: number } | null>(null);
  const mainImagesInputRef = useRef<HTMLInputElement | null>(null);
  const promoImagesInputRef = useRef<HTMLInputElement | null>(null);
  const [deleteSkuKey, setDeleteSkuKey] = useState<SpecKey | null>(null);
  const [deleteSpecKey, setDeleteSpecKey] = useState<SpecKey | null>(null);
  const [specTemplates, setSpecTemplates] = useState<SpecTemplate[]>(INITIAL_SPEC_TEMPLATES);
  const [specValueEditor, setSpecValueEditor] = useState<{
    key: SpecKey;
    index: number;
    text: string;
    error: string | null;
  } | null>(null);
  const [relateOpen, setRelateOpen] = useState(false);
  const [relatedTpl, setRelatedTpl] = useState<{ id: string; name: string } | null>(null);
  const [addMenuKey, setAddMenuKey] = useState<SpecKey | null>(null);
  const [attrValues, setAttrValues] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(
      ATTRIBUTES.filter((attr) => attr.kind !== 'input').map((attr) => [attr.label, [attr.value]]),
    ),
  );
  const [attrInputValues, setAttrInputValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(ATTRIBUTES.filter((attr) => attr.kind === 'input').map((attr) => [attr.label, attr.value])),
  );
  const [attrDefs, setAttrDefs] = useState<AttrDef[]>(ATTRIBUTES);
  const [tagEditor, setTagEditor] = useState<{ key: SpecKey; name: string } | null>(null);
  const specTags = productTags[selectedId] ?? EMPTY_SPEC_TAGS;
  const [complianceOpen, setComplianceOpen] = useState(initialComplianceOpen);
  const [complianceChecking, setComplianceChecking] = useState(initialComplianceChecking);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiJob, setAiJob] = useState<(AiVideoParams & { status: 'generating' | 'failed' }) | null>(null);
  const aiJobTimer = useRef<number>();
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [titleGenerating, setTitleGenerating] = useState(false);
  const titleTimer = useRef<number>();
  const [keywordGenerating, setKeywordGenerating] = useState(false);
  const [shortGenerating, setShortGenerating] = useState(false);
  const [shortPanelOpen, setShortPanelOpen] = useState(false);
  const [shortDraft, setShortDraft] = useState('');
  const [shortPanelPos, setShortPanelPos] = useState({ top: 0, left: 0, up: false });
  const shortCaretRef = useRef<HTMLButtonElement>(null);
  const shortTimer = useRef<number>();
  const keywordTimer = useRef<number>();
  const [aiKeywords, setAiKeywords] = useState('');
  const [aiDraft, setAiDraft] = useState('');
  const [aiPanelPos, setAiPanelPos] = useState({ top: 0, left: 0 });
  const aiCaretRef = useRef<HTMLButtonElement>(null);
  const toastTimer = useRef<number>();
  const flashTimer = useRef<number>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const [sizeTplValue, setSizeTplValue] = useState('');
  const [sizeTplCreateOpen, setSizeTplCreateOpen] = useState(false);
  const sizeTplShopName = 'klyto';
  const [categoryName, setCategoryName] = useState('手机和手机附件 < 手机');
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categorySwitchPath, setCategorySwitchPath] = useState<string[] | null>(null);
  const sizeTplCategoryName = categoryName;

  const showToast = (
    message: string,
    target?: string,
    type: 'error' | 'success' | 'info' = target ? 'error' : 'info',
  ) => {
    window.clearTimeout(toastTimer.current);
    setToast({ message, target, type });
    toastTimer.current = window.setTimeout(() => setToast(null), target ? 8000 : 3000);
  };

  const applyCategorySwitch = (options: { importAttrs: boolean; importSpecs: boolean }) => {
    if (!categorySwitchPath) return;
    const topOf = (name: string) => name.split(/\s*[<>]\s*/)[0];
    const oldTop = topOf(categoryName);
    const newTop = categorySwitchPath[0];
    const oldTemplate = oldTop === '手机和手机附件' ? ATTRIBUTES : getCategoryTemplate(oldTop) ?? [];
    const newTemplate = newTop === '手机和手机附件' ? ATTRIBUTES : getCategoryTemplate(newTop) ?? [];

    const nextAttrs = rematchAttributes({
      editedDefs: attrDefs,
      editedValues: attrValues,
      editedInputs: attrInputValues,
      oldTemplate,
      newTemplate,
      importFromSource: options.importAttrs,
    });
    setAttrDefs(nextAttrs.defs);
    setAttrValues(nextAttrs.values);
    setAttrInputValues(nextAttrs.inputs);

    const nextSpec = rematchSpecValues({
      currentColor: specValueNames.color,
      currentOption: specValueNames.option,
      importFromSource: options.importSpecs,
      systemColors: SYSTEM_COLOR_OPTIONS.map((item) => item.name),
    });

    const nextImages: SpecImages = { color: {}, option: {} };
    (['color', 'option'] as SpecKey[]).forEach((key) => {
      nextSpec[key].forEach((name) => {
        nextImages[key][name] = specImages[key][name] ?? null;
      });
    });

    const pairKey = (color: string, option: string) => `${color.toLowerCase()}|${option.toLowerCase()}`;
    const oldRows = new Map(skuRows.map((row) => [pairKey(row.color, row.option), row]));
    const nextRows: SkuRow[] = [];
    const rowByPair = new Map<string, number>();
    nextSpec.color.forEach((color) => {
      nextSpec.option.forEach((option) => {
        const key = pairKey(color, option);
        const prev = oldRows.get(key);
        const row = nextRows.length;
        rowByPair.set(key, row);
        nextRows.push(
          prev
            ? { ...prev, row, color, option, img: nextImages.color[color] ?? prev.img }
            : {
                row,
                color,
                option,
                img: nextImages.color[color] ?? '',
                skuCode: '',
                saleStatus: 1,
                inventory: '999',
                packageWeight: '0.050',
                retailPrice: '103.27',
                purchasePrice: '',
                nsPid: '',
                sPid: '',
              },
        );
      });
    });

    const remapRows = <T,>(list: Record<number, T>): Record<number, T> =>
      Object.fromEntries(
        Array.from(rowByPair.entries()).flatMap(([key, row]) => {
          const prev = oldRows.get(key);
          const value = prev ? list[prev.row] : undefined;
          return value === undefined ? [] : [[row, value] as [number, T]];
        }),
      );

    setSpecValueNames(nextSpec);
    setSpecImages(nextImages);
    setSkuRows(nextRows);
    setSkuSplits(() =>
      Object.fromEntries(
        Array.from(rowByPair.entries()).map(([key, row]) => {
          const prev = oldRows.get(key);
          return [row, prev ? skuSplits[prev.row] ?? {} : { 'loc-cn': '999' }];
        }),
      ),
    );
    setSkuLocPrices(remapRows(skuLocPrices));
    setSkuLocCodes(remapRows(skuLocCodes));
    setSpecPicked((list) => ({
      color: list.color.filter((name) => nextSpec.color.includes(name)),
      option: list.option.filter((name) => nextSpec.option.includes(name)),
    }));
    setProductTags((list) =>
      Object.fromEntries(
        Object.entries(list).map(([id, tagMap]) => [
          id,
          {
            color: tagMap.color
              .map((tag) => ({ ...tag, values: tag.values.filter((name) => nextSpec.color.includes(name)) }))
              .filter((tag) => tag.values.length > 0),
            option: tagMap.option
              .map((tag) => ({ ...tag, values: tag.values.filter((name) => nextSpec.option.includes(name)) }))
              .filter((tag) => tag.values.length > 0),
          },
        ]),
      ),
    );

    setCategoryName(categorySwitchPath.join(' > '));
    setCategorySwitchPath(null);
    setCategoryOpen(false);
  };

  const locateError = (targetId: string) => {
    setToast(null);
    setActiveMenu(targetId);
    const reveal = () => {
      const container = scrollRef.current;
      const el = sectionRefs.current[targetId];
      if (!container || !el) return;
      const top =
        container.scrollTop +
        el.getBoundingClientRect().top -
        container.getBoundingClientRect().top -
        2;
      container.scrollTo({ top, behavior: 'auto' });
      window.clearTimeout(flashTimer.current);
      el.classList.remove('is-flash');
      void el.offsetWidth;
      el.classList.add('is-flash');
      flashTimer.current = window.setTimeout(() => el.classList.remove('is-flash'), 1700);
    };
    reveal();
  };

  const openBatchImage = () => {
    try {
      const raw = localStorage.getItem('erp-batch-image-background-task');
      if (raw) {
        const task = JSON.parse(raw) as { expiresAt?: number };
        if (typeof task.expiresAt === 'number' && task.expiresAt > Date.now()) {
          setBatchTaskNoticeOpen(true);
          return;
        }
        localStorage.removeItem('erp-batch-image-background-task');
      }
    } catch {
      localStorage.removeItem('erp-batch-image-background-task');
    }
    setBatchImageOpen(true);
  };

  const readImageFile = (file: File): Promise<{ src: string; size: string }> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const src = String(reader.result || '');
        const img = new Image();
        img.onload = () => resolve({ src, size: `${img.naturalWidth}*${img.naturalHeight}` });
        img.onerror = () => resolve({ src, size: '' });
        img.src = src;
      };
      reader.onerror = () => resolve({ src: '', size: '' });
      reader.readAsDataURL(file);
    });

  const addImages = async (list: 'main' | 'promo', files: FileList | null) => {
    if (!files || !files.length) return;
    const picked = Array.from(files).filter((file) => file.type.startsWith('image/'));
    if (!picked.length) return;
    const loaded = (await Promise.all(picked.map(readImageFile))).filter((item) => item.src);
    if (list === 'main') {
      if (mainImages.length >= 8) {
        showToast('主图最多只能上传8张图片');
        return;
      }
      const room = 8 - mainImages.length;
      if (loaded.length > room) showToast('主图最多只能上传8张图片');
      setMainImages([...mainImages, ...loaded.slice(0, room)]);
      return;
    }
    setPromoImages([loaded[0]]);
  };

  const removeImage = (list: 'main' | 'promo', index: number) => {
    if (list === 'main') {
      setMainImages((prev) => prev.filter((_, i) => i !== index));
      return;
    }
    setPromoImages([]);
  };

  const dropImage = (list: 'main' | 'promo', target: number) => {
    if (!dragImg || dragImg.list !== list || dragImg.index === target) return;
    const reorder = (prev: Array<{ src: string; size: string }>) => {
      const next = [...prev];
      const [moved] = next.splice(dragImg.index, 1);
      next.splice(target, 0, moved);
      return next;
    };
    if (list === 'main') setMainImages(reorder);
    else setPromoImages(reorder);
    setDragImg(null);
  };

  const openImageEditor = (kind: 'main' | 'promo', index: number) => {
    const skuItems: { id: string; name: string; src: string }[] = [];
    const seenSku = new Set<string>();
    skuRows.forEach((row) => {
      if (!row.img || seenSku.has(row.img)) return;
      seenSku.add(row.img);
      skuItems.push({ id: `sku-${skuItems.length}`, name: `SKU-${row.color}`, src: row.img });
    });
    const groups: TemplateImageEditorGroup[] = [
      {
        key: 'main',
        label: '主图',
        items: mainImages.map((image, i) => ({ id: `main-${i}`, name: `主图 ${i + 1}`, src: image.src })),
      },
      { key: 'sku', label: 'SKU图', items: skuItems },
      {
        key: 'promo',
        label: '站外推广图',
        items: promoImages.map((image, i) => ({ id: `promo-${i}`, name: `推广图 ${i + 1}`, src: image.src })),
      },
      {
        key: 'detail',
        label: '详情图',
        items: [
          { id: 'detail-0', name: '详情图 1', src: detail1 },
          { id: 'detail-1', name: '详情图 2', src: detail2 },
        ],
      },
    ];
    setHoveredMainImg(-1);
    setHoveredPromoImg(-1);
    setImageEditor({ groups, activeId: `${kind}-${index}` });
  };

  const replaceEditorImage = (imageId: string, payload: { dataUrl: string; width: number; height: number }) => {
    const size = `${payload.width}*${payload.height}`;
    if (imageId.startsWith('main-')) {
      const index = Number(imageId.slice('main-'.length));
      setMainImages((list) => list.map((item, i) => (i === index ? { src: payload.dataUrl, size } : item)));
    } else if (imageId.startsWith('promo-')) {
      const index = Number(imageId.slice('promo-'.length));
      setPromoImages((list) => list.map((item, i) => (i === index ? { src: payload.dataUrl, size } : item)));
    }
  };

  const handleImageAction = (label: string) => {
    showToast(`「${label}」暂未包含在本原型`);
  };

  const updateSku = (row: number, patch: Partial<SkuRow>) => {
    setSkuRows((list) => list.map((item) => (item.row === row ? { ...item, ...patch } : item)));
  };

  const setSkuLocQty = (row: number, locationId: string, raw: string) => {
    setSkuSplits((current) => ({
      ...current,
      [row]: { ...(current[row] ?? {}), [locationId]: raw },
    }));
  };

  const setSkuLocPrice = (row: number, locationId: string, raw: string) => {
    setSkuLocPrices((current) => ({
      ...current,
      [row]: { ...(current[row] ?? {}), [locationId]: raw },
    }));
  };

  const setSkuLocCode = (row: number, locationId: string, raw: string) => {
    setSkuLocCodes((current) => ({
      ...current,
      [row]: { ...(current[row] ?? {}), [locationId]: raw },
    }));
  };

  const leadTimeRange: [number, number] =
    stockStatus === 'stock' ? [1, 4] : stockStatus === 'incoming' ? [5, 10] : [1, 90];
  const leadTimeNumber = Number(productLeadTime);
  const leadTimeInvalid =
    !Number.isFinite(leadTimeNumber) || leadTimeNumber < leadTimeRange[0] || leadTimeNumber > leadTimeRange[1];
  const maxSaleQtyNumber = Number(maxSaleQty);
  const maxSaleQtyInvalid =
    stockStatus === 'none' &&
    (!Number.isFinite(maxSaleQtyNumber) || maxSaleQtyNumber < 1 || maxSaleQtyNumber > 10000);
  const locationInvalid = (location: StockLocation) => {
    const current = Number(location.leadTime);
    return !Number.isFinite(current) || current < 1 || current > stockLeadTimeMax(location.country);
  };

  const changeStockStatus = (next: StockStatus) => {
    setStockStatus(next);
    if (next === 'stock') {
      setProductLeadTime((current) => {
        const value = Number(current);
        return value >= 1 && value <= 4 ? current : '4';
      });
    }
    if (next === 'incoming') {
      setProductLeadTime((current) => {
        const value = Number(current);
        return value >= 5 && value <= 10 ? current : '7';
      });
    }
    if (next !== 'none' && stockLocations.length === 0) {
      setStockLocations([{ id: `loc-${Date.now()}`, country: '中国', leadTime: '4' }]);
    }
  };

  const addStockLocation = () => {
    if (stockLocations.length >= 217) {
      showToast('最多只能添加 217 个备货所在地');
      return;
    }
    const used = new Set(stockLocations.map((location) => location.country));
    const country = COUNTRY_OPTIONS.find((item) => !used.has(item)) ?? COUNTRY_OPTIONS[0];
    setStockLocations((current) => [
      ...current,
      { id: `loc-${Date.now()}`, country, leadTime: String(stockLeadTimeMax(country)) },
    ]);
  };

  const updateStockLocation = (id: string, patch: Partial<StockLocation>) => {
    setStockLocations((current) =>
      current.map((location) => (location.id === id ? { ...location, ...patch } : location)),
    );
  };

  const removeStockLocation = (id: string) => {
    setStockLocations((current) => current.filter((location) => location.id !== id));
    setSkuSplits((current) =>
      Object.fromEntries(
        Object.entries(current).map(([row, map]) => {
          const next = { ...map };
          delete next[id];
          return [row, next];
        }),
      ),
    );
    setSkuLocPrices((current) =>
      Object.fromEntries(
        Object.entries(current).map(([row, map]) => {
          const next = { ...map };
          delete next[id];
          return [row, next];
        }),
      ),
    );
    setSkuLocCodes((current) =>
      Object.fromEntries(
        Object.entries(current).map(([row, map]) => {
          const next = { ...map };
          delete next[id];
          return [row, next];
        }),
      ),
    );
  };

  const addPriceTier = () => {
    if (priceTiers.length >= 4) {
      showToast('价格区间最多 4 档');
      return;
    }
    setPriceTiers((current) => [...current, { id: `tier-${Date.now()}`, qty: '', discount: '0' }]);
  };

  const updatePriceTier = (id: string, patch: Partial<PriceTier>) => {
    setPriceTiers((current) => current.map((tier) => (tier.id === id ? { ...tier, ...patch } : tier)));
  };

  const removePriceTier = (id: string) => {
    setPriceTiers((current) => (current.length > 1 ? current.filter((tier) => tier.id !== id) : current));
  };

  const toggleCustomType = (name: string) => {
    setCustomTypes((current) =>
      current.includes(name) ? current.filter((item) => item !== name) : [...current, name],
    );
  };

  const updateCustomConfig = (patch: Partial<CustomConfig>) => {
    setCustomConfig((current) => ({ ...current, ...patch }));
  };

  const validateAndPublish = (successMessage: string) => {
    if (stockStatus !== 'none') {
      if (leadTimeInvalid) {
        showToast(`备货期需在 ${leadTimeRange[0]}–${leadTimeRange[1]} 个工作日之间`, 'sales');
        return;
      }
      const invalid = stockLocations.find((location) => locationInvalid(location));
      if (invalid) {
        showToast(`${invalid.country}仓的备货期需在 1–${stockLeadTimeMax(invalid.country)} 个工作日之间`, 'sales');
        return;
      }
    } else if (
      !Number.isFinite(maxSaleQtyNumber) ||
      maxSaleQtyNumber < 1 ||
      maxSaleQtyNumber > 10000
    ) {
      showToast('一次最大购买数量需在 1–10000 之间', 'sales');
      return;
    }
    const invalidTier = priceTiers
      .slice(1)
      .find((tier, index) => Number(tier.qty) <= Number(priceTiers[index].qty));
    if (invalidTier) {
      showToast('价格区间的购买数量需要递增', 'sales');
      return;
    }
    if (customEnabled && customTypes.length === 0) {
      showToast('请选择定制选项', 'custom');
      return;
    }
    if (skuRows.some((row) => !String(row.purchasePrice).trim())) {
      showToast('有 SKU 未填写采集价/采购价，请补充后再发布', 'price');
      return;
    }
    showToast(successMessage, undefined, 'success');
  };

  const skuSpecs = useMemo(
    () =>
      (
        [
          {
            key: 'color' as const,
            name: 'Color（颜色）',
            values: specValueNames.color,
            tags: specTags.color,
          },
          {
            key: 'option' as const,
            name: 'Options',
            values: specValueNames.option,
            tags: specTags.option,
          },
        ] as const
      ).filter((spec) => specEnabled[spec.key]),
    [specEnabled, specTags, specValueNames],
  );

  const updateProductTags = (
    updater: (current: Record<SpecKey, SpecTag[]>) => Record<SpecKey, SpecTag[]>,
  ) => {
    setProductTags((list) => ({ ...list, [selectedId]: updater(list[selectedId] ?? EMPTY_SPEC_TAGS) }));
  };

  const toggleSpecPick = (key: SpecKey, name: string) => {
    setSpecPicked((list) => ({
      ...list,
      [key]: list[key].includes(name) ? list[key].filter((item) => item !== name) : [...list[key], name],
    }));
  };

  const toggleSpecPickAll = (key: SpecKey) => {
    setSpecPicked((list) => ({
      ...list,
      [key]: list[key].length === specValueNames[key].length ? [] : [...specValueNames[key]],
    }));
  };

  const openTagEditor = (key: SpecKey) => {
    if (tagEditor?.key === key) {
      setTagEditor(null);
      return;
    }
    if (specPicked[key].length === 0) {
      showToast('请先选择规格值');
      return;
    }
    setTagEditor({ key, name: '' });
  };

  const saveTag = () => {
    if (!tagEditor) return;
    const name = tagEditor.name.trim();
    if (!name) {
      showToast('请输入标签名称');
      return;
    }
    if (specTags[tagEditor.key].some((tag) => tag.name === name)) {
      showToast('标签名称已存在');
      return;
    }
    const values = specPicked[tagEditor.key];
    updateProductTags((current) => ({
      ...current,
      [tagEditor.key]: [
        ...current[tagEditor.key],
        { id: `${tagEditor.key}-${Date.now()}`, name, values },
      ],
    }));
    setSpecPicked((list) => ({ ...list, [tagEditor.key]: [] }));
    setTagEditor(null);
    showToast(`已添加标签「${name}」`);
  };

  const removeTag = (key: SpecKey, id: string) => {
    updateProductTags((current) => ({
      ...current,
      [key]: current[key].filter((tag) => tag.id !== id),
    }));
  };

  const specValueList = (key: SpecKey) => specValueNames[key].map((name) => ({ name }));

  const isSystemSpecValue = (key: SpecKey, name: string) =>
    key === 'color' && SYSTEM_COLOR_OPTIONS.some((option) => option.name === name);

  const openSpecValueEditor = (key: SpecKey, index: number) => {
    setSpecValueEditor({ key, index, text: specValueNames[key][index], error: null });
  };

  const confirmSpecValueEdit = () => {
    if (!specValueEditor) return;
    const { key, index } = specValueEditor;
    const prev = specValueNames[key][index];
    const rawValue = specValueEditor.text.trim();
    if (!rawValue) {
      setSpecValueEditor({ ...specValueEditor, error: '请输入规格值' });
      return;
    }
    if (/[一-龥]/.test(rawValue)) {
      setSpecValueEditor({ ...specValueEditor, error: '不能包含中文字符' });
      return;
    }
    const systemMatch =
      key === 'color'
        ? SYSTEM_COLOR_OPTIONS.find((option) => option.name.toLowerCase() === rawValue.toLowerCase())
        : undefined;
    const value = systemMatch ? systemMatch.name : rawValue;
    const duplicated = (Object.keys(specValueNames) as SpecKey[]).some((specKey) =>
      specValueNames[specKey].some(
        (name, itemIndex) =>
          !(specKey === key && itemIndex === index) && name.trim().toLowerCase() === value.toLowerCase(),
      ),
    );
    if (duplicated) {
      setSpecValueEditor({ ...specValueEditor, error: '规格值已存在' });
      return;
    }

    const base = specValueNames[key].map((name, itemIndex) => (itemIndex === index ? value : name));
    const systemOrder = key === 'color' ? SYSTEM_COLOR_OPTIONS.map((option) => option.name) : [];
    const ordered = systemOrder.includes(value)
      ? [...base].sort((a, b) => {
          const ai = systemOrder.indexOf(a);
          const bi = systemOrder.indexOf(b);
          if (ai >= 0 && bi >= 0) return ai - bi;
          if (ai >= 0) return -1;
          if (bi >= 0) return 1;
          return 0;
        })
      : [...base.filter((_, itemIndex) => itemIndex !== index), value];

    if (prev !== value) {
      setSpecImages((images) => {
        const current = images[key] ?? {};
        if (!(prev in current)) return images;
        const next = { ...current };
        next[value] = next[prev];
        delete next[prev];
        return { ...images, [key]: next };
      });
      setSpecPicked((picks) => ({
        ...picks,
        [key]: picks[key].map((name) => (name === prev ? value : name)),
      }));
    }
    setSpecValueNames((map) => ({ ...map, [key]: ordered }));
    setSpecValueEditor(null);
  };

  const addBatchSpecValues = (key: SpecKey, items: { name: string; image?: string }[]) => {
    const systemOrder = key === 'color' ? SYSTEM_COLOR_OPTIONS : [];
    const taken = new Set(
      (Object.keys(specValueNames) as SpecKey[])
        .flatMap((specKey) => specValueNames[specKey])
        .map((name) => name.trim().toLowerCase()),
    );
    const accepted: { name: string; image?: string }[] = [];
    items.forEach((item) => {
      const name =
        systemOrder.find((option) => option.name.toLowerCase() === item.name.trim().toLowerCase())?.name ??
        item.name.trim();
      const lower = name.toLowerCase();
      if (!name || taken.has(lower)) return;
      taken.add(lower);
      accepted.push({ name, image: item.image });
    });
    setBatchAddKey(null);
    if (accepted.length === 0) {
      showToast('输入的规格值已全部存在');
      return;
    }
    const imagePatch: Record<string, string> = {};
    accepted.forEach((item) => {
      if (item.image) imagePatch[item.name] = item.image;
    });
    if (Object.keys(imagePatch).length > 0) {
      setSpecImages((images) => ({ ...images, [key]: { ...(images[key] ?? {}), ...imagePatch } }));
    }
    const next = accepted.map((item) => item.name);
    setSpecValueNames((map) => {
      const systemNames = specOrderOf(key);
      const merged = [...map[key], ...next];
      const ordered = [...merged].sort((a, b) => {
        const ai = systemNames.indexOf(a);
        const bi = systemNames.indexOf(b);
        if (ai >= 0 && bi >= 0) return ai - bi;
        if (ai >= 0) return -1;
        if (bi >= 0) return 1;
        return 0;
      });
      return { ...map, [key]: ordered };
    });
  };

  const specOrderOf = (key: SpecKey) => (key === 'color' ? SYSTEM_COLOR_OPTIONS.map((option) => option.name) : []);

  const specHasImages = (key: SpecKey) =>
    specValueList(key).some((item) => Boolean(specImages[key][item.name]));

  const clearSpecImages = (key: SpecKey) => {
    if (!specHasImages(key)) return;
    const values = specValueList(key);
    const remaining = values.filter((item) => Boolean(specImages[key][item.name])).length;
    setSpecImages((list) => ({
      ...list,
      [key]: Object.fromEntries(values.map((item) => [item.name, null])),
    }));
    showToast(`已清空「${key === 'color' ? 'Color（颜色）' : 'Options'}」${remaining} 个规格值图片`);
  };

  const specLabelOf = (key: SpecKey) => (key === 'color' ? 'Color（颜色）' : 'Options');

  const commitSpecPlan = (plan: Record<SpecKey, { oldName: string; newName: string }[]>) => {
    const keys: SpecKey[] = ['color', 'option'];
    const renameMap: Record<SpecKey, Record<string, string>> = { color: {}, option: {} };
    keys.forEach((key) => {
      plan[key].forEach((item) => {
        renameMap[key][item.oldName] = item.newName;
      });
    });

    setSpecValueNames({
      color: plan.color.map((item) => item.newName),
      option: plan.option.map((item) => item.newName),
    });

    setSpecImages((list) => {
      const next: SpecImages = { color: {}, option: {} };
      keys.forEach((key) => {
        plan[key].forEach((item) => {
          const image = list[key][item.oldName];
          if (image && next[key][item.newName] === undefined) next[key][item.newName] = image;
        });
      });
      return next;
    });

    setSpecPicked((list) => {
      const next: Record<SpecKey, string[]> = { color: [], option: [] };
      keys.forEach((key) => {
        list[key].forEach((name) => {
          const renamed = renameMap[key][name];
          if (renamed && !next[key].includes(renamed)) next[key].push(renamed);
        });
      });
      return next;
    });

    setProductTags((list) => {
      const rewrite = (tags: SpecTag[], key: SpecKey) =>
        tags
          .map((tag) => ({
            ...tag,
            values: Array.from(
              new Set(
                tag.values
                  .map((name) => renameMap[key][name])
                  .filter((name): name is string => Boolean(name)),
              ),
            ),
          }))
          .filter((tag) => tag.values.length > 0);
      return Object.fromEntries(
        Object.entries(list).map(([id, tagMap]) => [
          id,
          { color: rewrite(tagMap.color, 'color'), option: rewrite(tagMap.option, 'option') },
        ]),
      );
    });

    const keptRows: SkuRow[] = [];
    skuRows.forEach((row) => {
      const color = renameMap.color[row.color];
      const option = renameMap.option[row.option];
      if (!color || !option) return;
      keptRows.push(color === row.color && option === row.option ? row : { ...row, color, option });
    });
    setSkuRows(keptRows);
    setSkuSplits((splits) =>
      Object.fromEntries(
        Object.entries(splits).filter(([id]) => keptRows.some((row) => row.row === Number(id))),
      ),
    );
  };

  const applyBatchSpecText = (payload: BatchTextPayload) => {
    const keys: SpecKey[] = ['color', 'option'];
    const current = specValueNames;
    const plan: Record<SpecKey, { oldName: string; newName: string }[]> = { color: [], option: [] };

    if (payload.mode === 'clear') {
      keys.forEach((key) => {
        plan[key] = payload.scopes.includes(key)
          ? []
          : current[key].map((name) => ({ oldName: name, newName: name }));
      });
      commitSpecPlan(plan);
      setBatchTextOpen(false);
      showToast(`已清空 ${payload.scopes.map(specLabelOf).join('、')} 的规格值`);
      return;
    }

    keys.forEach((key) => {
      const seen = new Set<string>();
      current[key].forEach((name, index) => {
        if (!payload.scopes.includes(key)) {
          plan[key].push({ oldName: name, newName: name });
          return;
        }
        let next = name;
        if (payload.mode === 'trim') {
          next = name.slice(0, 40);
        } else if (payload.mode === 'delete') {
          payload.keywords.forEach((keyword) => {
            next = next.split(keyword).join('');
          });
        } else if (payload.mode === 'replace') {
          payload.rules.forEach((rule) => {
            next = next.split(rule.from).join(rule.to);
          });
        } else if (payload.mode === 'append') {
          payload.parts.forEach((part) => {
            const piece = part.kind === 'custom' ? part.text : String(part.start + index);
            next = part.position === 'prefix' ? `${piece}${next}` : `${next}${piece}`;
          });
        }
        next = next.trim();
        if (!next) return;
        const signature = next.toLowerCase();
        if (seen.has(signature)) return;
        seen.add(signature);
        plan[key].push({ oldName: name, newName: next });
      });
    });

    const changed = keys.reduce(
      (count, key) =>
        count + plan[key].filter((item) => item.oldName !== item.newName).length +
        (current[key].length - plan[key].length),
      0,
    );
    commitSpecPlan(plan);
    setBatchTextOpen(false);
    showToast(changed > 0 ? `已批量更新 ${changed} 个规格值` : '规格值没有需要更新的内容');
  };

  const confirmDeleteSku = () => {
    if (!deleteSkuKey) return;
    const key = deleteSkuKey;
    const removed = specPicked[key];
    if (removed.length === 0) return;
    const removedSku = skuRows.filter((row) =>
      key === 'color' ? removed.includes(row.color) : removed.includes(row.option),
    ).length;
    if (skuRows.length - removedSku <= 0) {
      showToast('至少保留一个 SKU');
      return;
    }
    const plan: Record<SpecKey, { oldName: string; newName: string }[]> = {
      color: specValueNames.color.map((name) => ({ oldName: name, newName: name })),
      option: specValueNames.option.map((name) => ({ oldName: name, newName: name })),
    };
    plan[key] = plan[key].filter((item) => !removed.includes(item.oldName));
    commitSpecPlan(plan);
    setDeleteSkuKey(null);
    showToast(`已删除 ${removed.length} 个规格值、${removedSku} 个 SKU`);
  };

  const deleteSpecValue = (key: SpecKey, name: string) => {
    const removedSku = skuRows.filter((row) => (key === 'color' ? row.color : row.option) === name).length;
    if (skuRows.length - removedSku <= 0) {
      showToast('至少保留一个 SKU');
      return;
    }
    const plan: Record<SpecKey, { oldName: string; newName: string }[]> = {
      color: specValueNames.color.map((value) => ({ oldName: value, newName: value })),
      option: specValueNames.option.map((value) => ({ oldName: value, newName: value })),
    };
    plan[key] = plan[key].filter((item) => item.oldName !== name);
    commitSpecPlan(plan);
    showToast(removedSku > 0 ? `已删除 1 个规格值、${removedSku} 个 SKU` : '已删除 1 个规格值');
  };

  const deleteSpecGroup = (key: SpecKey) => {
    const other: SpecKey = key === 'color' ? 'option' : 'color';
    let kept: SkuRow[];
    if (!specEnabled[other]) {
      kept = [
        {
          row: skuRows.reduce((max, row) => Math.max(max, row.row), 0) + 1,
          color: '',
          img: '',
          option: '',
          skuCode: '',
          saleStatus: 1,
          inventory: '',
          packageWeight: '',
          retailPrice: '',
          purchasePrice: '',
          nsPid: '',
          sPid: '',
        },
      ];
    } else {
      const seen = new Set<string>();
      kept = skuRows
        .filter((row) => {
          const value = row[other];
          if (!value || seen.has(value)) return false;
          seen.add(value);
          return true;
        })
        .map((row) => ({ ...row, [key]: '' }) as SkuRow);
    }
    setSkuRows(kept);
    setSkuSplits((splits) =>
      Object.fromEntries(
        Object.entries(splits).filter(([id]) => kept.some((row) => row.row === Number(id))),
      ),
    );
    setSpecEnabled((map) => ({ ...map, [key]: false }));
    setSpecPicked((map) => ({ ...map, [key]: [] }));
    setProductTags((list) => {
      const tagMap = list[selectedId];
      if (!tagMap) return list;
      return { ...list, [selectedId]: { ...tagMap, [key]: [] } };
    });
    showToast(
      specEnabled[other]
        ? `已删除规格「${specLabelOf(key)}」，保留 ${kept.length} 个 SKU`
        : '已删除全部规格，SKU 价格表保留 1 个默认行',
    );
  };

  const confirmDeleteSpec = () => {
    if (!deleteSpecKey) return;
    const key = deleteSpecKey;
    setDeleteSpecKey(null);
    deleteSpecGroup(key);
  };

  const openImageDialog = (key: SpecKey) => {
    setAddMenuKey(null);
    setImageDialogKey(key);
  };

  const applySkuImages = (key: SpecKey, next: { name: string; image: string | null }[]) => {
    setSpecImages((list) => ({
      ...list,
      [key]: next.reduce<Record<string, string | null>>((acc, item) => {
        acc[item.name] = item.image;
        return acc;
      }, {}),
    }));
    setImageDialogKey(null);
    showToast('规格图片已更新');
  };

  const renderSpecTags = (key: SpecKey) => {
    const tags = specTags[key];
    const picked = specPicked[key];
    const editing = tagEditor?.key === key;
    return (
      <div className="ep-spec-label-row">
        <span className="ep-field__label">规格值</span>
        {tags.length > 0 && (
          <span className="ep-spec-tags">
            <span className="ep-spec-tags__label">标签</span>
            {tags.map((tag) => (
              <span className="ep-spec-tag" key={tag.id} title={`包含 ${tag.values.length} 个规格值`}>
                {tag.name}
                <button
                  type="button"
                  className="ep-spec-tag__del"
                  aria-label={`删除标签 ${tag.name}`}
                  onClick={() => removeTag(key, tag.id)}
                >
                  <X size={10} />
                </button>
              </span>
            ))}
          </span>
        )}
        <span className="ep-spec-tag-actions">
          <button
            type="button"
            className="ep-spec-pickall"
            role="checkbox"
            aria-checked={
              specValueNames[key].length > 0 && picked.length === specValueNames[key].length
                ? true
                : picked.length > 0
                  ? 'mixed'
                  : false
            }
            onClick={() => toggleSpecPickAll(key)}
          >
            <span
              className={`ep-spec-pickall__box${
                picked.length > 0 ? ' is-active' : ''
              }${
                picked.length > 0 && picked.length < specValueNames[key].length ? ' is-indeterminate' : ''
              }`}
            >
              {specValueNames[key].length > 0 && picked.length === specValueNames[key].length && (
                <Check size={10} strokeWidth={3} />
              )}
            </span>
            全选
          </button>
          <span className="ep-spec-picked">已选 {picked.length} 个</span>
          <button type="button" className="ep-order" title="调整规格值顺序">
            <GripVertical size={13} />
            调整顺序
          </button>
          <button
            type="button"
            className="ep-spec-img-clear"
            disabled={!specHasImages(key)}
            onClick={() => clearSpecImages(key)}
          >
            <Trash2 size={12} />
            清空图片
          </button>
          <button
            type="button"
            className="ep-spec-img-clear ep-spec-sku-del"
            disabled={picked.length === 0}
            title={picked.length === 0 ? '请先勾选要删除的规格值' : undefined}
            onClick={() => setDeleteSkuKey(key)}
          >
            <Trash2 size={12} />
            删除SKU
          </button>
          <button
            type="button"
            className="ep-spec-tag-add"
            disabled={picked.length === 0}
            title={picked.length === 0 ? '请先勾选要加标签的规格值' : undefined}
            onClick={() => openTagEditor(key)}
          >
            <Tag size={12} />
            加标签
          </button>
          {editing && (
            <>
              <span className="ep-spec-tag-catcher" onClick={() => setTagEditor(null)} />
              <span className="ep-spec-tag-pop">
                <input
                  className="ep-input ep-spec-tag-input"
                  placeholder="输入标签名称"
                  value={tagEditor?.name ?? ''}
                  autoFocus
                  onChange={(event) => setTagEditor({ key, name: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') saveTag();
                    if (event.key === 'Escape') setTagEditor(null);
                  }}
                />
                <span className="ep-spec-tag-pop__foot">
                  <button type="button" className="ep-btn ep-btn--default" onClick={() => setTagEditor(null)}>
                    取消
                  </button>
                  <button type="button" className="ep-btn ep-btn--primary" onClick={saveTag}>
                    确定
                  </button>
                </span>
              </span>
            </>
          )}
        </span>
      </div>
    );
  };

  const renderAddCard = (key: SpecKey) => (
    <div className="ep-add-card-wrap">
      <button
        type="button"
        className="ep-add-card"
        onClick={() => setAddMenuKey((prev) => (prev === key ? null : key))}
      >
        <Plus size={24} />
        <span>添加规格值</span>
      </button>
      {addMenuKey === key && (
        <>
          <span className="ep-add-menu-catcher" onClick={() => setAddMenuKey(null)} />
          <div className="ep-add-menu" role="menu">
            {key === 'color' && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAddMenuKey(null);
                  setSystemValueDialogKey('color');
                }}
              >
                添加系统规格值
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAddMenuKey(null);
                setBatchAddKey(key);
              }}
            >
              批量添加规格属性
            </button>
            <button type="button" role="menuitem" onClick={() => openImageDialog(key)}>
              批量更新SKU图片
            </button>
          </div>
        </>
      )}
    </div>
  );

  const closeAiLayers = () => {
    setAiPanelOpen(false);
  };

  const handleGenerateTitle = () => {
    if (titleGenerating) return;
    closeAiLayers();
    setTitleGenerating(true);
    window.clearTimeout(titleTimer.current);
    titleTimer.current = window.setTimeout(() => setTitleGenerating(false), 2000);
  };

  const closeShortPanel = () => setShortPanelOpen(false);

  const toggleShortPanel = () => {
    if (shortPanelOpen) {
      setShortPanelOpen(false);
      return;
    }
    const rect = shortCaretRef.current?.getBoundingClientRect();
    if (rect) {
      const panelHeight = 154;
      const up = rect.bottom + 6 + panelHeight > window.innerHeight - 12;
      setShortPanelPos({
        top: up ? rect.top - 6 - panelHeight : rect.bottom + 6,
        left: Math.max(12, Math.min(rect.right - 300, window.innerWidth - 312)),
        up,
      });
    }
    setShortDraft('');
    setShortPanelOpen(true);
  };

  const startShortGenerate = () => {
    if (shortGenerating) return;
    closeShortPanel();
    setShortGenerating(true);
    window.clearTimeout(shortTimer.current);
    shortTimer.current = window.setTimeout(() => setShortGenerating(false), 2000);
  };

  const startKeywordGenerate = () => {
    if (keywordGenerating) return;
    setKeywordGenerating(true);
    window.clearTimeout(keywordTimer.current);
    keywordTimer.current = window.setTimeout(() => setKeywordGenerating(false), 2000);
  };

  const scheduleAiFailure = () => {
    window.clearTimeout(aiJobTimer.current);
    aiJobTimer.current = window.setTimeout(() => {
      setAiJob((prev) => (prev && prev.status === 'generating' ? { ...prev, status: 'failed' } : prev));
    }, 4000);
  };

  const handleAiGenerate = (params: AiVideoParams) => {
    setAiJob({ ...params, status: 'generating' });
    scheduleAiFailure();
  };

  const handleRetryAiJob = () => {
    setAiJob((prev) => (prev ? { ...prev, status: 'generating' } : prev));
    scheduleAiFailure();
  };

  const handleStopGeneration = () => {
    window.clearTimeout(aiJobTimer.current);
    setAiJob(null);
    setAiOpen(false);
  };

  const toggleAiPanel = () => {
    if (aiPanelOpen) {
      setAiPanelOpen(false);
      return;
    }
    const rect = aiCaretRef.current?.getBoundingClientRect();
    if (rect) {
      setAiPanelPos({
        top: rect.bottom + 6,
        left: Math.max(12, Math.min(rect.right - 300, window.innerWidth - 312)),
      });
    }
    setAiDraft(aiKeywords);
    setAiPanelOpen(true);
  };

  const pageCount = 2;
  const pageItems = useMemo(() => {
    if (page === 1) return products;
    return products.map((item) => ({ ...item, id: item.id + 100 }));
  }, [page, products]);

  const selected = products.find((item) => item.id === selectedId) ?? products[0];

  // 商品合规检测：检测结果按商品维度留存，演示场景可一键切换
  const protoState = useProtoDevState<Record<string, unknown>>();
  const complianceScenario: ComplianceScenario =
    protoState.compliance_scenario === 'all-pass' ? 'all-pass' : 'mixed';
  const compliance = useCompliance(selected, complianceScenario);
  const prevScenario = useRef<ComplianceScenario | null>(null);

  // 标注面板的演示控件：单张卡片与结论条可临时切换展示状态（只看样式，不写数据）
  const itemPreviews = useMemo(() => {
    const previews: Partial<Record<ComplianceItemCode, ItemPreview>> = {};
    ITEM_DEFS.forEach((def) => {
      const value = protoState[`compliance_item_state_${def.code}`];
      if (value === 'pass' || value === 'issue' || value === 'fail') {
        previews[def.code] = value;
      }
    });
    return previews;
  }, [protoState]);

  const conclusionPreview =
    protoState.compliance_conclusion_state === 'pass'
      ? 'pass'
      : protoState.compliance_conclusion_state === 'issue'
        ? 'issue'
        : undefined;

  useEffect(() => {
    if (prevScenario.current === null) {
      prevScenario.current = complianceScenario;
      return;
    }
    if (prevScenario.current === complianceScenario) return;
    prevScenario.current = complianceScenario;
    if (!compliance.applyScenario(complianceScenario)) {
      showToast('已切换演示场景，下次检测生效');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complianceScenario]);

  // 标注 1.0.19 的 :host 重置会把宿主层压到弹窗下方，导致标注点被遮挡；在宿主 shadowRoot 内补一条同权重规则把层重新抬高。
  useEffect(() => {
    const ensureAnnotationLayer = () => {
      const host = document.getElementById('__axhub_annotation_host__');
      const root = host?.shadowRoot;
      if (!root || root.getElementById('annotation-host-layer-fix')) return;
      const style = document.createElement('style');
      style.id = 'annotation-host-layer-fix';
      style.textContent =
        ':host { all: initial !important; display: block !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important; pointer-events: none !important; }';
      root.appendChild(style);
    };
    ensureAnnotationLayer();
    const observer = new MutationObserver(ensureAnnotationLayer);
    observer.observe(document.documentElement, { childList: true });
    return () => observer.disconnect();
  }, []);

  const setSectionRef = (id: string) => (el: HTMLElement | null) => {
    sectionRefs.current[id] = el;
  };

  const gotoSection = (item: MenuItem) => {
    if (item.disabled) return;
    setActiveMenu(item.id);
    const targetId = item.target ?? item.id;
    const container = scrollRef.current;
    const el = sectionRefs.current[targetId];
    if (container && el) {
      const top =
        container.scrollTop +
        el.getBoundingClientRect().top -
        container.getBoundingClientRect().top -
        2;
      container.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const selectProduct = (id: number) => {
    setSelectedId(id);
    setSpecPicked({ color: [], option: [] });
    setTagEditor(null);
  };

  const toggleEdited = (id: number) =>
    setProducts((prev) => prev.map((item) => (item.id === id ? { ...item, edited: !item.edited } : item)));

  const removeProduct = (id: number) => {
    setProducts((prev) => prev.filter((item) => item.id !== id));
    setProductTags((list) => {
      if (!(id in list)) return list;
      const next = { ...list };
      delete next[id];
      return next;
    });
    if (selectedId === id) selectProduct(products.find((item) => item.id !== id)?.id ?? 1);
  };

  const tableLocations = stockStatus === 'none' ? [] : stockLocations;
  const colorFilterOptions = [...new Set(skuRows.map((row) => row.color).filter(Boolean))];
  const optionFilterOptions = [...new Set(skuRows.map((row) => row.option).filter(Boolean))];
  const activeColorFilter = skuColorFilter.filter((value) => colorFilterOptions.includes(value));
  const activeOptionFilter = skuOptionFilter.filter((value) => optionFilterOptions.includes(value));
  const activeLocFilter = skuLocFilter.filter((value) =>
    tableLocations.some((location) => location.country === value),
  );
  const viewLocations = activeLocFilter.length
    ? tableLocations.filter((location) => activeLocFilter.includes(location.country))
    : tableLocations;
  const visibleSkuRows = skuRows.filter(
    (row) =>
      (activeColorFilter.length === 0 || activeColorFilter.includes(row.color)) &&
      (activeOptionFilter.length === 0 || activeOptionFilter.includes(row.option)),
  );
  const batchSkuSpecs = skuSpecs.map((spec) => {
    const filter = spec.key === 'color' ? activeColorFilter : activeOptionFilter;
    return filter.length
      ? { ...spec, values: spec.values.filter((value) => filter.includes(value)) }
      : spec;
  });
  const skuTableColumns = [
    ...(specEnabled.color || specEnabled.option ? ['72px'] : []),
    ...(specEnabled.color ? ['130px'] : []),
    ...(specEnabled.option ? ['120px'] : []),
    ...(viewLocations.length ? ['84px'] : []),
    '116px',
    '150px',
    '96px',
    ...(viewLocations.length ? ['172px'] : []),
    '130px',
    '130px',
    '150px',
  ];
  const skuTableMinWidth = skuTableColumns.reduce((sum, width) => sum + parseInt(width, 10), 0);
  const rowPriceOf = (row: SkuRow, location?: StockLocation) =>
    location ? skuLocPrices[row.row]?.[location.id] ?? row.retailPrice : row.retailPrice;
  const rowCodeOf = (row: SkuRow, location?: StockLocation) =>
    location ? skuLocCodes[row.row]?.[location.id] ?? row.skuCode : row.skuCode;
  const buyerPriceOf = (value: string) =>
    Number.isFinite(Number(value)) ? Number(value).toFixed(2) : '0.00';
  const applyBatchRows = (next: SkuRow[]) => {
    const byRow = new Map(next.map((row) => [row.row, row]));
    setSkuRows((current) => current.map((row) => byRow.get(row.row) ?? row));
  };

  const ToastIcon = toast
    ? { error: CircleX, success: CircleCheck, info: Info }[toast.type]
    : Info;
  const toastNode = toast && (
    <div className={`ep-toast ep-toast--${toast.type}`} role="alert">
      <ToastIcon size={16} className="ep-toast__icon" />
      <span className="ep-toast__text">{toast.message}</span>
      {toast.target && (
        <button type="button" className="ep-toast__locate" onClick={() => locateError(toast.target!)}>
          定位报错位置
        </button>
      )}
    </div>
  );

  if (!visible) {
    return (
      <>
        {toastNode}
        <div className="ep-closed">
          <span className="ep-closed__text">弹窗已关闭（原型演示）</span>
          <button type="button" className="ep-btn ep-btn--primary" onClick={() => setVisible(true)}>
            重新打开
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {toastNode}
      <div className="ep-overlay">
        <div className="ep-dialog" role="dialog" aria-modal="true" aria-label="编辑产品">
          <header className="ep-dialog__header">
            <h2 className="ep-dialog__title">编辑产品</h2>
            <button type="button" className="ep-dialog__close" aria-label="关闭" onClick={handleClose}>
              <X size={16} />
            </button>
          </header>

          <div className="ep-dialog__body">
            <div className={`ep-container ${navCollapsed ? 'is-collapsed' : ''}`.trim()}>
              <aside className="ep-nav">
                <div className="ep-nav__list">
                  {pageItems.map((item) => {
                    const active = page === 1 && item.id === selectedId;
                    return (
                      <div
                        key={item.id}
                        className={active ? 'ep-nav-item is-active' : 'ep-nav-item'}
                        role="button"
                        tabIndex={0}
                        onClick={() => page === 1 && selectProduct(item.id)}
                      >
                        <img className="ep-nav-item__thumb" src={item.thumb} alt="" />
                        <div className="ep-nav-item__main">
                          <p className="ep-nav-item__title">{item.title}</p>
                          <div className="ep-nav-item__foot">
                            <span className={item.edited ? 'ep-nav-item__status is-edited' : 'ep-nav-item__status'}>
                              {item.edited ? '已编辑' : '未编辑'}
                            </span>
                          </div>
                        </div>
                        <div className="ep-nav-item__actions">
                          <button
                            type="button"
                            className="ep-nav-item__icon ep-nav-item__icon--trash"
                            aria-label="删除该商品"
                            onClick={(event) => {
                              event.stopPropagation();
                              removeProduct(item.id);
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="ep-nav-item__icon ep-nav-item__icon--check"
                            aria-label="标记为已编辑"
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleEdited(item.id);
                            }}
                          >
                            <FolderCheck size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="ep-nav__pager">
                  <button
                    type="button"
                    className="ep-pager__btn"
                    disabled={page <= 1}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  >
                    <ChevronLeft size={11} />
                  </button>
                  <button
                    type="button"
                    className="ep-pager__btn ep-pager__btn--next"
                    disabled={page >= pageCount}
                    onClick={() => setPage((prev) => Math.min(pageCount, prev + 1))}
                  >
                    <ChevronRight size={11} />
                  </button>
                </div>
              </aside>

              <main className="ep-main">
                <div className="ep-topbar">
                  <button
                    type="button"
                    className="ep-collapse"
                    aria-label={navCollapsed ? '展开列表' : '收起列表'}
                    onClick={() => setNavCollapsed((prev) => !prev)}
                  >
                    {navCollapsed ? <ChevronsRight size={13} /> : <ChevronsLeft size={13} />}
                  </button>
                  <div className="ep-tabs">
                    {(['basic', 'detail', 'log'] as const).map((key, index) => (
                      <React.Fragment key={key}>
                        {index > 0 && <span className="ep-tabs__sep" />}
                        <button
                          type="button"
                          className={tab === key ? 'ep-tab is-active' : 'ep-tab'}
                          onClick={() => { setTab(key); closeAiLayers(); closeShortPanel(); }}
                        >
                          {key === 'basic' ? '基本' : key === 'detail' ? '详情' : '日志'}
                        </button>
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {tab === 'basic' ? (
                  <div className="ep-main__content">
                    <nav className="ep-menu">
                      {MENU.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={
                            item.disabled
                              ? 'ep-menu__item is-disabled'
                              : activeMenu === item.id
                                ? 'ep-menu__item is-active'
                                : 'ep-menu__item'
                          }
                          onClick={() => gotoSection(item)}
                        >
                          <span className="ep-menu__icon">{item.icon}</span>
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </nav>

                    <div className="ep-form-area">
                      <div className="ep-form-scroll" ref={scrollRef}>
                        <Section
                          title="状态/类目"
                          required
                          innerRef={setSectionRef('status')}
                        >
                          <div className="ep-status-row">
                            <span className="ep-status-label">状态</span>
                            <span className="ep-status-value">
                              <span className="ep-status-dot" />
                              待发布
                            </span>
                            <span className="ep-status-label">线上产品编号</span>
                            <span className="ep-status-empty" />
                            <span className="ep-status-label">选择类目</span>
                            <button type="button" className="ep-category" onClick={() => setCategoryOpen(true)}>
                              {categoryName}
                              <ChevronDown size={12} />
                            </button>
                          </div>
                        </Section>

                        <Section title="产品信息" innerRef={setSectionRef('info')}>
                          <div className="ep-field">
                            <span className="ep-field__label">
                              <Req />标题
                            </span>
                            <span className="ep-input-wrap">
                              <input className="ep-input" key={selectedId} defaultValue={selected.title} />
                              <span className="ep-input__count">{selected.title.replace(/\s/g, '').length}/140</span>
                            </span>
                            <span className={titleGenerating ? 'ep-ai-split is-disabled' : 'ep-ai-split'}>
                              <CreditTip costText="每生成一次消耗 xx 算力">
                                <button
                                  type="button"
                                  className="ep-btn ep-btn--primary ep-btn--sm ep-ai-main"
                                  disabled={titleGenerating}
                                  aria-busy={titleGenerating}
                                  onClick={handleGenerateTitle}
                                >
                                  {titleGenerating && (
                                    <span className="ep-title-spinner" aria-hidden="true">
                                      {Array.from({ length: 12 }).map((_, index) => (
                                        <span
                                          key={index}
                                          style={{
                                            transform: `rotate(${index * 30}deg)`,
                                            animationDelay: `${index * 0.083}s`,
                                          }}
                                        />
                                      ))}
                                    </span>
                                  )}
                                  AI标题生成
                                  <HelpCircle size={12} />
                                </button>
                              </CreditTip>
                              <button
                                ref={aiCaretRef}
                                type="button"
                                className={aiPanelOpen ? 'ep-ai-caret is-open' : 'ep-ai-caret'}
                                aria-label="设置指定包含关键词"
                                aria-expanded={aiPanelOpen}
                                disabled={titleGenerating}
                                onClick={toggleAiPanel}
                              >
                                <ChevronDown size={12} />
                              </button>
                            </span>
                            <button type="button" className="ep-btn ep-btn--primary ep-btn--sm">
                              普通翻译
                            </button>
                          </div>
                          {aiPanelOpen && (
                            <>
                              <div className="ep-ai-mask" onClick={closeAiLayers} />
                              <div className="ep-ai-pop" style={{ top: aiPanelPos.top, left: aiPanelPos.left }}>
                                <div className="ep-ai-pop__title">指定包含关键词</div>
                                <div className="ep-ai-pop__control">
                                  <input
                                    autoFocus
                                    className="ep-input"
                                    value={aiDraft}
                                    maxLength={70}
                                    placeholder="多个关键词用逗号分隔"
                                    onChange={(event) => setAiDraft(event.target.value)}
                                    onKeyDown={(event) => {
                                      if (event.key === 'Enter' && aiDraft.trim()) {
                                        setAiKeywords('');
                                        setAiDraft('');
                                        handleGenerateTitle();
                                      }
                                      if (event.key === 'Escape') closeAiLayers();
                                    }}
                                  />
                                  <span className={aiDraft.length >= 70 ? 'ep-ai-pop__count is-limit' : 'ep-ai-pop__count'}>
                                    {aiDraft.length}/70
                                  </span>
                                </div>
                                <p className="ep-ai-pop__hint">让AI生成标题时包含指定的关键词</p>
                                <div className="ep-ai-pop__footer">
                                  <button type="button" className="ep-btn ep-btn--default ep-btn--tiny" onClick={closeAiLayers}>
                                    取消
                                  </button>
                                  <button
                                    type="button"
                                    className="ep-btn ep-btn--primary ep-btn--tiny"
                                    disabled={!aiDraft.trim()}
                                    onClick={() => {
                                      if (!aiDraft.trim()) return;
                                      setAiKeywords('');
                                      setAiDraft('');
                                      handleGenerateTitle();
                                    }}
                                  >
                                    生成
                                  </button>
                                </div>
                              </div>
                            </>
                          )}
                        </Section>

                        <Section
                          title="关键词"
                          count="0/3"
                          innerRef={setSectionRef('keywords')}
                        >
                          <div className="ep-field">
                            <span className="ep-field__label">关键词</span>
                            <button type="button" className="ep-btn ep-btn--primary ep-btn--sm">
                              <Plus size={12} />
                              新增关键词
                            </button>
                            <CreditTip costText="每生成一次消耗 xx 算力">
                              <button
                                type="button"
                                className="ep-btn ep-btn--primary ep-btn--sm"
                                disabled={keywordGenerating}
                                aria-busy={keywordGenerating}
                                onClick={startKeywordGenerate}
                              >
                                {keywordGenerating && (
                                  <span className="ep-title-spinner" aria-hidden="true">
                                    {Array.from({ length: 12 }).map((_, index) => (
                                      <span
                                        key={index}
                                        style={{
                                          transform: `rotate(${index * 30}deg)`,
                                          animationDelay: `${index * 0.083}s`,
                                        }}
                                      />
                                    ))}
                                  </span>
                                )}
                                AI关键词生成
                                <HelpCircle size={12} />
                              </button>
                            </CreditTip>
                          </div>
                        </Section>

                        <Section title="短描" required innerRef={setSectionRef('short')}>
                          <div className="ep-short-list">
                            {shortTexts.map((text, index) => (
                              <div className="ep-short-row" key={index}>
                                <span className="ep-field__label">
                                  <Req />短描{index + 1}
                                </span>
                                <span className="ep-textarea-wrap">
                                  <textarea className="ep-textarea" defaultValue={text} />
                                  <span className="ep-textarea__count">{text.length}/300</span>
                                </span>
                                <button
                                  type="button"
                                  className="ep-icon-btn"
                                  aria-label="删除短描"
                                  onClick={() => setShortTexts((prev) => prev.filter((_, i) => i !== index))}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                          <div className="ep-actions">
                            <button
                              type="button"
                              className="ep-btn ep-btn--primary"
                              onClick={() => setShortTexts((prev) => [...prev, ''])}
                            >
                              <Plus size={12} />
                              新增短描
                            </button>
                            <span className={shortGenerating ? 'ep-ai-split is-disabled' : 'ep-ai-split'}>
                              <CreditTip costText="每生成一次消耗 xx 算力">
                                <button
                                  type="button"
                                  className="ep-btn ep-btn--primary ep-ai-main"
                                  disabled={shortGenerating}
                                  aria-busy={shortGenerating}
                                  onClick={startShortGenerate}
                                >
                                  {shortGenerating && (
                                    <span className="ep-title-spinner" aria-hidden="true">
                                      {Array.from({ length: 12 }).map((_, index) => (
                                        <span
                                          key={index}
                                          style={{
                                            transform: `rotate(${index * 30}deg)`,
                                            animationDelay: `${index * 0.083}s`,
                                          }}
                                        />
                                      ))}
                                    </span>
                                  )}
                                  AI短描生成
                                  <HelpCircle size={12} />
                                </button>
                              </CreditTip>
                              <button
                                ref={shortCaretRef}
                                type="button"
                                className={shortPanelOpen ? 'ep-ai-caret is-open' : 'ep-ai-caret'}
                                aria-label="设置生成短描的指定词"
                                aria-expanded={shortPanelOpen}
                                disabled={shortGenerating}
                                onClick={toggleShortPanel}
                              >
                                <ChevronDown size={12} />
                              </button>
                            </span>
                            <button type="button" className="ep-btn ep-btn--primary">
                              获取通用短描
                            </button>
                          </div>
                          {shortPanelOpen && (
                            <>
                              <div className="ep-ai-mask" onClick={closeShortPanel} />
                              <div
                                className={shortPanelPos.up ? 'ep-ai-pop ep-ai-pop--up' : 'ep-ai-pop'}
                                style={{ top: shortPanelPos.top, left: shortPanelPos.left }}
                              >
                                <div className="ep-ai-pop__title">指定包含关键词</div>
                                <div className="ep-ai-pop__control">
                                  <input
                                    autoFocus
                                    className="ep-input"
                                    value={shortDraft}
                                    maxLength={150}
                                    placeholder="多个关键词用逗号分隔"
                                    onChange={(event) => setShortDraft(event.target.value)}
                                    onKeyDown={(event) => {
                                      if (event.key === 'Enter' && shortDraft.trim()) {
                                        setShortDraft('');
                                        startShortGenerate();
                                      }
                                      if (event.key === 'Escape') closeShortPanel();
                                    }}
                                  />
                                  <span className={shortDraft.length >= 150 ? 'ep-ai-pop__count is-limit' : 'ep-ai-pop__count'}>
                                    {shortDraft.length}/150
                                  </span>
                                </div>
                                <p className="ep-ai-pop__hint">让AI生成短描时包含指定的关键词</p>
                                <div className="ep-ai-pop__footer">
                                  <button type="button" className="ep-btn ep-btn--default ep-btn--tiny" onClick={closeShortPanel}>
                                    取消
                                  </button>
                                  <button
                                    type="button"
                                    className="ep-btn ep-btn--primary ep-btn--tiny"
                                    disabled={!shortDraft.trim()}
                                    onClick={() => {
                                      if (!shortDraft.trim()) return;
                                      setShortDraft('');
                                      startShortGenerate();
                                    }}
                                  >
                                    生成
                                  </button>
                                </div>
                              </div>
                            </>
                          )}
                        </Section>

                        <Section
                          title="产品属性"
                          extra={
                            <button type="button" className="ep-ghost-icon" aria-label="刷新属性">
                              <RefreshCw size={14} />
                            </button>
                          }
                          innerRef={setSectionRef('attrs')}
                        >
                          <div className="ep-attr-list">
                            {attrDefs.map((attr) => (
                              <div className="ep-attr-row" key={attr.label}>
                                <span className="ep-attr-label">
                                  {attr.required && <Req />}
                                  {attr.label}
                                </span>
                                <span className="ep-attr-field">
                                  <span className="ep-attr-control">
                                    {attr.kind === 'input' ? (
                                      <>
                                        <input
                                          className="ep-input ep-input--attr"
                                          value={attrInputValues[attr.label] ?? ''}
                                          onChange={(event) =>
                                            setAttrInputValues((map) => ({ ...map, [attr.label]: event.target.value }))
                                          }
                                          aria-label={attr.label}
                                        />
                                        {/[一-龥]/.test(attrInputValues[attr.label] ?? '') && (
                                          <span className="ep-attr-hint-error">不能包含中文字符</span>
                                        )}
                                      </>
                                    ) : (
                                      <AttrSelect
                                        options={attr.options}
                                        values={attrValues[attr.label] ?? []}
                                        multi={attr.kind === 'tag'}
                                        onChange={(next) =>
                                          setAttrValues((map) => ({ ...map, [attr.label]: next }))
                                        }
                                      />
                                    )}
                                  </span>
                                </span>
                              </div>
                            ))}
                          </div>
                          <div className="ep-actions">
                            <button type="button" className="ep-btn ep-btn--primary">
                              <Plus size={12} />
                              新增属性
                            </button>
                            <span className="ep-muted">0/10</span>
                          </div>
                        </Section>

                        <Section title="视频" innerRef={setSectionRef('video')}>
                          <div className="ep-video">
                            <button
                              type="button"
                              className="ep-ai-video-btn"
                              data-annotation-id="ai-video-entry"
                              disabled={aiJob?.status === 'generating'}
                              title={aiJob?.status === 'generating' ? '视频生成中，暂不可再次生成' : undefined}
                              onClick={() => setAiOpen(true)}
                            >
                              AI生成视频
                            </button>
                            <label className="ep-video__label">视频名称</label>
                            <span className="ep-input-wrap ep-input-wrap--short">
                              <input className="ep-input" defaultValue="Hot Selling S26 5G Smartphone " />
                              <span className="ep-input__count">30/30</span>
                            </span>
                            <label className="ep-video__label">视频描述</label>
                            <span className="ep-input-wrap">
                              <input
                                className="ep-input"
                                defaultValue="Incorporates cutting-edge hardware featuring an advanced processor designed specifically for high-performance tasks while maintaining optimal power efficiency."
                              />
                              <span className="ep-input__count">159/200</span>
                            </span>
                            {aiJob?.status === 'generating' ? (
                              <div className="ep-video-gen">
                                <span className="ep-ai-spinner" aria-hidden="true">
                                  {Array.from({ length: 12 }).map((_, index) => (
                                    <span
                                      key={index}
                                      style={{
                                        transform: `rotate(${index * 30}deg)`,
                                        animationDelay: `${index * 0.083}s`,
                                      }}
                                    />
                                  ))}
                                </span>
                                <span className="ep-video-gen__text">AI 生成中</span>
                                <span className="ep-video-gen__meta">
                                  {aiJob.duration} 秒 · {aiJob.ratioLabel} · {aiJob.refs.length} 张参考图
                                </span>
                                <span className="ep-video-gen__hint">关闭编辑弹窗不影响生成</span>
                                <button
                                  type="button"
                                  className="ep-video-gen__stop"
                                  onClick={handleStopGeneration}
                                >
                                  停止生成
                                </button>
                                <span className="ep-video-gen__bar" aria-hidden="true">
                                  <i />
                                </span>
                              </div>
                            ) : aiJob?.status === 'failed' ? (
                              <div className="ep-video-fail">
                                <span className="ep-video-fail__icon">!</span>
                                <span className="ep-video-fail__text">视频生成失败</span>
                                <span className="ep-video-fail__meta">
                                  {aiJob.duration} 秒 · {aiJob.ratioLabel} · {aiJob.refs.length} 张参考图
                                </span>
                                <div className="ep-video-fail__actions">
                                  <button type="button" className="ep-video-fail__retry" onClick={handleRetryAiJob}>
                                    重新生成
                                  </button>
                                  <button type="button" className="ep-video-fail__cancel" onClick={handleStopGeneration}>
                                    取消生成
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button type="button" className="ep-upload-box">
                                <Video size={24} />
                                <span>上传视频</span>
                              </button>
                            )}
                          </div>
                        </Section>

                        <Section
                          title="主图"
                          required
                          count={`${mainImages.length}/8`}
                          innerRef={setSectionRef('main')}
                        >
                          <div className="ep-actions">
                            <button type="button" className="ep-btn ep-btn--primary" onClick={openBatchImage}>
                              批量美图
                            </button>
                            <button type="button" className="ep-btn ep-btn--primary">
                              主图拼图
                            </button>
                            <button type="button" className="ep-btn ep-btn--primary">
                              下载图片
                            </button>
                          </div>
                          <div className="ep-image-grid">
                            <div
                              className="ep-image-upload"
                              role="button"
                              tabIndex={0}
                              onClick={() => mainImagesInputRef.current?.click()}
                            >
                              <Upload size={24} />
                              <span>点击/Ctrl+V粘贴</span>
                            </div>
                            {mainImages.map((image, index) => (
                              <div
                                key={`${image.src}-${index}`}
                                className={`ep-image-tile${dragImg && dragImg.list === 'main' && dragImg.index === index ? ' is-dragging' : ''}`}
                                draggable
                                onDragStart={() => setDragImg({ list: 'main', index })}
                                onDragOver={(event) => event.preventDefault()}
                                onDrop={(event) => {
                                  event.preventDefault();
                                  dropImage('main', index);
                                }}
                                onDragEnd={() => setDragImg(null)}
                                onMouseEnter={() => setHoveredMainImg(index)}
                                onMouseLeave={() => setHoveredMainImg(-1)}
                              >
                                <img src={image.src} alt="" draggable={false} />
                                {image.size && <span className="ep-image-tile__size">{image.size}</span>}
                                <button
                                  type="button"
                                  className="ep-image-tile__delete"
                                  aria-label="删除图片"
                                  onClick={() => removeImage('main', index)}
                                >
                                  <Trash2 size={12} />
                                </button>
                                {hoveredMainImg === index && (
                                  <div className="ep-image-menu">
                                    {MAIN_IMAGE_MENU.map((label) => (
                                      <div
                                        key={label}
                                        className="ep-image-menu__item"
                                        onClick={() =>
                                          label === 'AI图像编辑'
                                            ? openImageEditor('main', index)
                                            : handleImageAction(label)
                                        }
                                      >
                                        {label}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                          <input
                            ref={mainImagesInputRef}
                            className="ep-image-file"
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(event) => {
                              void addImages('main', event.target.files);
                              event.target.value = '';
                            }}
                          />
                        </Section>

                        <Section
                          title="站外推广图"
                          required
                          count={`${promoImages.length}/1`}
                          innerRef={setSectionRef('promo')}
                        >
                          <div className="ep-actions">
                            <button type="button" className="ep-btn ep-btn--primary" onClick={openBatchImage}>
                              批量美图
                            </button>
                          </div>
                          <div className="ep-image-grid">
                            {promoImages.map((image, index) => (
                              <div
                                key={`${image.src}-${index}`}
                                className="ep-image-tile"
                                onMouseEnter={() => setHoveredPromoImg(index)}
                                onMouseLeave={() => setHoveredPromoImg(-1)}
                              >
                                <img src={image.src} alt="" draggable={false} />
                                {image.size && <span className="ep-image-tile__size">{image.size}</span>}
                                <button
                                  type="button"
                                  className="ep-image-tile__delete"
                                  aria-label="删除图片"
                                  onClick={() => removeImage('promo', index)}
                                >
                                  <Trash2 size={12} />
                                </button>
                                {hoveredPromoImg === index && (
                                  <div className="ep-image-menu">
                                    {PROMO_IMAGE_MENU.map((label) => (
                                      <div
                                        key={label}
                                        className="ep-image-menu__item"
                                        onClick={() =>
                                          label === 'AI图像编辑'
                                            ? openImageEditor('promo', index)
                                            : handleImageAction(label)
                                        }
                                      >
                                        {label}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                            {promoImages.length === 0 && (
                              <div
                                className="ep-image-upload"
                                role="button"
                                tabIndex={0}
                                onClick={() => promoImagesInputRef.current?.click()}
                              >
                                <Upload size={24} />
                                <span>点击/Ctrl+V粘贴</span>
                              </div>
                            )}
                          </div>
                          <input
                            ref={promoImagesInputRef}
                            className="ep-image-file"
                            type="file"
                            accept="image/*"
                            onChange={(event) => {
                              void addImages('promo', event.target.files);
                              event.target.value = '';
                            }}
                          />
                        </Section>

                        <Section
                          title="产品规格"
                          count={`${(specEnabled.color ? 1 : 0) + (specEnabled.option ? 1 : 0)}/5`}
                          innerRef={setSectionRef('spec')}
                        >
                          <div className="ep-actions ep-actions--wrap">
                            <button type="button" className="ep-btn ep-btn--primary">
                              <Plus size={12} />
                              添加平台规格
                              <ChevronDown size={12} />
                            </button>
                            <button type="button" className="ep-btn ep-btn--primary">
                              <Plus size={12} />
                              添加自定义规格
                            </button>
                            <button
                              type="button"
                              className="ep-btn ep-btn--primary"
                              onClick={() => setBatchTextOpen(true)}
                            >
                              批量编辑文本
                            </button>
                            <button type="button" className="ep-btn ep-btn--primary" onClick={openBatchImage}>
                              批量编辑图片
                            </button>
                            <button type="button" className="ep-btn ep-btn--primary">
                              下载图片
                            </button>
                          </div>

                          {specEnabled.color && (
                          <div className="ep-spec-group">
                            <div className="ep-spec-name">
                              <span className="ep-spec-title">Color（颜色）</span>
                              <span className="ep-switch-wrap">
                                <span className="ep-switch is-on" />
                                图片模式
                              </span>
                              <button
                                type="button"
                                className="ep-spec-img-clear ep-spec-sku-del ep-spec-group-del"
                                onClick={() => setDeleteSpecKey('color')}
                              >
                                <Trash2 size={12} />
                                删除规格
                              </button>
                            </div>
                            <div className="ep-spec-body">
                              {renderSpecTags('color')}
                              <div className="ep-spec-cards">
                                {renderAddCard('color')}
                              {specValueList('color').map((color, index) => {
                                const picked = specPicked.color.includes(color.name);
                                const image = specImages.color[color.name];
                                const system = isSystemSpecValue('color', color.name);
                                return (
                                  <div
                                    className={`ep-spec-card${picked ? ' is-picked' : ''}${system ? ' is-system' : ' is-custom'}`}
                                    key={index}
                                  >
                                    <div className="ep-spec-card__top">
                                      <label className="ep-spec-pick">
                                        <input
                                          type="checkbox"
                                          checked={picked}
                                          onChange={() => toggleSpecPick('color', color.name)}
                                          aria-label={`选择规格值 ${color.name}`}
                                        />
                                        <span className="ep-spec-pick__box" />
                                      </label>
                                      <span className="ep-spec-value-text" title={color.name}>
                                        <span className="ep-spec-value-text__en">{color.name}</span>
                                        {SYSTEM_COLOR_OPTIONS.find((option) => option.name === color.name)?.cn && (
                                          <span className="ep-spec-value-text__cn">
                                            {SYSTEM_COLOR_OPTIONS.find((option) => option.name === color.name)?.cn}
                                          </span>
                                        )}
                                      </span>
                                      <button
                                        type="button"
                                        className="ep-spec-edit-btn"
                                        aria-label={`编辑规格值 ${color.name}`}
                                        onClick={() => openSpecValueEditor('color', index)}
                                      >
                                        <Pencil size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        className="ep-spec-edit-btn ep-spec-del-btn"
                                        aria-label={`删除规格值 ${color.name}`}
                                        title="删除规格值"
                                        onClick={() => deleteSpecValue('color', color.name)}
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                      <GripVertical size={13} className="ep-spec-icon" />
                                    </div>
                                    <div className="ep-spec-card__body">
                                      {image ? (
                                        <img src={image} alt="" />
                                      ) : (
                                        <span className="ep-spec-card__img-empty" aria-label="无规格值图片">
                                          <ImageIcon size={18} />
                                        </span>
                                      )}
                                      <button type="button" className="ep-upload-btn">
                                        <Upload size={14} />
                                      </button>
                                    </div>
                                    <div className="ep-spec-card__foot">
                                      <span className={system ? 'ep-spec-badge is-system' : 'ep-spec-badge is-custom'}>
                                        {system ? '系统' : '自定义'}
                                      </span>
                                      <span className="ep-spec-card__size">尺寸: {image ? '1600*1600' : '-'}</span>
                                    </div>
                                  </div>
                                );
                              })}
                              </div>
                            </div>
                          </div>
                          )}

                          {specEnabled.option && (
                          <div className="ep-spec-group">
                            <div className="ep-spec-name">
                              <span className="ep-spec-title">自定义规格</span>
                              <span className="ep-switch-wrap">
                                <span className="ep-switch is-on" />
                                图片模式
                              </span>
                              <button
                                type="button"
                                className="ep-spec-img-clear ep-spec-sku-del ep-spec-group-del"
                                onClick={() => setDeleteSpecKey('option')}
                              >
                                <Trash2 size={12} />
                                删除规格
                              </button>
                            </div>
                            <div className="ep-spec-body">
                              {renderSpecTags('option')}
                              <div className="ep-spec-cards">
                                {renderAddCard('option')}
                              {specValueList('option').map((option, index) => {
                                const picked = specPicked.option.includes(option.name);
                                const image = specImages.option[option.name];
                                const system = isSystemSpecValue('option', option.name);
                                return (
                                  <div
                                    className={`ep-spec-card${picked ? ' is-picked' : ''}${system ? ' is-system' : ' is-custom'}`}
                                    key={index}
                                  >
                                    <div className="ep-spec-card__top">
                                      <label className="ep-spec-pick">
                                        <input
                                          type="checkbox"
                                          checked={picked}
                                          onChange={() => toggleSpecPick('option', option.name)}
                                          aria-label={`选择规格值 ${option.name}`}
                                        />
                                        <span className="ep-spec-pick__box" />
                                      </label>
                                      <span className="ep-spec-value-text" title={option.name}>
                                        {option.name}
                                      </span>
                                      <button
                                        type="button"
                                        className="ep-spec-edit-btn"
                                        aria-label={`编辑规格值 ${option.name}`}
                                        onClick={() => openSpecValueEditor('option', index)}
                                      >
                                        <Pencil size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        className="ep-spec-edit-btn ep-spec-del-btn"
                                        aria-label={`删除规格值 ${option.name}`}
                                        title="删除规格值"
                                        onClick={() => deleteSpecValue('option', option.name)}
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                      <GripVertical size={13} className="ep-spec-icon" />
                                    </div>
                                    <div className="ep-spec-card__body">
                                      {image ? (
                                        <img src={image} alt="" />
                                      ) : (
                                        <span className="ep-spec-card__img-empty" aria-label="无规格值图片">
                                          <ImageIcon size={18} />
                                        </span>
                                      )}
                                      <button type="button" className="ep-upload-btn">
                                        <Upload size={14} />
                                      </button>
                                    </div>
                                    <div className="ep-spec-card__foot">
                                      <span className={system ? 'ep-spec-badge is-system' : 'ep-spec-badge is-custom'}>
                                        {system ? '系统' : '自定义'}
                                      </span>
                                      <span className="ep-spec-card__size">尺寸: {image ? '524*283' : '-'}</span>
                                    </div>
                                  </div>
                                );
                              })}
                              </div>
                            </div>
                          </div>
                          )}
                        </Section>

                        <Section title="销售方案" required className="ep-section--sales" innerRef={setSectionRef('sales')}>
                            <div className="ep-sales-group">
                              <span className="ep-sales-group__title">销售方式</span>
                              <div className="ep-stack-field">
                                <span className="ep-field__label">
                                  <Req />销售计量单位
                                </span>
                                <SelectBox value="件" />
                              </div>
                              <div className="ep-stack-field">
                                <span className="ep-field__label">
                                  <Req />销售方式
                                </span>
                                <div className="ep-radio-group">
                                  <Radio label="按件卖" name="sell-mode" checked />
                                  <Radio label="按包卖" name="sell-mode" />
                                </div>
                              </div>
                            </div>
                            <div className="ep-sales-group">
                              <span className="ep-sales-group__title">备货设置</span>
                            <div className="ep-stack-field" data-annotation-id="stock-status">
                              <span className="ep-field__label">备货状态</span>
                              <div className="ep-radio-group">
                                <Radio
                                  label="有备货"
                                  name="stock-status"
                                  checked={stockStatus === 'stock'}
                                  onChange={() => changeStockStatus('stock')}
                                />
                                <Radio
                                  label="备货中"
                                  name="stock-status"
                                  checked={stockStatus === 'incoming'}
                                  onChange={() => changeStockStatus('incoming')}
                                />
                                <Radio
                                  label="待备货"
                                  name="stock-status"
                                  checked={stockStatus === 'none'}
                                  onChange={() => changeStockStatus('none')}
                                />
                              </div>
                              <span className="ep-hint">{STOCK_STATUS_HINT[stockStatus]}</span>
                            </div>

                            <div className="ep-sales-grid">
                            {stockStatus !== 'none' && (
                                <div className="ep-stack-field ep-sales-grid__full" data-annotation-id="stock-locations">
                                  <span className="ep-field__label">
                                    备货所在地及备货期
                                    <span
                                      className={
                                        stockLocations.some((location) => locationInvalid(location))
                                          ? 'ep-field__note is-warn'
                                          : 'ep-field__note'
                                      }
                                    >
                                      中国仓 1–4 个工作日 · 海外仓 1–3 个工作日
                                    </span>
                                  </span>
                                  {stockLocations.map((location, index) => (
                                    <div className="ep-loc-row" key={location.id}>
                                      <MiniSelect
                                        className="ep-loc-row__country"
                                        value={location.country}
                                        options={COUNTRY_OPTIONS.filter(
                                          (item) =>
                                            item === location.country ||
                                            !stockLocations.some(
                                              (other) => other.id !== location.id && other.country === item,
                                            ),
                                        )}
                                        onChange={(next) =>
                                          updateStockLocation(location.id, {
                                            country: next,
                                            leadTime:
                                              next === '中国'
                                                ? location.leadTime
                                                : String(Math.min(3, Number(location.leadTime) || 3)),
                                          })
                                        }
                                      />
                                      <Stepper
                                        value={location.leadTime}
                                        onChange={(next) => updateStockLocation(location.id, { leadTime: next })}
                                      />
                                      <span className="ep-loc-row__unit">个工作日</span>
                                      {index > 0 && (
                                        <button
                                          type="button"
                                          className="ep-loc-row__del"
                                          aria-label="删除备货地"
                                          onClick={() => removeStockLocation(location.id)}
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                      )}
                                      {index === 0 && (
                                        <span className="ep-loc-row__actions">
                                          <button
                                            type="button"
                                            className="ep-btn ep-btn--primary ep-btn--tiny"
                                            onClick={addStockLocation}
                                          >
                                            <Plus size={11} />
                                            新增
                                          </button>
                                          <span className="ep-muted">{stockLocations.length}/217</span>
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                            )}

                            {stockStatus !== 'none' ? (
                                <div className="ep-stack-field" data-annotation-id="stock-cut">
                                  <span className="ep-field__label">
                                    <Req />库存扣减方式
                                  </span>
                                  <div className="ep-radio-group">
                                    <Radio
                                      label="下单扣减库存"
                                      name="stock-cut"
                                      checked={stockCut === 1}
                                      onChange={() => setStockCut(1)}
                                    />
                                    <Radio
                                      label="支付扣减库存"
                                      name="stock-cut"
                                      checked={stockCut === 2}
                                      onChange={() => setStockCut(2)}
                                    />
                                  </div>
                                </div>
                            ) : (
                              <div className="ep-stack-field">
                                <span className="ep-field__label">
                                  <Req />一次最大购买数量
                                </span>
                                <div className="ep-inline-actions">
                                  <Stepper value={maxSaleQty} onChange={setMaxSaleQty} />
                                  <span className={maxSaleQtyInvalid ? 'ep-hint is-warn' : 'ep-hint'}>
                                    1–10000
                                  </span>
                                </div>
                              </div>
                            )}

                            <div className="ep-stack-field" data-annotation-id="stock-leadtime">
                              <span className="ep-field__label">
                                <Req />备货期
                                <HelpTip text="上方每个备货地的备货期是该仓的发货时效（中国仓 1–4 个工作日、海外仓 1–3 个工作日）；这里的备货期是产品级兜底值，仓级优先，未设置仓级时取这里的值。有备货 1–4 个工作日、备货中 5–10 个工作日、待备货按类目。" />
                              </span>
                              <div className="ep-inline-actions">
                                <Stepper value={productLeadTime} onChange={setProductLeadTime} />
                                <span>个工作日</span>
                              </div>
                              <span className={leadTimeInvalid ? 'ep-hint is-warn' : 'ep-hint'}>
                                {LEAD_TIME_HINT[stockStatus]}
                              </span>
                            </div>
                            </div>
                            </div>

                            <div className="ep-sales-group">
                              <span className="ep-sales-group__title">价格与有效期</span>
                            <div className="ep-stack-field" data-annotation-id="price-tiers">
                              <span className="ep-field__label">价格区间</span>
                              {priceTiers.map((tier, index) => {
                                const prevQty = index > 0 ? Number(priceTiers[index - 1].qty) : 0;
                                const tierMin = index > 0 && Number.isFinite(prevQty) ? prevQty + 1 : 0;
                                const rangeInvalid =
                                  index > 0 && String(tier.qty).trim() !== '' && Number(tier.qty) <= prevQty;
                                return (
                                <div className="ep-tier-row" key={tier.id}>
                                  <span className="ep-tier-row__text">购买</span>
                                  {index > 0 && (
                                    <span className="ep-tier-row__text">
                                      {priceTiers[index - 1].qty || '-'} 件以上，
                                    </span>
                                  )}
                                  <Stepper
                                    value={tier.qty}
                                    min={tierMin}
                                    onChange={(next) => updatePriceTier(tier.id, { qty: next })}
                                  />
                                  <span className="ep-tier-row__text">
                                    {index === 0 ? '件（含）以内时，按照价格表实际收入' : '件（含）以内时，减免'}
                                  </span>
                                  {index > 0 && (
                                    <>
                                      <Stepper
                                        value={tier.discount}
                                        unit="%"
                                        onChange={(next) => updatePriceTier(tier.id, { discount: next })}
                                      />
                                      <button
                                        type="button"
                                        className="ep-loc-row__del"
                                        aria-label="删除价格区间"
                                        onClick={() => removePriceTier(tier.id)}
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </>
                                  )}
                                  {index === 0 && (
                                    <span className="ep-loc-row__actions">
                                      <button
                                        type="button"
                                        className="ep-btn ep-btn--primary ep-btn--tiny"
                                        onClick={addPriceTier}
                                      >
                                        <Plus size={11} />
                                        新增
                                      </button>
                                      <span className="ep-muted">{priceTiers.length}/4</span>
                                    </span>
                                  )}
                                  {rangeInvalid && (
                                    <span className="ep-hint is-warn">
                                      最少 {tierMin} 件
                                    </span>
                                  )}
                                </div>
                                );
                              })}
                            </div>

                            <div className="ep-stack-field">
                              <span className="ep-field__label">有效期</span>
                              <SelectBox placeholder="请选择" />
                            </div>
                            </div>
                          </Section>

                        <Section title="定制商品" required innerRef={setSectionRef('custom')}>
                          <div className="ep-field" data-annotation-id="custom-config">
                            <span className="ep-field__label">是否定制商品</span>
                            <Radio
                              label="否"
                              name="custom"
                              checked={!customEnabled}
                              onChange={() => setCustomEnabled(false)}
                            />
                            <Radio
                              label="是"
                              name="custom"
                              checked={customEnabled}
                              onChange={() => setCustomEnabled(true)}
                            />
                          </div>
                          {customEnabled && (
                            <div className="ep-custom-config">
                              <div className="ep-custom-line">
                                <span className="ep-custom-line__label">
                                  <Req />定制选项
                                </span>
                                <div className="ep-check-group">
                                  {CUSTOM_TYPE_OPTIONS.map((name) => (
                                    <Checkbox
                                      key={name}
                                      label={name}
                                      checked={customTypes.includes(name)}
                                      onChange={() => toggleCustomType(name)}
                                    />
                                  ))}
                                </div>
                              </div>
                              <div className="ep-custom-line">
                                <span className="ep-custom-line__label">
                                  <Req />定制商品备货期
                                </span>
                                <Stepper
                                  value={customConfig.leadTime}
                                  onChange={(next) => updateCustomConfig({ leadTime: next })}
                                />
                                <span className="ep-custom-line__unit">个工作日（1–35）</span>
                                <span className="ep-custom-line__label ep-custom-line__label--gap">
                                  <Req />客户单次购买量
                                </span>
                                <Stepper
                                  value={customConfig.minQty}
                                  onChange={(next) => updateCustomConfig({ minQty: next })}
                                />
                                <span className="ep-custom-line__unit">–</span>
                                <Stepper
                                  value={customConfig.maxQty}
                                  onChange={(next) => updateCustomConfig({ maxQty: next })}
                                />
                                <span className="ep-custom-line__unit">件</span>
                              </div>
                            </div>
                          )}
                        </Section>

                        <Section
                          title="价格 USD"
                          count={`SKU 数量 ${visibleSkuRows.length}`}
                          required
                          innerRef={setSectionRef('price')}
                          extra={
                            <span className="ep-sku-head-actions">
                              <button
                                type="button"
                                className="ep-btn ep-btn--default"
                                onClick={() => setPidOpen(true)}
                              >
                                <Pencil size={12} />
                                编辑Pid编码
                              </button>
                              <PriceSubmitButton onToast={showToast} />
                            </span>
                          }
                        >
                          <div className="ep-table-wrap">
                            <table className="ep-sku-table" style={{ minWidth: skuTableMinWidth }}>
                              <colgroup>
                                {skuTableColumns.map((width, index) => (
                                  <col key={index} style={{ width }} />
                                ))}
                              </colgroup>
                              <thead>
                                <tr className="ep-sku-head">
                                  {(specEnabled.color || specEnabled.option) && <th>图片</th>}
                                  {specEnabled.color && (
                                    <th>
                                      <span className="ep-sku-head__est">
                                        Color（颜色）
                                        <SkuFilterButton
                                          label="颜色"
                                          values={colorFilterOptions}
                                          selected={activeColorFilter}
                                          onChange={setSkuColorFilter}
                                        />
                                      </span>
                                    </th>
                                  )}
                                  {specEnabled.option && (
                                    <th>
                                      <span className="ep-sku-head__est">
                                        Options
                                        <SkuFilterButton
                                          label="规格"
                                          values={optionFilterOptions}
                                          selected={activeOptionFilter}
                                          onChange={setSkuOptionFilter}
                                        />
                                      </span>
                                    </th>
                                  )}
                                  {viewLocations.length > 0 && (
                                    <th>
                                      <span className="ep-sku-head__est">
                                        备货地
                                        <SkuFilterButton
                                          label="备货地"
                                          values={tableLocations.map((location) => location.country)}
                                          selected={activeLocFilter}
                                          onChange={setSkuLocFilter}
                                        />
                                      </span>
                                    </th>
                                  )}
                                  <th>
                                    <button
                                      type="button"
                                      className="ep-sku-head__edit"
                                      onClick={() => setBatchField('saleStatus')}
                                    >
                                      销售状态
                                      <Pencil size={12} />
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      type="button"
                                      className="ep-sku-head__edit"
                                      onClick={() => setBatchField('retailPrice')}
                                    >
                                      实际收入（USD）
                                      <Pencil size={12} />
                                    </button>
                                  </th>
                                  <th>
                                    <span className="ep-sku-head__est">
                                      买家价格
                                      <SkuHeadTip
                                        label="买家价格说明"
                                        text="若与卖家后台有差异，以卖家后台为准"
                                      />
                                    </span>
                                  </th>
                                  {viewLocations.length > 0 && (
                                    <th>备货数量</th>
                                  )}
                                  <th>
                                    <button
                                      type="button"
                                      className="ep-sku-head__edit"
                                      onClick={() => setBatchField('skuCode')}
                                    >
                                      SKU编码
                                      <Pencil size={12} />
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      type="button"
                                      className="ep-sku-head__edit"
                                      onClick={() => setBatchField('packageWeight')}
                                    >
                                      重量
                                      <Pencil size={12} />
                                    </button>
                                  </th>
                                  <th>
                                    <button
                                      type="button"
                                      className="ep-sku-head__edit"
                                      data-annotation-id="purchase-price"
                                      onClick={() => setBatchField('purchasePrice')}
                                    >
                                      采集价/采购价（RMB）
                                      <Pencil size={12} />
                                    </button>
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {visibleSkuRows.length === 0 && (
                                  <tr className="ep-sku-row">
                                    <td className="ep-sku-empty" colSpan={skuTableColumns.length}>
                                      没有符合筛选条件的 SKU
                                    </td>
                                  </tr>
                                )}
                                {visibleSkuRows.map((row) => {
                                  const locs: Array<StockLocation | null> = viewLocations.length
                                    ? viewLocations
                                    : [null];
                                  return (
                                    <React.Fragment key={row.row}>
                                      {locs.map((location, index) => (
                                        <tr
                                          className={index === 0 ? 'ep-sku-row' : 'ep-sku-row is-cont'}
                                          key={`${row.row}-${location?.id ?? 'base'}`}
                                        >
                                          {index === 0 && (specEnabled.color || specEnabled.option) && (
                                            <td className="ep-sku-img-cell" rowSpan={locs.length}>
                                              <span className="ep-sku-img">
                                                <img src={row.img} alt="" />
                                              </span>
                                            </td>
                                          )}
                                          {index === 0 && specEnabled.color && (
                                            <td className="ep-sku-text" rowSpan={locs.length}>
                                              {row.color}
                                            </td>
                                          )}
                                          {index === 0 && specEnabled.option && (
                                            <td className="ep-sku-text" rowSpan={locs.length}>
                                              {row.option}
                                            </td>
                                          )}
                                          {location && (
                                            <td className="ep-sku-locname">{location.country}</td>
                                          )}
                                          <td>
                                            <SelectBox
                                              value={row.saleStatus === 1 ? '可销售' : '不可销售'}
                                              className="ep-sku-select"
                                            />
                                          </td>
                                          <td>
                                            <Stepper
                                              value={rowPriceOf(row, location ?? undefined)}
                                              step={0.01}
                                              precision={2}
                                              onChange={(next) =>
                                                location
                                                  ? setSkuLocPrice(row.row, location.id, next)
                                                  : updateSku(row.row, { retailPrice: next })
                                              }
                                            />
                                          </td>
                                          <td className="ep-sku-cell--readonly">
                                            {buyerPriceOf(rowPriceOf(row, location ?? undefined))}
                                          </td>
                                          {location && (
                                            <td>
                                              <Stepper
                                                value={skuSplits[row.row]?.[location.id] ?? '0'}
                                                step={1}
                                                precision={0}
                                                onChange={(next) => setSkuLocQty(row.row, location.id, next)}
                                              />
                                            </td>
                                          )}
                                          <td>
                                            <input
                                              className="ep-sku-input"
                                              value={rowCodeOf(row, location ?? undefined)}
                                              onChange={(event) =>
                                                location
                                                  ? setSkuLocCode(row.row, location.id, event.target.value)
                                                  : updateSku(row.row, { skuCode: event.target.value })
                                              }
                                            />
                                          </td>
                                          {index === 0 && (
                                            <td rowSpan={locs.length}>
                                              <Stepper
                                                value={row.packageWeight}
                                                step={0.001}
                                                precision={3}
                                                onChange={(next) => updateSku(row.row, { packageWeight: next })}
                                              />
                                            </td>
                                          )}
                                          {index === 0 && (
                                            <td rowSpan={locs.length}>
                                              <Stepper
                                                value={row.purchasePrice}
                                                step={0.01}
                                                precision={2}
                                                onChange={(next) => updateSku(row.row, { purchasePrice: next })}
                                              />
                                            </td>
                                          )}
                                        </tr>
                                      ))}
                                    </React.Fragment>
                                  );
                                })}
                                {customEnabled && visibleSkuRows.length > 0 && (
                                  <tr className="ep-sku-row ep-sku-row--custom">
                                    {(specEnabled.color || specEnabled.option) && (
                                      <td
                                        className="ep-sku-custom-label"
                                        colSpan={
                                          (specEnabled.color || specEnabled.option ? 1 : 0) +
                                          (specEnabled.color ? 1 : 0) +
                                          (specEnabled.option ? 1 : 0)
                                        }
                                      >
                                        <span className="ep-sku-custom-tag">客户定制商品</span>
                                      </td>
                                    )}
                                    {viewLocations.length > 0 && (
                                      <td className="ep-sku-cell--readonly">-</td>
                                    )}
                                    <td>
                                      {!(specEnabled.color || specEnabled.option) && (
                                        <span className="ep-sku-custom-tag">客户定制商品</span>
                                      )}
                                      <MiniSelect
                                        value={customConfig.saleStatus === 1 ? '可销售' : '不可销售'}
                                        options={['可销售', '不可销售']}
                                        className="ep-sku-select"
                                        onChange={(next) =>
                                          updateCustomConfig({ saleStatus: next === '可销售' ? 1 : 0 })
                                        }
                                      />
                                    </td>
                                    <td>
                                      <Stepper
                                        value={customConfig.price}
                                        step={0.01}
                                        precision={2}
                                        onChange={(next) => updateCustomConfig({ price: next })}
                                      />
                                    </td>
                                    <td className="ep-sku-cell--readonly">
                                      {buyerPriceOf(customConfig.price)}
                                    </td>
                                    {viewLocations.length > 0 && (
                                      <td className="ep-sku-cell--readonly">-</td>
                                    )}
                                    <td>
                                      <input
                                        className="ep-sku-input"
                                        value={customConfig.skuCode}
                                        placeholder="SKU编码"
                                        onChange={(event) =>
                                          updateCustomConfig({ skuCode: event.target.value })
                                        }
                                      />
                                    </td>
                                    <td className="ep-sku-cell--readonly">-</td>
                                    <td className="ep-sku-cell--readonly">-</td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </Section>

                        <div className="ep-split">
                          <Section title="服务" className="ep-section--split" innerRef={setSectionRef('service')}>
                            <div className="ep-stack-field">
                              <span className="ep-field__label">商品分级管理</span>
                              <div className="ep-radio-group">
                                <Radio label="成人属性" name="adult" />
                                <Radio label="非成人属性" name="adult" />
                              </div>
                            </div>
                            <div className="ep-inline-field">
                              <span className="ep-field__label">线上分组</span>
                              <SelectBox placeholder="请选择线上分组" />
                            </div>
                            <div className="ep-inline-field">
                              <span className="ep-field__label">运费模板</span>
                              <SelectBox placeholder="请选择运费模板" />
                            </div>
                            <div className="ep-inline-field">
                              <span className="ep-field__label">售后模板</span>
                              <SelectBox placeholder="请选择售后模板" />
                            </div>
                            <div className="ep-inline-field">
                              <span className="ep-field__label">尺码模板</span>
                              <SelectBox value={sizeTplValue} placeholder="请选择尺码模板" />
                              <button
                                type="button"
                                className="ep-new-btn"
                                onClick={() => setSizeTplCreateOpen(true)}
                              >
                                新建
                              </button>
                            </div>
                            <button type="button" className="ep-sync-btn">
                              同步
                            </button>
                          </Section>

                          <Section title="重量/包装" required className="ep-section--split" innerRef={setSectionRef('weight')}>
                            <div className="ep-stack-field">
                              <span className="ep-field__label">包装后重量</span>
                              <div className="ep-weight-line">
                                <Stepper />
                                <span className="ep-unit">公斤/件</span>
                              </div>
                            </div>
                            <div className="ep-weight-tier" data-annotation-id="weight-tier-config">
                              <div className="ep-weight-tier__head">
                                <span className="ep-weight-tier__title">阶梯重量</span>
                                <span className="ep-weight-tier__actions">
                                  <span data-annotation-id="weight-custom-toggle">
                                    <Switch
                                      checked={customWeight}
                                      onChange={() => setCustomWeight((prev) => !prev)}
                                      label="自定义重量"
                                    />
                                  </span>
                                </span>
                              </div>
                              {customWeight && (
                                <>
                                  <div className="ep-weight-tier__row">
                                    <span className="ep-weight-tier__label">
                                      <Req />
                                      基本数量
                                    </span>
                                    <Stepper value={weightBaseQty} onChange={setWeightBaseQty} unit="件" />
                                  </div>
                                  <div className="ep-weight-tier__row">
                                    <span className="ep-weight-tier__label">
                                      <Req />
                                      阶梯数量
                                    </span>
                                    <Stepper value={weightStepQty} onChange={setWeightStepQty} unit="件" />
                                  </div>
                                  <div className="ep-weight-tier__row">
                                    <span className="ep-weight-tier__label">
                                      <Req />
                                      阶梯重量
                                    </span>
                                    <Stepper
                                      value={weightStepWeight}
                                      onChange={setWeightStepWeight}
                                      step={0.01}
                                      precision={2}
                                      unit="公斤"
                                    />
                                  </div>
                                  {weightBaseQty && weightStepQty && weightStepWeight ? (
                                    <div className="ep-weight-tier__hint">
                                      {`超过 ${weightBaseQty} 件后，每满 ${weightStepQty} 件加 ${weightStepWeight} 公斤`}
                                    </div>
                                  ) : null}
                                </>
                              )}
                            </div>
                            <span className="ep-field__label">包装尺寸</span>
                            <div className="ep-size-line">
                              <Stepper />
                              <span className="ep-hint">长 CM</span>
                            </div>
                            <div className="ep-size-line">
                              <Stepper />
                              <span className="ep-hint">宽 CM</span>
                            </div>
                            <div className="ep-size-line">
                              <Stepper />
                              <span className="ep-hint">高 CM</span>
                            </div>
                          </Section>
                        </div>

                        <Section
                          title="货源/系统信息"
                          count="1/20"
                          innerRef={setSectionRef('source')}
                        >
                            <div className="ep-stack-field">
                              <span className="ep-field__label">货源1</span>
                              <div className="ep-inline-actions">
                                <SelectBox placeholder="请选择来源网站" />
                                <SelectBox placeholder="请选择" />
                              </div>
                            </div>
                            <div className="ep-inline-actions">
                              <button type="button" className="ep-btn ep-btn--primary ep-btn--tiny">
                                <Plus size={11} />
                                新增
                              </button>
                            </div>
                            <div className="ep-inline-field">
                              <span className="ep-field__label">父sku</span>
                              <input className="ep-input" placeholder="请输入父sku" />
                            </div>
                            <div className="ep-inline-field">
                              <span className="ep-field__label">标签</span>
                              <button type="button" className="ep-tag-btn" aria-label="编辑标签">
                                <Pencil size={14} />
                              </button>
                            </div>
                          </Section>
                      </div>
                    </div>
                  </div>
                ) : tab === 'detail' ? (
                  <div className="ep-editor">
                    <div className="ep-quill-bar">
                      <span className="ep-quill-group">
                        <button type="button" className="ep-quill-btn ep-quill-btn--b">B</button>
                        <button type="button" className="ep-quill-btn ep-quill-btn--i">I</button>
                        <button type="button" className="ep-quill-btn ep-quill-btn--u">U</button>
                      </span>
                      <span className="ep-quill-group">
                        <button type="button" className="ep-quill-btn ep-quill-btn--wide">
                          默认大小
                          <ChevronDown size={10} />
                        </button>
                        <button type="button" className="ep-quill-btn">
                          <span className="ep-quill-color" />
                        </button>
                        <button type="button" className="ep-quill-btn">
                          <List size={15} />
                        </button>
                        <button type="button" className="ep-quill-btn">
                          <span className="ep-quill-ol">1.</span>
                        </button>
                        <button type="button" className="ep-quill-btn">
                          <span className="ep-quill-align" />
                        </button>
                        <button type="button" className="ep-quill-btn">
                          <ImageIcon size={15} />
                        </button>
                        <button type="button" className="ep-quill-btn">
                          <span className="ep-quill-clear">T</span>
                        </button>
                      </span>
                      <button type="button" className="ep-btn ep-btn--default" onClick={() => setRelateOpen(true)}>
                        插入产品模板
                      </button>
                      <div className="ep-quill-right">
                        <div className="ep-tpl-select">
                          <input readOnly placeholder="选择已有详情模板快速替换" />
                          <ChevronDown size={12} />
                        </div>
                        <button type="button" className="ep-btn ep-btn--primary-plain">
                          创建详情模板
                        </button>
                        <button type="button" className="ep-btn ep-btn--default">
                          管理详情模板
                        </button>
                      </div>
                    </div>
                    <div className="ep-editor-scroll">
                      <div className="ep-editor-page">
                        <img src={detail1} alt="" />
                        <p>DESCRIPTION</p>
                        <p className="ep-editor-strong ep-editor-red">4GB RAM+64GBROM or 4GB+128GB SHOW 5G 16+1TB</p>
                        <p className="ep-editor-strong">Shipping</p>
                        <p>US warehouse logistics: UPS or USPS or FedEx</p>
                        <p>Order 10pcs or more, shipping from China, Fedex/UPS express shipping, free shipping.</p>
                        <p>Please choose the corresponding warehouse to send your parcel when ordering!</p>
                        <p>Products will be shipped within 24-48 hours after you place your order.</p>
                        <p>You can expect to receive your package in about 7-10 days.</p>
                        <p>In order to deliver goods smoothly and quickly, we may choose other delivery methods to deliver goods.</p>
                        <p>The product quality will be carefully checked before shipping and the package will be packed tightly to avoid damage during shipping.</p>
                        <p className="ep-editor-strong">Returns and refunds</p>
                        <p>We do not accept any unreasonable refunds from customers</p>
                        <p>All products are 100% strictly inspected and properly packed before shipment.</p>
                        <img src={detail2} alt="" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="ep-log">
                    <div className="ep-log__empty">
                      <FileText size={28} />
                      <span>暂无编辑日志</span>
                    </div>
                  </div>
                )}
              </main>
            </div>

            <footer className="ep-footer">
              <button type="button" className="ep-fbtn ep-fbtn--close" onClick={handleClose}>
                关闭
              </button>
              <ComplianceEntry
                checking={compliance.checking}
                checkingBadge={complianceChecking || compliance.checking}
                hasRecord={compliance.hasRecord}
                passed={compliance.items.every((item) => item.outcome.status === 'pass')}
                items={compliance.items}
                onDetect={() => {
                  setComplianceChecking(false);
                  compliance.detect(() => {
                    setComplianceOpen(true);
                  });
                }}
                onViewRecords={() => {
                  setComplianceOpen(true);
                }}
              />
              <button
                type="button"
                className="ep-fbtn ep-fbtn--outline"
                onClick={() => showToast('保存成功', undefined, 'success')}
              >
                保存
              </button>
              <button
                type="button"
                className="ep-fbtn ep-fbtn--primary"
                onClick={() => validateAndPublish('已保存并发布')}
              >
                <Send size={16} />
                保存并发布
              </button>
            </footer>
          </div>
        </div>
      </div>
      {batchAddKey && (
        <BatchAddSpecValueDialog
          templates={specTemplates}
          onTemplatesChange={setSpecTemplates}
          onClose={() => setBatchAddKey(null)}
          onConfirm={(items) => addBatchSpecValues(batchAddKey, items)}
        />
      )}
      {batchTextOpen && (
        <BatchEditSpecTextDialog
          specs={[
            ...(specEnabled.color ? [{ key: 'color' as const, label: 'Color（颜色）' }] : []),
            ...(specEnabled.option ? [{ key: 'option' as const, label: 'Options' }] : []),
          ]}
          onClose={() => setBatchTextOpen(false)}
          onConfirm={applyBatchSpecText}
          onToast={showToast}
        />
      )}
      {deleteSkuKey && (
        <DeleteSkuConfirmDialog
          specLabel={specLabelOf(deleteSkuKey)}
          count={specPicked[deleteSkuKey].length}
          onCancel={() => setDeleteSkuKey(null)}
          onConfirm={confirmDeleteSku}
        />
      )}
      {deleteSpecKey && (
        <DeleteSpecConfirmDialog
          specLabel={specLabelOf(deleteSpecKey)}
          valueCount={specValueNames[deleteSpecKey].length}
          last={!specEnabled[deleteSpecKey === 'color' ? 'option' : 'color']}
          onCancel={() => setDeleteSpecKey(null)}
          onConfirm={confirmDeleteSpec}
        />
      )}
      {specValueEditor && (
        <SpecValueEditDialog
          value={specValueEditor.text}
          error={specValueEditor.error}
          systemOptions={specValueEditor.key === 'color' ? SYSTEM_COLOR_OPTIONS : undefined}
          existing={specValueNames[specValueEditor.key].filter(
            (_, itemIndex) => itemIndex !== specValueEditor.index,
          )}
          onChange={(text) =>
            setSpecValueEditor((prev) => (prev ? { ...prev, text, error: null } : prev))
          }
          onClear={() => setSpecValueEditor((prev) => (prev ? { ...prev, text: '' } : prev))}
          onClose={() => setSpecValueEditor(null)}
          onConfirm={confirmSpecValueEdit}
        />
      )}
      {systemValueDialogKey && (
        <SystemSpecValueDialog
          specName="Color（颜色）"
          options={SYSTEM_COLOR_OPTIONS}
          existing={specValueList(systemValueDialogKey).map((item) => item.name)}
          onClose={() => setSystemValueDialogKey(null)}
          onConfirm={(names) => {
            setSpecValueNames((map) => ({ ...map, color: [...map.color, ...names] }));
            setSystemValueDialogKey(null);
          }}
          onToast={showToast}
        />
      )}
      {imageDialogKey && (
        <SkuImageUpdateDialog
          values={specValueList(imageDialogKey).map((item) => ({
            name: item.name,
            image: specImages[imageDialogKey][item.name],
          }))}
          onClose={() => setImageDialogKey(null)}
          onConfirm={(next) => applySkuImages(imageDialogKey, next)}
          onToast={showToast}
        />
      )}
      {batchField && (
        <SkuBatchEditDialog
          field={batchField}
          rows={visibleSkuRows}
          specs={batchSkuSpecs}
          onClose={() => setBatchField(null)}
          onApply={applyBatchRows}
          onToast={showToast}
        />
      )}
      {pidOpen && (
        <SkuPidEditDialog
          rows={visibleSkuRows}
          specs={batchSkuSpecs}
          onClose={() => setPidOpen(false)}
          onApply={applyBatchRows}
          onToast={showToast}
        />
      )}
      {relateOpen && (
        <RelateTemplateDialog
          selectedId={relatedTpl?.id ?? null}
          onClose={() => setRelateOpen(false)}
          onToast={showToast}
          onConfirm={(template) => {
            setRelatedTpl(template);
            setRelateOpen(false);
            showToast(`已插入产品模板「${template.name}」`);
          }}
        />
      )}
      {categoryOpen && (
        <CategorySelectDialog
          value={categoryName}
          onClose={() => setCategoryOpen(false)}
          onConfirm={(path) => {
            const currentPath = categoryName.split(/\s*[<>]\s*/).join(' > ');
            if (path.join(' > ') === currentPath) {
              setCategoryOpen(false);
              return;
            }
            setCategorySwitchPath(path);
          }}
        />
      )}
      {categorySwitchPath && (
        <CategorySwitchConfirmDialog
          targetPath={categorySwitchPath}
          sourceAvailable
          onCancel={() => setCategorySwitchPath(null)}
          onConfirm={applyCategorySwitch}
        />
      )}
      <SizeTemplateCreateDialog
        open={sizeTplCreateOpen}
        shopName={sizeTplShopName}
        categoryName={sizeTplCategoryName}
        onClose={() => setSizeTplCreateOpen(false)}
        onCreate={(created) => {
          setSizeTplValue(created.templateName);
          setSizeTplCreateOpen(false);
          showToast('尺码模板已创建', undefined, 'success');
        }}
      />
      <AiVideoDialog
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onGenerate={handleAiGenerate}
        onRequestStop={handleStopGeneration}
        failed={aiJob?.status === 'failed'}
        onRetry={handleRetryAiJob}
        onCancel={handleStopGeneration}
      />
      <ComplianceDialog
        open={complianceOpen && (compliance.hasRecord || complianceChecking)}
        checking={complianceChecking}
        items={compliance.items}
        itemPreviews={itemPreviews}
        conclusionPreview={conclusionPreview}
        retryingCode={compliance.retryingCode}
        onClose={() => {
          setComplianceOpen(false);
        }}
        onRetry={(code) => {
          // 演示态下点重检：先退出该卡片的演示状态，再跑真实重检
          if (itemPreviews[code]) setProtoDevState({ [`compliance_item_state_${code}`]: 'follow' });
          compliance.retryItem(code);
          const def = ITEM_DEFS.find((item) => item.code === code);
          if (def) showToast(`已重新检测「${def.name}」，本次消耗 xx 算力`);
        }}
        onFeedback={(code, hitIndex, feedback) => compliance.saveFeedback(code, hitIndex, feedback)}
      />
      {batchImageOpen && (
        <div className="ep-batch-layer">
          <BatchImageWhiteBg embedded onClose={() => setBatchImageOpen(false)} />
        </div>
      )}
      {imageEditor && (
        <div className="ep-image-editor-layer">
          <TemplateImageEditor
            groups={imageEditor.groups}
            initialImageId={imageEditor.activeId}
            onClose={() => setImageEditor(null)}
            onReplace={replaceEditorImage}
          />
        </div>
      )}
      {batchTaskNoticeOpen && (
        <div
          className="ep-confirm-mask"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setBatchTaskNoticeOpen(false);
          }}
        >
          <div className="ep-confirm" role="dialog" aria-modal="true" aria-label="后台任务处理中">
            <button
              type="button"
              className="ep-confirm__close"
              aria-label="关闭"
              onClick={() => setBatchTaskNoticeOpen(false)}
            >
              ×
            </button>
            <h4 className="ep-confirm__title">有批量美图任务正在后台处理</h4>
            <p className="ep-confirm__text">
              当前有批量美图任务正在进行，建议等任务完成后再进行批量美图处理，避免重复处理消耗算力。您可以打开任务管理器查看处理进度，或先编辑商品的其他信息。
            </p>
            <div className="ep-confirm__actions">
              <button
                type="button"
                className="ep-btn ep-btn--default"
                onClick={() => setBatchTaskNoticeOpen(false)}
              >
                编辑商品其他信息
              </button>
              <button
                type="button"
                className="ep-btn ep-btn--default"
                onClick={() => {
                  setBatchTaskNoticeOpen(false);
                  setBatchImageOpen(true);
                }}
              >
                打开批量美图
              </button>
              <button
                type="button"
                className="ep-btn ep-btn--primary"
                onClick={() => {
                  setBatchTaskNoticeOpen(false);
                  setTaskManagerOpen(true);
                }}
              >
                打开任务管理器
              </button>
            </div>
          </div>
        </div>
      )}
      {taskManagerOpen && (
        <div className="ep-task-layer">
          <TaskManagerDialog embedded initialTab="batch-image" onClose={() => setTaskManagerOpen(false)} />
        </div>
      )}
      {showAnnotations && (
        <AnnotationViewer
          source={annotationSourceDocument as unknown as AnnotationSourceDocument}
          options={{
            currentPageId: (() => {
              const hashPageId = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('page');
              const searchPageId = new URLSearchParams(window.location.search.replace(/^\?/, '')).get('page');
              const pageId = hashPageId || searchPageId;
              return typeof pageId === 'string' && /^[a-z0-9-]+$/u.test(pageId)
                ? pageId
                : 'edit-product-dialog-v2';
            })(),
            onDirectoryRoute: (node) => {
              if (typeof node.route === 'string' && /^[a-z0-9-]+$/u.test(node.route)) {
                window.location.hash = `page=${node.route}`;
              }
            },
            toolbarEdge: 'right',
            showToolbar: true,
            showThemeToggle: true,
            showColorFilter: true,
            emptyWhenNoData: true,
          }}
        />
      )}
    </>
  );
}

export default function EditProductLauncher() {
  const [active, setActive] = useState<'pre' | 'post' | null>(null);
  return (
    <div className="clm-launcher">
      <div className="clm-launcher__card">
        <h1 className="clm-launcher__title">编辑产品弹窗</h1>
        <p className="clm-launcher__desc">选择要打开的编辑产品弹窗，两个弹窗分别对应认领前与认领后的编辑场景。</p>
        <div className="clm-launcher__actions">
          <button type="button" className="clm-launcher__btn is-primary" onClick={() => setActive('pre')}>
            打开认领前弹窗
          </button>
          <button type="button" className="clm-launcher__btn" onClick={() => setActive('post')}>
            打开认领后弹窗
          </button>
        </div>
        <div className="clm-launcher__hint">
          <div>
            <b>认领前弹窗</b>：认领中心列表 → 编辑产品
          </div>
          <div>
            <b>认领后弹窗</b>：我的商品 → 编辑产品
          </div>
        </div>
      </div>
      {active === 'pre' && <ClaimProductDialog onClose={() => setActive(null)} />}
      {active === 'post' && <EditProductDialogV2 onClose={() => setActive(null)} />}
    </div>
  );
}
