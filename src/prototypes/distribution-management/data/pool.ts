import goods1 from '../assets/goods-1.jpg';
import goods2 from '../assets/goods-2.jpg';
import goods8 from '../assets/goods-8.jpg';
import goods9 from '../assets/goods-9.jpg';
import goods10 from '../assets/goods-10.jpg';
import goods12 from '../assets/goods-12.jpeg';
import goods13 from '../assets/goods-13.jpg';
import goods14 from '../assets/goods-14.jpg';
import goods15 from '../assets/goods-15.jpg';
import goods16 from '../assets/goods-16.jpg';

export type PoolGoods = {
  id: string;
  title: string;
  image: string;
  category: string;
  categoryPath: string;
  available: number;
};

export const POOL_GOODS: PoolGoods[] = [
  {
    id: '20481765601',
    title: 'Crystal Sequin Small Square Shoulder Bag Evening Purse',
    image: goods10,
    category: '斜挎包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 斜挎包',
    available: 24,
  },
  {
    id: '20481765702',
    title: 'Waterproof Long Tube Rain Boots Women Knee High Boots',
    image: goods12,
    category: '长靴',
    categoryPath: '鞋 > 女鞋 > 长靴',
    available: 20,
  },
  {
    id: '20481765803',
    title: 'White Chunky Platform Lace Up Martin Boots Ankle Boots',
    image: goods13,
    category: '马丁靴',
    categoryPath: '鞋 > 女鞋 > 马丁靴',
    available: 16,
  },
  {
    id: '20481765901',
    title: 'Black Chunky Sole Leather Loafers Slip On Shoes',
    image: goods14,
    category: '乐福鞋',
    categoryPath: '鞋 > 男鞋 > 乐福鞋',
    available: 18,
  },
  {
    id: '20481766102',
    title: 'Grey Green Cushion Running Shoes Breathable Sneakers',
    image: goods15,
    category: '运动鞋',
    categoryPath: '鞋 > 男鞋 > 运动鞋',
    available: 30,
  },
  {
    id: '20481766303',
    title: 'Black Genuine Leather Penny Loafers Classic Dress Shoes',
    image: goods16,
    category: '乐福鞋',
    categoryPath: '鞋 > 男鞋 > 乐福鞋',
    available: 12,
  },
  {
    id: '20481766401',
    title: 'Khaki Canvas Tote Bag Large Capacity Shoulder Bag',
    image: goods9,
    category: '手提包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 手提包',
    available: 22,
  },
  {
    id: '20481766502',
    title: "Wine Red Suede Crossbody Bag Women's Flap Purse",
    image: goods8,
    category: '斜挎包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 斜挎包',
    available: 14,
  },
  {
    id: '20481766603',
    title: 'Champion Trophy Print Cotton T-Shirt Black Colorway',
    image: goods1,
    category: 'T恤',
    categoryPath: '服饰 > 上装 > T恤',
    available: 36,
  },
  {
    id: '20481766701',
    title: 'Grey Black Two Piece Tracksuit Fleece Lined Set',
    image: goods2,
    category: '运动套装',
    categoryPath: '服饰 > 套装 > 运动套装',
    available: 18,
  },
  {
    id: '20481766802',
    title: 'Champion Trophy Print Cotton T-Shirt White Colorway',
    image: goods1,
    category: 'T恤',
    categoryPath: '服饰 > 上装 > T恤',
    available: 28,
  },
  {
    id: '20481766903',
    title: 'Grey Black Two Piece Tracksuit Lightweight Set',
    image: goods2,
    category: '运动套装',
    categoryPath: '服饰 > 套装 > 运动套装',
    available: 15,
  },
  {
    id: '20481767001',
    title: "White Leather Shoulder Bag New Colorway Small Purse",
    image: goods9,
    category: '单肩包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 单肩包',
    available: 18,
  },
  {
    id: '20481767102',
    title: 'Crystal Beaded Evening Bag Silver Chain Shoulder Bag',
    image: goods10,
    category: '斜挎包',
    categoryPath: '箱包及箱包辅料 > 时装包 > 斜挎包',
    available: 16,
  },
  {
    id: '20481767203',
    title: 'Black Short Tube Rain Boots Waterproof Ankle Boots',
    image: goods12,
    category: '长靴',
    categoryPath: '鞋 > 女鞋 > 长靴',
    available: 13,
  },
  {
    id: '20481767301',
    title: 'White Chunky Platform Martin Boots Short Version',
    image: goods13,
    category: '马丁靴',
    categoryPath: '鞋 > 女鞋 > 马丁靴',
    available: 12,
  },
  {
    id: '20481767402',
    title: 'Grey Green Cushion Running Shoes New Colorway',
    image: goods15,
    category: '运动鞋',
    categoryPath: '鞋 > 男鞋 > 运动鞋',
    available: 22,
  },
  {
    id: '20481767503',
    title: 'Black Genuine Leather Penny Loafers New Sole',
    image: goods16,
    category: '乐福鞋',
    categoryPath: '鞋 > 男鞋 > 乐福鞋',
    available: 3,
  },
];
