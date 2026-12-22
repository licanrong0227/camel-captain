/**
 * @name AI克隆弹窗 - 我的商品
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Edit2, Trash2, Info } from 'lucide-react';
import { AnnotationViewer, type AnnotationSourceDocument } from '@axhub/annotation';
import annotationSourceDocument from './annotation-source.json';
import mainSample1 from './assets/main-image-sample-1.png';
import nav1 from './assets/products/nav-1.jpg';
import nav2 from './assets/products/nav-2.jpg';
import nav3 from './assets/products/nav-3.jpg';
import nav4 from './assets/products/nav-4.jpg';
import nav5 from './assets/products/nav-5.png';
import nav6 from './assets/products/nav-6.jpg';
import nav7 from './assets/products/nav-7.jpg';
import nav8 from './assets/products/nav-8.png';
import nav9 from './assets/products/nav-9.jpg';
import nav10 from './assets/products/nav-10.jpg';
import './style.css';
import './sku-select.css';

const STORES = ['sneakerhub8', 'clothes', '鞋子', '包包'];
const PRODUCT_COUNT = 10;

const SKU_COLORS = [
  { name: 'Black', hex: '#303133' },
  { name: 'White', hex: '#ffffff' },
  { name: 'Grey', hex: '#909399' },
  { name: 'Brown', hex: '#8b5a2b' },
];
const SKU_OPTIONS = ['EU 40', 'EU 41', 'EU 42', 'EU 43'];

const CLONE_PRODUCTS = [
  { id: 1, title: 'Hot Selling S26 5G Smartphone 16GB+1TB Unlocked Android HD Camera GPS Dual SIM Cheap Mobile Phone S25 Ultra', thumb: nav1 },
  { id: 2, title: 'Running Shoes Men Star Emblem Low Top Lace Suede Look Skate Sneakers Grey Purple Daily Commute Casual Streetwear', thumb: nav2 },
  { id: 3, title: 'see see10niuzi Running Shoes Star Emblem Low Top Lace Suede Look Skate Sneakers Grey Purple Daily Wear For Men sese10xixi', thumb: nav3 },
  { id: 4, title: 'Running Shoes Men Grey Purple Star Applique Low Top Lace Suede Look Skate Sneakers Daily Commute Casual Streetwear', thumb: nav4 },
  { id: 5, title: 'Running Shoe Classic Star Motif Low Top Lace Suede Look Skate Sneakers Grey Purple Daily Commute Casual Streetwear For Men', thumb: nav5 },
  { id: 6, title: 'see10niuzi Purple Skate Sneakers Emblem Star Low Look Grey Men Running Daily Shoes see For Suede Lace Top Wear s', thumb: nav6 },
  { id: 7, title: 'Running Shoe Grey Purple Star Low Top Lace Suede Look Skate Sneakers Daily Commute Casual Streetwear For Men', thumb: nav7 },
  { id: 8, title: 'Running Shoe Classic Star Motif Low Top Lace Suede Look Skate Sneakers Grey Purple Daily Commute Casual Streetwear For Men', thumb: nav8 },
  { id: 9, title: 'see10niuzi Purple Skate Sneakers Emblem Star Low Look Grey Men Running Daily Shoes see For Suede Lace Top Wear s', thumb: nav9 },
  { id: 10, title: 'Running Shoe Grey Purple Star Low Top Lace Suede Look Skate Sneakers Daily Commute Casual Streetwear For Men', thumb: nav10 },
];

type SkuTagSpec = 'color' | 'option';
type SkuTag = { id: string; spec: SkuTagSpec; values: string[]; name: string };
type SpecPick = { color?: string[]; option?: string[] };
type SkuSelection = Partial<Record<number, SpecPick>>;

const SPEC_VALUES: Record<SkuTagSpec, string[]> = {
  color: SKU_COLORS.map((item) => item.name),
  option: SKU_OPTIONS,
};

const TOTAL_SKU_COUNT = CLONE_PRODUCTS.length * SKU_COLORS.length * SKU_OPTIONS.length;

const buildDefaultTags = (productId: number): SkuTag[] => [
  { id: `${productId}-t1`, spec: 'color', values: ['Black', 'Brown'], name: '主推色' },
  { id: `${productId}-t2`, spec: 'color', values: ['White'], name: '清仓色' },
  { id: `${productId}-t3`, spec: 'option', values: ['EU 41', 'EU 42'], name: '热卖尺码' },
];

const PRODUCT_TAGS: Record<number, SkuTag[]> = Object.fromEntries(
  CLONE_PRODUCTS.map((product) => [product.id, buildDefaultTags(product.id)]),
);

type UploadedImage = { id: string; url: string; name: string; width: number; height: number };

const IconClose = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const IconSearch = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="7" cy="7" r="4.6" stroke="currentColor" strokeWidth="1.4" />
    <path d="M10.6 10.6L14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const PictureIcon = () => (
  <svg width="62" height="62" viewBox="0 0 24 24" fill="none" stroke="#c0c4cc" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);

const Checkbox = ({
  checked,
  indeterminate = false,
  onChange,
  className = '',
  dataAnnotationId,
  children,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  className?: string;
  dataAnnotationId?: string;
  children: React.ReactNode;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <label className={`acd-check${checked ? ' is-checked' : ''}${className ? ` ${className}` : ''}`} data-annotation-id={dataAnnotationId}>
      <input
        ref={inputRef}
        type="checkbox"
        className="acd-check__input"
        checked={checked}
        onChange={onChange}
      />
      <span className="acd-check__box" />
      <span className="acd-check__text">{children}</span>
    </label>
  );
};

const Switch = ({ checked, onChange, ariaLabel }: { checked: boolean; onChange: () => void; ariaLabel: string }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    className={`acd-switch${checked ? ' is-on' : ''}`}
    onClick={onChange}
  />
);

const Radio = ({ checked, onChange, disabled = false, children }: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) => (
  <label className={`acd-radio${checked ? ' is-checked' : ''}${disabled ? ' is-disabled' : ''}`}>
    <input
      type="radio"
      className="acd-radio__input"
      checked={checked}
      disabled={disabled}
      onChange={() => { if (!disabled) onChange(); }}
    />
    <span className="acd-radio__box" />
    <span className="acd-radio__text">{children}</span>
  </label>
);

const AI_KEYWORDS_MAX = 70;

const AiKeywordField = ({ value, onChange }: { value: string; onChange: (next: string) => void }) => (
  <div className="acd-ai" data-annotation-id="config-title-ai-keywords">
    <div className="acd-ai__field">
      <span className="acd-ai__label">指定包含关键词</span>
      <div className="acd-ai__control">
        <input
          type="text"
          className="acd-ai__input"
          value={value}
          maxLength={AI_KEYWORDS_MAX}
          placeholder="多个关键词用逗号分隔"
          onChange={(event) => onChange(event.target.value)}
        />
        <span className={`acd-ai__count${value.length >= AI_KEYWORDS_MAX ? ' is-limit' : ''}`}>
          {value.length}/{AI_KEYWORDS_MAX}
        </span>
      </div>
    </div>
    <p className="acd-ai__hint">让AI生成标题时包含指定的关键词</p>
  </div>
);

type WatermarkType = 'text' | 'store' | 'image';
type WatermarkAngle = 'horizontal' | 'left' | 'right';
type IconBackground = 'white' | 'transparent' | 'original';
type WatermarkTemplateType = '公共' | '专属';
type WatermarkSnapshot = Omit<WatermarkState, 'templateId'>;
type WatermarkTemplate = { id: string; name: string; type: WatermarkTemplateType; snapshot: WatermarkSnapshot };

interface WatermarkState {
  templateId: string;
  type: WatermarkType;
  text: string;
  fontSize: number;
  opacity: number;
  imageUrl: string;
  size: number;
  position: string;
  angle: WatermarkAngle;
  iconBg: IconBackground;
}

const DEMO_STORE_NAME = '店铺名称';

const WATERMARK_TEMPLATES: WatermarkTemplate[] = [
  {
    id: 'tpl-1',
    name: '主图水印',
    type: '公共',
    snapshot: { type: 'text', text: '主图水印', fontSize: 24, opacity: 80, imageUrl: '', size: 80, position: 'topLeft', angle: 'horizontal', iconBg: 'white' },
  },
  {
    id: 'tpl-2',
    name: '店铺水印',
    type: '公共',
    snapshot: { type: 'store', text: '', fontSize: 28, opacity: 80, imageUrl: '', size: 80, position: 'topLeft', angle: 'horizontal', iconBg: 'white' },
  },
  {
    id: 'tpl-3',
    name: '浅色水印',
    type: '专属',
    snapshot: { type: 'text', text: '浅色水印', fontSize: 20, opacity: 50, imageUrl: '', size: 80, position: 'topLeft', angle: 'horizontal', iconBg: 'white' },
  },
];

const WATERMARK_POSITIONS = [
  { key: 'topLeft', label: '左上角' },
  { key: 'topRight', label: '右上角' },
  { key: 'bottomLeft', label: '左下角' },
  { key: 'bottomRight', label: '右下角' },
  { key: 'tile', label: '平铺' },
];

const WATERMARK_ANGLES: { key: WatermarkAngle; label: string }[] = [
  { key: 'horizontal', label: '横向' },
  { key: 'left', label: '向左倾斜' },
  { key: 'right', label: '向右倾斜' },
];

const BUILTIN_ICON_FILES = import.meta.glob('./assets/builtin-icons/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const BUILTIN_ICON_CATEGORIES = [
  { zh: '快速送达', en: 'Fast Delivery' },
  { zh: '热卖爆款', en: 'Best Seller' },
  { zh: '超值特价', en: 'Super Price' },
  { zh: '热销', en: 'Hot Sale' },
  { zh: '新品上市', en: 'New Arrival' },
  { zh: '24 小时', en: '24 Hours' },
  { zh: '热门', en: 'Hot!' },
  { zh: '赠鞋带、赠袜、吊牌', en: 'Extra Laces + Free Socks + TAG' },
  { zh: '含鞋盒', en: 'With Box' },
  { zh: '袜子', en: 'Sock' },
  { zh: '24 小时发货', en: '24 Hours Shipping' },
  { zh: '优质品质', en: 'Best Quality' },
  { zh: '吊牌', en: 'Tag' },
];

const BUILTIN_ICONS = BUILTIN_ICON_CATEGORIES.map((category, catIndex) => {
  const prefix = `c${String(catIndex + 1).padStart(2, '0')}-`;
  const items = Object.keys(BUILTIN_ICON_FILES)
    .filter((path) => path.includes(`/${prefix}`))
    .sort()
    .map((path) => {
      const fileName = path.split('/').pop() as string;
      return { id: fileName.replace('.png', ''), src: BUILTIN_ICON_FILES[path] };
    });
  return { key: prefix.slice(0, 3), zh: category.zh, en: category.en, name: category.zh, items };
}).filter((cat) => cat.items.length > 0);

const WATERMARK_CANVAS_SIZE = 800;

type CollageRect = { x: number; y: number; w: number; h: number };
type CollageTemplate = { key: string; count: number; cells: CollageRect[] };
type CollageShortMode = 'repeat' | 'blank' | 'skip';
type CollageFallback = 'shuffle' | 'sku' | 'watermark';

const collageGrid = (rows: number, cols: number, x0: number, y0: number, w: number, h: number): CollageRect[] => {
  const rects: CollageRect[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      rects.push({ x: x0 + (w * c) / cols, y: y0 + (h * r) / rows, w: w / cols, h: h / rows });
    }
  }
  return rects;
};

const COLLAGE_TEMPLATES: CollageTemplate[] = [
  {
    key: '4-1',
    count: 4,
    cells: [
      { x: 0, y: 0, w: 0.64, h: 1 },
      ...collageGrid(3, 1, 0.64, 0, 0.36, 1),
    ],
  },
  {
    key: '7-4',
    count: 7,
    cells: [
      { x: 0, y: 0, w: 0.76, h: 0.72 },
      ...collageGrid(3, 1, 0.76, 0, 0.24, 0.72),
      { x: 0, y: 0.72, w: 1 / 3, h: 0.28 },
      { x: 1 / 3, y: 0.72, w: 1 / 3, h: 0.28 },
      { x: 2 / 3, y: 0.72, w: 1 / 3, h: 0.28 },
    ],
  },
  {
    key: '11-1',
    count: 11,
    cells: [
      { x: 0, y: 0, w: 0.52, h: 0.36 },
      { x: 0.52, y: 0, w: 0.48, h: 0.36 },
      ...collageGrid(3, 3, 0, 0.36, 1, 0.64),
    ],
  },
  {
    key: '14-1',
    count: 14,
    cells: [
      { x: 0, y: 0, w: 0.52, h: 0.36 },
      { x: 0.52, y: 0, w: 0.48, h: 0.36 },
      ...collageGrid(4, 3, 0, 0.36, 1, 0.64),
    ],
  },
  {
    key: '16-1',
    count: 16,
    cells: [
      ...collageGrid(2, 2, 0, 0, 1, 0.5),
      ...collageGrid(3, 4, 0, 0.5, 1, 0.5),
    ],
  },
  {
    key: '19-1',
    count: 19,
    cells: [
      { x: 0, y: 0, w: 0.4, h: 0.44 },
      ...collageGrid(3, 2, 0.4, 0, 0.6, 0.44),
      ...collageGrid(3, 4, 0, 0.44, 1, 0.56),
    ],
  },
  {
    key: '20-1',
    count: 20,
    cells: [
      ...collageGrid(2, 2, 0, 0, 1, 0.5),
      ...collageGrid(4, 4, 0, 0.5, 1, 0.5),
    ],
  },
  {
    key: '23-1',
    count: 23,
    cells: [
      { x: 0, y: 0, w: 0.4, h: 0.44 },
      ...collageGrid(3, 2, 0.4, 0, 0.6, 0.44),
      ...collageGrid(4, 4, 0, 0.44, 1, 0.56),
    ],
  },
];

const transparentIconCache = new Map<string, HTMLCanvasElement>();

const createTransparentIcon = (image: HTMLImageElement, key: string): HTMLCanvasElement => {
  const cached = transparentIconCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.drawImage(image, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;
  const { width, height } = canvas;
  const visited = new Uint8Array(width * height);
  const queue: number[] = [];
  const enqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const index = y * width + x;
    if (visited[index]) return;
    visited[index] = 1;
    const offset = index * 4;
    if (pixels[offset] > 235 && pixels[offset + 1] > 235 && pixels[offset + 2] > 235) {
      queue.push(index);
    }
  };
  for (let x = 0; x < width; x += 1) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }
  while (queue.length) {
    const index = queue.pop() as number;
    pixels[index * 4 + 3] = 0;
    const x = index % width;
    const y = (index - x) / width;
    enqueue(x - 1, y);
    enqueue(x + 1, y);
    enqueue(x, y - 1);
    enqueue(x, y + 1);
  }
  ctx.putImageData(imageData, 0, 0);
  transparentIconCache.set(key, canvas);
  return canvas;
};

const drawWatermarkPreview = (
  canvas: HTMLCanvasElement,
  wm: WatermarkState,
  text: string,
  image?: HTMLImageElement | HTMLCanvasElement,
) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const S = WATERMARK_CANVAS_SIZE;
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = '#e5e6eb';
  ctx.fillRect(0, 0, S, S);
  ctx.globalAlpha = wm.opacity / 100;

  const angleRad = wm.angle === 'left' ? -Math.PI / 6 : wm.angle === 'right' ? Math.PI / 6 : 0;
  const pad = 24;

  if (wm.type !== 'image') {
    ctx.fillStyle = '#303133';
    ctx.font = `${wm.fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    if (wm.position === 'tile') {
      const textWidth = ctx.measureText(text).width;
      const stepX = textWidth + wm.fontSize * 2.5;
      const stepY = wm.fontSize * 3;
      ctx.save();
      ctx.translate(S / 2, S / 2);
      ctx.rotate(angleRad);
      let rowIndex = 0;
      for (let y = -S; y <= S; y += stepY) {
        const offset = rowIndex % 2 === 0 ? 0 : stepX / 2;
        for (let x = -S - stepX; x <= S; x += stepX) {
          ctx.fillText(text, x + offset, y);
        }
        rowIndex += 1;
      }
      ctx.restore();
    } else {
      ctx.textAlign = wm.position.endsWith('Right') ? 'right' : 'left';
      const x = wm.position.endsWith('Right') ? S - pad : pad;
      const y = wm.position.startsWith('top') ? pad + wm.fontSize / 2 : S - pad - wm.fontSize / 2;
      ctx.fillText(text, x, y);
    }
  } else if (image) {
    const width = Math.max(1, wm.size * 2);
    const height = width * ((image.height / image.width) || 1);
    const drawPlate = (x: number, y: number) => {
      if (wm.iconBg !== 'white') return;
      const radius = Math.min(width, height) * 0.08;
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + width, y, x + width, y + height, radius);
      ctx.arcTo(x + width, y + height, x, y + height, radius);
      ctx.arcTo(x, y + height, x, y, radius);
      ctx.arcTo(x, y, x + width, y, radius);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    };
    if (wm.position === 'tile') {
      ctx.save();
      ctx.translate(S / 2, S / 2);
      ctx.rotate(angleRad);
      const stepX = width + 60;
      const stepY = height + 60;
      for (let y = -S; y <= S; y += stepY) {
        for (let x = -S; x <= S; x += stepX) {
          drawPlate(x - width / 2, y - height / 2);
          ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
        }
      }
      ctx.restore();
    } else {
      const x = wm.position.endsWith('Right') ? S - width - pad : pad;
      const y = wm.position.startsWith('top') ? pad : S - height - pad;
      drawPlate(x, y);
      ctx.drawImage(image, x, y, width, height);
    }
  }

  ctx.globalAlpha = 1;
};

const WatermarkThumb = ({ wm, text, onOpen }: {
  wm: WatermarkState;
  text: string;
  onOpen: (dataUrl: string) => void;
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (wm.type === 'image' && wm.imageUrl) {
      const image = new Image();
      const render = () => {
        const source = wm.iconBg === 'transparent' ? createTransparentIcon(image, wm.imageUrl) : image;
        drawWatermarkPreview(canvas, wm, text, source);
      };
      image.onload = render;
      image.src = wm.imageUrl;
      if (image.complete) render();
      return;
    }
    drawWatermarkPreview(canvas, wm, text);
  }, [wm, text]);

  return (
    <canvas
      ref={canvasRef}
      className="acd-wm__thumb"
      width={WATERMARK_CANVAS_SIZE}
      height={WATERMARK_CANVAS_SIZE}
      title="点击查看大图"
      onClick={() => {
        const canvas = canvasRef.current;
        if (canvas) onOpen(canvas.toDataURL('image/png'));
      }}
    />
  );
};

const WatermarkSlider = ({ value, min, max, onChange, ariaLabel }: {
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
  ariaLabel: string;
}) => (
  <input
    className="acd-wm__slider"
    type="range"
    min={min}
    max={max}
    value={value}
    aria-label={ariaLabel}
    style={{ '--acd-percent': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
    onChange={(event) => onChange(Number(event.target.value))}
  />
);

const SelectCheckIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const WatermarkTemplateSelect = ({ value, templates, onChange }: {
  value: string;
  templates: WatermarkTemplate[];
  onChange: (id: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDocDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const current = templates.find((tpl) => tpl.id === value);

  return (
    <div className="acd-wm__select" ref={rootRef}>
      <button
        type="button"
        className={`acd-wm__select-trigger${open ? ' is-open' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={current ? '' : 'is-placeholder'}>{current ? current.name : '请选择'}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#c0c4cc" strokeWidth="2" strokeLinecap="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open ? (
        <div className="acd-wm__select-menu" role="listbox">
          {templates.length === 0 ? (
            <div className="acd-wm__select-empty">暂无模板</div>
          ) : templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              role="option"
              aria-selected={tpl.id === value}
              className={`acd-wm__select-option${tpl.id === value ? ' is-selected' : ''}`}
              onClick={() => { onChange(tpl.id); setOpen(false); }}
            >
              <span>{tpl.name}</span>
              {tpl.id === value ? <SelectCheckIcon /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

const UploadIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="17 8 12 3 7 8" />
    <line x1="12" y1="3" x2="12" y2="15" />
  </svg>
);

const GridIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
);

const WatermarkPanel = ({ wm, templates, onChange, onSelectTemplate, onCreateTemplate, onSaveTemplate, onManageTemplates, onChooseImage, onOpenIcons, onPreview }: {
  wm: WatermarkState;
  templates: WatermarkTemplate[];
  onChange: (patch: Partial<WatermarkState>) => void;
  onSelectTemplate: (templateId: string) => void;
  onCreateTemplate: () => void;
  onSaveTemplate: () => void;
  onManageTemplates: () => void;
  onChooseImage: () => void;
  onOpenIcons: () => void;
  onPreview: (src: string) => void;
}) => {
  const previewText = wm.type === 'store' ? DEMO_STORE_NAME : wm.text.trim() || '预览文字';
  return (
    <div className="acd-wm">
      <div className="acd-wm__row">
        <span className="acd-wm__label">水印模板</span>
        <WatermarkTemplateSelect value={wm.templateId} templates={templates} onChange={onSelectTemplate} />
        <button type="button" className="acd-wm__link" onClick={onCreateTemplate}>创建模板</button>
        <button type="button" className="acd-wm__link" onClick={onManageTemplates}>管理模板</button>
        {wm.templateId ? (
          <button type="button" className="acd-wm__link" onClick={onSaveTemplate}>保存模板</button>
        ) : null}
      </div>
      <div className="acd-wm__row">
        <span className="acd-wm__label">水印类型</span>
        <div className="acd-option-list acd-option-list--inline">
          <Radio checked={wm.type === 'text'} onChange={() => onChange({ type: 'text' })}>文字水印</Radio>
          <Radio checked={wm.type === 'store'} onChange={() => onChange({ type: 'store' })}>店铺名称水印</Radio>
          <Radio checked={wm.type === 'image'} onChange={() => onChange({ type: 'image' })}>图片水印、图标</Radio>
        </div>
      </div>

      {wm.type !== 'image' ? (
        <>
          <div className="acd-wm__row">
            <span className="acd-wm__label">水印文字</span>
            <input
              type="text"
              className="acd-wm__text"
              placeholder={wm.type === 'store' ? '自动获取克隆店铺名称' : '请输入水印文字'}
              value={wm.type === 'store' ? '' : wm.text}
              disabled={wm.type === 'store'}
              onChange={(event) => onChange({ text: event.target.value })}
            />
          </div>
          <div className="acd-wm__row">
            <span className="acd-wm__label">字号</span>
            <WatermarkSlider value={wm.fontSize} min={18} max={48} ariaLabel="水印字号" onChange={(fontSize) => onChange({ fontSize })} />
            <span className="acd-wm__value">{wm.fontSize}</span>
          </div>
        </>
      ) : (
        <>
          <div className="acd-wm__row">
            <span className="acd-wm__label">图片上传</span>
            <button type="button" className="acd-wm__upload" onClick={onChooseImage}>
              <UploadIcon />
              点击上传图片
            </button>
            <button type="button" className="acd-wm__upload acd-wm__upload--plain" onClick={onOpenIcons}>
              <GridIcon />
              内置图标
            </button>
          </div>
          <div className="acd-wm__row">
            <span className="acd-wm__label">大小</span>
            <WatermarkSlider value={wm.size} min={50} max={200} ariaLabel="水印大小" onChange={(size) => onChange({ size })} />
            <span className="acd-wm__value">{wm.size}%</span>
          </div>
        </>
      )}

      <div className="acd-wm__row">
        <span className="acd-wm__label">透明度</span>
        <WatermarkSlider value={wm.opacity} min={20} max={100} ariaLabel="水印透明度" onChange={(opacity) => onChange({ opacity })} />
        <span className="acd-wm__value">{wm.opacity}%</span>
      </div>

      <div className="acd-wm__row">
        <span className="acd-wm__label">水印位置</span>
        <div className="acd-option-list acd-option-list--inline">
          {WATERMARK_POSITIONS.map((pos) => (
            <Radio key={pos.key} checked={wm.position === pos.key} onChange={() => onChange({ position: pos.key })}>
              {pos.label}
            </Radio>
          ))}
        </div>
      </div>

      {wm.position === 'tile' ? (
        <div className="acd-wm__row">
          <span className="acd-wm__label">水印角度</span>
          <div className="acd-option-list acd-option-list--inline">
            {WATERMARK_ANGLES.map((angle) => (
              <Radio key={angle.key} checked={wm.angle === angle.key} onChange={() => onChange({ angle: angle.key })}>
                {angle.label}
              </Radio>
            ))}
          </div>
        </div>
      ) : null}

      <div className="acd-wm__row acd-wm__row--preview">
        <span className="acd-wm__label">预览</span>
        <WatermarkThumb wm={wm} text={previewText} onOpen={onPreview} />
        {wm.type === 'image' && !wm.imageUrl ? <span className="acd-wm__preview-empty">未上传图片</span> : null}
      </div>
    </div>
  );
};

const TemplateFormModal = ({
  title,
  initialName,
  initialType,
  onConfirm,
  onCancel,
}: {
  title: string;
  initialName: string;
  initialType: WatermarkTemplateType;
  onConfirm: (name: string, type: WatermarkTemplateType) => void;
  onCancel: () => void;
}) => {
  const [name, setName] = useState(initialName);
  const [type, setType] = useState<WatermarkTemplateType>(initialType);
  const [nameError, setNameError] = useState(false);

  return (
    <div className="acd-tpl-overlay">
      <div className="acd-tpl-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="acd-tpl-modal__header">
          <h3 className="acd-tpl-modal__title">{title}</h3>
          <button type="button" className="acd-tpl-modal__close" aria-label="关闭" onClick={onCancel}>
            <X size={16} />
          </button>
        </div>
        <div className="acd-tpl-modal__body">
          <div className="acd-tpl-field">
            <label className="acd-tpl-label"><span className="acd-tpl-required">*</span>模板名称</label>
            <input
              type="text"
              className={`acd-tpl-input${nameError ? ' is-error' : ''}`}
              placeholder="请输入模板名称"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (event.target.value.trim()) setNameError(false);
              }}
            />
            {nameError ? <span className="acd-tpl-error">请输入模板名称</span> : null}
          </div>
          <div className="acd-tpl-field">
            <label className="acd-tpl-label">模板类型</label>
            <div className="acd-tpl-radios">
              <label className="acd-tpl-radio">
                <input type="radio" name="acd-tpl-type" checked={type === '公共'} onChange={() => setType('公共')} />
                <span className="acd-tpl-radio__dot" />
                <span>公共</span>
              </label>
              <label className="acd-tpl-radio">
                <input type="radio" name="acd-tpl-type" checked={type === '专属'} onChange={() => setType('专属')} />
                <span className="acd-tpl-radio__dot" />
                <span>专属</span>
              </label>
            </div>
            <div className="acd-tpl-hints">
              <span className="acd-tpl-hint"><Info size={12} /> 公共：所有子账号均可使用此模板</span>
              <span className="acd-tpl-hint"><Info size={12} /> 专属：仅当前子账号可见此模板</span>
            </div>
          </div>
        </div>
        <div className="acd-tpl-modal__footer">
          <button type="button" className="acd-tpl-btn" onClick={onCancel}>取消</button>
          <button
            type="button"
            className="acd-tpl-btn acd-tpl-btn--primary"
            onClick={() => {
              if (!name.trim()) {
                setNameError(true);
                return;
              }
              onConfirm(name.trim(), type);
            }}
          >确定</button>
        </div>
      </div>
    </div>
  );
};

const ManageTemplateModal = ({
  templates,
  onEdit,
  onDelete,
  onClose,
}: {
  templates: WatermarkTemplate[];
  onEdit: (tpl: WatermarkTemplate) => void;
  onDelete: (tpl: WatermarkTemplate) => void;
  onClose: () => void;
}) => (
  <div className="acd-tpl-overlay">
    <div className="acd-tpl-modal acd-tpl-modal--wide" role="dialog" aria-modal="true" aria-label="管理模板">
      <div className="acd-tpl-modal__header">
        <h3 className="acd-tpl-modal__title">管理模板</h3>
        <button type="button" className="acd-tpl-modal__close" aria-label="关闭" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      <div className="acd-tpl-modal__body">
        <table className="acd-tpl-table">
          <thead>
            <tr>
              <th>模板名称</th>
              <th>模板类型</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {templates.map((tpl) => (
              <tr key={tpl.id}>
                <td>{tpl.name}</td>
                <td>{tpl.type}</td>
                <td>
                  <div className="acd-tpl-table__actions">
                    <button type="button" className="acd-tpl-action" onClick={() => onEdit(tpl)}>
                      <Edit2 size={14} />
                      <span>编辑</span>
                    </button>
                    <button type="button" className="acd-tpl-action acd-tpl-action--danger" onClick={() => onDelete(tpl)}>
                      <Trash2 size={14} />
                      <span>删除</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="acd-tpl-modal__footer">
        <button type="button" className="acd-tpl-btn acd-tpl-btn--primary" onClick={onClose}>确定</button>
      </div>
    </div>
  </div>
);

const DeleteTemplateModal = ({
  message,
  onConfirm,
  onCancel,
}: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) => (
  <div className="acd-tpl-overlay">
    <div className="acd-tpl-modal acd-tpl-modal--small" role="dialog" aria-modal="true" aria-label="提示">
      <div className="acd-tpl-modal__header">
        <h3 className="acd-tpl-modal__title">提示</h3>
        <button type="button" className="acd-tpl-modal__close" aria-label="关闭" onClick={onCancel}>
          <X size={16} />
        </button>
      </div>
      <div className="acd-tpl-modal__body">
        <p className="acd-tpl-confirm-text">{message}</p>
      </div>
      <div className="acd-tpl-modal__footer">
        <button type="button" className="acd-tpl-btn" onClick={onCancel}>取消</button>
        <button type="button" className="acd-tpl-btn acd-tpl-btn--primary" onClick={onConfirm}>确认</button>
      </div>
    </div>
  </div>
);

const CollagePanel = ({
  templateKey,
  onTemplate,
  shortMode,
  onShortMode,
  fallback,
  onFallback,
  aiOptimize,
  onAiOptimize,
}: {
  templateKey: string;
  onTemplate: (key: string) => void;
  shortMode: CollageShortMode;
  onShortMode: (mode: CollageShortMode) => void;
  fallback: CollageFallback;
  onFallback: (mode: CollageFallback) => void;
  aiOptimize: boolean;
  onAiOptimize: () => void;
}) => (
  <div className="acd-collage">
    <div className="acd-collage__row">
      <span className="acd-collage__label">拼图模板</span>
      <div className="acd-collage__tpls" role="group" aria-label="拼图模板">
        {COLLAGE_TEMPLATES.map((tpl) => {
          const active = tpl.key === templateKey;
          return (
            <button
              key={tpl.key}
              type="button"
              className={`acd-collage-tpl${active ? ' is-active' : ''}`}
              aria-pressed={active}
              title={`${tpl.count} 张 · ${tpl.cells.length} 格`}
              onClick={() => onTemplate(tpl.key)}
            >
              <span className="acd-collage-tpl__thumb">
                {tpl.cells.map((cell, index) => (
                  <span
                    key={index}
                    className="acd-collage-tpl__cell"
                    style={{
                      left: `calc(${cell.x * 100}% + 1px)`,
                      top: `calc(${cell.y * 100}% + 1px)`,
                      width: `calc(${cell.w * 100}% - 2px)`,
                      height: `calc(${cell.h * 100}% - 2px)`,
                    }}
                  />
                ))}
              </span>
              <span className="acd-collage-tpl__name">{tpl.count} 张</span>
            </button>
          );
        })}
      </div>
    </div>
    <p className="acd-collage__hint">
      从 SKU 图随机取图拼成首图，每次克隆随机生成一张；系统默认按 SKU 图居中放置，若商品主体不是居中拍摄或图片含其他图案，拼图时可能被截断导致效果差，建议开启 AI 优化。
    </p>

    <div className="acd-collage__ai" data-tip="每处理1张图片消耗xx算力" aria-label="每处理1张图片消耗xx算力">
      <Switch checked={aiOptimize} onChange={onAiOptimize} ariaLabel="AI 优化" />
      <span className="acd-collage__ai-label">AI 优化</span>
    </div>

    <div className="acd-collage__rules">
      <div className="acd-collage__rules-head">
        <span className="acd-collage__rules-title">SKU 图片数量少于拼图格子数量时</span>
        <span className="acd-collage__rules-desc">按所选方式处理拼不满的商品</span>
      </div>
      <div className="acd-option-list acd-option-list--inline">
        <Radio checked={shortMode === 'repeat'} onChange={() => onShortMode('repeat')}>随机重复取图</Radio>
        <Radio checked={shortMode === 'blank'} onChange={() => onShortMode('blank')}>无图格子生成空白图</Radio>
        <Radio checked={shortMode === 'skip'} onChange={() => onShortMode('skip')}>该商品不生成拼图首图</Radio>
      </div>
      {shortMode === 'skip' ? (
        <div className="acd-collage__fallback">
          <span className="acd-collage__fallback-title">备选策略（无法生成拼图首图的商品）：</span>
          <div className="acd-option-list acd-option-list--inline">
            <Radio checked={fallback === 'shuffle'} onChange={() => onFallback('shuffle')}>随机打乱</Radio>
            <Radio checked={fallback === 'sku'} onChange={() => onFallback('sku')}>取SKU图替换首图</Radio>
            <Radio checked={fallback === 'watermark'} onChange={() => onFallback('watermark')}>首图+水印</Radio>
          </div>
        </div>
      ) : null}
    </div>
  </div>
);

const AiCloneDialog = () => {
  const [visible, setVisible] = useState(true);
  const [mode, setMode] = useState<'target' | 'origin'>('target');
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [titleOn, setTitleOn] = useState(false);
  const [titleMode, setTitleMode] = useState<'shuffle' | 'ai'>('shuffle');
  const [titleKeywords, setTitleKeywords] = useState('');
  const [imageOn, setImageOn] = useState(false);
  const [imageMode, setImageMode] = useState<'shuffle' | 'sku' | 'upload' | 'watermark' | 'collage'>('shuffle');
  const [skuMode, setSkuMode] = useState<'first' | 'random'>('first');
  const [wm, setWm] = useState<WatermarkState>({
    templateId: '',
    type: 'text',
    text: '',
    fontSize: 24,
    opacity: 80,
    imageUrl: '',
    size: 80,
    position: 'topLeft',
    angle: 'horizontal',
    iconBg: 'white',
  });
  const [wmTemplates, setWmTemplates] = useState<WatermarkTemplate[]>(WATERMARK_TEMPLATES);
  const [wmPreviewSrc, setWmPreviewSrc] = useState<string | null>(null);
  const [tplForm, setTplForm] = useState<{ mode: 'create' } | { mode: 'edit'; template: WatermarkTemplate } | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WatermarkTemplate | null>(null);
  const [tplToast, setTplToast] = useState('');
  const tplToastTimerRef = useRef<number | undefined>(undefined);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconTab, setIconTab] = useState<'builtin' | 'custom'>('builtin');
  const [iconCategory, setIconCategory] = useState(BUILTIN_ICONS[0]?.key ?? '');
  const [iconDraft, setIconDraft] = useState('');
  const [iconBgDraft, setIconBgDraft] = useState<IconBackground>('white');
  const [customIcons, setCustomIcons] = useState<{ id: string; src: string }[]>([]);
  const iconFileRef = useRef<HTMLInputElement | null>(null);
  const iconUploadSeqRef = useRef(0);
  const [collageTemplate, setCollageTemplate] = useState('');
  const [collageShortMode, setCollageShortMode] = useState<CollageShortMode>('repeat');
  const [collageFallback, setCollageFallback] = useState<CollageFallback>('shuffle');
  const [collageAiOptimize, setCollageAiOptimize] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([
    { id: 'sample-1', url: mainSample1, name: '示例图片', width: 1024, height: 1024 },
  ]);
  const uploadFileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [skuDialogOpen, setSkuDialogOpen] = useState(false);
  const [skuActiveId, setSkuActiveId] = useState(CLONE_PRODUCTS[0].id);
  const [skuDraft, setSkuDraft] = useState<SkuSelection>({});
  const [skuCommitted, setSkuCommitted] = useState<SkuSelection>({});

  const visibleStores = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return kw ? STORES.filter((name) => name.toLowerCase().includes(kw)) : STORES;
  }, [keyword]);

  const allChecked = visibleStores.length > 0 && visibleStores.every((name) => selected.includes(name));
  const someChecked = visibleStores.some((name) => selected.includes(name));
  const builtinCategory = BUILTIN_ICONS.find((cat) => cat.key === iconCategory) ?? BUILTIN_ICONS[0];

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const toggleStore = (name: string) => {
    setSelected((prev) => (prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]));
  };

  const toggleAll = () => {
    setSelected((prev) => (allChecked ? prev.filter((item) => !visibleStores.includes(item)) : [...new Set([...prev, ...visibleStores])]));
  };

  const specPickOf = (selection: SkuSelection, productId: number): Record<SkuTagSpec, string[]> => {
    const pick = selection[productId] ?? {};
    return {
      color: pick.color ?? SPEC_VALUES.color,
      option: pick.option ?? SPEC_VALUES.option,
    };
  };

  const skuCountOf = (selection: SkuSelection, productId: number) => {
    const pick = selection[productId] ?? {};
    return (pick.color ?? SPEC_VALUES.color).length * (pick.option ?? SPEC_VALUES.option).length;
  };

  const productChanged = (selection: SkuSelection, productId: number) => selection[productId] !== undefined;

  const specifiedSummary = useMemo(() => {
    let total = 0;
    let changedProducts = 0;
    CLONE_PRODUCTS.forEach((product) => {
      total += skuCountOf(skuCommitted, product.id);
      if (productChanged(skuCommitted, product.id)) changedProducts += 1;
    });
    return { total, changedProducts };
  }, [skuCommitted]);

  const openSkuDialog = () => {
    setSkuDraft({ ...skuCommitted });
    setSkuActiveId(CLONE_PRODUCTS[0].id);
    setSkuDialogOpen(true);
  };

  const confirmSkuDialog = () => {
    const draftTotal = CLONE_PRODUCTS.reduce((sum, product) => sum + skuCountOf(skuDraft, product.id), 0);
    if (draftTotal === 0) {
      setToast('请至少选择一个规格值');
      return;
    }
    setSkuCommitted({ ...skuDraft });
    setSkuDialogOpen(false);
  };

  const setSpecSelection = (productId: number, spec: SkuTagSpec, values: string[]) => {
    setSkuDraft((prev) => {
      const current: SpecPick = { ...(prev[productId] ?? {}) };
      if (values.length === SPEC_VALUES[spec].length) delete current[spec];
      else current[spec] = values;
      const next = { ...prev };
      if (!current.color && !current.option) delete next[productId];
      else next[productId] = current;
      return next;
    });
  };

  const toggleSpecValue = (productId: number, spec: SkuTagSpec, value: string) => {
    const current = specPickOf(skuDraft, productId)[spec];
    const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
    setSpecSelection(productId, spec, next);
  };

  const toggleSpecAll = (productId: number, spec: SkuTagSpec) => {
    const current = specPickOf(skuDraft, productId)[spec];
    setSpecSelection(productId, spec, current.length === SPEC_VALUES[spec].length ? [] : SPEC_VALUES[spec]);
  };

  const tagActiveFor = (productId: number, tag: SkuTag) => {
    const current = specPickOf(skuDraft, productId)[tag.spec];
    return current.length === tag.values.length && tag.values.every((value) => current.includes(value));
  };

  const applyTagToDraft = (productId: number, tag: SkuTag) => {
    setSpecSelection(productId, tag.spec, tagActiveFor(productId, tag) ? SPEC_VALUES[tag.spec] : tag.values);
  };

  const patchWatermark = (patch: Partial<WatermarkState>) => setWm((prev) => ({ ...prev, ...patch }));

  const showTplToast = (message: string) => {
    setTplToast(message);
    window.clearTimeout(tplToastTimerRef.current);
    tplToastTimerRef.current = window.setTimeout(() => setTplToast(''), 2000);
  };

  const watermarkReady = () => {
    if (wm.type === 'text' && !wm.text.trim()) {
      setToast('请输入水印文字');
      return false;
    }
    if (wm.type === 'image' && !wm.imageUrl) {
      setToast('请先上传水印图片');
      return false;
    }
    return true;
  };

  const wmSnapshot = (): WatermarkSnapshot => ({
    type: wm.type,
    text: wm.text,
    fontSize: wm.fontSize,
    opacity: wm.opacity,
    imageUrl: wm.imageUrl,
    size: wm.size,
    position: wm.position,
    angle: wm.angle,
    iconBg: wm.iconBg,
  });

  const selectTemplate = (templateId: string) => {
    const tpl = wmTemplates.find((item) => item.id === templateId);
    if (!tpl) return;
    patchWatermark({ ...tpl.snapshot, templateId: tpl.id });
  };

  const openCreateTemplate = () => {
    if (!watermarkReady()) return;
    setTplForm({ mode: 'create' });
  };

  const saveTemplate = () => {
    if (!watermarkReady() || !wm.templateId) return;
    setWmTemplates((list) => list.map((tpl) => (tpl.id === wm.templateId ? { ...tpl, snapshot: wmSnapshot() } : tpl)));
    showTplToast('模板已更新');
  };

  const confirmTemplateForm = (name: string, type: WatermarkTemplateType) => {
    if (tplForm?.mode === 'edit') {
      setWmTemplates((list) => list.map((tpl) => (tpl.id === tplForm.template.id ? { ...tpl, name, type } : tpl)));
      setTplForm(null);
      setManageOpen(true);
      showTplToast('模板已更新');
      return;
    }
    const tpl: WatermarkTemplate = { id: `tpl-${Date.now()}`, name, type, snapshot: wmSnapshot() };
    setWmTemplates((list) => [...list, tpl]);
    patchWatermark({ templateId: tpl.id });
    setTplForm(null);
    showTplToast('模板已创建');
  };

  const removeTemplate = (id: string) => {
    setWmTemplates((list) => list.filter((tpl) => tpl.id !== id));
    if (wm.templateId === id) patchWatermark({ templateId: '' });
  };

  const handleWatermarkImage = () => patchWatermark({ imageUrl: mainSample1 });

  const openIconPicker = () => {
    const matched = BUILTIN_ICONS.find((cat) => cat.items.some((item) => item.src === wm.imageUrl));
    if (matched) {
      setIconTab('builtin');
      setIconCategory(matched.key);
    } else {
      setIconTab(wm.imageUrl ? 'custom' : 'builtin');
      setIconCategory(BUILTIN_ICONS[0]?.key ?? '');
    }
    setIconDraft(wm.imageUrl);
    setIconBgDraft(wm.iconBg === 'transparent' ? 'transparent' : 'white');
    setIconPickerOpen(true);
  };

  const switchIconTab = (next: 'builtin' | 'custom') => {
    setIconTab(next);
    setIconDraft('');
  };

  const handleIconFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        iconUploadSeqRef.current += 1;
        setCustomIcons((prev) => [...prev, { id: `custom-${iconUploadSeqRef.current}`, src: String(reader.result) }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const confirmBuiltinIcon = () => {
    if (!iconDraft) return;
    setWm((prev) => ({
      ...prev,
      imageUrl: iconDraft,
      iconBg: iconTab === 'custom' ? 'original' : iconBgDraft,
    }));
    setIconPickerOpen(false);
  };

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      setUploadedImages([{
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        url,
        name: file.name,
        width: probe.naturalWidth,
        height: probe.naturalHeight,
      }]);
    };
    probe.src = url;
  };

  const submit = (action: 'clone' | 'publish') => {
    if (mode === 'target' && selected.length === 0) {
      setToast('请先选择目标店铺');
      return;
    }
    if (imageOn && imageMode === 'upload' && uploadedImages.length === 0) {
      setToast('请先上传首图');
      return;
    }
    if (imageOn && imageMode === 'collage' && !collageTemplate) {
      setToast('请选择拼图模板');
      return;
    }
    const needWatermarkConfig = imageOn && (
      imageMode === 'watermark'
      || (imageMode === 'collage' && collageShortMode === 'skip' && collageFallback === 'watermark')
    );
    if (needWatermarkConfig) {
      if (wm.type === 'text' && !wm.text.trim()) {
        setToast('请输入水印文字');
        return;
      }
      if (wm.type === 'image' && !wm.imageUrl) {
        setToast('请先上传水印图片');
        return;
      }
    }
    const configs = [
      titleOn ? (titleMode === 'ai' ? '标题 AI 重新生成' : '标题随机打乱') : '',
      imageOn
        ? (
          imageMode === 'sku'
            ? `主图取SKU图替换首图（${skuMode === 'first' ? '取首个规格图' : '随机取一张规格图'}）`
            : imageMode === 'upload'
              ? '主图上传替换首图'
              : imageMode === 'watermark'
                ? '首图+水印'
                : imageMode === 'collage'
                  ? '随机首图拼图'
                  : '主图随机打乱'
        )
        : '',
    ].filter(Boolean).join('、');
    const target = mode === 'target' ? `${selected.length} 个店铺` : `${PRODUCT_COUNT} 条商品各自原店铺`;
    const skuText = specifiedSummary.changedProducts > 0
      ? ` · 指定克隆SKU（${specifiedSummary.changedProducts} 个商品 / ${specifiedSummary.total} 个 SKU）`
      : '';
    setToast(`${action === 'clone' ? '克隆' : '直接上架'}已提交：${target}${configs ? ` · ${configs}` : ''}${skuText}`);
  };

  const activeProduct = CLONE_PRODUCTS.find((product) => product.id === skuActiveId) ?? CLONE_PRODUCTS[0];
  const activePick = specPickOf(skuDraft, skuActiveId);
  const activeSkuCount = activePick.color.length * activePick.option.length;
  const activeTags = PRODUCT_TAGS[skuActiveId] ?? [];
  const draftTotal = CLONE_PRODUCTS.reduce((sum, product) => sum + skuCountOf(skuDraft, product.id), 0);

  const renderSpecTagActions = (spec: SkuTagSpec) => {
    const tags = activeTags.filter((tag) => tag.spec === spec);
    if (tags.length === 0) return null;
    return (
      <span className="acd-spec-tags">
        <span className="acd-spec-tags__label">标签</span>
        {tags.map((tag) => {
          const active = tagActiveFor(skuActiveId, tag);
          return (
            <button
              key={tag.id}
              type="button"
              className={`acd-spec-tag${active ? ' is-active' : ''}`}
              title={`包含 ${tag.values.length} 个规格值`}
              onClick={() => applyTagToDraft(skuActiveId, tag)}
            >
              {tag.name}
            </button>
          );
        })}
      </span>
    );
  };

  return (
    <div className="acd-page">
      {visible ? (
        <div className="acd-overlay">
          <div className="acd-dialog" role="dialog" aria-modal="true" aria-label="AI克隆" data-annotation-id="ai-clone-dialog">
            <div className="acd-dialog__header">
              <span className="acd-dialog__title">AI克隆（已选 10 条）</span>
            </div>
            <button type="button" className="acd-dialog__close" aria-label="关闭" onClick={() => setVisible(false)}>
              <IconClose />
            </button>

            <div className="acd-dialog__body">
              <div className="acd-modal">
                <section className="acd-section" data-annotation-id="target-store-section">
                  <div className="acd-section__title">
                    <span className="acd-step">1</span>
                    选择克隆方式
                  </div>

                  <div className="acd-mode" data-annotation-id="clone-mode-group">
                    <Radio checked={mode === 'target'} onChange={() => setMode('target')}>
                      选择目标店铺
                    </Radio>
                    <Radio checked={mode === 'origin'} onChange={() => setMode('origin')}>
                      克隆到原店铺
                    </Radio>
                  </div>

                  {mode === 'target' ? (
                    <>
                      <div className="acd-search">
                        <span className="acd-search__icon">
                          <IconSearch />
                        </span>
                        <input
                          className="acd-search__inner"
                          type="text"
                          placeholder="搜索店铺"
                          value={keyword}
                          onChange={(event) => setKeyword(event.target.value)}
                        />
                      </div>

                      <div className="acd-panel" data-annotation-id="store-list-panel">
                    <div className="acd-panel__head">
                      <span>选择目标店铺</span>
                      <Checkbox checked={allChecked} indeterminate={!allChecked && someChecked} onChange={toggleAll}>
                        全选
                      </Checkbox>
                    </div>
                    <div className="acd-group">
                      {visibleStores.map((name) => (
                        <Checkbox
                          key={name}
                          className="acd-check--chip"
                          checked={selected.includes(name)}
                          onChange={() => toggleStore(name)}
                        >
                          {name}
                        </Checkbox>
                      ))}
                      {visibleStores.length === 0 ? <span className="acd-group__empty">没有匹配的店铺</span> : null}
                    </div>
                  </div>
                    </>
                  ) : (
                    <div className="acd-panel acd-panel--origin" data-annotation-id="origin-store-tip">
                      所选 {PRODUCT_COUNT} 条商品会分别克隆回它当前所在的店铺，无需选择目标店铺。
                    </div>
                  )}
                </section>

                <section className="acd-section" data-annotation-id="specify-sku-section">
                  <div className="acd-section__title">
                    <span className="acd-step">2</span>
                    选择指定克隆SKU
                  </div>
                  <button type="button" className="acd-panel acd-sku-entry" data-annotation-id="specify-sku-entry" onClick={openSkuDialog}>
                    <span className="acd-sku-entry__text">
                      <span className="acd-sku-entry__count">已选 {specifiedSummary.total} / {TOTAL_SKU_COUNT} 个 SKU</span>
                      <span className="acd-sku-entry__hint">
                        {specifiedSummary.changedProducts > 0
                          ? `已对 ${specifiedSummary.changedProducts} 个商品指定克隆，仅克隆被选择的 SKU`
                          : '默认克隆全部 SKU，点击指定每个商品要克隆的 SKU'}
                      </span>
                    </span>
                    <span className="acd-sku-entry__btn">选择 SKU</span>
                  </button>
                </section>

                <section className="acd-section" data-annotation-id="move-config-section">
                  <div className="acd-section__title">
                    <span className="acd-step">3</span>
                    克隆配置
                  </div>
                  <div className="acd-strategy-wrap">
                    <div className="acd-strategy" data-annotation-id="config-title-strategy">
                      <div className="acd-strategy__head">
                        <span className="acd-strategy__title">商品标题</span>
                        <Switch
                          ariaLabel="商品标题处理开关"
                          checked={titleOn}
                          onChange={() => setTitleOn((prev) => !prev)}
                        />
                      </div>
                      {titleOn ? (
                        <>
                          <div className="acd-option-list">
                            <Radio checked={titleMode === 'shuffle'} onChange={() => setTitleMode('shuffle')}>
                              随机打乱
                            </Radio>
                            <Radio checked={titleMode === 'ai'} onChange={() => setTitleMode('ai')}>
                              AI 重新生成
                            </Radio>
                          </div>
                          {titleMode === 'shuffle' ? (
                            <p className="acd-hint">打乱标题中的词序，降低重复铺货风险。</p>
                          ) : (
                            <AiKeywordField value={titleKeywords} onChange={setTitleKeywords} />
                          )}
                        </>
                      ) : null}
                    </div>

                    <div className="acd-strategy" data-annotation-id="config-image-strategy">
                      <div className="acd-strategy__head">
                        <span className="acd-strategy__title">商品主图</span>
                        <Switch
                          ariaLabel="商品主图处理开关"
                          checked={imageOn}
                          onChange={() => setImageOn((prev) => !prev)}
                        />
                      </div>
                      {imageOn ? (
                        <>
                          <div className="acd-option-list acd-option-list--image">
                            <Radio checked={imageMode === 'shuffle'} onChange={() => setImageMode('shuffle')}>
                              随机打乱
                            </Radio>
                            <Radio checked={imageMode === 'sku'} onChange={() => setImageMode('sku')}>
                              取 SKU 图替换首图
                            </Radio>
                            <Radio checked={imageMode === 'upload'} onChange={() => setImageMode('upload')}>
                              上传替换首图
                            </Radio>
                            <Radio checked={imageMode === 'watermark'} onChange={() => setImageMode('watermark')}>
                              首图+水印
                            </Radio>
                            <Radio checked={imageMode === 'collage'} onChange={() => setImageMode('collage')}>
                              随机首图拼图
                            </Radio>
                          </div>
                          {imageMode === 'watermark' ? (
                            <div className="acd-wm-option">
                              <WatermarkPanel
                                wm={wm}
                                templates={wmTemplates}
                                onChange={patchWatermark}
                                onSelectTemplate={selectTemplate}
                                onCreateTemplate={openCreateTemplate}
                                onSaveTemplate={saveTemplate}
                                onManageTemplates={() => setManageOpen(true)}
                                onChooseImage={handleWatermarkImage}
                                onOpenIcons={openIconPicker}
                                onPreview={setWmPreviewSrc}
                              />
                            </div>
                          ) : null}
                          {imageMode === 'collage' ? (
                            <div className="acd-collage-option">
                              <CollagePanel
                                templateKey={collageTemplate}
                                onTemplate={setCollageTemplate}
                                shortMode={collageShortMode}
                                onShortMode={setCollageShortMode}
                                fallback={collageFallback}
                                onFallback={setCollageFallback}
                                aiOptimize={collageAiOptimize}
                                onAiOptimize={() => setCollageAiOptimize((prev) => !prev)}
                              />
                              {collageShortMode === 'skip' && collageFallback === 'watermark' ? (
                                <div className="acd-wm-option acd-wm-option--fallback">
                                  <WatermarkPanel
                                    wm={wm}
                                    templates={wmTemplates}
                                    onChange={patchWatermark}
                                    onSelectTemplate={selectTemplate}
                                    onCreateTemplate={openCreateTemplate}
                                    onSaveTemplate={saveTemplate}
                                    onManageTemplates={() => setManageOpen(true)}
                                    onChooseImage={handleWatermarkImage}
                                    onOpenIcons={openIconPicker}
                                    onPreview={setWmPreviewSrc}
                                  />
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                          {imageMode === 'shuffle' ? (
                            <p className="acd-hint">打乱主图顺序，降低重复铺货风险。</p>
                          ) : null}
                          {imageMode === 'sku' ? (
                            <>
                              <div className="acd-sub-options">
                                <Radio checked={skuMode === 'first'} onChange={() => setSkuMode('first')}>
                                  取首个规格图
                                </Radio>
                                <Radio checked={skuMode === 'random'} onChange={() => setSkuMode('random')}>
                                  随机取一张规格图
                                </Radio>
                              </div>
                              <p className="acd-hint">取 SKU 图替换首图，避免与其他店铺主图重复。</p>
                            </>
                          ) : null}
                          {imageMode === 'upload' ? (
                            <>
                              <div className="acd-upload" data-annotation-id="config-image-upload">
                                {uploadedImages.length === 0 ? (
                                  <button type="button" className="acd-upload__add" onClick={() => setUploadDialogOpen(true)}>
                                    <span className="acd-upload__add-plus">+</span>
                                    <span className="acd-upload__add-text">
                                      <span className="acd-upload__add-line">点击</span>
                                      <span className="acd-upload__add-line">Ctrl+V粘贴</span>
                                    </span>
                                  </button>
                                ) : null}
                                {uploadedImages.map((img) => (
                                  <div className="acd-upload__item" key={img.id}>
                                    <img src={img.url} alt={img.name} />
                                    <span className="acd-upload__res">{img.width}*{img.height}</span>
                                    <button
                                      type="button"
                                      className="acd-upload__remove"
                                      aria-label="删除该首图"
                                      onClick={() => setUploadedImages((list) => list.filter((it) => it.id !== img.id))}
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                                <input
                                  ref={uploadFileInputRef}
                                  type="file"
                                  accept="image/*"
                                  hidden
                                  onChange={(event) => {
                                    handleFiles(event.target.files);
                                    setUploadDialogOpen(false);
                                    event.target.value = '';
                                  }}
                                />
                              </div>
                              <p className="acd-hint">克隆时所有商品的首图都替换为该图片。</p>
                            </>
                          ) : null}
                        </>
                      ) : null}
                    </div>
                  </div>
                </section>

                <div className="acd-footer" data-annotation-id="transfer-footer">
                  <div className="acd-footer__left">
                    {mode === 'target' ? (
                      <>
                        已选店铺 <strong>{selected.length}</strong> 个
                      </>
                    ) : (
                      <>
                        已选商品 <strong>{PRODUCT_COUNT}</strong> 条
                      </>
                    )}
                  </div>
                  <div className="acd-footer__right">
                    <button type="button" className="acd-btn" onClick={() => setVisible(false)}>
                      取消
                    </button>
                    <button type="button" className="acd-btn acd-btn--clone" onClick={() => submit('clone')}>
                      克隆
                    </button>
                    <button type="button" className="acd-btn acd-btn--publish" onClick={() => submit('publish')}>
                      直接上架
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {skuDialogOpen ? (
            <div className="acd-sku-layer">
              <div className="acd-sku-modal" role="dialog" aria-modal="true" aria-label="选择指定克隆SKU">
                <div className="acd-sku-header">
                  <span className="acd-sku-title">选择指定克隆SKU</span>
                  <button type="button" className="acd-upl-close" aria-label="关闭" onClick={() => setSkuDialogOpen(false)}>
                    <IconClose />
                  </button>
                </div>
                <div className="acd-sku-body">
                  <aside className="acd-sku-nav">
                    {CLONE_PRODUCTS.map((product) => {
                      const changed = productChanged(skuDraft, product.id);
                      const picked = skuCountOf(skuDraft, product.id);
                      const total = SKU_COLORS.length * SKU_OPTIONS.length;
                      return (
                        <button
                          key={product.id}
                          type="button"
                          className={`acd-sku-navitem${product.id === skuActiveId ? ' is-active' : ''}${changed ? ' is-changed' : ''}`}
                          onClick={() => setSkuActiveId(product.id)}
                        >
                          <img className="acd-sku-navitem__thumb" src={product.thumb} alt="" />
                          <span className="acd-sku-navitem__main">
                            <span className="acd-sku-navitem__title" title={product.title}>{product.title}</span>
                            <span className="acd-sku-navitem__foot">
                              <span className={`acd-sku-navitem__status${changed ? ' is-changed' : ''}`}>
                                {changed ? '指定克隆' : '全部克隆'}
                              </span>
                              <span className="acd-sku-navitem__count">{picked}/{total}</span>
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </aside>
                  <div className="acd-sku-main">
                    <div className="acd-sku-main__head">
                      <span className="acd-sku-main__title" title={activeProduct.title}>{activeProduct.title}</span>
                      <span className="acd-sku-main__count">
                        已选 {activePick.color.length} 个颜色、{activePick.option.length} 个尺码，共 {activeSkuCount} 个 SKU
                      </span>
                    </div>
                    <div className="acd-spec-groups">
                      <div className="acd-spec-group">
                        <div className="acd-spec-group__head">
                          <span className="acd-spec-group__title">Color（颜色）</span>
                          <span className="acd-spec-group__count">已选 {activePick.color.length}/{SKU_COLORS.length}</span>
                          {renderSpecTagActions('color')}
                          <Checkbox
                            checked={activePick.color.length === SKU_COLORS.length}
                            indeterminate={activePick.color.length > 0 && activePick.color.length < SKU_COLORS.length}
                            onChange={() => toggleSpecAll(skuActiveId, 'color')}
                          >
                            全选
                          </Checkbox>
                        </div>
                        <div className="acd-spec-cards">
                          {SKU_COLORS.map((color) => {
                            const picked = activePick.color.includes(color.name);
                            return (
                              <button
                                key={color.name}
                                type="button"
                                className={`acd-spec-card${picked ? ' is-picked' : ''}`}
                                onClick={() => toggleSpecValue(skuActiveId, 'color', color.name)}
                              >
                                <span className={`acd-spec-card__box${picked ? ' is-checked' : ''}`} aria-hidden="true" />
                                <span
                                  className="acd-spec-card__dot"
                                  style={color.hex === '#ffffff' ? { background: color.hex, borderColor: '#dcdfe6' } : { background: color.hex }}
                                />
                                <span className="acd-spec-card__label">{color.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="acd-spec-group">
                        <div className="acd-spec-group__head">
                          <span className="acd-spec-group__title">Options（尺码）</span>
                          <span className="acd-spec-group__count">已选 {activePick.option.length}/{SKU_OPTIONS.length}</span>
                          {renderSpecTagActions('option')}
                          <Checkbox
                            checked={activePick.option.length === SKU_OPTIONS.length}
                            indeterminate={activePick.option.length > 0 && activePick.option.length < SKU_OPTIONS.length}
                            onChange={() => toggleSpecAll(skuActiveId, 'option')}
                          >
                            全选
                          </Checkbox>
                        </div>
                        <div className="acd-spec-cards">
                          {SKU_OPTIONS.map((option) => {
                            const picked = activePick.option.includes(option);
                            return (
                              <button
                                key={option}
                                type="button"
                                className={`acd-spec-card${picked ? ' is-picked' : ''}`}
                                onClick={() => toggleSpecValue(skuActiveId, 'option', option)}
                              >
                                <span className={`acd-spec-card__box${picked ? ' is-checked' : ''}`} aria-hidden="true" />
                                <span className="acd-spec-card__label">{option}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="acd-sku-footer">
                  <div className="acd-sku-footer__left">
                    共 {CLONE_PRODUCTS.length} 个商品 · 已选 <strong>{draftTotal}</strong> / {TOTAL_SKU_COUNT} 个 SKU
                  </div>
                  <div className="acd-sku-footer__right">
                    <button type="button" className="acd-btn" onClick={() => setSkuDialogOpen(false)}>
                      取消
                    </button>
                    <button type="button" className="acd-btn acd-btn--primary" onClick={confirmSkuDialog}>
                      确定
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {uploadDialogOpen ? (
            <div className="acd-upl-overlay">
              <div className="acd-upl-modal" role="dialog" aria-modal="true" aria-label="上传图片">
                <div className="acd-upl-header">
                  <span className="acd-upl-title">上传图片</span>
                  <button type="button" className="acd-upl-close" aria-label="关闭" onClick={() => setUploadDialogOpen(false)}>
                    <IconClose />
                  </button>
                </div>
                <div className="acd-upl-body">
                  <div className="acd-upl-tabs">
                    <span className="acd-upl-tab is-active">本地</span>
                    <span className="acd-upl-tab">URL</span>
                    <span className="acd-upl-tab">引用</span>
                  </div>
                  <div className="acd-upl-content">
                    <div className="acd-upl-radios">
                      <Radio checked disabled onChange={() => undefined}>单个上传</Radio>
                      <Radio checked={false} disabled onChange={() => undefined}>批量上传</Radio>
                    </div>
                    <div className="acd-upl-drop" onClick={() => uploadFileInputRef.current?.click()}>
                      <PictureIcon />
                      <div className="acd-upl-drop-text">
                        将文件拖到此处，或<span className="acd-upl-drop-link">点击上传</span>
                      </div>
                      <div className="acd-upl-drop-tip">按 Ctrl+V 可从剪贴板上传</div>
                    </div>
                  </div>
                </div>
                <div className="acd-upl-footer">
                  <button type="button" className="acd-btn" onClick={() => setUploadDialogOpen(false)}>取消</button>
                  <button type="button" className="acd-btn acd-btn--publish" onClick={() => setUploadDialogOpen(false)}>确认</button>
                </div>
              </div>
            </div>
          ) : null}
          {tplForm ? (
            <TemplateFormModal
              title={tplForm.mode === 'edit' ? '编辑模板' : '创建模板'}
              initialName={tplForm.mode === 'edit' ? tplForm.template.name : ''}
              initialType={tplForm.mode === 'edit' ? tplForm.template.type : '公共'}
              onConfirm={confirmTemplateForm}
              onCancel={() => {
                const backToManage = tplForm.mode === 'edit';
                setTplForm(null);
                if (backToManage) setManageOpen(true);
              }}
            />
          ) : null}

          {manageOpen ? (
            <ManageTemplateModal
              templates={wmTemplates}
              onEdit={(tpl) => {
                setManageOpen(false);
                setTplForm({ mode: 'edit', template: tpl });
              }}
              onDelete={(tpl) => {
                setManageOpen(false);
                setDeleteTarget(tpl);
              }}
              onClose={() => setManageOpen(false)}
            />
          ) : null}

          {deleteTarget ? (
            <DeleteTemplateModal
              message={`确定要删除模板${deleteTarget.name}吗？`}
              onConfirm={() => {
                removeTemplate(deleteTarget.id);
                setDeleteTarget(null);
                setManageOpen(true);
                showTplToast('模板已删除');
              }}
              onCancel={() => {
                setDeleteTarget(null);
                setManageOpen(true);
              }}
            />
          ) : null}

          {tplToast ? <div className="acd-tpl-toast">{tplToast}</div> : null}

          {iconPickerOpen ? (
            <div className="acd-wm-layer">
              <div className="acd-wm-modal acd-icon-modal" role="dialog" aria-modal="true" aria-label="图标">
                <div className="acd-wm-modal__header">
                  <span className="acd-wm-modal__title">图标</span>
                  <button type="button" className="acd-upl-close" aria-label="关闭" onClick={() => setIconPickerOpen(false)}>
                    <IconClose />
                  </button>
                </div>
                <div className="acd-icon-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={iconTab === 'builtin'}
                    className={`acd-icon-tab${iconTab === 'builtin' ? ' is-active' : ''}`}
                    onClick={() => switchIconTab('builtin')}
                  >
                    内置图标
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={iconTab === 'custom'}
                    className={`acd-icon-tab${iconTab === 'custom' ? ' is-active' : ''}`}
                    onClick={() => switchIconTab('custom')}
                  >
                    自定义图标
                  </button>
                </div>
                <div className="acd-icon-picker">
                  {iconTab === 'builtin' ? (
                    <div className="acd-icon-picker__cats">
                      {BUILTIN_ICONS.map((cat) => (
                        <button
                          key={cat.key}
                          type="button"
                          className={`acd-icon-picker__cat${cat.key === builtinCategory?.key ? ' is-active' : ''}`}
                          title={`${cat.zh}（${cat.en}）`}
                          onClick={() => setIconCategory(cat.key)}
                        >
                          <span className="acd-icon-picker__cat-zh">{cat.zh}</span>
                          <span className="acd-icon-picker__cat-en">{cat.en}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <div className="acd-icon-picker__grid">
                    {iconTab === 'custom' ? (
                      <button type="button" className="acd-icon-picker__upload" onClick={() => iconFileRef.current?.click()}>
                        <span className="acd-icon-picker__plus">+</span>
                        <span>上传图标</span>
                      </button>
                    ) : null}
                    {(iconTab === 'custom' ? customIcons : builtinCategory?.items ?? []).map((icon) => (
                      <button
                        key={icon.id}
                        type="button"
                        className={`acd-icon-picker__item${iconDraft === icon.src ? ' is-checked' : ''}`}
                        onClick={() => setIconDraft(icon.src)}
                      >
                        <img src={icon.src} alt="" />
                        {iconDraft === icon.src ? (
                          <span className="acd-icon-picker__check">
                            <SelectCheckIcon />
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  ref={iconFileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(event) => {
                    handleIconFiles(event.target.files);
                    event.target.value = '';
                  }}
                />
                <div className={`acd-icon-picker__footer${iconTab === 'custom' ? ' acd-icon-picker__footer--end' : ''}`}>
                  {iconTab === 'builtin' ? (
                    <div className="acd-icon-picker__bg">
                      <span className="acd-icon-picker__bg-label">图标背景</span>
                      <div className="acd-option-list acd-option-list--inline">
                        <Radio checked={iconBgDraft === 'white'} onChange={() => setIconBgDraft('white')}>白色</Radio>
                        <Radio checked={iconBgDraft === 'transparent'} onChange={() => setIconBgDraft('transparent')}>透明</Radio>
                      </div>
                    </div>
                  ) : null}
                  <div className="acd-icon-picker__actions">
                    <button type="button" className="acd-btn" onClick={() => setIconPickerOpen(false)}>取消</button>
                    <button type="button" className="acd-btn acd-btn--primary" disabled={!iconDraft} onClick={confirmBuiltinIcon}>确定</button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {wmPreviewSrc ? (
            <div className="acd-wm-preview" onClick={() => setWmPreviewSrc(null)}>
              <img src={wmPreviewSrc} alt="水印预览" />
            </div>
          ) : null}
        </div>
      ) : (
        <button type="button" className="acd-reopen" onClick={() => setVisible(true)}>
          打开 AI克隆弹窗
        </button>
      )}

      {toast ? <div className="acd-toast">{toast}</div> : null}

      <AnnotationViewer
        source={annotationSourceDocument as unknown as AnnotationSourceDocument}
        options={{
          currentPageId: 'ai-clone-dialog',
          toolbarEdge: 'right',
          showToolbar: true,
          showThemeToggle: true,
          showColorFilter: true,
          emptyWhenNoData: true,
        }}
      />
    </div>
  );
};

export default AiCloneDialog;
