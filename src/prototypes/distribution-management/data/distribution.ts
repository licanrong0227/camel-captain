import { STORES } from './catalog';
import type { StoreInfo } from './types';

export const AUTHORIZED_STORE_IDS = [152, 153, 155, 161, 1957, 301, 302, 303, 304, 305, 307, 310, 318];

export const AUTHORIZED_STORES: StoreInfo[] = AUTHORIZED_STORE_IDS
  .map((id) => STORES.find((store) => store.id === id))
  .filter((store): store is StoreInfo => Boolean(store));

const GROUP_LABELS: Record<number, string> = { 22: '分组1', 23: '分组2', 24: '测试分组', 25: '新店分组', 0: '未分组' };

export type DistributionStoreGroup = { id: string; label: string; stores: DistributionStore[] };

export function groupDistributionStores(stores: DistributionStore[]): DistributionStoreGroup[] {
  const map = new Map<number, DistributionStoreGroup>();
  stores.forEach((store) => {
    const groupId = STORES.find((item) => item.id === store.storeId)?.groupId ?? 0;
    if (!map.has(groupId)) map.set(groupId, { id: String(groupId), label: GROUP_LABELS[groupId] ?? '未分组', stores: [] });
    map.get(groupId)!.stores.push(store);
  });
  return Array.from(map.values());
}

export const SHIPPING_TEMPLATES = ['标准运费模板', '美国专线运费模板', '欧洲专线运费模板', '全球免运费模板'];

export const AFTER_SALE_TEMPLATES = ['标准售后服务模板', '7 天无理由售后', '15 天售后保障'];

export type StoreDefaults = {
  shippingTemplate: string;
  afterSaleTemplate: string;
  discount: string;
  categories: string[][];
};

export type StoreDraft = StoreDefaults & {
  storeId: number;
};

export type DistributionStore = {
  storeId: number;
  name: string;
  alias: string;
  categories: string[][];
};

const DHGATE_TEMPLATE_MAP: Record<number, { shipping: string[]; afterSale: string[] }> = {
  152: { shipping: ['美国专线运费模板', '标准运费模板', '全球免运费模板'], afterSale: ['标准售后服务模板', '7 天无理由售后'] },
  153: { shipping: ['欧洲专线运费模板', '标准运费模板'], afterSale: ['标准售后服务模板', '15 天售后保障'] },
  155: { shipping: ['标准运费模板', '全球免运费模板'], afterSale: ['标准售后服务模板'] },
  161: { shipping: ['美国专线运费模板', '欧洲专线运费模板'], afterSale: ['7 天无理由售后', '15 天售后保障'] },
  1957: { shipping: ['标准运费模板'], afterSale: ['标准售后服务模板'] },
  301: { shipping: ['标准运费模板', '美国专线运费模板'], afterSale: ['标准售后服务模板', '7 天无理由售后'] },
  302: { shipping: ['欧洲专线运费模板', '标准运费模板', '全球免运费模板'], afterSale: ['7 天无理由售后', '标准售后服务模板'] },
  303: { shipping: ['标准运费模板', '全球免运费模板'], afterSale: ['标准售后服务模板', '15 天售后保障'] },
};

export function dHgateTemplates(storeId: number) {
  return DHGATE_TEMPLATE_MAP[storeId] ?? { shipping: SHIPPING_TEMPLATES, afterSale: AFTER_SALE_TEMPLATES };
}

export type LinkedStore = StoreDefaults & {
  storeId: number;
  linkedAt: string;
};

export const INITIAL_LINKED_STORES: LinkedStore[] = [
  {
    storeId: 152,
    shippingTemplate: '美国专线运费模板',
    afterSaleTemplate: '标准售后服务模板',
    discount: '90',
    categories: [
      ['箱包及箱包辅料', '时装包', '单肩包'],
      ['箱包及箱包辅料', '箱包配件', '卡包'],
    ],
    linkedAt: '2026-12-01 10:24',
  },
  {
    storeId: 302,
    shippingTemplate: '欧洲专线运费模板',
    afterSaleTemplate: '7 天无理由售后',
    discount: '95',
    categories: [
      ['鞋', '男鞋', '休闲鞋'],
      ['鞋', '女鞋', '凉鞋'],
    ],
    linkedAt: '2026-12-04 16:40',
  },
  {
    storeId: 153,
    shippingTemplate: '欧洲专线运费模板',
    afterSaleTemplate: '15 天售后保障',
    discount: '92',
    categories: [
      ['鞋', '男鞋', '正装鞋'],
      ['鞋', '女鞋', '高跟鞋'],
    ],
    linkedAt: '2026-12-05 09:18',
  },
  {
    storeId: 301,
    shippingTemplate: '标准运费模板',
    afterSaleTemplate: '标准售后服务模板',
    discount: '88',
    categories: [
      ['服饰', '上装', 'T恤'],
      ['服饰', '裤装', '牛仔裤'],
    ],
    linkedAt: '2026-12-05 14:02',
  },
  {
    storeId: 303,
    shippingTemplate: '标准运费模板',
    afterSaleTemplate: '15 天售后保障',
    discount: '90',
    categories: [
      ['服饰', '套装', '运动套装'],
      ['服饰', '上装', 'T恤'],
    ],
    linkedAt: '2026-12-06 11:36',
  },
  {
    storeId: 1957,
    shippingTemplate: '标准运费模板',
    afterSaleTemplate: '标准售后服务模板',
    discount: '95',
    categories: [
      ['消费电子', '手机配件', '手机壳'],
    ],
    linkedAt: '2026-12-07 10:05',
  },
];
