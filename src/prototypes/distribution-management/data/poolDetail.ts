import goods1 from '../assets/goods-1.jpg';
import goods2 from '../assets/goods-2.jpg';
import goods3 from '../assets/goods-3.jpg';
import goods4 from '../assets/goods-4.jpg';
import goods5 from '../assets/goods-5.jpg';
import goods6 from '../assets/goods-6.jpg';
import goods7 from '../assets/goods-7.jpg';
import goods8 from '../assets/goods-8.jpg';
import goods9 from '../assets/goods-9.jpg';
import goods10 from '../assets/goods-10.jpg';
import goods12 from '../assets/goods-12.jpeg';
import goods13 from '../assets/goods-13.jpg';
import goods14 from '../assets/goods-14.jpg';
import goods15 from '../assets/goods-15.jpg';
import goods16 from '../assets/goods-16.jpg';
import type { PoolGoods } from './pool';

export interface PoolDetailAttribute {
  name: string;
  value: string;
}

export interface PoolDetailImage {
  src: string;
  size: string;
}

export interface PoolDetailSku {
  color: string;
  size: string;
  skuCode: string;
  stock: number;
  price: number;
  weight: string;
  hue: number;
}

export interface PoolDetailSpecValue {
  label: string;
  hue?: number;
}

export interface PoolDetailVideo {
  name: string;
  hue: number;
}

export interface PoolDetailSizeChart {
  columns: string[];
  rows: { label: string; values: string[] }[];
}

export interface PoolDetailData {
  itemCode: string;
  source: string;
  categoryId: string;
  categoryPath: string;
  attributes: PoolDetailAttribute[];
  keywords: string[];
  shortDescription: string[];
  images: PoolDetailImage[];
  videos: PoolDetailVideo[];
  detailImages: PoolDetailImage[];
  description: string;
  specs: { name: string; values: PoolDetailSpecValue[] }[];
  skus: PoolDetailSku[];
  sizeChart: PoolDetailSizeChart;
  moq: string;
  priceRange: string;
  priceTiers: { qty: string; price: number }[];
  weight: string;
  packageSize: string;
  currency: string;
  language: string;
  link: string;
  firstCollectedAt: string;
  latestCollectedAt: string;
  collectVersion: number;
}

function hashText(text: string) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash;
}

const colorPool = ['黑色', '棕色', '米白', '酒红', '藏青', '卡其'];
const sizePool = ['小号', '中号', '大号'];
const attrNames = ['品牌', '材质', '适用人群', '风格', '季节', '产地', '闭合方式', '内部结构'];
const attrValuePools = [
  ['无品牌', 'YAKUDA', '自有品牌'],
  ['PU 皮革', '头层牛皮', '涤纶', '棉麻'],
  ['女性', '男性', '通用'],
  ['通勤', '复古', '休闲', '欧美'],
  ['春季', '夏季', '秋季', '四季'],
  ['中国', '广州', '浙江'],
  ['拉链', '磁扣', '纽扣'],
  ['主袋 + 内贴袋', '多层分隔', '单主袋'],
];

function albumFor(goods: PoolGoods): string[] {
  if (goods.categoryPath.includes('箱包')) return [goods.image, goods8, goods9, goods10];
  if (goods.categoryPath.includes('鞋')) return [goods.image, goods12, goods13, goods14, goods15, goods16];
  if (goods.categoryPath.includes('服饰')) return [goods.image, goods1, goods2, goods3, goods4];
  return [goods.image, goods5, goods6, goods7, goods8];
}

function buildImages(album: string[], hash: number, count: number): PoolDetailImage[] {
  return Array.from({ length: count }, (_, index) => ({
    src: album[index % album.length],
    size: `${760 + ((hash >>> index) % 180)}*${720 + ((hash >>> (index + 3)) % 160)}`,
  }));
}

const videoNames = ['商品360°展示.mp4', '细节实拍.mp4', '上身效果.mp4', '包装与附件.mp4'];

function buildVideos(hash: number, baseHue: number): PoolDetailVideo[] {
  return [{ name: videoNames[hash % videoNames.length], hue: (baseHue + 22) % 360 }];
}

function buildSizeChart(category: string | undefined, hash: number): PoolDetailSizeChart {
  if ((category || '').includes('包') || (category || '').includes('箱')) {
    const baseLength = 22 + (hash % 6);
    return {
      columns: ['尺码', '长 (CM)', '宽 (CM)', '高 (CM)', '肩带 (CM)'],
      rows: ['小号', '中号', '大号'].map((label, index) => ({
        label,
        values: [
          String(baseLength + index * 4),
          String(10 + (hash % 4) + index * 2),
          String(16 + (hash % 5) + index * 2),
          String(58 + (hash % 9) + index * 4),
        ],
      })),
    };
  }
  return {
    columns: ['尺码', '衣长 (CM)', '胸围 (CM)', '肩宽 (CM)', '袖长 (CM)'],
    rows: ['S', 'M', 'L', 'XL', 'XXL'].map((label, index) => ({
      label,
      values: [
        String(58 + index * 2 + (hash % 2)),
        String(92 + index * 4),
        String(38 + index * 2),
        String(20 + index),
      ],
    })),
  };
}

function buildSkuCode(itemCode: string, index: number) {
  return `${itemCode}-${String(index + 1).padStart(5, '0')}`;
}

export function buildPoolDetail(goods: PoolGoods): PoolDetailData {
  const hash = hashText(goods.id + goods.title);
  const baseHue = hash % 360;
  const basePrice = 19.9;
  const colors = colorPool.slice(0, 3 + (hash % 2));
  const album = albumFor(goods);
  const skus: PoolDetailSku[] = colors.flatMap((color, colorIndex) =>
    sizePool.map((size, sizeIndex) => ({
      color,
      size,
      skuCode: buildSkuCode(goods.id, colorIndex * sizePool.length + sizeIndex),
      stock: 200 + ((hash >>> (colorIndex + sizeIndex)) % 46) * 100,
      price: Number((basePrice + colorIndex * 1.5 + sizeIndex * 0.8).toFixed(2)),
      weight: (0.03 + ((hash >>> 5) % 9) / 100).toFixed(3),
      hue: (baseHue + colorIndex * 24) % 360,
    })),
  );
  const attributes = attrNames.map((name, index) => ({
    name,
    value: attrValuePools[index][(hash >>> (index + 2)) % attrValuePools[index].length],
  }));
  const titleParts = goods.title.split(/[ ·/]+/).filter(Boolean);
  const keywords = Array.from(
    new Set([...titleParts.slice(0, 3), goods.category, '跨境', '一件代发']),
  ).slice(0, 6);
  const prices = skus.map((sku) => sku.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const midPrice = Number(((minPrice + maxPrice) / 2).toFixed(2));
  const shortDescription = [
    `采用${attributes[1].value}材质，${attributes[3].value}设计，${attributes[2].value}适用，适合日常通勤与出街。`,
    '多色多规格可选，支持一件代发，现货快速发出。',
    '做工细致，耐磨易打理，跨境热销款。',
  ];

  return {
    itemCode: goods.id,
    source: '敦煌网',
    categoryId: String(20000 + (hash % 29999)),
    categoryPath: goods.categoryPath,
    attributes,
    keywords,
    shortDescription,
    images: buildImages(album, hash, 6),
    videos: buildVideos(hash, (baseHue + 10) % 360),
    detailImages: buildImages(album.slice().reverse(), hash >>> 3, 4),
    description: `【产品卖点】${goods.title}，${attributes[2].value}适用，${attributes[3].value}风格，适合日常通勤与出街场景。\n【材质说明】${attributes[1].value}，做工细致，耐用易打理。\n【包装清单】主商品 × 1，防尘袋 × 1。`,
    specs: [
      {
        name: '颜色',
        values: colors.map((color, index) => ({
          label: color,
          hue: (baseHue + index * 24) % 360,
        })),
      },
      { name: '尺寸', values: sizePool.map((label) => ({ label })) },
    ],
    skus,
    sizeChart: buildSizeChart(goods.category, hash),
    moq: '1 件',
    priceRange: `${minPrice} - ${maxPrice}`,
    priceTiers: [
      { qty: '1 件+', price: maxPrice },
      { qty: '5 件+', price: midPrice },
      { qty: '18 件+', price: minPrice },
    ],
    weight: `${(0.2 + (hash % 90) / 100).toFixed(2)} KG`,
    packageSize: `${30 + (hash % 30)} × ${20 + (hash % 15)} × ${8 + (hash % 10)} CM`,
    currency: 'USD',
    language: '英语',
    link: `https://www.dhgate.com/product/${goods.id}.html`,
    firstCollectedAt: '2026-11-28 09:12',
    latestCollectedAt: '2026-12-08 18:40',
    collectVersion: 1,
  };
}
