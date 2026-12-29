/**
 * 图片模板编辑（公共组件）
 * 既可作为独立原型页（template-image-editor）使用，也可作为弹窗嵌入其他原型（如编辑产品弹窗）。
 */
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eraser,
  ImagePlus,
  Languages,
  Loader2,
  PaintBucket,
  RefreshCw,
  Sparkles,
  Type,
  WandSparkles,
  X,
} from 'lucide-react';
import CreditTip from '../../edit-product-dialog-v2/components/CreditTip';
import IconPickerDialog from '../IconPickerDialog';
import { toTransparentIcon } from '../IconPickerDialog';
import { AI_COST_TEXT, AI_QUICK_OPTIONS, SYSTEM_IMAGE_GROUPS } from './editorConfig';
import { buildFilerobotConfig, estimateShownImageDimensions, fitDesignStateToViewport, loadFilerobot, loadImageSize } from './filerobot';
import './style.css';

type SystemImage = {
  id: string;
  name: string;
  src: string;
};

export type TemplateImageEditorGroup = {
  key: string;
  label: string;
  items: SystemImage[];
};

export type TemplateImageEditorReplacePayload = {
  dataUrl: string;
  width: number;
  height: number;
};

export type TemplateImageEditorProps = {
  /** 右侧图片列表分组；不传时使用配置中的演示分组 */
  groups?: TemplateImageEditorGroup[];
  /** 打开时定位到的图片 id；不传时定位第一张 */
  initialImageId?: string;
  /** 传入后按弹窗使用：编辑器关闭时调用宿主关闭弹窗；不传则按原型页行为重新打开编辑器 */
  onClose?: () => void;
  /** 确认覆盖原图后通知宿主同步图片 */
  onReplace?: (imageId: string, payload: TemplateImageEditorReplacePayload) => void;
};

type PendingSave = {
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
  designState: any;
};

type Stage = 'editing' | 'error';

type EditorStageProps = {
  source: string;
  initialDesignState: any;
  aiMode?: boolean;
  onFieTabClick?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onSaved: (payload: PendingSave) => void;
  onClosed: (reason: string) => void;
  onFailed: (message: string) => void;
  children?: React.ReactNode;
};

function normalizeGroups(groups?: TemplateImageEditorGroup[]): TemplateImageEditorGroup[] {
  const source = groups && groups.length ? groups : (SYSTEM_IMAGE_GROUPS as TemplateImageEditorGroup[]);
  const normalized = source
    .map((group) => ({ ...group, items: group.items.filter((item) => !!item.src) }))
    .filter((group) => group.items.length > 0);
  return normalized.length ? normalized : (SYSTEM_IMAGE_GROUPS as TemplateImageEditorGroup[]);
}

function flattenGroups(groups: TemplateImageEditorGroup[]): SystemImage[] {
  return groups.flatMap((group) => group.items.map((item) => ({ id: item.id, name: item.name, src: item.src })));
}

const AI_QUICK_ICONS: Record<string, any> = {
  'white-bg': PaintBucket,
  translate: Languages,
  'remove-watermark': Eraser,
  enhance: WandSparkles,
};

const AI_PROCESS_DURATION = 2600;

type WmPos = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'tile';
type WmAngle = 'horizontal' | 'left' | 'right';

const WM_ANGLES: { key: WmAngle; label: string }[] = [
  { key: 'horizontal', label: '横向' },
  { key: 'left', label: '向左倾斜' },
  { key: 'right', label: '向右倾斜' },
];

const WM_TILE_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>';

/** 水印在非平铺状态下的角位坐标与对齐方式 */
function watermarkCornerPatch(base: any, pos: WmPos, shown: { width: number; height: number }) {
  const pad = Math.max(14, Math.round(shown.width * 0.035));
  const isRight = pos.endsWith('right');
  const isTop = pos.startsWith('top');
  if (base.name === 'Text') {
    const fontSize = base.fontSize || 36;
    const boxW = base.width || shown.width / 2;
    const textLen = String(base.text || '').length;
    const lines = Math.max(1, Math.ceil((textLen * fontSize) / Math.max(1, boxW - 8)));
    const visualH = lines * fontSize * (base.lineHeight || 1) * 1.2;
    return {
      x: isRight ? shown.width - boxW - pad : pad,
      y: isTop ? pad : shown.height - pad - visualH,
      align: isRight ? 'right' : 'left',
      rotation: 0,
      _tieTiled: false,
    };
  }
  const w = (base.width || 0) * (base.scaleX || 1);
  const h = (base.height || 0) * (base.scaleY || 1);
  return {
    x: isRight ? shown.width - w - pad : pad,
    y: isTop ? pad : shown.height - h - pad,
    rotation: 0,
    _tieTiled: false,
  };
}

function loadImageElement(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图标加载失败'));
    img.src = src;
  });
}

function EditorStage({
  source,
  initialDesignState,
  aiMode,
  onFieTabClick,
  onDirtyChange,
  onSaved,
  onClosed,
  onFailed,
  children,
}: EditorStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<any>(null);
  const [phase, setPhase] = useState<'loading' | 'ready'>('loading');
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconTarget, setIconTarget] = useState<'annotate' | 'watermark'>('annotate');
  const [pickedIcon, setPickedIcon] = useState('');
  const [pickedBg, setPickedBg] = useState<'white' | 'transparent'>('white');
  const [wmTabActive, setWmTabActive] = useState(false);
  const [wmOptionsVisible, setWmOptionsVisible] = useState(false);
  const [wmTiled, setWmTiled] = useState(false);
  const [wmAngle, setWmAngle] = useState<WmAngle>('horizontal');
  const [wmTileMenuOpen, setWmTileMenuOpen] = useState(false);
  const [wmTileMenuPos, setWmTileMenuPos] = useState<{ left: number; bottom: number } | null>(null);
  const wmBaseRef = useRef<any>(null);
  const wmTiledRef = useRef(false);
  wmTiledRef.current = wmTiled;
  const wmTileActionsRef = useRef<{ openMenu: () => void }>({ openMenu: () => {} });
  const naturalRef = useRef<{ width: number; height: number } | null>(null);
  const handlersRef = useRef({ onSaved, onClosed, onFailed, onFieTabClick, onDirtyChange });
  handlersRef.current = { onSaved, onClosed, onFailed, onFieTabClick, onDirtyChange };

  const openWmTileMenu = () => {
    const wrap = containerRef.current?.parentElement;
    const btn = containerRef.current?.querySelector('.tie-wm-tile-trigger');
    if (!wrap || !btn) return;
    const wr = wrap.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    setWmTileMenuPos({ left: br.right - wr.left, bottom: wr.bottom - br.top + 8 });
    setWmTileMenuOpen((value) => !value);
  };
  wmTileActionsRef.current = { openMenu: openWmTileMenu };

  // 监听编辑器底部工具区变化：判断水印页签/选项栏显隐，并在「位置」右侧挂载「平铺」入口
  useEffect(() => {
    const host = containerRef.current;
    if (!host) return undefined;
    const ensureTileTrigger = () => {
      const options = host.querySelector('.FIE_watermark-options-wrapper');
      const existing = host.querySelector('.tie-wm-tile-trigger');
      if (!options) {
        existing?.remove();
        return;
      }
      const posTrigger = options.querySelector('.FIE_annotation-option-triggerer[title="位置"]');
      if (!posTrigger || !posTrigger.parentElement) return;
      if (
        existing &&
        existing.parentElement === posTrigger.parentElement &&
        existing.previousElementSibling === posTrigger
      ) {
        return;
      }
      existing?.remove();
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tie-wm-tile-trigger${wmTiledRef.current ? ' is-active' : ''}`;
      btn.setAttribute('aria-pressed', wmTiledRef.current ? 'true' : 'false');
      btn.innerHTML = `${WM_TILE_ICON}<span>平铺</span>`;
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        wmTileActionsRef.current.openMenu();
      });
      posTrigger.insertAdjacentElement('afterend', btn);
    };
    const sync = () => {
      setWmTabActive(!!host.querySelector('.FIE_watermark-tool-wrapper'));
      const hasOptions = !!host.querySelector('.FIE_watermark-options-wrapper');
      setWmOptionsVisible(hasOptions);
      if (!hasOptions) setWmTileMenuOpen(false);
      ensureTileTrigger();
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(host, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const btn = containerRef.current?.querySelector('.tie-wm-tile-trigger');
    if (!btn) return;
    btn.classList.toggle('is-active', wmTiled);
    btn.setAttribute('aria-pressed', wmTiled ? 'true' : 'false');
  }, [wmTiled, wmOptionsVisible]);

  useEffect(() => {
    if (!wmTileMenuOpen) return undefined;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (target && (target.closest('.tie-wm-tile-menu') || target.closest('.tie-wm-tile-trigger'))) return;
      setWmTileMenuOpen(false);
    };
    document.addEventListener('mousedown', onDown, true);
    return () => document.removeEventListener('mousedown', onDown, true);
  }, [wmTileMenuOpen]);

  useEffect(() => {
    let disposed = false;
    let instance: any = null;
    let terminated = false;
    const host = containerRef.current;
    if (!host) return undefined;

    const handleHostClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.FIE_image-tool-add-option-button')) {
        // 拦截编辑器自带的添加图片菜单，改为打开共用图标弹窗
        event.preventDefault();
        event.stopPropagation();
        // 收起编辑器里仍打开的其他选项浮层，避免遮罩压住图标弹窗
        const openOverlay = document.querySelector('#SfxPopper .SfxPopper-Overlay') as HTMLElement | null;
        openOverlay?.click();
        setIconTarget('annotate');
        setIconPickerOpen(true);
        return;
      }
      if (target.closest('.FIE_tab')) {
        handlersRef.current.onFieTabClick?.();
      }
    };
    host.addEventListener('click', handleHostClick, true);

    const safeTerminate = () => {
      if (terminated) return;
      terminated = true;
      try {
        instance?.terminate?.();
      } catch {
        // 忽略销毁阶段的异常，继续清理容器
      }
      instance = null;
      instanceRef.current = null;
      if (host) host.innerHTML = '';
    };

    setPhase('loading');

    Promise.all([
      loadFilerobot(),
      loadImageSize(source).catch(() => null),
    ])
      .then(([Filerobot, natural]: any[]) => {
        if (disposed || !containerRef.current) return;
        const mountEl = containerRef.current;
        mountEl.innerHTML = '';
        const fittedState = fitDesignStateToViewport(initialDesignState, mountEl, natural);
        naturalRef.current = natural;
        const config = buildFilerobotConfig(Filerobot, source, fittedState);
        // 跟踪编辑器内是否有未保存的调整，用于切换图片前询问是否保存
        (config as any).onModify = (nextState: any) => {
          if (disposed) return;
          const wm = nextState && nextState.annotations ? nextState.annotations.watermark : null;
          if (wm && !wm._tieTiled) {
            const base = { ...wm };
            delete base._tieTiled;
            wmBaseRef.current = base;
            setWmTiled(false);
          }
          handlersRef.current.onDirtyChange?.(!!(nextState && nextState.haveNotSavedChanges));
        };
        instance = new Filerobot(mountEl, config);
        instanceRef.current = instance;
        instance.render({
          onSave: (imageData: any, designState: any) => {
            const dataUrl =
              (imageData && imageData.imageBase64) ||
              (imageData && imageData.imageCanvas ? imageData.imageCanvas.toDataURL('image/png') : '');
            if (!dataUrl) {
              handlersRef.current.onFailed('保存失败：未生成结果图片，请重试');
              return;
            }
            handlersRef.current.onSaved({
              dataUrl,
              fileName: (imageData && imageData.fullName) || '编辑结果.png',
              width: (imageData && imageData.width) || 0,
              height: (imageData && imageData.height) || 0,
              designState,
            });
          },
          onClose: (reason: string) => {
            safeTerminate();
            if (!disposed) handlersRef.current.onClosed(reason);
          },
        });
        if (!disposed) setPhase('ready');
      })
      .catch((err: any) => {
        if (disposed) return;
        handlersRef.current.onFailed((err && err.message) || '编辑器加载失败');
      });

    return () => {
      disposed = true;
      host.removeEventListener('click', handleHostClick, true);
      safeTerminate();
    };
  }, [source, initialDesignState]);

  const getShownDimensions = () => {
    const host = containerRef.current;
    const natural = naturalRef.current || { width: 800, height: 800 };
    const shown = estimateShownImageDimensions(host, natural);
    return { natural, shown: shown || { width: natural.width, height: natural.height } };
  };

  /** 按水印位置/角度重绘水印：角位移动水印，平铺生成铺满整图的图层 */
  const applyWatermark = async (pos: WmPos, angle: WmAngle, baseOverride?: any) => {
    const inst = instanceRef.current;
    const host = containerRef.current;
    const base = baseOverride || wmBaseRef.current;
    if (!inst || !host || !base) return;
    const { natural, shown } = getShownDimensions();
    if (pos !== 'tile') {
      inst.updateState({
        annotations: { watermark: { ...base, ...watermarkCornerPatch(base, pos, shown) } },
        selectionsIds: ['watermark'],
      });
      handlersRef.current.onDirtyChange?.(true);
      return;
    }

    const W = natural.width;
    const H = natural.height;
    const k = W / Math.max(1, shown.width);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.globalAlpha = typeof base.opacity === 'number' ? base.opacity : 1;
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(angle === 'left' ? -Math.PI / 6 : angle === 'right' ? Math.PI / 6 : 0);

    if (base.name === 'Text') {
      const text = String(base.text || '');
      const fontSize = Math.max(8, Math.round((base.fontSize || 36) * k));
      const fontStyle = String(base.fontStyle || '');
      const bold = /bold/i.test(fontStyle) ? 'bold ' : '';
      const italic = /italic/i.test(fontStyle) ? 'italic ' : '';
      ctx.fillStyle = base.fill || '#1D2129';
      ctx.font = `${italic}${bold}${fontSize}px "${base.fontFamily || 'Microsoft YaHei'}", "PingFang SC", sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const textWidth = ctx.measureText(text).width;
      const stepX = textWidth + fontSize * 2.5;
      const stepY = fontSize * 3;
      let rowIndex = 0;
      for (let y = -H; y <= H; y += stepY) {
        const offset = rowIndex % 2 === 0 ? 0 : stepX / 2;
        for (let x = -W - stepX; x <= W; x += stepX) {
          ctx.fillText(text, x + offset, y);
        }
        rowIndex += 1;
      }
      ctx.restore();
    } else {
      let img: HTMLImageElement | null = null;
      try {
        img = base.image instanceof HTMLImageElement
          ? base.image
          : await loadImageElement(String(base.image || ''));
      } catch {
        img = null;
      }
      if (!img || !img.naturalWidth) {
        ctx.restore();
        return;
      }
      const imgW = Math.max(1, (base.width || img.naturalWidth) * (base.scaleX || 1) * k);
      const imgH = Math.max(1, (base.height || img.naturalHeight) * (base.scaleY || 1) * k);
      const gap = Math.round(60 * (W / 800));
      const stepX = imgW + gap;
      const stepY = imgH + gap;
      for (let y = -H; y <= H; y += stepY) {
        for (let x = -W - stepX; x <= W; x += stepX) {
          ctx.drawImage(img, x, y, imgW, imgH);
        }
      }
      ctx.restore();
    }

    const dataUrl = canvas.toDataURL('image/png');
    inst.updateState({
      annotations: {
        watermark: {
          id: 'watermark',
          name: 'Image',
          image: dataUrl,
          x: 0,
          y: 0,
          width: shown.width,
          height: shown.height,
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
          opacity: 1,
          strokeWidth: 0,
          padding: 0,
          fill: 'transparent',
          _tieTiled: true,
        },
      },
      selectionsIds: ['watermark'],
    });
    handlersRef.current.onDirtyChange?.(true);
  };

  const handleAddTextWatermark = () => {
    const host = containerRef.current;
    if (!instanceRef.current || !host) return;
    const { shown } = getShownDimensions();
    const base = {
      fill: '#1D2129',
      stroke: '#ffffff',
      strokeWidth: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      shadowBlur: 0,
      shadowColor: '#000000',
      shadowOpacity: 1,
      opacity: 1,
      text: '请输入文字',
      fontFamily: 'Microsoft YaHei',
      fontSize: 36,
      letterSpacing: 0,
      lineHeight: 1,
      align: 'left',
      fontStyle: 'normal',
      height: shown.height / 2,
      width: shown.width / 2,
      padding: 1,
      x: 0,
      y: 0,
      rotation: 0,
      id: 'watermark',
      name: 'Text',
      _tieTiled: false,
    };
    const placed = { ...base, ...watermarkCornerPatch(base, 'bottom-right', shown) };
    wmBaseRef.current = placed;
    setWmTiled(false);
    setWmAngle('horizontal');
    setWmTileMenuOpen(false);
    applyWatermark('bottom-right', 'horizontal', placed);
  };

  const startWatermarkTile = (angle: WmAngle) => {
    setWmAngle(angle);
    setWmTiled(true);
    applyWatermark('tile', angle);
  };

  const cancelWatermarkTile = () => {
    const inst = instanceRef.current;
    const base = wmBaseRef.current;
    if (!inst || !base) return;
    inst.updateState({
      annotations: { watermark: { ...base, rotation: 0, _tieTiled: false } },
      selectionsIds: ['watermark'],
    });
    setWmTiled(false);
    setWmTileMenuOpen(false);
    handlersRef.current.onDirtyChange?.(true);
  };

  const handleIconConfirm = async (src: string, bg: 'white' | 'transparent' | null) => {
    setIconPickerOpen(false);
    setPickedIcon(src);
    setPickedBg(bg === 'transparent' ? 'transparent' : 'white');
    const inst = instanceRef.current;
    const host = containerRef.current;
    if (!inst || !host) return;
    try {
      const finalSrc = bg === 'transparent' ? await toTransparentIcon(src) : src;
      const img = await loadImageElement(finalSrc);
      const naturalW = img.naturalWidth || img.width;
      const naturalH = img.naturalHeight || img.height;
      if (!naturalW || !naturalH) return;
      const shown = estimateShownImageDimensions(host, naturalRef.current || { width: naturalW, height: naturalH }) || {
        width: naturalW,
        height: naturalH,
      };
      const ratio = Math.min(1, shown.width / (naturalW * 1.15), shown.height / (naturalH * 1.15));
      const width = naturalW * ratio;
      const height = naturalH * ratio;
      if (iconTarget === 'watermark') {
        const wmWidth = shown.width * 0.25;
        const wmHeight = wmWidth * (naturalH / naturalW);
        const base = {
          stroke: '#1D2129',
          strokeWidth: 0,
          shadowOffsetX: 0,
          shadowOffsetY: 0,
          shadowBlur: 0,
          shadowColor: '#000000',
          shadowOpacity: 1,
          opacity: 1,
          scaleX: 1,
          scaleY: 1,
          padding: 1,
          image: img,
          width: wmWidth,
          height: wmHeight,
          x: 0,
          y: 0,
          rotation: 0,
          id: 'watermark',
          name: 'Image',
          _tieTiled: false,
        };
        const placed = { ...base, ...watermarkCornerPatch(base, 'bottom-right', shown) };
        wmBaseRef.current = placed;
        setWmTiled(false);
        setWmAngle('horizontal');
        setWmTileMenuOpen(false);
        applyWatermark('bottom-right', 'horizontal', placed);
        return;
      }
      const id = `icon-${Date.now()}`;
      inst.updateState({
        annotations: {
          [id]: {
            id,
            name: 'Image',
            image: img,
            x: (shown.width - width) / 2,
            y: (shown.height - height) / 2,
            width,
            height,
            scaleX: 1,
            scaleY: 1,
            rotation: 0,
            opacity: 1,
            strokeWidth: 0,
          },
        },
      });
      handlersRef.current.onDirtyChange?.(true);
    } catch {
      // 图标加载失败时保持编辑器当前状态
    }
  };

  return (
    <div className={`tie-fie-wrap${aiMode ? ' is-ai-mode' : ''}`}>
      <div ref={containerRef} className="tie-fie-container" />
      {phase === 'loading' && (
        <div className="tie-editor-loading">
          <Loader2 size={22} className="tie-spin" />
          <span>正在加载编辑器…</span>
        </div>
      )}
      {!aiMode && wmTabActive && phase === 'ready' && !wmOptionsVisible && (
        <div className="tie-wm-add-actions" role="group" aria-label="添加水印">
          <button type="button" className="tie-wm-add-btn" onClick={handleAddTextWatermark}>
            <Type size={15} />
            <span>文字水印</span>
          </button>
          <button
            type="button"
            className="tie-wm-add-btn"
            onClick={() => {
              setIconTarget('watermark');
              setIconPickerOpen(true);
            }}
          >
            <ImagePlus size={15} />
            <span>图标水印</span>
          </button>
        </div>
      )}
      {!aiMode && wmTabActive && phase === 'ready' && wmOptionsVisible && wmTileMenuOpen && wmTileMenuPos && (
        <div
          className="tie-wm-tile-menu"
          role="dialog"
          aria-label="平铺水印"
          style={{ left: wmTileMenuPos.left, bottom: wmTileMenuPos.bottom }}
        >
          <div className="tie-wm-tile-menu-row">
            <span className="tie-wm-config-label">水印角度</span>
            <div className="tie-wm-radio-row" role="radiogroup" aria-label="水印角度">
              {WM_ANGLES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="radio"
                  aria-checked={wmTiled && wmAngle === item.key}
                  className={`tie-wm-radio${wmTiled && wmAngle === item.key ? ' is-active' : ''}`}
                  onClick={() => startWatermarkTile(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          {wmTiled && (
            <button type="button" className="tie-wm-tile-cancel" onClick={cancelWatermarkTile}>
              取消平铺
            </button>
          )}
        </div>
      )}
      {children}
      {iconPickerOpen &&
        createPortal(
          <div className="tie-icon-picker-portal">
            <IconPickerDialog
              open={iconPickerOpen}
              value={pickedIcon}
              bg={pickedBg}
              onClose={() => setIconPickerOpen(false)}
              onConfirm={handleIconConfirm}
            />
          </div>,
          document.body,
        )}
    </div>
  );
}

export default function TemplateImageEditor({ groups, initialImageId, onClose, onReplace }: TemplateImageEditorProps = {}) {
  const [imageGroups] = useState<TemplateImageEditorGroup[]>(() => normalizeGroups(groups));
  const [images, setImages] = useState<SystemImage[]>(() => flattenGroups(imageGroups));
  const [activeId, setActiveId] = useState(() => {
    if (initialImageId && imageGroups.some((group) => group.items.some((item) => item.id === initialImageId))) {
      return initialImageId;
    }
    return imageGroups[0].items[0].id;
  });
  const [stage, setStage] = useState<Stage>('editing');
  const [savedDesignState, setSavedDesignState] = useState<any>(null);
  const [pendingSave, setPendingSave] = useState<PendingSave | null>(null);
  const [editorError, setEditorError] = useState('');
  const [toast, setToast] = useState('');
  const [editorSession, setEditorSession] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiTask, setAiTask] = useState('');
  const [dirty, setDirty] = useState(false);
  const [pendingSwitchId, setPendingSwitchId] = useState<string | null>(null);
  const [switchAfterSave, setSwitchAfterSave] = useState<string | null>(null);
  const [imageSizes, setImageSizes] = useState<Record<string, { w: number; h: number }>>({});

  const didSaveRef = useRef(false);
  const aiTimerRef = useRef<number | null>(null);

  const activeImage = images.find((item) => item.id === activeId) || images[0];

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(
    () => () => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!aiOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAiOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aiOpen]);

  const reopenEditor = () => {
    didSaveRef.current = false;
    setEditorError('');
    setEditorSession((value) => value + 1);
    setStage('editing');
  };

  const doSwitchImage = (id: string) => {
    didSaveRef.current = false;
    setActiveId(id);
    setSavedDesignState(null);
    setDirty(false);
    setEditorError('');
    setEditorSession((value) => value + 1);
    setStage('editing');
  };

  const switchImage = (id: string) => {
    if (id === activeId) return;
    if (dirty) {
      setPendingSwitchId(id);
      return;
    }
    doSwitchImage(id);
  };

  const discardAndSwitch = () => {
    const target = pendingSwitchId;
    setPendingSwitchId(null);
    if (target) doSwitchImage(target);
  };

  const saveAndSwitch = () => {
    const target = pendingSwitchId;
    setPendingSwitchId(null);
    if (!target) return;
    setSwitchAfterSave(target);
    const saveButton = document.querySelector<HTMLElement>('.tie-fie-wrap .FIE_topbar-save-button');
    saveButton?.click();
  };

  const handleSaved = (payload: PendingSave) => {
    didSaveRef.current = true;
    setSavedDesignState(payload.designState);
    setPendingSave(payload);
  };

  const handleClosed = () => {
    if (didSaveRef.current) {
      // 保存后编辑器已关闭，等待覆盖原图的二次确认
      didSaveRef.current = false;
      return;
    }
    if (onClose) {
      onClose();
      return;
    }
    // 未保存直接关闭时重新打开编辑器，避免停留在空白页
    reopenEditor();
  };

  const cancelReplace = () => {
    setPendingSave(null);
    setSwitchAfterSave(null);
    setDirty(true);
    reopenEditor();
  };

  const confirmReplace = () => {
    if (!pendingSave) return;
    const dataUrl = pendingSave.dataUrl;
    const nextId = switchAfterSave;
    const replacedId = activeId;
    setImages((list) => list.map((item) => (item.id === activeId ? { ...item, src: dataUrl } : item)));
    onReplace?.(replacedId, { dataUrl, width: pendingSave.width, height: pendingSave.height });
    setPendingSave(null);
    setSwitchAfterSave(null);
    setSavedDesignState(null);
    setEditorError('');
    if (nextId) {
      doSwitchImage(nextId);
      setToast('已保存，已切换图片');
      return;
    }
    setEditorSession((value) => value + 1);
    setStage('editing');
    setDirty(false);
    setToast('已替换原图');
  };

  const handleEditorFailed = (message: string) => {
    setEditorError(message);
    setStage('error');
  };

  const sendAiEdit = (label: string) => {
    if (aiBusy) return;
    setAiPrompt('');
    setAiTask(label);
    setAiBusy(true);
    if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    aiTimerRef.current = window.setTimeout(() => {
      aiTimerRef.current = null;
      setAiBusy(false);
      setAiTask('');
      setDirty(true);
      setToast('AI 编辑完成，已应用到当前图片');
    }, AI_PROCESS_DURATION);
  };

  const showEditor = stage === 'editing';

  return (
    <div className="tie-page">
      {showEditor && (
        <div className="tie-editor-screen">
          <div className="tie-editor-shell">
            <div className="tie-editor-body">
              <EditorStage
                key={`${editorSession}-${activeImage.id}-${activeImage.src.length}`}
                source={activeImage.src}
                initialDesignState={savedDesignState}
                aiMode={aiOpen}
                onFieTabClick={() => setAiOpen(false)}
                onDirtyChange={setDirty}
                onSaved={handleSaved}
                onClosed={handleClosed}
                onFailed={handleEditorFailed}
              >
                {aiOpen && (
                  <div className="tie-ai-panel-wrap">
                    <div className="tie-ai-panel" role="region" aria-label="AI编辑">
                      <textarea
                        className="tie-ai-prompt"
                        value={aiPrompt}
                        onChange={(event) => setAiPrompt(event.target.value)}
                        placeholder="描述您希望如何调整图片，例如：把商品背景换成纯白色"
                        rows={2}
                        maxLength={200}
                        autoFocus
                      />
                      <div className="tie-ai-panel-row">
                        <span className="tie-ai-panel-label">快捷选项</span>
                        <div className="tie-ai-quick-row">
                          {AI_QUICK_OPTIONS.map((option) => {
                            const Icon = AI_QUICK_ICONS[option.key] || Sparkles;
                            return (
                              <CreditTip key={option.key} costText={AI_COST_TEXT} align="center">
                                <button
                                  type="button"
                                  className="tie-ai-chip"
                                  onClick={() => sendAiEdit(option.label)}
                                >
                                  <Icon size={15} />
                                  <span className="tie-ai-chip-label">
                                    {option.label}
                                    <i className="tie-ai-help">?</i>
                                  </span>
                                </button>
                              </CreditTip>
                            );
                          })}
                        </div>
                        <CreditTip costText={AI_COST_TEXT}>
                          <button
                            type="button"
                            className="tie-btn tie-btn--primary tie-ai-send"
                            disabled={!aiPrompt.trim()}
                            onClick={() => sendAiEdit(aiPrompt.trim())}
                          >
                            发送
                            <i className="tie-ai-help tie-ai-help--light">?</i>
                          </button>
                        </CreditTip>
                      </div>
                    </div>
                  </div>
                )}
              </EditorStage>

              <aside className="tie-image-panel" aria-label="图片列表">
                <div className="tie-image-panel-title">图片列表</div>
                {imageGroups.map((group) => (
                  <div className="tie-image-group" key={group.key}>
                    <div className="tie-image-group-label">{group.label}</div>
                    <div className="tie-image-grid">
                      {group.items.map((item) => {
                        const current = images.find((img) => img.id === item.id);
                        const src = current ? current.src : item.src;
                        const isActive = activeId === item.id;
                        const size = imageSizes[item.id];
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`tie-image-item${isActive ? ' is-active' : ''}`}
                            title={item.name}
                            aria-label={item.name}
                            onClick={() => switchImage(item.id)}
                          >
                            <img
                              className="tie-image-thumb"
                              src={src}
                              alt={item.name}
                              onLoad={(event) => {
                                const el = event.currentTarget;
                                const w = el.naturalWidth;
                                const h = el.naturalHeight;
                                if (!w || !h) return;
                                setImageSizes((prev) => {
                                  const cur = prev[item.id];
                                  if (cur && cur.w === w && cur.h === h) return prev;
                                  return { ...prev, [item.id]: { w, h } };
                                });
                              }}
                            />
                            {size && <span className="tie-image-res">{size.w}*{size.h}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </aside>

              <button
                type="button"
                className={`tie-ai-tab${aiOpen ? ' is-active' : ''}`}
                aria-label="AI编辑"
                onClick={() => setAiOpen((value) => !value)}
              >
                <Sparkles size={24} />
                <span className="tie-ai-tab-label">AI编辑</span>
              </button>

              {aiBusy && (
                <div className="tie-ai-busy" role="status" aria-live="polite">
                  <div className="tie-ai-busy-card">
                    <Loader2 size={22} className="tie-spin" />
                    <div className="tie-ai-busy-title">AI 正在编辑：{aiTask}</div>
                    <div className="tie-ai-busy-sub">处理完成前暂时不能进行其他编辑</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {pendingSwitchId && (
        <div className="tie-ai-layer">
          <div className="tie-confirm-dialog" role="dialog" aria-modal="true" aria-label="保存修改">
            <div className="tie-confirm-head">
              <span className="tie-confirm-title">
                <AlertCircle size={17} />
                保存修改？
              </span>
              <button
                type="button"
                className="tie-icon-btn"
                aria-label="关闭"
                onClick={() => setPendingSwitchId(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="tie-confirm-body">
              <p className="tie-confirm-text">
                当前图片有未保存的修改，切换图片后修改将丢失，是否先保存？
              </p>
            </div>
            <div className="tie-confirm-foot">
              <button type="button" className="tie-btn tie-btn--outline" onClick={() => setPendingSwitchId(null)}>
                取消
              </button>
              <button type="button" className="tie-btn tie-btn--outline" onClick={discardAndSwitch}>
                不保存
              </button>
              <button type="button" className="tie-btn tie-btn--primary" onClick={saveAndSwitch}>
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingSave && (
        <div className="tie-ai-layer">
          <div className="tie-confirm-dialog" role="dialog" aria-modal="true" aria-label="确认覆盖原图">
            <div className="tie-confirm-head">
              <span className="tie-confirm-title">
                <AlertCircle size={17} />
                确认覆盖原图？
              </span>
              <button type="button" className="tie-icon-btn" aria-label="关闭" onClick={cancelReplace}>
                <X size={16} />
              </button>
            </div>
            <div className="tie-confirm-body">
              <div className="tie-confirm-preview">
                <div className="tie-confirm-shot">
                  <img src={pendingSave.dataUrl} alt="修改后的图片" />
                </div>
                <ArrowRight size={18} className="tie-confirm-arrow" />
                <div className="tie-confirm-shot">
                  <img src={activeImage.src} alt="原图" />
                </div>
              </div>
              <p className="tie-confirm-text">
                保存后将用编辑结果直接替换系统中的原图，覆盖后原图无法恢复。
              </p>
            </div>
            <div className="tie-confirm-foot">
              <button type="button" className="tie-btn tie-btn--outline" onClick={cancelReplace}>
                取消
              </button>
              <button type="button" className="tie-btn tie-btn--primary" onClick={confirmReplace}>
                确认覆盖
              </button>
            </div>
          </div>
        </div>
      )}

      {stage === 'error' && (
        <>
          <header className="tie-topbar">
            <div className="tie-topbar-inner">
              <div className="tie-brand">
                <span className="tie-brand-mark">
                  <ImagePlus size={20} />
                </span>
                <div>
                  <h1 className="tie-brand-title">图片编辑</h1>
                  <p className="tie-brand-sub">编辑器加载遇到问题</p>
                </div>
              </div>
            </div>
          </header>
          <main className="tie-error-wrap">
            <div className="tie-error-card" role="alert">
              <span className="tie-error-icon">
                <AlertCircle size={26} />
              </span>
              <h2>编辑器加载失败</h2>
              <p>{editorError || '未能加载图片编辑器，请稍后重试。'}</p>
              <div className="tie-error-actions">
                <button type="button" className="tie-btn tie-btn--primary" onClick={reopenEditor}>
                  <RefreshCw size={15} />
                  重新加载
                </button>
              </div>
            </div>
          </main>
        </>
      )}

      {toast && (
        <div className="tie-toast" role="status">
          <Check size={14} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
