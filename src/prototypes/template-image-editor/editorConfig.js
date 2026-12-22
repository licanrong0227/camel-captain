/**
 * 图片编辑器配置（集中维护，调整默认值或图库只改本文件）。
 *
 * 字段说明：
 * - tabsIds：左侧全部功能页签（Annotate 标注 / Adjust 调整 / Watermark 水印 / Finetune 微调 / Filters 滤镜 / Resize 尺寸）
 * - defaultTabId / defaultToolId：打开编辑器时默认停留的页签与工具
 * - annotationsCommon：标注元素通用样式（填充、描边）
 * - text：Filerobot Text 默认配置（默认文字、字号、颜色、字体）
 * - image：标注页签的图片贴纸图库（2 个本地角标贴纸）与是否允许上传
 * - watermark：水印页签配置（图片水印图库、是否隐藏文字水印入口）
 * - SYSTEM_IMAGE_GROUPS：系统中的商品图片列表（主图 / SKU图 / 站外推广图 / 详情图）
 * - AI_QUICK_OPTIONS / AI_COST_TEXT：AI编辑快捷选项与算力消耗文案
 */
import stickerSale from './assets/sticker-sale.svg';
import stickerNew from './assets/sticker-new.svg';
import watermarkBrand from './assets/watermark-brand.svg';
import watermarkSeal from './assets/watermark-seal.svg';
import demoProduct from './assets/demo-product.jpg';
import imgSku1 from './assets/img-sku-1.jpg';
import imgSku2 from './assets/img-sku-2.jpg';
import imgPromo1 from './assets/img-promo-1.jpg';
import imgDetail1 from './assets/img-detail-1.jpg';
import imgDetail2 from './assets/img-detail-2.jpg';

/** 默认演示图片（本地商品图） */
export const DEMO_IMAGE = demoProduct;

/** 中文可用字体列表，避免出现英文默认字体项 */
export const ZH_FONTS = [
  { label: '微软雅黑', value: 'Microsoft YaHei' },
  { label: '苹方', value: 'PingFang SC' },
  { label: '黑体', value: 'SimHei' },
  { label: '宋体', value: 'SimSun' },
  { label: '楷体', value: 'KaiTi' },
];

/** 角标贴纸图库（标注 → 图片） */
const STICKER_GALLERY = [
  { originalUrl: stickerSale, previewUrl: stickerSale },
  { originalUrl: stickerNew, previewUrl: stickerNew },
];

/** 图片水印图库（水印 → 图片水印） */
const WATERMARK_GALLERY = [
  { url: watermarkBrand, previewUrl: watermarkBrand },
  { url: watermarkSeal, previewUrl: watermarkSeal },
];

/** 系统中的商品图片（右侧图片列表，点击切换当前编辑的图片） */
export const SYSTEM_IMAGE_GROUPS = [
  {
    key: 'main',
    label: '主图',
    items: [{ id: 'main-1', name: '主图 1', src: demoProduct }],
  },
  {
    key: 'sku',
    label: 'SKU图',
    items: [
      { id: 'sku-1', name: 'SKU-手提款', src: imgSku1 },
      { id: 'sku-2', name: 'SKU-白底款', src: imgSku2 },
    ],
  },
  {
    key: 'promo',
    label: '站外推广图',
    items: [{ id: 'promo-1', name: '推广图 1', src: imgPromo1 }],
  },
  {
    key: 'detail',
    label: '详情图',
    items: [
      { id: 'detail-1', name: '详情图 1', src: imgDetail1 },
      { id: 'detail-2', name: '详情图 2', src: imgDetail2 },
    ],
  },
];

/** 算力提示气泡口径（提示词发送与快捷选项共用） */
export const AI_COST_TEXT = '每修改一次消耗 xx 算力';

/** AI编辑快捷选项 */
export const AI_QUICK_OPTIONS = [
  { key: 'white-bg', label: '转白底' },
  { key: 'translate', label: '翻译' },
  { key: 'remove-watermark', label: '去水印' },
  { key: 'enhance', label: '修复清晰度' },
];

export const EDITOR_CONFIG = {
  tabsIds: ['Annotate', 'Adjust', 'Watermark', 'Finetune', 'Filters', 'Resize'],
  defaultTabId: 'Annotate',
  defaultToolId: 'Text',
  annotationsCommon: {
    fill: '#ffffff',
    stroke: '#1D2129',
    strokeWidth: 0,
  },
  text: {
    text: '请输入文字',
    fontSize: 36,
    fill: '#1D2129',
    fontFamily: 'Microsoft YaHei',
    stroke: '#ffffff',
    strokeWidth: 0,
  },
  image: {
    gallery: STICKER_GALLERY,
    disableUpload: true,
  },
  watermark: {
    gallery: WATERMARK_GALLERY,
    hideTextWatermark: false,
  },
};
