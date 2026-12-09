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
import goods15 from '../assets/goods-15.jpg';
import goods11 from '../assets/goods-11.jpeg';

export type PublishStatus = 'unpublished' | 'published';

export const PUBLISH_STATUS_LABEL: Record<PublishStatus, string> = {
  unpublished: '未刊登',
  published: '已刊登',
};

export type PublishedRecord = {
  storeId: number;
  image?: string;
  productTitle: string;
  productCode: string;
  status: PublishStatus;
  claimedAt?: string;
  publishedAt?: string;
  onlineUrl?: string;
};

export type ClaimedGoods = {
  id: string;
  title: string;
  image: string;
  category: string;
  categoryPath: string;
  records: PublishedRecord[];
  updatedAt: string;
};

export function goodsStatus(records: PublishedRecord[]): PublishStatus {
  return records.some((record) => record.status === 'published') ? 'published' : 'unpublished';
}

const RAW_CLAIMED_GOODS: ClaimedGoods[] = [
  {
    id: '20481761301',
    title: "Men's Graphic Print Cotton T-Shirt Crew Neck Short Sleeve Casual Tee",
    image: goods1,
    category: 'T恤',
    categoryPath: '服饰 > 上装 > T恤',
    records: [
      { storeId: 152, productTitle: '冠军奖杯印花纯棉短袖 T 恤', productCode: 'P20481761301-1', status: 'published', publishedAt: '2026-12-08 10:24', onlineUrl: 'https://example.com/products/P20481761301-1' },
      { storeId: 302, productTitle: '复古做旧印花圆领 T 恤', productCode: 'P20481761301-2', status: 'published', publishedAt: '2026-12-08 10:26', onlineUrl: 'https://example.com/products/P20481761301-2' },
    ],
    updatedAt: '2026-12-08 10:26',
  },
  {
    id: '20481762404',
    title: "Men's Casual Tracksuit Set Hoodie Sweatshirt and Sweatpants Two Piece Set",
    image: goods2,
    category: '运动套装',
    categoryPath: '服饰 > 套装 > 运动套装',
    records: [
      { storeId: 152, productTitle: '灰黑拼色连帽运动套装', productCode: 'P20481762404-1', status: 'unpublished' },
    ],
    updatedAt: '2026-12-08 09:45',
  },
  {
    id: '20481766203',
    title: "Men's Light Wash Straight Leg Denim Jeans Casual Pants",
    image: goods3,
    category: '牛仔裤',
    categoryPath: '服饰 > 裤装 > 牛仔裤',
    records: [
      { storeId: 302, productTitle: '浅灰水洗直筒牛仔裤', productCode: 'P20481766203-1', status: 'unpublished' },
    ],
    updatedAt: '2026-12-07 18:30',
  },
  {
    id: '20481762704',
    title: 'Vintage Wash Wide Leg Jeans Denim Pants for Men',
    image: goods4,
    category: '牛仔裤',
    categoryPath: '服饰 > 裤装 > 牛仔裤',
    records: [
      { storeId: 152, productTitle: '复古做旧阔腿牛仔裤', productCode: 'P20481762704-1', status: 'unpublished' },
    ],
    updatedAt: '2026-12-07 16:12',
  },
  {
    id: '20481766003',
    title: "Large Capacity Leather Tote Bag Women's Shoulder Handbag",
    image: goods5,
    category: '手提包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 手提包',
    records: [
      { storeId: 152, productTitle: '大容量通勤托特包 · 轻奢款', productCode: 'P20481766003-1', status: 'published', publishedAt: '2026-12-07 14:08', onlineUrl: 'https://example.com/products/P20481766003-1' },
      { storeId: 302, productTitle: '大容量通勤托特包 · 通勤款', productCode: 'P20481766003-2', status: 'published', publishedAt: '2026-12-07 14:12', onlineUrl: 'https://example.com/products/P20481766003-2' },
    ],
    updatedAt: '2026-12-07 14:12',
  },
  {
    id: '20481763101',
    title: 'Quilted Chain Shoulder Bag Classic Lambskin Crossbody Bag',
    image: goods6,
    category: '单肩包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 单肩包',
    records: [
      { storeId: 302, productTitle: '菱格链条单肩包', productCode: 'P20481763101-1', status: 'unpublished' },
    ],
    updatedAt: '2026-12-07 11:36',
  },
  {
    id: '20481763502',
    title: "Suede Crossbody Bag Women's Small Square Shoulder Bag",
    image: goods7,
    category: '斜挎包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 斜挎包',
    records: [
      { storeId: 152, productTitle: '青绿麂皮小方斜挎包', productCode: 'P20481763502-1', status: 'unpublished' },
    ],
    updatedAt: '2026-12-06 17:50',
  },
  {
    id: '20481763901',
    title: "Retro Suede Shoulder Bag Women's Flap Crossbody Purse",
    image: goods8,
    category: '斜挎包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 斜挎包',
    records: [
      { storeId: 152, productTitle: '酒红麂皮复古搭扣包', productCode: 'P20481763901-1', status: 'published', publishedAt: '2026-12-06 15:22', onlineUrl: 'https://example.com/products/P20481763901-1' },
      { storeId: 302, productTitle: '酒红麂皮翻盖斜挎包', productCode: 'P20481763901-2', status: 'published', publishedAt: '2026-12-06 15:26', onlineUrl: 'https://example.com/products/P20481763901-2' },
    ],
    updatedAt: '2026-12-06 15:26',
  },
  {
    id: '20481764101',
    title: "Women's White Leather Shoulder Bag Small Handbag Purse",
    image: goods9,
    category: '单肩包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 单肩包',
    records: [
      { storeId: 301, productTitle: '白色软皮手提腋下包', productCode: 'P20481764101-1', status: 'published', publishedAt: '2026-12-06 11:02', onlineUrl: 'https://example.com/products/P20481764101-1' },
      { storeId: 152, productTitle: '白色软皮斜挎小包', productCode: 'P20481764101-2', status: 'unpublished' },
    ],
    updatedAt: '2026-12-06 11:02',
  },
  {
    id: '20481764303',
    title: 'Black Sequin Chain Shoulder Bag Evening Clutch Purse',
    image: goods11,
    category: '单肩包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 单肩包',
    records: [
      { storeId: 153, productTitle: '黑色亮片链条晚宴包', productCode: 'P20481764303-1', status: 'unpublished' },
      { storeId: 1957, productTitle: '黑色亮片小方单肩包', productCode: 'P20481764303-2', status: 'published', publishedAt: '2026-12-05 20:14', onlineUrl: 'https://example.com/products/P20481764303-2' },
    ],
    updatedAt: '2026-12-05 20:14',
  },
  {
    id: '20481767601',
    title: 'Crystal Sequin Small Square Shoulder Bag Evening Purse',
    image: goods10,
    category: '斜挎包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 斜挎包',
    records: [
      { storeId: 301, productTitle: '湖蓝亮片链条小方包', productCode: 'P20481767601-1', status: 'published', publishedAt: '2026-12-05 17:26', onlineUrl: 'https://example.com/products/P20481767601-1' },
      { storeId: 303, productTitle: '湖蓝亮片晚宴斜挎包', productCode: 'P20481767601-2', status: 'unpublished' },
    ],
    updatedAt: '2026-12-05 17:26',
  },
  {
    id: '20481767702',
    title: 'Waterproof Long Tube Rain Boots Women Knee High Boots',
    image: goods12,
    category: '长靴',
    categoryPath: '鞋 > 女鞋 > 长靴',
    records: [
      { storeId: 302, productTitle: '黑色长筒防水雨靴', productCode: 'P20481767702-1', status: 'published', publishedAt: '2026-12-05 15:40', onlineUrl: 'https://example.com/products/P20481767702-1' },
    ],
    updatedAt: '2026-12-05 15:40',
  },
  {
    id: '20481767803',
    title: 'White Chunky Platform Lace Up Martin Boots Ankle Boots',
    image: goods13,
    category: '马丁靴',
    categoryPath: '鞋 > 女鞋 > 马丁靴',
    records: [
      { storeId: 153, productTitle: '白色厚底系带马丁靴', productCode: 'P20481767803-1', status: 'unpublished' },
    ],
    updatedAt: '2026-12-05 13:12',
  },
  {
    id: '20481767901',
    title: 'Grey Green Cushion Running Shoes Breathable Sneakers',
    image: goods15,
    category: '运动鞋',
    categoryPath: '鞋 > 男鞋 > 运动鞋',
    records: [
      { storeId: 303, productTitle: '灰绿缓震厚底运动鞋', productCode: 'P20481767901-1', status: 'published', publishedAt: '2026-12-04 18:35', onlineUrl: 'https://example.com/products/P20481767901-1' },
      { storeId: 1957, productTitle: '灰绿缓震轻量运动鞋', productCode: 'P20481767901-2', status: 'published', publishedAt: '2026-12-04 18:40', onlineUrl: 'https://example.com/products/P20481767901-2' },
    ],
    updatedAt: '2026-12-04 18:40',
  },
];

export const CLAIMED_GOODS: ClaimedGoods[] = RAW_CLAIMED_GOODS.map((row) => ({
  ...row,
  records: row.records.map((record) => ({
    ...record,
    claimedAt: record.claimedAt ?? record.publishedAt ?? row.updatedAt,
  })),
}));
