import product1 from './assets/product-1.jpg';
import product2 from './assets/product-2.jpg';
import product3 from './assets/product-3.jpg';
import product4 from './assets/product-4.jpg';
import product5 from './assets/product-5.jpg';

export const PRODUCT_IMAGES: Record<string, string> = {
  'product-1.jpg': product1,
  'product-2.jpg': product2,
  'product-3.jpg': product3,
  'product-4.jpg': product4,
  'product-5.jpg': product5,
};

export const resolveProductImage = (image: string) => PRODUCT_IMAGES[image] || image;

export type ShipMethod = 1 | 2 | 3;

export interface ProductAttr {
  label: string;
  value: string;
}

export interface ProductInfo {
  title: string;
  image: string;
  attrs: ProductAttr[];
  onlineCode: string;
}

export interface AddressInfo {
  fullName: string;
  mobile: string;
  detail: string;
}

export interface PurchaseRow {
  id: string;
  supplyStatus: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  orderNo: string;
  isBatch: boolean;
  platformOrderNo: string;
  product: ProductInfo;
  receiptAddress: AddressInfo;
  remark: string;
  purchaseQty: number;
  supplyQty?: number | null;
  price?: number | null;
  orderTime: string;
  confirmTime?: string;
  shipTime?: string;
  handleTime?: string;
  shipMethod?: ShipMethod;
  expressCompany?: string;
  trackingNo?: string;
  contactName?: string;
  contactPhone?: string;
  plateNo?: string;
  freight?: number | null;
  inbound?: boolean;
  rejectReason?: string;
}

export const SHIP_METHOD_OPTIONS: Array<{ value: ShipMethod; label: string }> = [
  { value: 1, label: '快递' },
  { value: 2, label: '货拉拉' },
  { value: 3, label: '自送' },
];

export const EXPRESS_COMPANIES = [
  '顺丰',
  '中通快递',
  '圆通速递',
  '韵达快递',
  '申通快递',
  '极兔速递',
  '京东快递',
  '邮政EMS',
  '德邦快递',
];

export const SEARCH_TYPE_OPTIONS = [
  { label: '采购单号', value: 'orderNo' },
  { label: '平台订单号', value: 'platformOrderNo' },
  { label: '线上产品编码', value: 'onlineItemCode' },
];

export type TabValue = 0 | 1 | 2 | 3;

export const STATUS_TABS: Array<{ value: TabValue; label: string }> = [
  { value: 0, label: '待确认采购单' },
  { value: 1, label: '已确认采购单' },
  { value: 2, label: '已发货' },
  { value: 3, label: '已拒绝/超时/已取消/已关闭/已作废' },
];

export const REJECTED_STATUS_OPTIONS = [
  { label: '全部', value: '' },
  { label: '已拒绝', value: 3 },
  { label: '超时未响应', value: 4 },
  { label: '买家已取消', value: 5 },
  { label: '已关闭', value: 7 },
  { label: '已作废', value: 6 },
];

export interface Filters {
  searchType: string;
  searchValue: string;
  remark: string;
  receiptAddress: string;
  rejectReason: string;
  status: string | number;
  shipMethods: ShipMethod[];
  trackingNo: string;
  driverInfo: string;
  deliveryPhone: string;
}

export function createDefaultFilters(): Filters {
  return {
    searchType: 'orderNo',
    searchValue: '',
    remark: '',
    receiptAddress: '',
    rejectReason: '',
    status: '',
    shipMethods: [],
    trackingNo: '',
    driverInfo: '',
    deliveryPhone: '',
  };
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

export function formatDateTime(d = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

export function formatDate(d = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '--';
  return `¥${Number(value).toFixed(2)}`;
}

const ADDRESS_YU: AddressInfo = {
  fullName: '余国庆',
  mobile: '15638741517',
  detail: '龙华区 春华四季园25栋3单元6层6B 余国庆 号 所在地区',
};

const ADDRESS_LIN: AddressInfo = {
  fullName: '林晓燕',
  mobile: '13800138000',
  detail: '广东省深圳市龙岗区坂田街道坂雪岗大道 302 号创意园 B 座 602',
};

function orderTimeAgo(hoursAgo: number, minutesAgo = 0): string {
  return formatDateTime(new Date(Date.now() - (hoursAgo * 60 + minutesAgo) * 60 * 1000));
}

export const INITIAL_ROWS: PurchaseRow[] = [
  {
    id: 'p1',
    supplyStatus: 0,
    orderNo: 'PO20261221000004',
    isBatch: true,
    platformOrderNo: '324682039690',
    product: {
      title:
        "designer Cross border export couple s sandals Paris B letter design soft soled one Luxury strap style high end beach sandals for Vietnam Outdoor Sandals -1",
      image: 'product-1.jpg',
      attrs: [
        { label: '尺码', value: "40 women's size" },
        { label: '颜色', value: 'Dark green' },
      ],
      onlineCode: '1141130881',
    },
    receiptAddress: ADDRESS_YU,
    remark: '',
    purchaseQty: 2,
    supplyQty: 0,
    price: 0,
    orderTime: orderTimeAgo(10),
  },
  {
    id: 'p2',
    supplyStatus: 0,
    orderNo: 'PO20261220000002',
    isBatch: false,
    platformOrderNo: '324671905312',
    product: {
      title:
        'Designer Bags 2026 Trends Hot Girl Motorcycle Bag New Large Capacity Luxury Bag Commuter Single Shoulder Mother Daughter Bag Punk Lock Tote Wing',
      image: 'product-2.jpg',
      attrs: [
        { label: '颜色', value: 'Burgundy Gold Buckle Small' },
        { label: 'Options', value: 'Standard model (customized hardware)' },
      ],
      onlineCode: '1140794828',
    },
    receiptAddress: ADDRESS_LIN,
    remark: '',
    purchaseQty: 1,
    supplyQty: null,
    price: null,
    orderTime: orderTimeAgo(44),
  },
  {
    id: 'p3',
    supplyStatus: 0,
    orderNo: 'PO20261220000001',
    isBatch: false,
    platformOrderNo: '324670338821',
    product: {
      title:
        'Designer Shoes DR Parisian Home Luxury Track Dad Shoes Cross Border Wholesale Casual Trendy Shoes Breathable Mesh Athletic Trainers',
      image: 'product-3.jpg',
      attrs: [
        { label: '尺码', value: '#38' },
        { label: '颜色', value: 'Gray and black' },
      ],
      onlineCode: '1140678887',
    },
    receiptAddress: ADDRESS_YU,
    remark: '',
    purchaseQty: 3,
    supplyQty: null,
    price: null,
    orderTime: orderTimeAgo(47, 30),
  },
  {
    id: 'c1',
    supplyStatus: 1,
    orderNo: 'PO20261219000004',
    isBatch: true,
    platformOrderNo: '324648155710',
    product: {
      title:
        'Designer Bags 2026 Trends Hot Girl Motorcycle Bag New Large Capacity Luxury Bag Commuter Single Shoulder Mother Daughter Bag Punk Lock Tote Wing',
      image: 'product-2.jpg',
      attrs: [
        { label: '颜色', value: 'Burgundy Gold Buckle Small' },
        { label: 'Options', value: 'Standard model (customized hardware)' },
      ],
      onlineCode: '1140794828',
    },
    receiptAddress: ADDRESS_YU,
    remark: '',
    purchaseQty: 1,
    supplyQty: 1,
    price: 0,
    orderTime: '2026-12-21 15:04:22',
    confirmTime: '2026-12-21 17:18:57',
  },
  {
    id: 'c2',
    supplyStatus: 1,
    orderNo: 'PO20261219000001',
    isBatch: false,
    platformOrderNo: '324601337782',
    product: {
      title:
        'Designer Shoes DR Parisian Home Luxury Track Dad Shoes Cross Border Wholesale Casual Trendy Shoes Breathable Mesh Athletic Trainers',
      image: 'product-3.jpg',
      attrs: [
        { label: '尺码', value: '#37' },
        { label: '颜色', value: 'Gray and black' },
      ],
      onlineCode: '1140678887',
    },
    receiptAddress: ADDRESS_LIN,
    remark: '深灰仅剩 2 双，已与买家确认',
    purchaseQty: 3,
    supplyQty: 2,
    price: 12.5,
    orderTime: '2026-12-19 10:11:38',
    confirmTime: '2026-12-19 14:22:08',
  },
  {
    id: 'c3',
    supplyStatus: 1,
    orderNo: 'PO20261218000005',
    isBatch: true,
    platformOrderNo: '324590118834',
    product: {
      title:
        "designer Cross border export couple s sandals Paris B letter design soft soled one Luxury strap style high end beach sandals for Vietnam Outdoor Sandals -1",
      image: 'product-1.jpg',
      attrs: [
        { label: '尺码', value: "38 women's size" },
        { label: '颜色', value: 'Black' },
      ],
      onlineCode: '1141130881',
    },
    receiptAddress: ADDRESS_LIN,
    remark: '',
    purchaseQty: 2,
    supplyQty: 2,
    price: 18.8,
    orderTime: '2026-12-18 08:30:14',
    confirmTime: '2026-12-18 09:02:45',
  },
  {
    id: 's1',
    supplyStatus: 2,
    orderNo: 'PO20261221000003',
    isBatch: false,
    platformOrderNo: '324682047987',
    product: {
      title:
        'Designer Shoes DR Parisian Home Luxury Track Dad Shoes Cross Border Wholesale Casual Trendy Shoes Breathable Mesh Athletic Trainers',
      image: 'product-3.jpg',
      attrs: [
        { label: '尺码', value: '#37' },
        { label: '颜色', value: 'Gray and black' },
      ],
      onlineCode: '1140678887',
    },
    receiptAddress: ADDRESS_YU,
    remark: '',
    purchaseQty: 4,
    supplyQty: 4,
    price: 0,
    orderTime: '2026-12-21 16:40:02',
    confirmTime: '2026-12-21 16:55:11',
    shipMethod: 3,
    contactName: '1',
    contactPhone: '1',
    plateNo: '',
    shipTime: '2026-12-21 17:15:18',
  },
  {
    id: 's2',
    supplyStatus: 2,
    orderNo: 'PO20261218000004',
    isBatch: true,
    platformOrderNo: '324590118834',
    product: {
      title:
        "designer Cross border export couple s sandals Paris B letter design soft soled one Luxury strap style high end beach sandals for Vietnam Outdoor Sandals -1",
      image: 'product-1.jpg',
      attrs: [
        { label: '尺码', value: "38 women's size" },
        { label: '颜色', value: 'Black' },
      ],
      onlineCode: '1141130881',
    },
    receiptAddress: ADDRESS_LIN,
    remark: '已按备注发货',
    purchaseQty: 2,
    supplyQty: 2,
    price: 18.8,
    orderTime: '2026-12-18 08:30:14',
    confirmTime: '2026-12-18 09:02:45',
    shipMethod: 1,
    expressCompany: '中通快递',
    trackingNo: '78543210987654',
    freight: 15,
    inbound: true,
    shipTime: '2026-12-18 09:40:12',
  },
  {
    id: 's3',
    supplyStatus: 2,
    orderNo: 'PO20261217000002',
    isBatch: false,
    platformOrderNo: '324572200961',
    product: {
      title:
        'Designer Bags 2026 Trends Hot Girl Motorcycle Bag New Large Capacity Luxury Bag Commuter Single Shoulder Mother Daughter Bag Punk Lock Tote Wing',
      image: 'product-4.jpg',
      attrs: [
        { label: '颜色', value: 'Black Gold Buckle Small' },
        { label: 'Options', value: 'Standard model' },
      ],
      onlineCode: '1140794828',
    },
    receiptAddress: ADDRESS_YU,
    remark: '',
    purchaseQty: 1,
    supplyQty: 1,
    price: 20,
    orderTime: '2026-12-17 10:12:36',
    confirmTime: '2026-12-17 11:28:09',
    shipMethod: 2,
    contactName: '王师傅',
    contactPhone: '13922998877',
    plateNo: '粤B·8D6K2',
    freight: 38,
    shipTime: '2026-12-17 16:08:45',
  },
  {
    id: 'r1',
    supplyStatus: 3,
    orderNo: 'PO20261215000011',
    isBatch: false,
    platformOrderNo: '324520114477',
    product: {
      title:
        'Designer Shoulder Bag Women Fashion Quilted Chain Bag Cross Border Wholesale High Quality Leather Handbag',
      image: 'product-5.jpg',
      attrs: [
        { label: '颜色', value: 'Cream White' },
        { label: 'Options', value: 'Standard model' },
      ],
      onlineCode: '1141130881',
    },
    receiptAddress: ADDRESS_LIN,
    remark: '已停产停售',
    purchaseQty: 5,
    price: 15.8,
    orderTime: '2026-12-15 10:22:41',
    handleTime: '2026-12-15 11:05:12',
    rejectReason: '厂家已停产，无法供货',
  },
  {
    id: 'r2',
    supplyStatus: 4,
    orderNo: 'PO20261212000007',
    isBatch: false,
    platformOrderNo: '324489923011',
    product: {
      title:
        'Designer Bags 2026 Trends Hot Girl Motorcycle Bag New Large Capacity Luxury Bag Commuter Single Shoulder Mother Daughter Bag Punk Lock Tote Wing',
      image: 'product-2.jpg',
      attrs: [
        { label: '颜色', value: 'Burgundy Gold Buckle Small' },
        { label: 'Options', value: 'Standard model (customized hardware)' },
      ],
      onlineCode: '1140794828',
    },
    receiptAddress: ADDRESS_YU,
    remark: '',
    purchaseQty: 2,
    price: 22,
    orderTime: '2026-12-12 08:45:20',
    handleTime: '2026-12-14 08:45:20',
    rejectReason: '',
  },
  {
    id: 'r3',
    supplyStatus: 5,
    orderNo: 'PO20261210000006',
    isBatch: false,
    platformOrderNo: '324460077321',
    product: {
      title:
        'Designer Shoes DR Parisian Home Luxury Track Dad Shoes Cross Border Wholesale Casual Trendy Shoes Breathable Mesh Athletic Trainers',
      image: 'product-3.jpg',
      attrs: [
        { label: '尺码', value: '#37' },
        { label: '颜色', value: 'Gray and black' },
      ],
      onlineCode: '1140678887',
    },
    receiptAddress: ADDRESS_LIN,
    remark: '',
    purchaseQty: 1,
    price: 0,
    orderTime: '2026-12-10 15:30:05',
    handleTime: '2026-12-10 18:12:44',
    rejectReason: '',
  },
  {
    id: 'v1',
    supplyStatus: 6,
    orderNo: 'PO20261218000012',
    isBatch: false,
    platformOrderNo: '324551277908',
    product: {
      title:
        'Women Canvas Tote Bag Large Capacity Casual Shoulder Bag Cross Border Wholesale Fashion Travel Shopping Handbag',
      image: 'product-1.jpg',
      attrs: [
        { label: '颜色', value: 'Khaki' },
        { label: 'Options', value: 'Standard model' },
      ],
      onlineCode: '1141286640',
    },
    receiptAddress: ADDRESS_YU,
    remark: '重复采购单',
    purchaseQty: 3,
    price: 18.6,
    orderTime: '2026-12-18 09:16:22',
    handleTime: '2026-12-18 10:42:08',
    rejectReason: '运营核实为重复采购单，已作废',
  },
  {
    id: 'cl1',
    supplyStatus: 7,
    orderNo: 'PO20261214000005',
    isBatch: false,
    platformOrderNo: '324499018746',
    product: {
      title:
        'Quilted Chain Crossbody Bag Women Fashion Leather Shoulder Bag Cross Border Wholesale Small Square Bag',
      image: 'product-1.jpg',
      attrs: [
        { label: '颜色', value: 'Black' },
        { label: 'Options', value: 'Standard model' },
      ],
      onlineCode: '1141088652',
    },
    receiptAddress: ADDRESS_YU,
    remark: '商家关闭采购',
    purchaseQty: 2,
    price: 16.8,
    orderTime: '2026-12-14 14:20:18',
    handleTime: '2026-12-15 09:32:10',
    rejectReason: '',
  },
  {
    id: 'v2',
    supplyStatus: 6,
    orderNo: 'PO20261216000011',
    isBatch: false,
    platformOrderNo: '324536098715',
    product: {
      title:
        'Crossbody Bag Women Fashion Flap Snake Print Chain Shoulder Bag Cross Border Wholesale Leather Small Square Bag',
      image: 'product-4.jpg',
      attrs: [
        { label: '颜色', value: 'Brown' },
        { label: 'Options', value: 'Standard model' },
      ],
      onlineCode: '1140965521',
    },
    receiptAddress: ADDRESS_LIN,
    remark: '买家取消后作废',
    purchaseQty: 2,
    price: 21.5,
    orderTime: '2026-12-16 13:05:48',
    handleTime: '2026-12-16 15:20:31',
    rejectReason: '买家已取消订单，运营作废采购单',
  },
];

/* ===================== 个人中心 · 会员中心数据 ===================== */

export interface RightItem {
  label: string;
  value: string;
  ratio?: number;
  isSwitch?: boolean;
  on?: boolean;
}

export interface RightGroup {
  title: string;
  items: RightItem[];
}

export const MY_RIGHTS: RightGroup[] = [
  {
    title: '通用',
    items: [
      { label: '店铺数', value: '3/ 51', ratio: 6 },
      { label: '子账号数量', value: '14/ 20', ratio: 70 },
      { label: '日志保留期限', value: '13 月' },
      { label: '相册容量', value: '0/ 0', ratio: 0 },
    ],
  },
  {
    title: '订单',
    items: [
      { label: '订单数量', value: '19/ 61,000', ratio: 0 },
      { label: '自动请款', value: '开', isSwitch: true, on: true },
      { label: '订单打标规则', value: '5/ 50', ratio: 10 },
      { label: '订单保留期限', value: '0 月' },
      { label: '新订单提醒', value: '关', isSwitch: true, on: false },
    ],
  },
  {
    title: '产品',
    items: [
      { label: '刊登数量', value: '0/ 1,000,099', ratio: 0 },
      { label: '定时刊登数量', value: '2/ 6,000', ratio: 0 },
      { label: '循环刊登', value: '119/ 600', ratio: 20 },
      { label: '认领中心容量', value: '0/ 0', ratio: 0 },
      { label: '关键词采集', value: '关', isSwitch: true, on: false },
      { label: '自定义字段数量', value: '0/ 0', ratio: 0 },
      { label: '自动翻译', value: '0/ 0', ratio: 0 },
      { label: '一键替换推广图', value: '关', isSwitch: true, on: false },
    ],
  },
  {
    title: '批量编辑',
    items: [
      { label: '定价策略', value: '2/ 151', ratio: 1 },
      { label: '批量编辑模板', value: '3/ 301', ratio: 1 },
      { label: '单次批量编辑数量', value: '0/ 0', ratio: 0 },
    ],
  },
  {
    title: '营销功能',
    items: [
      { label: '算力点', value: '4,722 点' },
      { label: '扣白底图', value: '0/ 0', ratio: 0 },
      { label: '批量图片翻译', value: '0/ 0', ratio: 0 },
      { label: 'AI标题生成', value: '0/ 0', ratio: 0 },
      { label: 'AI产品功能描述', value: '0/ 0', ratio: 0 },
      { label: 'AI商品信息质量检测', value: '0/ 0', ratio: 0 },
    ],
  },
  {
    title: '采购',
    items: [
      { label: '1688一键下单', value: '0/ 0', ratio: 0 },
      { label: '国内物流跟踪', value: '关', isSwitch: true, on: false },
    ],
  },
  {
    title: '物流',
    items: [{ label: '国际物流跟踪', value: '关', isSwitch: true, on: false }],
  },
  {
    title: '报表',
    items: [
      { label: '店铺指标看板', value: '关', isSwitch: true, on: false },
      { label: '商品指标看板', value: '关', isSwitch: true, on: false },
    ],
  },
  {
    title: 'tool',
    items: [
      { label: '尾程签收凭证查询', value: '0/ 0', ratio: 0 },
      { label: '地址邮编验证', value: '0/ 0', ratio: 0 },
    ],
  },
];

export interface MemberPlan {
  vip: string;
  name: string;
  desc: string;
  price: string;
  month: string;
}

export const MEMBER_PLANS: MemberPlan[] = [
  { vip: 'VIP0', name: '免费会员', desc: '免费使用', price: '免费使用', month: '' },
  { vip: 'VIP1', name: '铜牌会员', desc: '1600块可享受一年会员', price: '¥1680.00元/年', month: '月付 ¥0.10/月' },
  { vip: 'VIP2', name: '金牌会员', desc: '限时赠送AI算力500点', price: '¥2985.00元/年', month: '月付 ¥0.50/月' },
  { vip: 'VIP3', name: '至尊会员', desc: '智尊会员', price: '¥4896.00元/年', month: '月付 ¥0.10/月' },
  { vip: 'VIP3', name: '测试会员223', desc: '阿打算打', price: '¥10.00元/年', month: '月付 ¥1.00/月' },
  { vip: 'VIP4', name: '王者会员', desc: '王者会员', price: '¥8820.00元/年', month: '月付 ¥1.00/月' },
  { vip: 'VIP4', name: '测试会员折扣', desc: '撒大声地', price: '¥100.00元/年', month: '月付 ¥10.00/月' },
];

export const MEMBER_COMPARE: { group?: string; name?: string; values?: string[] }[] = [
  { group: '通用' },
  { name: '日志保留期限', values: ['1月', '3月', '12月', '12月', '-', '12月', '-'] },
  { name: '子账号数量', values: ['0个', '5个', '10个', '20个', '-', '50个', '-'] },
  { name: '店铺数', values: ['1个', '10个', '30个', '50个', '-', '100个', '-'] },
  { group: '订单' },
  { name: '订单打标规则', values: ['0个', '10个', '20个', '50个', '-', '100个', '-'] },
  { name: '自动请款', values: ['关', '开', '开', '开', '-', '开', '-'] },
  { name: '订单数量', values: ['1000订单/月', '3000订单/月', '30000订单/月', '60000订单/月', '-', '999999订单/月', '-'] },
  { name: '订单保留期限', values: ['60天', '1年', '2年', '2年', '-', '2年', '-'] },
  { group: '产品' },
  { name: '循环刊登', values: ['0个/月', '50个/月', '300个/月', '600个/月', '-', '99999个/月', '-'] },
  { name: '定时刊登数量', values: ['0个/月', '500个/月', '3000个/月', '6000个/月', '-', '99999个/月', '-'] },
  { name: '刊登数量', values: ['100个/天', '3000个/天', '10000个/天', '999999个/天', '-', '99999个/天', '-'] },
  { name: '认领中心容量', values: ['1000', '3000', '20000', '50000', '-', '不限', '-'] },
  { name: '关键词采集', values: ['无', '有', '有', '有', '-', '有', '-'] },
  { name: '自动翻译', values: ['无', '1000个/天', '10000个/天', '不限', '-', '不限', '-'] },
  { name: '一键替换推广图', values: ['无', '有', '有', '有', '-', '有', '-'] },
  { group: '批量编辑' },
  { name: '批量编辑模板', values: ['1个', '30个', '150个', '300个', '-', '600个', '-'] },
  { name: '定价策略', values: ['1个', '15个', '75个', '150个', '-', '300个', '-'] },
  { name: '单次批量编辑数量', values: ['10个/天', '不限', '不限', '不限', '-', '不限', '-'] },
  { group: '采购' },
  { name: '1688一键下单', values: ['30单/天', '100单/天', '1000单/天', '2000单/天', '-', '3000单/天', '-'] },
  { name: '国内物流跟踪', values: ['无', '有', '有', '有', '-', '有', '-'] },
  { group: '物流' },
  { name: '国际物流跟踪', values: ['无', '无', '有', '有', '-', '有', '-'] },
  { group: '报表' },
  { name: '店铺指标看板', values: ['无', '无', '有', '有', '-', '有', '-'] },
  { name: '商品指标看板', values: ['无', '无', '有', '有', '-', '有', '-'] },
  { group: '工具箱' },
  { name: '汇率', values: ['有', '有', '有', '有', '-', '有', '-'] },
  { name: '尾程签收凭证查询', values: ['无', '50次', '500次', '1000次', '-', '3000次', '-'] },
  { name: '地址邮编校验', values: ['无', '50次', '500次', '1000次', '-', '3000次', '-'] },
];

export interface CouponCard {
  id: string;
  amount: string;
  unit: string;
  type: string;
  lines: string[];
  state: 'used' | 'expired' | 'available' | 'limit' | 'claimable' | 'exchange';
  action?: string;
  cost?: string;
}

export const MY_COUPONS: CouponCard[] = [
  { id: 'c1', amount: '50', unit: '元', type: '无门槛券 · 全品类', lines: ['50元 · 无门槛 · 2026-12-16至2026-12-23'], state: 'used', action: '已使用' },
  { id: 'c2', amount: '5', unit: '元', type: '满减券 · AI算力', lines: ['满10-5 · 满10可用'], state: 'available', action: '去使用' },
  { id: 'c3', amount: '20', unit: '元', type: '满减券 · 全品类', lines: ['满200-20 · 满200可用 · 2026-12-16至2026-12-19'], state: 'expired', action: '已过期' },
  { id: 'c4', amount: '8', unit: '折', type: '折扣券 · 全品类', lines: ['折扣券打8折 · 满1000可用 · 2026-12-16至2026-12-17'], state: 'expired', action: '已过期' },
];

export const CLAIM_COUPONS: CouponCard[] = [
  { id: 'k1', amount: '8', unit: '折', type: '折扣券 · 全品类', lines: ['折扣券打8折 · 满1000可用 · 1天有效'], state: 'limit', action: '您已达到领取上限' },
  { id: 'k2', amount: '10', unit: '元', type: '满减券 · 全品类', lines: ['折扣券 · 满1000可用 · 5天有效'], state: 'claimable', action: '去领取' },
  { id: 'k3', amount: '10', unit: '元', type: '满减券 · 全品类', lines: ['满20-10 · 满20可用 · 7天有效'], state: 'claimable', action: '去领取' },
  { id: 'k4', amount: '2', unit: '折', type: '折扣券 · 全品类', lines: ['满100-50优惠券 · 满100可用 · 5天有效'], state: 'claimable', action: '去领取' },
  { id: 'k5', amount: '20', unit: '元', type: '满减券 · 全品类', lines: ['满200-20 · 满200可用 · 3天有效'], state: 'limit', action: '您已达到领取上限' },
  { id: 'k6', amount: '5', unit: '元', type: '满减券 · AI算力', lines: ['满10-5 · 满10可用'], state: 'limit', action: '您已达到领取上限' },
  { id: 'k7', amount: '500', unit: '元', type: '满减券 · 全品类', lines: ['满1000-500 · 满1000可用 · 7天有效'], state: 'claimable', action: '去领取' },
  { id: 'k8', amount: '50', unit: '元', type: '无门槛券 · 全品类', lines: ['50元 · 无门槛 · 7天有效'], state: 'limit', action: '您已达到领取上限' },
];

export const EXCHANGE_COUPONS: CouponCard[] = [
  { id: 'e1', amount: '20', unit: '元', type: '算力专用', lines: ['test · 满10可用 · 10天有效'], state: 'exchange', action: '去换取', cost: '1积分' },
  { id: 'e2', amount: '1', unit: '元', type: '算力专用', lines: ['满10-1 · 满10可用 · 7天有效'], state: 'exchange', action: '去换取', cost: '200积分' },
  { id: 'e3', amount: '120', unit: '元', type: '算力专用', lines: ['120元 · 无门槛 · 7天有效'], state: 'exchange', action: '去换取', cost: '200积分' },
];

export const MEMBER_OPEN_RECORD = [
  {
    orderNo: '20261125GNCDMP002',
    level: '至尊会员',
    period: '2026-11-25 16:36:05 ~ 2026-12-25 23:59:59',
    status: '生效中',
  },
];

/* ===================== 订单中心数据 ===================== */

export interface MemberOrder {
  orderNo: string;
  type: string;
  pay: string;
  status: string;
  orderTime: string;
  payTime: string;
  period: string;
  count: string;
  amount: string;
  invoice: string;
  invoiceable: string;
  discount: string;
  couponId: string;
}

export const MEMBER_ORDERS: MemberOrder[] = [
  { orderNo: '20261217GNCDMP001', type: 'AI算力', pay: '线下支付', status: '已支付', orderTime: '2026-12-17 18:21:02', payTime: '2026-12-17 18:21:45', period: '-', count: '10000', amount: '0', invoice: '否', invoiceable: '0', discount: '0', couponId: '' },
  { orderNo: '20261216GNCDMP002', type: 'AI算力', pay: '支付宝', status: '已支付', orderTime: '2026-12-16 18:19:09', payTime: '2026-12-16 18:19:09', period: '-', count: '1000', amount: '0', invoice: '是', invoiceable: '0', discount: '50', couponId: 'COUP20261216000004' },
  { orderNo: '20261216GNCDMP001', type: 'AI算力', pay: '线下支付', status: '已支付', orderTime: '2026-12-16 11:11:26', payTime: '2026-12-16 11:11:43', period: '-', count: '10000', amount: '0', invoice: '否', invoiceable: '0', discount: '0', couponId: '' },
  { orderNo: '20261208GNCDMP001', type: 'AI算力', pay: '线下支付', status: '已支付', orderTime: '2026-12-08 10:07:14', payTime: '2026-12-08 10:07:36', period: '-', count: '1000', amount: '0', invoice: '否', invoiceable: '0', discount: '0', couponId: '' },
  { orderNo: '20261207GNCDMP001', type: 'AI算力', pay: '线下支付', status: '已支付', orderTime: '2026-12-07 18:02:07', payTime: '2026-12-07 18:02:24', period: '-', count: '1000', amount: '0', invoice: '否', invoiceable: '0', discount: '0', couponId: '' },
  { orderNo: '20261129GNCDMP001', type: '铜牌会员', pay: '支付宝', status: '已取消', orderTime: '2026-11-29 13:57:35', payTime: '-', period: '1月', count: '1', amount: '0.1', invoice: '是', invoiceable: '0.1', discount: '0', couponId: '' },
  { orderNo: '20261125GNCDMP002', type: '至尊会员', pay: '线下支付', status: '已支付', orderTime: '2026-11-25 16:35:44', payTime: '2026-11-25 16:36:05', period: '1月', count: '1', amount: '0', invoice: '否', invoiceable: '0', discount: '0', couponId: '' },
  { orderNo: '20261125GNCDMP001', type: '免费会员', pay: '线下支付', status: '已支付', orderTime: '2026-11-25 16:13:18', payTime: '2026-11-25 16:13:18', period: '-', count: '1', amount: '0', invoice: '否', invoiceable: '0', discount: '0', couponId: '' },
];

export const ORDER_TYPE_OPTIONS = [
  { label: 'AI算力', value: 'AI算力' },
  { label: '铜牌会员', value: '铜牌会员' },
  { label: '至尊会员', value: '至尊会员' },
  { label: '免费会员', value: '免费会员' },
];

/* ===================== 发票管理数据 ===================== */

export interface InvoiceOrder {
  orderNo: string;
  title: string;
  type: string;
  status: string;
  time: string;
  count: string;
  amount: string;
  invoice: string;
  invoiceable: string;
}

export const INVOICE_ORDERS_INITIAL: InvoiceOrder[] = [
  {
    orderNo: '20261216GNCDMP002',
    title: '-',
    type: 'AI算力',
    status: '未开票',
    time: '2026-12-16 18:19:09',
    count: '1',
    amount: '0.00',
    invoice: '是',
    invoiceable: '0.00',
  },
];

export interface InvoiceTitle {
  id: string;
  kind: string;
  name: string;
  taxNo: string;
  bank: string;
  account: string;
  address: string;
  invoiceType: string;
  email: string;
  phone: string;
  isDefault: boolean;
}

export const INVOICE_TITLE_KINDS = [
  { label: '企业', value: '企业' },
  { label: '个人', value: '个人' },
];

export const INVOICE_TYPE_OPTIONS = [
  { label: '增值税普通发票', value: '增值税普通发票' },
  { label: '增值税专用发票', value: '增值税专用发票' },
];

/* ===================== 分销中心数据 ===================== */

export const DISTRIBUTION_ORDERS = [
  { product: 'Designer Bags 2026 Trends Hot Girl Motorcycle Bag', customer: '陈先生', orderNo: '20261218GNCDMP001', qty: 1, amount: '1680.00', status: '已支付' },
  { product: '至尊会员 · 年卡', customer: '周女士', orderNo: '20261217GNCDMP003', qty: 1, amount: '4896.00', status: '已支付' },
];

export const MY_CUSTOMERS = [
  { name: '陈先生', username: 'chen_88', phone: '13600001111', email: 'chen@example.com', qq: '10023456', regTime: '2026-12-18 10:21:09', shops: '2/10', orders: '156/3000', total: '1680.00', credit: '120', points: '20', coupons: '2', subAccounts: '1', memberType: '铜牌会员', memberPeriod: '2026-12-18 ~ 2027-12-18' },
  { name: '周女士', username: 'zhou_66', phone: '13700002222', email: 'zhou@example.com', qq: '20098765', regTime: '2026-12-17 15:42:31', shops: '6/50', orders: '980/60000', total: '4896.00', credit: '4721.5', points: '0', coupons: '5', subAccounts: '3', memberType: '至尊会员', memberPeriod: '2026-12-17 ~ 2027-12-17' },
];
