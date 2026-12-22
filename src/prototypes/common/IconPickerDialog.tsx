/**
 * 共用的图标选择弹窗（内置图标 / 自定义图标）。
 * 批量美图（batch-image-white-bg-copy）与主图拼图（main-image-collage）共用。
 * 左侧分类、右侧图标栅格、底部「图标背景」白色/透明，确定后把图标交给调用方。
 */

import React from 'react';
import './icon-picker-dialog.css';

const ICON_FILES = import.meta.glob('../../common/builtin-icons/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const ICON_CATEGORIES = [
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

export type IconBg = 'white' | 'transparent';

type IconCategory = { key: string; zh: string; en: string; items: { id: string; src: string }[] };

const CATEGORIES: IconCategory[] = ICON_CATEGORIES.map((category, catIndex) => {
  const prefix = `c${String(catIndex + 1).padStart(2, '0')}-`;
  const items = Object.keys(ICON_FILES)
    .filter((path) => path.includes(`/${prefix}`))
    .sort()
    .map((path) => {
      const fileName = path.split('/').pop() as string;
      return { id: fileName.replace('.webp', ''), src: ICON_FILES[path] };
    });
  return { key: prefix.slice(0, 3), zh: category.zh, en: category.en, items };
}).filter((cat) => cat.items.length > 0);

const transparentCache = new Map<string, string>();

// 从图标四周向内泛洪去掉白色底，得到透明背景版本
export const toTransparentIcon = (src: string): Promise<string> =>
  new Promise((resolve) => {
    const cached = transparentCache.get(src);
    if (cached) {
      resolve(cached);
      return;
    }
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(src);
        return;
      }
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
      const url = canvas.toDataURL('image/png');
      transparentCache.set(src, url);
      resolve(url);
    };
    image.onerror = () => resolve(src);
    image.src = src;
  });

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export default function IconPickerDialog({
  open,
  onClose,
  onConfirm,
  value = '',
  bg: initialBg = 'white',
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (src: string, bg: IconBg | null) => void;
  value?: string;
  bg?: IconBg;
}) {
  const [tab, setTab] = React.useState<'builtin' | 'custom'>('builtin');
  const [category, setCategory] = React.useState(CATEGORIES[0]?.key ?? '');
  const [draft, setDraft] = React.useState('');
  const [bg, setBg] = React.useState<IconBg>('white');
  const [customIcons, setCustomIcons] = React.useState<{ id: string; src: string }[]>([]);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const uploadSeqRef = React.useRef(0);

  React.useEffect(() => {
    if (!open) return;
    const matched = CATEGORIES.find((cat) => cat.items.some((item) => item.src === value));
    if (matched) {
      setTab('builtin');
      setCategory(matched.key);
      setDraft(value);
    } else if (value) {
      setTab('custom');
      setCategory(CATEGORIES[0]?.key ?? '');
      setDraft(value);
    } else {
      setTab('builtin');
      setCategory(CATEGORIES[0]?.key ?? '');
      setDraft('');
    }
    setBg(initialBg === 'transparent' ? 'transparent' : 'white');
  }, [open, value, initialBg]);

  if (!open) return null;

  const isCustom = tab === 'custom';
  const activeCategory = CATEGORIES.find((cat) => cat.key === category) ?? CATEGORIES[0];
  const visibleIcons = isCustom ? customIcons : activeCategory?.items ?? [];

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        uploadSeqRef.current += 1;
        const next = { id: `custom-${uploadSeqRef.current}`, src: String(reader.result) };
        setCustomIcons((prev) => [next, ...prev]);
        setDraft(next.src);
      };
      reader.readAsDataURL(file);
    });
  };

  const switchTab = (next: 'builtin' | 'custom') => {
    setTab(next);
    setDraft('');
  };

  const removeCustomIcon = (src: string) => {
    setCustomIcons((prev) => prev.filter((icon) => icon.src !== src));
    setDraft((prev) => (prev === src ? '' : prev));
  };

  return (
    <div className="ipd-layer">
      <div className="ipd-dialog" role="dialog" aria-modal="true" aria-label="图标">
        <div className="ipd-dialog__header">
          <span className="ipd-dialog__title">图标</span>
          <button type="button" className="ipd-dialog__close" aria-label="关闭" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="ipd-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isCustom}
            className={isCustom ? 'ipd-tab' : 'ipd-tab is-active'}
            onClick={() => switchTab('builtin')}
          >
            内置图标
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isCustom}
            className={isCustom ? 'ipd-tab is-active' : 'ipd-tab'}
            onClick={() => switchTab('custom')}
          >
            自定义图标
          </button>
        </div>
        <div className="ipd-picker">
          {!isCustom && (
            <div className="ipd-picker__cats">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  className={cat.key === activeCategory?.key ? 'ipd-picker__cat is-active' : 'ipd-picker__cat'}
                  title={`${cat.zh}（${cat.en}）`}
                  onClick={() => setCategory(cat.key)}
                >
                  <span className="ipd-picker__cat-zh">{cat.zh}</span>
                  <span className="ipd-picker__cat-en">{cat.en}</span>
                </button>
              ))}
            </div>
          )}
          <div className="ipd-picker__grid">
            {isCustom && (
              <button type="button" className="ipd-picker__upload" onClick={() => fileRef.current?.click()}>
                <PlusIcon />
                <span>上传图标</span>
              </button>
            )}
            {visibleIcons.map((icon) => (
              <div key={icon.id} className="ipd-picker__cell">
                <button
                  type="button"
                  className={draft === icon.src ? 'ipd-picker__item is-checked' : 'ipd-picker__item'}
                  onClick={() => setDraft(icon.src)}
                >
                  <img src={icon.src} alt="" />
                  {draft === icon.src && (
                    <span className="ipd-picker__check">
                      <CheckIcon />
                    </span>
                  )}
                </button>
                {isCustom && (
                  <button
                    type="button"
                    className="ipd-picker__del"
                    aria-label="删除图标"
                    title="删除"
                    onClick={() => removeCustomIcon(icon.src)}
                  >
                    <CloseIcon />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className={`ipd-footer${isCustom ? ' ipd-footer--end' : ''}`}>
          {!isCustom && (
            <div className="ipd-bg">
              <span className="ipd-bg__label">图标背景</span>
              <div className="ipd-radio-group">
                <label className="ipd-radio">
                  <input type="radio" checked={bg === 'white'} onChange={() => setBg('white')} />
                  <span className="ipd-radio-dot" />
                  <span>白色</span>
                </label>
                <label className="ipd-radio">
                  <input type="radio" checked={bg === 'transparent'} onChange={() => setBg('transparent')} />
                  <span className="ipd-radio-dot" />
                  <span>透明</span>
                </label>
              </div>
            </div>
          )}
          <div className="ipd-actions">
            <button type="button" className="ipd-btn ipd-btn--cancel" onClick={onClose}>
              取消
            </button>
            <button
              type="button"
              className="ipd-btn ipd-btn--confirm"
              disabled={!draft}
              onClick={() => {
                if (!draft) return;
                onConfirm(draft, isCustom ? null : bg);
              }}
            >
              确定
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
