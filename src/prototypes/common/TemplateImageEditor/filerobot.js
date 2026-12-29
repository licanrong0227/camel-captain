/**
 * Filerobot Image Editor 4.9.1 按需加载与配置组装。
 * 脚本下载在本地 assets/vendor 下，不使用外网 CDN，也不开启云端图片/翻译服务。
 */
import filerobotScriptUrl from './assets/vendor/filerobot-image-editor.min.js?url';
import { FILEROBOT_ZH_TRANSLATIONS } from './translations';
import { EDITOR_CONFIG, ZH_FONTS } from './editorConfig';

let loadPromise = null;

/** 按需插入本地脚本，只加载一次 */
export function loadFilerobot() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('当前环境不支持加载编辑器'));
  }
  if (window.FilerobotImageEditor) {
    return Promise.resolve(window.FilerobotImageEditor);
  }
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = filerobotScriptUrl;
    script.async = true;
    script.dataset.axhubSource = 'filerobot-image-editor';
    script.onload = () => {
      if (window.FilerobotImageEditor) {
        resolve(window.FilerobotImageEditor);
      } else {
        loadPromise = null;
        reject(new Error('编辑器脚本已加载，但未找到编辑器实例'));
      }
    };
    script.onerror = () => {
      loadPromise = null;
      script.remove();
      reject(new Error('编辑器脚本加载失败，请检查网络后重试'));
    };
    document.head.appendChild(script);
  });
  return loadPromise;
}

const TAB_KEY_MAP = {
  Adjust: 'ADJUST',
  Finetune: 'FINETUNE',
  Filters: 'FILTERS',
  Watermark: 'WATERMARK',
  Annotate: 'ANNOTATE',
  Resize: 'RESIZE',
};

function resolveTab(Filerobot, name) {
  const key = TAB_KEY_MAP[name];
  const value = key && Filerobot.TABS ? Filerobot.TABS[key] : null;
  return value || name;
}

function resolveTool(Filerobot, name) {
  if (!name) return undefined;
  const key = String(name).toUpperCase().replace(/-/g, '_');
  return (Filerobot.TOOLS && Filerobot.TOOLS[key]) || name;
}

/** 将模板中保存过的设计状态套到当前图片上（避免沿用旧图地址） */
export function prepareDesignState(designState, source) {
  if (!designState) return null;
  return { ...designState, imgSrc: source };
}

const SCALED_TEXT_FIELDS = ['width', 'height', 'fontSize', 'letterSpacing', 'strokeWidth', 'shadowOffsetX', 'shadowOffsetY', 'shadowBlur'];
const SCALED_IMAGE_FIELDS = ['width', 'height', 'strokeWidth', 'shadowOffsetX', 'shadowOffsetY', 'shadowBlur'];

/** Filerobot 4.9.1 画布相对容器的固定留白（左侧工具栏 / 顶栏与底部工具面板） */
const CANVAS_INSET_X = 140;
const CANVAS_INSET_Y = 221;

const naturalSizeCache = new Map();

/** 读取图片原始宽高，用于推算编辑器内展示尺寸 */
export function loadImageSize(src) {
  if (naturalSizeCache.has(src)) return Promise.resolve(naturalSizeCache.get(src));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const size = { width: img.naturalWidth, height: img.naturalHeight };
      naturalSizeCache.set(src, size);
      resolve(size);
    };
    img.onerror = () => reject(new Error('图片尺寸读取失败'));
    img.src = src;
  });
}

/**
 * 推算 Filerobot 画布内图片的展示尺寸（与库内 shownImageDimensions 计算方式一致）。
 * 窄屏（≤760px）下编辑器会切换为移动布局，留白不同，此时不做换算。
 */
export function estimateShownImageDimensions(container, natural) {
  if (!container || !natural || !natural.width || !natural.height) return null;
  if (typeof window === 'undefined' || window.innerWidth <= 760) return null;
  const rect = container.getBoundingClientRect();
  const canvasW = rect.width - CANVAS_INSET_X;
  const canvasH = rect.height - CANVAS_INSET_Y;
  if (canvasW <= 0 || canvasH <= 0) return null;
  const cf = 2 * 0.05 * Math.min(window.innerHeight, window.innerWidth);
  const maxW = Math.max(10, natural.width - cf);
  const maxH = maxW / (natural.width / natural.height);
  const fit = Math.min(canvasW / natural.width, canvasH / natural.height);
  if (!fit || fit <= 0) return null;
  return { width: maxW * fit, height: maxH * fit };
}

/**
 * 按展示图片尺寸比例换算标注坐标与大小。
 * Filerobot 的标注坐标基于 shownImageDimensions，切换窗口或换图后展示尺寸会变化，直接套用旧坐标会偏移或裁切。
 */
export function scaleDesignStateAnnotations(designState, fromDims, toDims) {
  const sx = toDims.width / fromDims.width;
  const sy = toDims.height / fromDims.height;
  if (!sx || !sy || !Number.isFinite(sx) || !Number.isFinite(sy)) return null;
  if (Math.abs(sx - 1) < 0.02 && Math.abs(sy - 1) < 0.02) return null;
  const size = Math.min(sx, sy);
  const annotations = {};
  Object.keys(designState.annotations || {}).forEach((key) => {
    const ann = designState.annotations[key];
    if (!ann) return;
    const next = { ...ann };
    if (typeof next.x === 'number') next.x *= sx;
    if (typeof next.y === 'number') next.y *= sy;
    if (next.name === 'Image' && next.id === 'watermark') {
      // 图片水印按缩放系数等比缩放
      if (typeof next.scaleX === 'number') next.scaleX *= size;
      if (typeof next.scaleY === 'number') next.scaleY *= size;
    } else {
      const fields = next.name === 'Image' ? SCALED_IMAGE_FIELDS : SCALED_TEXT_FIELDS;
      fields.forEach((field) => {
        if (typeof next[field] === 'number') next[field] *= size;
      });
    }
    annotations[key] = next;
  });
  return annotations;
}

/** 渲染前把预置 / 历史 designState 的标注换算到当前窗口的展示尺寸 */
export function fitDesignStateToViewport(designState, container, natural) {
  if (!designState || !designState.annotations) return designState;
  const fromDims = designState.shownImageDimensions;
  if (!fromDims || !fromDims.width || !fromDims.height) return designState;
  const target = estimateShownImageDimensions(container, natural);
  if (!target) return designState;
  const annotations = scaleDesignStateAnnotations(designState, fromDims, target);
  if (!annotations) return designState;
  return {
    ...designState,
    annotations,
    shownImageDimensions: { ...target, scaledBy: fromDims.scaledBy || 1 },
  };
}

/** 按当前图片 + 历史设计状态生成 Filerobot 配置（左侧开放全部现有页签与工具） */
export function buildFilerobotConfig(Filerobot, source, designState) {
  const config = {
    source,
    language: 'zh',
    useBackendTranslations: false,
    translations: FILEROBOT_ZH_TRANSLATIONS,
    useCloudimage: false,
    tabsIds: EDITOR_CONFIG.tabsIds.map((name) => resolveTab(Filerobot, name)),
    defaultTabId: resolveTab(Filerobot, EDITOR_CONFIG.defaultTabId),
    defaultToolId: resolveTool(Filerobot, EDITOR_CONFIG.defaultToolId),
    annotationsCommon: EDITOR_CONFIG.annotationsCommon,
    Text: {
      ...EDITOR_CONFIG.text,
      fonts: ZH_FONTS,
    },
    Image: EDITOR_CONFIG.image,
    Watermark: EDITOR_CONFIG.watermark,
    closeAfterSave: true,
    defaultSavedImageName: '编辑结果',
    // 返回 false 跳过库自带的「另存为」弹窗（名称/格式/调整尺寸），保存直接走覆盖原图确认
    onBeforeSave: () => false,
    loadableDesignState: prepareDesignState(designState, source),
  };
  return config;
}
