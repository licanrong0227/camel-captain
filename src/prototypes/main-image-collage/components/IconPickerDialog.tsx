/**
 * 内置图标选择弹窗：与批量美图（batch-image-white-bg-copy）的内置图标弹窗保持一致。
 * 左侧分类、右侧图标栅格、底部「图标背景」白色/透明，确定后把图标交给调用方插入画布。
 */

import React from 'react';

const ICON_FILES = import.meta.glob('../assets/builtin-icons/*.png', {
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
      return { id: fileName.replace('.png', ''), src: ICON_FILES[path] };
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

function MiniClose() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function MiniCheck() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function MiniPlus() {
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
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (src: string, bg: IconBg | null) => void;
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
    setTab('builtin');
    setCategory(CATEGORIES[0]?.key ?? '');
    setDraft('');
    setBg('white');
  }, [open]);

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
        setCustomIcons((prev) => [...prev, { id: `custom-${uploadSeqRef.current}`, src: String(reader.result) }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const switchTab = (next: 'builtin' | 'custom') => {
    setTab(next);
    setDraft('');
  };

  return (
    <div className="cp-ico-layer">
      <div className="cp-ico-dialog" role="dialog" aria-modal="true" aria-label="图标">
        <div className="cp-ico-dialog__head">
          <span className="cp-ico-dialog__title">图标</span>
          <button type="button" className="cp-ico-dialog__close" aria-label="关闭" onClick={onClose}>
            <MiniClose />
          </button>
        </div>
        <div className="cp-ico-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!isCustom}
            className={isCustom ? 'cp-ico-tab' : 'cp-ico-tab is-active'}
            onClick={() => switchTab('builtin')}
          >
            内置图标
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isCustom}
            className={isCustom ? 'cp-ico-tab is-active' : 'cp-ico-tab'}
            onClick={() => switchTab('custom')}
          >
            自定义图标
          </button>
        </div>
        <div className={isCustom ? 'cp-ico-picker cp-ico-picker--custom' : 'cp-ico-picker'}>
          {!isCustom && (
            <div className="cp-ico-picker__cats">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  className={cat.key === activeCategory?.key ? 'cp-ico-picker__cat is-active' : 'cp-ico-picker__cat'}
                  title={`${cat.zh}（${cat.en}）`}
                  onClick={() => setCategory(cat.key)}
                >
                  <span className="cp-ico-picker__cat-zh">{cat.zh}</span>
                  <span className="cp-ico-picker__cat-en">{cat.en}</span>
                </button>
              ))}
            </div>
          )}
          <div className="cp-ico-picker__grid">
            {isCustom && (
              <button type="button" className="cp-ico-picker__upload" onClick={() => fileRef.current?.click()}>
                <MiniPlus />
                <span>上传图标</span>
              </button>
            )}
            {visibleIcons.map((icon) => (
              <button
                key={icon.id}
                type="button"
                className={draft === icon.src ? 'cp-ico-picker__item is-checked' : 'cp-ico-picker__item'}
                onClick={() => setDraft(icon.src)}
              >
                <img src={icon.src} alt="" />
                {draft === icon.src && (
                  <span className="cp-ico-picker__check">
                    <MiniCheck />
                  </span>
                )}
              </button>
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
        <div className="cp-ico-picker__footer">
          {!isCustom && (
            <div className="cp-ico-picker__bg">
              <span className="cp-ico-picker__bg-label">图标背景</span>
              <div className="cp-ico-radio-group">
                <label className="cp-ico-radio">
                  <input type="radio" checked={bg === 'white'} onChange={() => setBg('white')} />
                  <span className="cp-ico-radio-dot" />
                  <span>白色</span>
                </label>
                <label className="cp-ico-radio">
                  <input type="radio" checked={bg === 'transparent'} onChange={() => setBg('transparent')} />
                  <span className="cp-ico-radio-dot" />
                  <span>透明</span>
                </label>
              </div>
            </div>
          )}
          <div className="cp-ico-picker__actions">
            <button type="button" className="cp-ico-btn cp-ico-btn--cancel" onClick={onClose}>
              取消
            </button>
            <button
              type="button"
              className="cp-ico-btn cp-ico-btn--confirm"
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
