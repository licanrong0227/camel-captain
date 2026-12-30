import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import './advanced-filter.css';
import { CategoryCascader } from './CategoryCascader';
import {
  DEFAULT_PROVIDER,
  isHighRiskOrder,
  isMergedOrder,
  orderLogisticsStage,
  orderPaymentStage,
  sumQty,
  type Order,
  type OrderBlock,
} from '../data/orders';

export interface AdvRange {
  from: string;
  to: string;
}

export interface AdvFilterValues {
  online5d: string;
  pay: AdvRange;
  purchase: AdvRange;
  outbound: AdvRange;
  audit: AdvRange;
  deadline: AdvRange;
  print: AdvRange;
  ship: AdvRange;
  tracking: AdvRange;
  itemCode: string;
  productName: string;
  categories: string[];
  qtyMin: string;
  qtyMax: string;
  itemCount: string;
  amountMin: string;
  amountMax: string;
  incomeMin: string;
  incomeMax: string;
  unitMin: string;
  unitMax: string;
  buyerRemark: string;
  sellerRemark: string;
  pickingRemark: string;
  marks: string[];
  imAutoReply: string;
  applyFlag: string;
  platformStatus: string[];
  riskStatus: string;
  disputeRefund: string;
  disputeRefundType: string;
  systemStatus: string[];
  mergeStatus: string[];
  domesticStatus: string[];
  internationalStatus: string[];
  purchaseWarn: string;
  onlineStatus: string;
  shipDaysMin: string;
  shipDaysMax: string;
  trackDaysMin: string;
  trackDaysMax: string;
  undeliveredDaysMin: string;
  undeliveredDaysMax: string;
  providers: string[];
  channels: string[];
  storeGroups: string[];
  stores: string[];
  countriesCheck: string[];
  countries: string[];
}

const emptyRange = (): AdvRange => ({ from: '', to: '' });

export function createEmptyAdvFilter(): AdvFilterValues {
  return {
    online5d: '',
    pay: emptyRange(),
    purchase: emptyRange(),
    outbound: emptyRange(),
    audit: emptyRange(),
    deadline: emptyRange(),
    print: emptyRange(),
    ship: emptyRange(),
    tracking: emptyRange(),
    itemCode: '',
    productName: '',
    categories: [],
    qtyMin: '',
    qtyMax: '',
    itemCount: '全部',
    amountMin: '',
    amountMax: '',
    incomeMin: '',
    incomeMax: '',
    unitMin: '',
    unitMax: '',
    buyerRemark: '',
    sellerRemark: '',
    pickingRemark: '',
    marks: [],
    imAutoReply: '',
    applyFlag: '',
    platformStatus: [],
    riskStatus: '',
    disputeRefund: '',
    disputeRefundType: '',
    systemStatus: [],
    mergeStatus: [],
    domesticStatus: [],
    internationalStatus: [],
    purchaseWarn: '',
    onlineStatus: '',
    shipDaysMin: '',
    shipDaysMax: '',
    trackDaysMin: '',
    trackDaysMax: '',
    undeliveredDaysMin: '',
    undeliveredDaysMax: '',
    providers: [],
    channels: [],
    storeGroups: [],
    stores: [],
    countriesCheck: [],
    countries: [],
  };
}

const TIME_FIELDS: { key: 'pay' | 'purchase' | 'outbound' | 'audit' | 'deadline' | 'print' | 'ship' | 'tracking'; label: string }[] = [
  { key: 'pay', label: '付款时间' },
  { key: 'purchase', label: '采购时间' },
  { key: 'outbound', label: '出库时间' },
  { key: 'audit', label: '审核时间' },
  { key: 'deadline', label: '截止时间' },
  { key: 'print', label: '打印时间' },
  { key: 'ship', label: '发货时间' },
  { key: 'tracking', label: '申请运单号时间' },
];

const PLATFORM_STATUS_OPTIONS = [
  '订单取消',
  '等待买家付款',
  '买家已付款，等待平台确认',
  '等待发货',
  '买家申请退款，等待协商结果',
  '退款协议已达成',
  '部分退款后，等待发货',
  '买家取消退款申请',
  '已部分发货',
  '等待买家确认收货',
  '退款/退货协商中，等待协议达成',
  '买家投诉到平台',
  '协议已达成，执行中',
  '人工确认收货',
  '超过预定期限，自动确认收货',
  '交易成功',
  '交易关闭',
];

const SYSTEM_STATUS_OPTIONS = ['新订单', '采购配货', '仓库处理', '物流运输', '已妥投', '已作废', '其他订单'];
const MERGE_STATUS_OPTIONS = ['可合并', '已合并', '已拆分'];
const DOMESTIC_STATUS_OPTIONS = ['待确认', '待发货', '运输中', '已签收待入库', '已入库', '已出库', '已作废'];
const INTERNATIONAL_STATUS_OPTIONS = ['未查询到物流信息', '物流商已收货', '运输中', '运输过久', '投递失败', '到达待取', '已妥投'];
const PROVIDER_OPTIONS = [
  { name: 'Dhgate线上物流2.0', tag: '无需授权' },
  { name: 'Dhgate线上物流', tag: '无需授权' },
  { name: 'lb', tag: '无需授权' },
  { name: '达智仓', tag: '已授权' },
];
const CHANNEL_OPTIONS = [
  { code: 'P1012', name: 'LKA-美国标准专线(普+特)-HP' },
  { code: 'P1027', name: 'LKA-美国服装专线(普+特)-HP' },
  { code: 'P1044', name: '美国服装专线(普+特)-LL' },
  { code: '1861', name: '测试' },
  { code: '1881', name: '美国小包专线-普货' },
  { code: '1941', name: '美国岛屿专线(普货)' },
  { code: '2001', name: '全球邮政小包' },
  { code: '2061', name: '全球邮政小包-带电' },
  { code: '2201', name: '邮政官方E邮宝-线下' },
  { code: '2281', name: '燕文精品追踪-普货' },
];
const STORE_GROUP_OPTIONS = ['苏总鞋子', '陈总服装'];
const COMMON_COUNTRIES = [
  '美国', '英国', '加拿大', '澳大利亚', '南非', '墨西哥', '沙特阿拉伯', '瑞士', '阿拉伯联合酋长国',
  '挪威', '厄瓜多尔', '新西兰', '巴西', '波多黎各', '斐济', '牙买加', '越南',
];
const EU_COUNTRIES = [
  '法国', '德国', '意大利', '荷兰', '比利时', '爱尔兰', '西班牙', '波兰', '希腊', '马耳他', '罗马尼亚',
  '爱沙尼亚', '斯洛伐克', '丹麦', '瑞典', '芬兰', '奥地利', '葡萄牙', '卢森堡', '捷克', '匈牙利',
  '斯洛文尼亚', '克罗地亚', '拉脱维亚', '立陶宛', '保加利亚', '塞浦路斯',
];
const OTHER_COUNTRIES = ['其他国家'];

const NAV_ITEMS = [
  { id: 'time', label: '时间' },
  { id: 'goods', label: '商品信息' },
  { id: 'amount', label: '金额信息' },
  { id: 'remark', label: '备注标记' },
  { id: 'order', label: '订单状态' },
  { id: 'logisticsStatus', label: '物流状态' },
  { id: 'warning', label: '预警状态' },
  { id: 'logistics', label: '物流信息' },
  { id: 'store', label: '店铺信息' },
  { id: 'buyer', label: '买家信息' },
];

function RadioGroup({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="adv-radio-group">
      {options.map((option) => (
        <label className="adv-radio" key={option}>
          <input type="radio" checked={value === option} onChange={() => onChange(option)} />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );
}

function CheckGroup({
  options,
  value,
  onChange,
  selectAll = false,
  className = '',
}: {
  options: { value: string; label?: React.ReactNode; text?: string }[];
  value: string[];
  onChange: (next: string[]) => void;
  selectAll?: boolean;
  className?: string;
}) {
  const allValues = options.map((o) => o.value);
  const allChecked = allValues.length > 0 && allValues.every((v) => value.includes(v));
  return (
    <div className={`adv-check-group${className ? ` ${className}` : ''}`}>
      {selectAll ? (
        <label className="adv-check adv-check--all">
          <input
            type="checkbox"
            checked={allChecked}
            onChange={() => onChange(allChecked ? [] : allValues)}
          />
          <span>全选</span>
        </label>
      ) : null}
      {options.map((option) => (
        <label className="adv-check" key={option.value}>
          <input
            type="checkbox"
            checked={value.includes(option.value)}
            onChange={(event) =>
              onChange(
                event.target.checked
                  ? [...value, option.value]
                  : value.filter((item) => item !== option.value),
              )
            }
          />
          {option.label || <span>{option.text || option.value}</span>}
        </label>
      ))}
    </div>
  );
}

function DateRangeInput({
  value,
  onChange,
}: {
  value: AdvRange;
  onChange: (next: AdvRange) => void;
}) {
  return (
    <div className="adv-daterange">
      <Calendar size={14} />
      <input
        type="text"
        placeholder="开始"
        value={value.from}
        onChange={(event) => onChange({ ...value, from: event.target.value })}
      />
      <span>至</span>
      <input
        type="text"
        placeholder="结束"
        value={value.to}
        onChange={(event) => onChange({ ...value, to: event.target.value })}
      />
    </div>
  );
}

function NumberRangeInput({
  min,
  max,
  onMin,
  onMax,
  placeholderMin = '最小值',
  placeholderMax = '最大值',
}: {
  min: string;
  max: string;
  onMin: (value: string) => void;
  onMax: (value: string) => void;
  placeholderMin?: string;
  placeholderMax?: string;
}) {
  return (
    <div className="adv-numrange">
      <input
        type="text"
        value={min}
        placeholder={placeholderMin}
        onChange={(event) => onMin(event.target.value.replace(/[^\d.]/g, ''))}
      />
      <span>-</span>
      <input
        type="text"
        value={max}
        placeholder={placeholderMax}
        onChange={(event) => onMax(event.target.value.replace(/[^\d.]/g, ''))}
      />
    </div>
  );
}

function platformStatusOf(order: Order): string {
  if (order.orderStatus) return order.orderStatus;
  if (order.statusKey === 'void' || order.tags.includes('已退款')) return '交易关闭';
  if (order.tags.includes('已签收')) return '交易成功';
  if (order.tags.includes('等待买家付款')) return '等待买家付款';
  if (order.tags.includes('已发货')) return '已部分发货';
  if (order.statusKey === 'completed') return '交易成功';
  return '等待发货';
}

const SYSTEM_STATUS_LABEL: Record<string, string> = {
  new: '新订单',
  picking: '采购配货',
  warehouse: '仓库处理',
  shipping: '物流运输',
  completed: '已妥投',
  void: '已作废',
};

function mergeStatesOf(order: Order): string[] {
  const states: string[] = [];
  const merged = isMergedOrder(order);
  const split = Boolean(order.splitParentId) || Boolean(order.childOrders?.length);
  if (merged) states.push('已合并');
  if (split) states.push('已拆分');
  if (!merged && !split && (order.statusKey === 'new' || order.statusKey === 'picking')) states.push('可合并');
  return states;
}

function daysBetween(date: string): number | null {
  if (!date || date === '-') return null;
  const t = new Date(date.replace(/-/g, '/')).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / 86400000));
}

function parseDays(text: string): number | null {
  if (!text || text === '-') return null;
  const match = text.match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function hasText(value?: string): boolean {
  return Boolean(value && value.trim() !== '' && value.trim() !== '-');
}

function inRange(value: number | null, min: string, max: string): boolean {
  if (min === '' && max === '') return true;
  if (value === null) return false;
  if (min !== '' && value < Number(min)) return false;
  if (max !== '' && value > Number(max)) return false;
  return true;
}

function inDateRange(value: string, range: AdvRange): boolean {
  if (!range.from && !range.to) return true;
  if (!value || value === '-') return false;
  const day = value.slice(0, 10);
  if (range.from && day < range.from.trim()) return false;
  if (range.to && day > range.to.trim()) return false;
  return true;
}

function orderMatches(order: Order, v: AdvFilterValues): boolean {
  if (v.online5d) {
    const online = order.warnings.onlineStatus === '已上网' || order.times.online !== '-';
    if (v.online5d === '是' && !online) return false;
    if (v.online5d === '否' && online) return false;
  }
  const timeMap: Record<string, string> = {
    pay: order.times.pay,
    purchase: order.times.purchase,
    outbound: order.times.outbound,
    audit: order.times.audit,
    deadline: order.times.deadline,
    print: order.times.online,
    ship: order.times.ship,
    tracking: order.times.tracking,
  };
  for (const field of TIME_FIELDS) {
    if (!inDateRange(timeMap[field.key], v[field.key])) return false;
  }
  if (v.itemCode.trim()) {
    const kw = v.itemCode.trim().toLowerCase();
    if (
      !order.products.some((p) =>
        `${p.itemCode} ${p.localPair} ${p.skuCode}`.toLowerCase().includes(kw),
      )
    ) {
      return false;
    }
  }
  if (v.productName.trim()) {
    const kw = v.productName.trim().toLowerCase();
    if (!order.products.some((p) => p.itemName.toLowerCase().includes(kw))) return false;
  }
  if (v.categories.length > 0) {
    if (
      !order.products.some((p) =>
        v.categories.some((c) => p.category === c || p.category.startsWith(`${c} > `)),
      )
    ) {
      return false;
    }
  }
  const qty = sumQty(order.products);
  if (!inRange(qty, v.qtyMin, v.qtyMax)) return false;
  if (v.itemCount === '单件订单' && qty !== 1) return false;
  if (v.itemCount === '多件订单' && qty <= 1) return false;
  if (!inRange(order.salesUsd, v.amountMin, v.amountMax)) return false;
  if (!inRange(order.incomeUsd, v.incomeMin, v.incomeMax)) return false;
  if (v.unitMin !== '' || v.unitMax !== '') {
    if (!order.products.some((p) => inRange(p.price, v.unitMin, v.unitMax))) return false;
  }
  const hasBuyerRemark = hasText(order.buyerRemark) || order.products.some((p) => hasText(p.remarkBuyer));
  const hasSellerRemark = hasText(order.orderRemark) || order.products.some((p) => hasText(p.remarkSeller));
  const hasPickingRemark = hasText(order.pickingRemark) || order.products.some((p) => hasText(p.pickingRemark));
  if (v.buyerRemark === '有' && !hasBuyerRemark) return false;
  if (v.buyerRemark === '无' && hasBuyerRemark) return false;
  if (v.sellerRemark === '有' && !hasSellerRemark) return false;
  if (v.sellerRemark === '无' && hasSellerRemark) return false;
  if (v.pickingRemark === '有' && !hasPickingRemark) return false;
  if (v.pickingRemark === '无' && hasPickingRemark) return false;
  if (v.marks.length > 0 && !v.marks.some((mark) => order.tags.includes(mark))) return false;
  const imAuto = order.tags.includes('IM自动回复');
  if (v.imAutoReply === '是' && !imAuto) return false;
  if (v.imAutoReply === '否' && imAuto) return false;
  const requested = Boolean(order.applyRequested) || orderPaymentStage(order) !== '待请款';
  if (v.applyFlag === '已请款' && !requested) return false;
  if (v.applyFlag === '未请款' && requested) return false;
  if (v.platformStatus.length > 0 && !v.platformStatus.includes(platformStatusOf(order))) return false;
  if (v.riskStatus === '高风险' && !isHighRiskOrder(order)) return false;
  if (v.riskStatus === '无风险' && isHighRiskOrder(order)) return false;
  const hasDisputeRefund = Boolean(order.disputeRefund);
  if (v.disputeRefund === '是' && !hasDisputeRefund) return false;
  if (v.disputeRefund === '否' && hasDisputeRefund) return false;
  if (v.disputeRefundType === '全额退款' && order.disputeRefund?.mode !== 'full') return false;
  if (v.disputeRefundType === '部分退款' && order.disputeRefund?.mode !== 'partial') return false;
  if (v.systemStatus.length > 0 && !v.systemStatus.includes(SYSTEM_STATUS_LABEL[order.statusKey] || '其他订单')) {
    return false;
  }
  if (v.mergeStatus.length > 0) {
    const states = mergeStatesOf(order);
    if (!v.mergeStatus.some((s) => states.includes(s))) return false;
  }
  if (v.domesticStatus.length > 0) {
    const records = order.products.flatMap((p) => p.purchases || []);
    if (!records.some((r) => v.domesticStatus.includes(r.status))) return false;
  }
  if (v.internationalStatus.length > 0) {
    const stage = order.statusKey === 'completed' ? '已妥投' : orderLogisticsStage(order);
    if (!v.internationalStatus.includes(stage)) return false;
  }
  if (v.purchaseWarn) {
    const warn = hasText(order.warnings.purchase);
    if (v.purchaseWarn === '有预警' && !warn) return false;
    if (v.purchaseWarn === '无预警' && warn) return false;
  }
  if (v.onlineStatus) {
    const online = order.warnings.onlineStatus === '已上网' || order.times.online !== '-';
    if (v.onlineStatus === '已上网' && !online) return false;
    if (v.onlineStatus === '未上网' && online) return false;
  }
  if (!inRange(parseDays(order.warnings.ship), v.shipDaysMin, v.shipDaysMax)) return false;
  if (!inRange(parseDays(order.warnings.trackUpdate), v.trackDaysMin, v.trackDaysMax)) return false;
  if (!inRange(daysBetween(order.times.ship), v.undeliveredDaysMin, v.undeliveredDaysMax)) return false;
  if (v.providers.length > 0) {
    const provider = order.logistics.provider === DEFAULT_PROVIDER ? 'Dhgate线上物流2.0' : order.logistics.provider;
    if (!v.providers.includes(provider)) return false;
  }
  if (v.channels.length > 0) {
    const channel = order.delivery?.shippingChannel || '';
    if (!v.channels.some((code) => channel.includes(code))) return false;
  }
  if (v.storeGroups.length > 0) {
    const groupStores: Record<string, string[]> = {
      苏总鞋子: ['sneakerhub8', 'clothes'],
      陈总服装: ['日常精选', '包包'],
    };
    const allowed = v.storeGroups.flatMap((g) => groupStores[g] || []);
    if (!allowed.includes(order.storeName)) return false;
  }
  if (v.stores.length > 0 && !v.stores.includes(order.storeName)) return false;
  if (v.countries.length > 0 && !v.countries.includes(order.buyer.countryName)) return false;
  return true;
}

export function matchesAdvancedFilter(block: OrderBlock, values: AdvFilterValues): boolean {
  const map = new Map<number, Order>();
  map.set(block.main.id, block.main);
  block.rows.forEach((row) => map.set(row.order.id, row.order));
  return Array.from(map.values()).some((order) => orderMatches(order, values));
}

export function isAdvancedFilterActive(values: AdvFilterValues): boolean {
  const empty = createEmptyAdvFilter();
  return JSON.stringify(values) !== JSON.stringify(empty);
}

type FilterKey = keyof AdvFilterValues;

export interface ActiveFilterTag {
  id: string;
  label: string;
  displayValue: string;
  detailList: string[];
  clearKeys: FilterKey[];
}

function multiDisplay(list: string[]): string {
  if (!list.length) return '';
  return list.length <= 2 ? list.join(', ') : `${list[0]}, ${list[1]}等${list.length}项`;
}

function rangeDisplay(min: string, max: string, prefix?: string): string | null {
  const parts = [min, max].filter((item) => item !== '');
  if (!parts.length) return null;
  const text = parts.join(' - ');
  return prefix ? `${prefix} ${text}` : text;
}

export function buildActiveFilterTags(v: AdvFilterValues): ActiveFilterTag[] {
  const tags: ActiveFilterTag[] = [];
  const addSingle = (id: string, label: string, value: string, clearKeys: FilterKey[]) => {
    if (!value) return;
    tags.push({ id, label, displayValue: value, detailList: [value], clearKeys });
  };
  const addMulti = (
    id: FilterKey & string,
    label: string,
    values: string[],
    mapLabel?: (value: string) => string,
  ) => {
    const list = values.map((item) => (mapLabel ? mapLabel(item) : item)).filter(Boolean);
    if (!list.length) return;
    tags.push({ id, label, displayValue: multiDisplay(list), detailList: list, clearKeys: [id] });
  };
  const addEnum = (id: FilterKey & string, label: string, value: string) => {
    addSingle(id, label, value, [id]);
  };
  const addRange = (
    id: string,
    label: string,
    min: string,
    max: string,
    clearKeys: FilterKey[],
    prefix?: string,
  ) => {
    const text = rangeDisplay(min, max, prefix);
    if (!text) return;
    tags.push({ id, label, displayValue: text, detailList: [text], clearKeys });
  };
  const addDateRange = (id: string, label: string, range: AdvRange, clearKeys: FilterKey[]) => {
    const text = rangeDisplay(range.from, range.to);
    if (!text) return;
    tags.push({ id, label, displayValue: text, detailList: [text], clearKeys });
  };

  addEnum('online5d', '订单5天上网', v.online5d);
  TIME_FIELDS.forEach((field) => addDateRange(field.key, field.label, v[field.key], [field.key]));
  addEnum('buyerRemark', '买家备注', v.buyerRemark);
  addEnum('sellerRemark', '卖家备注', v.sellerRemark);
  addEnum('pickingRemark', '拣货备注', v.pickingRemark);
  addMulti('marks', '标记', v.marks);
  addEnum('imAutoReply', 'IM自动回复', v.imAutoReply);
  addEnum('applyFlag', '请款标识', v.applyFlag);
  addMulti('platformStatus', '平台订单状态', v.platformStatus);
  addEnum('riskStatus', '平台订单风险状态', v.riskStatus);
  addEnum('disputeRefund', '是否纠纷退款', v.disputeRefund);
  addEnum('disputeRefundType', '退款类型', v.disputeRefundType);
  addMulti('systemStatus', '系统订单状态', v.systemStatus);
  addMulti('mergeStatus', '合并状态', v.mergeStatus);
  addMulti('domesticStatus', '国内包裹状态', v.domesticStatus);
  addMulti('internationalStatus', '国际物流状态', v.internationalStatus);
  addEnum('purchaseWarn', '采购预警', v.purchaseWarn);
  addEnum('onlineStatus', '上网状态', v.onlineStatus);
  addRange('shipDays', '发货剩余天数', v.shipDaysMin, v.shipDaysMax, ['shipDaysMin', 'shipDaysMax']);
  addRange('trackDays', '轨迹断更天数', v.trackDaysMin, v.trackDaysMax, ['trackDaysMin', 'trackDaysMax']);
  addRange('undeliveredDays', '超过多少天未妥投', v.undeliveredDaysMin, v.undeliveredDaysMax, ['undeliveredDaysMin', 'undeliveredDaysMax']);
  addMulti('providers', '物流商', v.providers);
  addMulti('channels', '物流渠道', v.channels, (code) => CHANNEL_OPTIONS.find((c) => c.code === code)?.name || code);
  addMulti('storeGroups', '店铺分组', v.storeGroups);
  addMulti('stores', '店铺名称', v.stores);
  addMulti('countries', '买家国家', v.countries);
  addSingle('itemCode', '在线商品编码', v.itemCode.trim(), ['itemCode']);
  addSingle('productName', '商品名称', v.productName.trim(), ['productName']);
  addMulti('categories', '商品所属类目', v.categories);
  addRange('qty', '购买数量', v.qtyMin, v.qtyMax, ['qtyMin', 'qtyMax']);
  if (v.itemCount && v.itemCount !== '全部') addEnum('itemCount', '订单商品件数', v.itemCount);
  addRange('amount', '初始订单金额', v.amountMin, v.amountMax, ['amountMin', 'amountMax'], 'USD');
  addRange('income', '合计收入', v.incomeMin, v.incomeMax, ['incomeMin', 'incomeMax'], 'USD');
  addRange('unit', '商品单价', v.unitMin, v.unitMax, ['unitMin', 'unitMax'], '美元');

  return tags;
}

export function removeActiveFilterFields(values: AdvFilterValues, keys: FilterKey[]): AdvFilterValues {
  const empty = createEmptyAdvFilter();
  const next = { ...values };
  keys.forEach((key) => {
    (next as Record<string, unknown>)[key] = empty[key];
  });
  return next;
}

interface ActiveFilterTip {
  tag: ActiveFilterTag;
  left: number;
  top: number;
  arrowLeft: number;
  maxHeight: number;
  placement: 'top' | 'bottom';
}

export function ActiveFiltersBar({
  value,
  onChange,
}: {
  value: AdvFilterValues;
  onChange: (next: AdvFilterValues) => void;
}) {
  const tags = useMemo(() => buildActiveFilterTags(value), [value]);
  const [tip, setTip] = useState<ActiveFilterTip | null>(null);
  const hideTimer = useRef<number | null>(null);

  const clearHideTimer = () => {
    if (hideTimer.current !== null) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  };

  useEffect(() => () => clearHideTimer(), []);

  const showTip = (tag: ActiveFilterTag, event: React.MouseEvent<HTMLElement>) => {
    if (tag.detailList.length < 2) return;
    clearHideTimer();
    const rect = event.currentTarget.getBoundingClientRect();
    const width = 260;
    const center = rect.left + rect.width / 2;
    const left = Math.min(Math.max(center - width / 2, 8), Math.max(8, window.innerWidth - width - 8));
    const arrowLeft = Math.min(Math.max(center - left, 16), width - 16);
    const placement: 'top' | 'bottom' = rect.top - 20 >= 160 ? 'top' : 'bottom';
    const available = placement === 'top' ? rect.top - 24 : window.innerHeight - rect.bottom - 24;
    setTip({
      tag,
      left,
      top: placement === 'top' ? rect.top - 12 : rect.bottom + 12,
      arrowLeft,
      maxHeight: Math.min(320, Math.max(80, available)),
      placement,
    });
  };

  const hideTip = () => {
    clearHideTimer();
    hideTimer.current = window.setTimeout(() => setTip(null), 120);
  };

  if (!tags.length) return null;

  return (
    <div className="mo-active-filters">
      <span className="mo-active-label">已选条件:</span>
      <div className="mo-active-tags">
        {tags.map((tag) => (
          <span
            key={tag.id}
            className="mo-active-tag"
            onMouseEnter={(event) => showTip(tag, event)}
            onMouseLeave={hideTip}
          >
            <span className="mo-active-tag-text">
              {tag.label}: <em>{tag.displayValue}</em>
            </span>
            <button
              type="button"
              className="mo-active-tag-close"
              aria-label={`移除${tag.label}`}
              onClick={() => {
                clearHideTimer();
                setTip(null);
                onChange(removeActiveFilterFields(value, tag.clearKeys));
              }}
            >
              <X size={13} strokeWidth={2} />
            </button>
          </span>
        ))}
        <button
          type="button"
          className="mo-active-clear"
          onClick={() => {
            clearHideTimer();
            setTip(null);
            onChange(createEmptyAdvFilter());
          }}
        >
          清空筛选
        </button>
      </div>
      {tip
        ? createPortal(
            <div
              className={`mo-active-tip${tip.placement === 'bottom' ? ' is-bottom' : ''}`}
              role="tooltip"
              style={{ left: tip.left, top: tip.top, width: 260, maxHeight: tip.maxHeight }}
              onMouseEnter={clearHideTimer}
              onMouseLeave={hideTip}
            >
              <div className="mo-active-tip-title">共{tip.tag.detailList.length}项</div>
              <ul className="mo-active-tip-list">
                {tip.tag.detailList.map((item, index) => (
                  <li key={`${item}-${index}`}>{item}</li>
                ))}
              </ul>
              <span className="mo-active-tip-arrow" style={{ left: tip.arrowLeft - 5 }} />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

export function AdvancedFilterDialog({
  value,
  stores,
  onClose,
  onApply,
}: {
  value: AdvFilterValues;
  stores: string[];
  onClose: () => void;
  onApply: (next: AdvFilterValues) => void;
}) {
  const [draft, setDraft] = useState<AdvFilterValues>(() => JSON.parse(JSON.stringify(value)));
  const [kw, setKw] = useState('');
  const [activeNav, setActiveNav] = useState('all');
  const [euExpanded, setEuExpanded] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = <K extends keyof AdvFilterValues>(key: K, next: AdvFilterValues[K]) => {
    setDraft((prev) => ({ ...prev, [key]: next }));
  };

  const match = (...texts: string[]) => {
    const q = kw.trim().toLowerCase();
    if (!q) return true;
    return texts.some((text) => text.toLowerCase().includes(q));
  };

  const handleNav = (id: string) => {
    setActiveNav(id);
    const scroller = scrollRef.current;
    if (!scroller) return;
    if (id === 'all') {
      scroller.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = sectionRefs.current[id];
    if (target) {
      const scrollerRect = scroller.getBoundingClientRect();
      const targetTop = target.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop;
      scroller.scrollTo({ top: Math.max(0, targetTop - 12), behavior: 'smooth' });
    }
  };

  const channelOptions = useMemo(
    () =>
      CHANNEL_OPTIONS.map((c) => ({
        value: c.code,
        label: (
          <span className="adv-channel-text">
            <span>{c.code}</span>
            <span>{c.name}</span>
          </span>
        ),
      })),
    [],
  );

  const allCountries = [...COMMON_COUNTRIES, ...EU_COUNTRIES, ...OTHER_COUNTRIES];

  const showTime =
    match('时间', '订单5天上网', ...TIME_FIELDS.map((f) => f.label)) || (!kw.trim() && true);
  const showGoods = match('商品信息', '在线商品编码', '商品名称', '商品所属类目', '购买数量', '订单商品件数', '全部', '单件订单', '多件订单') || !kw.trim();
  const showAmount = match('金额信息', '初始订单金额', '合计收入', '商品单价', '美元') || !kw.trim();
  const showRemark =
    match('备注标记', '买家备注', '卖家备注', '拣货备注', '标记', '测试', '哈吉米', '补发单', 'IM自动回复', '请款标识', '未请款', '已请款') || !kw.trim();
  const showOrder =
    match('订单状态', '平台订单状态', ...PLATFORM_STATUS_OPTIONS, '平台订单风险状态', '高风险', '无风险', '是否纠纷退款', '是', '否', '退款类型', '全额退款', '部分退款', '系统订单状态', ...SYSTEM_STATUS_OPTIONS, '合并状态', ...MERGE_STATUS_OPTIONS) || !kw.trim();
  const showLogisticsStatus =
    match('物流状态', '国内包裹状态', ...DOMESTIC_STATUS_OPTIONS, '国际物流状态', ...INTERNATIONAL_STATUS_OPTIONS) || !kw.trim();
  const showWarning =
    match('预警状态', '采购预警', '上网状态', '发货剩余天数', '轨迹断更天数', '超过多少天未妥投') || !kw.trim();
  const showLogistics =
    match('物流信息', '物流商', ...PROVIDER_OPTIONS.map((p) => p.name), '物流渠道', ...CHANNEL_OPTIONS.map((c) => `${c.code} ${c.name}`)) || !kw.trim();
  const showStore = match('店铺信息', '店铺分组', ...STORE_GROUP_OPTIONS, '店铺名称', ...stores) || !kw.trim();
  const showBuyer = match('买家信息', '买家国家', '常用国家', ...COMMON_COUNTRIES, '欧盟国家', ...EU_COUNTRIES, '其他国家') || !kw.trim();

  return (
    <div className="mo-mask adv-mask" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div className="adv-dialog" role="dialog" aria-modal="true" aria-label="高级筛选">
        <div className="adv-head">
          <span className="adv-title">高级筛选</span>
          <button type="button" className="mo-dialog-close" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>
        <div className="adv-main">
          <div className="adv-nav">
            <button
              type="button"
              className={`adv-nav-item${activeNav === 'all' ? ' is-active' : ''}`}
              onClick={() => handleNav('all')}
            >
              全部
            </button>
            {NAV_ITEMS.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`adv-nav-item${activeNav === item.id ? ' is-active' : ''}`}
                onClick={() => handleNav(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="adv-scroll" ref={scrollRef}>
            <div className="adv-keyword">
              <Search size={15} />
              <input
                type="text"
                value={kw}
                placeholder="请输入关键词，支持在筛选项中模糊匹配"
                onChange={(event) => setKw(event.target.value)}
              />
            </div>

            {showTime ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.time = el;
                }}
              >
                <div className="adv-section-title">时间</div>
                <div className="adv-box adv-time-grid">
                  {match('订单5天上网', '是', '否') ? (
                    <div className="adv-tfield">
                      <span className="adv-label">订单5天上网</span>
                      <select
                        className="adv-input adv-select"
                        value={draft.online5d}
                        onChange={(event) => set('online5d', event.target.value)}
                      >
                        <option value="">请选择</option>
                        <option value="是">是</option>
                        <option value="否">否</option>
                      </select>
                    </div>
                  ) : null}
                  {TIME_FIELDS.map((field) =>
                    match(field.label) ? (
                      <div className="adv-tfield" key={field.key}>
                        <span className="adv-label">{field.label}</span>
                        <DateRangeInput
                          value={draft[field.key]}
                          onChange={(next) => set(field.key, next)}
                        />
                      </div>
                    ) : null,
                  )}
                </div>
              </div>
            ) : null}

            {showGoods ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.goods = el;
                }}
              >
                <div className="adv-section-title">商品信息</div>
                <div className="adv-box adv-row">
                  {match('在线商品编码') ? (
                    <div className="adv-field">
                      <span className="adv-label">在线商品编码</span>
                      <input
                        className="adv-input"
                        value={draft.itemCode}
                        placeholder="请输入在线商品编码"
                        onChange={(event) => set('itemCode', event.target.value)}
                      />
                    </div>
                  ) : null}
                  {match('商品名称') ? (
                    <div className="adv-field">
                      <span className="adv-label">商品名称</span>
                      <input
                        className="adv-input"
                        value={draft.productName}
                        placeholder="支持模糊匹配"
                        onChange={(event) => set('productName', event.target.value)}
                      />
                    </div>
                  ) : null}
                  {match('购买数量') ? (
                    <div className="adv-field">
                      <span className="adv-label">购买数量</span>
                      <NumberRangeInput
                        min={draft.qtyMin}
                        max={draft.qtyMax}
                        onMin={(v) => set('qtyMin', v)}
                        onMax={(v) => set('qtyMax', v)}
                        placeholderMin="最小件数"
                        placeholderMax="最大件数"
                      />
                    </div>
                  ) : null}
                  {match('商品所属类目') ? (
                    <div className="adv-field">
                      <span className="adv-label">商品所属类目</span>
                      <CategoryCascader
                        width={170}
                        value={draft.categories}
                        onChange={(next) => set('categories', next)}
                      />
                    </div>
                  ) : null}
                </div>
                {match('订单商品件数', '全部', '单件订单', '多件订单') ? (
                  <div className="adv-box adv-box--sub">
                    <div className="adv-field">
                      <span className="adv-label">订单商品件数</span>
                      <RadioGroup
                        options={['全部', '单件订单', '多件订单']}
                        value={draft.itemCount}
                        onChange={(v) => set('itemCount', v)}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {showAmount ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.amount = el;
                }}
              >
                <div className="adv-section-title">金额信息</div>
                <div className="adv-box adv-row">
                  {match('初始订单金额') ? (
                    <div className="adv-field">
                      <span className="adv-label">初始订单金额</span>
                      <span className="adv-currency">USD</span>
                      <NumberRangeInput
                        min={draft.amountMin}
                        max={draft.amountMax}
                        onMin={(v) => set('amountMin', v)}
                        onMax={(v) => set('amountMax', v)}
                      />
                    </div>
                  ) : null}
                  {match('合计收入') ? (
                    <div className="adv-field">
                      <span className="adv-label">合计收入</span>
                      <span className="adv-currency">USD</span>
                      <NumberRangeInput
                        min={draft.incomeMin}
                        max={draft.incomeMax}
                        onMin={(v) => set('incomeMin', v)}
                        onMax={(v) => set('incomeMax', v)}
                      />
                    </div>
                  ) : null}
                  {match('商品单价') ? (
                    <div className="adv-field">
                      <span className="adv-label">商品单价</span>
                      <NumberRangeInput
                        min={draft.unitMin}
                        max={draft.unitMax}
                        onMin={(v) => set('unitMin', v)}
                        onMax={(v) => set('unitMax', v)}
                      />
                      <span className="adv-unit">美元</span>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {showRemark ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.remark = el;
                }}
              >
                <div className="adv-section-title">备注标记</div>
                <div className="adv-box adv-col">
                  {match('买家备注', '无', '有') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">买家备注</span>
                      <RadioGroup options={['无', '有']} value={draft.buyerRemark} onChange={(v) => set('buyerRemark', v)} />
                    </div>
                  ) : null}
                  {match('卖家备注') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">卖家备注</span>
                      <RadioGroup options={['无', '有']} value={draft.sellerRemark} onChange={(v) => set('sellerRemark', v)} />
                    </div>
                  ) : null}
                  {match('拣货备注') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">拣货备注</span>
                      <RadioGroup options={['无', '有']} value={draft.pickingRemark} onChange={(v) => set('pickingRemark', v)} />
                    </div>
                  ) : null}
                  {match('标记', '测试', '哈吉米', '补发单') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">标记</span>
                      <CheckGroup
                        options={['测试', '哈吉米', '补发单'].map((t) => ({ value: t, text: t }))}
                        value={draft.marks}
                        onChange={(next) => set('marks', next)}
                      />
                    </div>
                  ) : null}
                  {match('IM自动回复', '是', '否') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">IM自动回复</span>
                      <RadioGroup options={['是', '否']} value={draft.imAutoReply} onChange={(v) => set('imAutoReply', v)} />
                    </div>
                  ) : null}
                  {match('请款标识', '未请款', '已请款') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">请款标识</span>
                      <RadioGroup options={['未请款', '已请款']} value={draft.applyFlag} onChange={(v) => set('applyFlag', v)} />
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {showOrder ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.order = el;
                }}
              >
                <div className="adv-section-title">订单状态</div>
                <div className="adv-box adv-col">
                  {match('平台订单状态', ...PLATFORM_STATUS_OPTIONS) ? (
                    <div className="adv-block-field">
                      <span className="adv-label adv-label--block">平台订单状态</span>
                      <CheckGroup
                        selectAll
                        className="adv-grid-4"
                        options={PLATFORM_STATUS_OPTIONS.map((t) => ({ value: t, text: t }))}
                        value={draft.platformStatus}
                        onChange={(next) => set('platformStatus', next)}
                      />
                    </div>
                  ) : null}
                  {match('平台订单风险状态', '高风险', '无风险') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">平台订单风险状态</span>
                      <RadioGroup options={['高风险', '无风险']} value={draft.riskStatus} onChange={(v) => set('riskStatus', v)} />
                    </div>
                  ) : null}
                  {match('是否纠纷退款', '是', '否') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">是否纠纷退款</span>
                      <RadioGroup options={['是', '否']} value={draft.disputeRefund} onChange={(v) => set('disputeRefund', v)} />
                    </div>
                  ) : null}
                  {match('退款类型', '全额退款', '部分退款') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">退款类型</span>
                      <RadioGroup options={['全额退款', '部分退款']} value={draft.disputeRefundType} onChange={(v) => set('disputeRefundType', v)} />
                    </div>
                  ) : null}
                  {match('系统订单状态', ...SYSTEM_STATUS_OPTIONS) ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">系统订单状态</span>
                      <CheckGroup
                        options={SYSTEM_STATUS_OPTIONS.map((t) => ({ value: t, text: t }))}
                        value={draft.systemStatus}
                        onChange={(next) => set('systemStatus', next)}
                      />
                    </div>
                  ) : null}
                  {match('合并状态', ...MERGE_STATUS_OPTIONS) ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">合并状态</span>
                      <CheckGroup
                        options={MERGE_STATUS_OPTIONS.map((t) => ({ value: t, text: t }))}
                        value={draft.mergeStatus}
                        onChange={(next) => set('mergeStatus', next)}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {showLogisticsStatus ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.logisticsStatus = el;
                }}
              >
                <div className="adv-section-title">物流状态</div>
                <div className="adv-box adv-col">
                  {match('国内包裹状态', ...DOMESTIC_STATUS_OPTIONS) ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">国内包裹状态</span>
                      <CheckGroup
                        options={DOMESTIC_STATUS_OPTIONS.map((t) => ({ value: t, text: t }))}
                        value={draft.domesticStatus}
                        onChange={(next) => set('domesticStatus', next)}
                      />
                    </div>
                  ) : null}
                  {match('国际物流状态', ...INTERNATIONAL_STATUS_OPTIONS) ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">国际物流状态</span>
                      <CheckGroup
                        options={INTERNATIONAL_STATUS_OPTIONS.map((t) => ({ value: t, text: t }))}
                        value={draft.internationalStatus}
                        onChange={(next) => set('internationalStatus', next)}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {showWarning ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.warning = el;
                }}
              >
                <div className="adv-section-title">预警状态</div>
                <div className="adv-box adv-col">
                  {match('采购预警', '无预警', '有预警') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">采购预警</span>
                      <RadioGroup options={['无预警', '有预警']} value={draft.purchaseWarn} onChange={(v) => set('purchaseWarn', v)} />
                    </div>
                  ) : null}
                  {match('上网状态', '已上网', '未上网') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">上网状态</span>
                      <RadioGroup options={['已上网', '未上网']} value={draft.onlineStatus} onChange={(v) => set('onlineStatus', v)} />
                    </div>
                  ) : null}
                  {match('发货剩余天数') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">发货剩余天数</span>
                      <NumberRangeInput
                        min={draft.shipDaysMin}
                        max={draft.shipDaysMax}
                        onMin={(v) => set('shipDaysMin', v)}
                        onMax={(v) => set('shipDaysMax', v)}
                      />
                    </div>
                  ) : null}
                  {match('轨迹断更天数') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">轨迹断更天数</span>
                      <NumberRangeInput
                        min={draft.trackDaysMin}
                        max={draft.trackDaysMax}
                        onMin={(v) => set('trackDaysMin', v)}
                        onMax={(v) => set('trackDaysMax', v)}
                      />
                    </div>
                  ) : null}
                  {match('超过多少天未妥投') ? (
                    <div className="adv-field adv-field--inline">
                      <span className="adv-label">超过多少天未妥投</span>
                      <NumberRangeInput
                        min={draft.undeliveredDaysMin}
                        max={draft.undeliveredDaysMax}
                        onMin={(v) => set('undeliveredDaysMin', v)}
                        onMax={(v) => set('undeliveredDaysMax', v)}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {showLogistics ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.logistics = el;
                }}
              >
                <div className="adv-section-title">物流信息</div>
                <div className="adv-box adv-col">
                  {match('物流商', ...PROVIDER_OPTIONS.map((p) => p.name)) ? (
                    <div className="adv-block-field">
                      <span className="adv-label adv-label--block">物流商</span>
                      <CheckGroup
                        selectAll
                        className="adv-grid-2"
                        options={PROVIDER_OPTIONS.map((p) => ({
                          value: p.name,
                          label: (
                            <span className="adv-provider-text">
                              <span>{p.name}</span>
                              <span className="adv-auth-tag">{p.tag}</span>
                            </span>
                          ),
                        }))}
                        value={draft.providers}
                        onChange={(next) => set('providers', next)}
                      />
                    </div>
                  ) : null}
                  {match('物流渠道', ...CHANNEL_OPTIONS.map((c) => `${c.code} ${c.name}`)) ? (
                    <div className="adv-block-field">
                      <span className="adv-label adv-label--block">物流渠道</span>
                      <CheckGroup
                        selectAll
                        className="adv-grid-2 adv-grid-2--channels"
                        options={channelOptions}
                        value={draft.channels}
                        onChange={(next) => set('channels', next)}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {showStore ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.store = el;
                }}
              >
                <div className="adv-section-title">店铺信息</div>
                <div className="adv-box adv-col">
                  {match('店铺分组', ...STORE_GROUP_OPTIONS) ? (
                    <div className="adv-block-field">
                      <span className="adv-label adv-label--block">店铺分组</span>
                      <CheckGroup
                        selectAll
                        options={STORE_GROUP_OPTIONS.map((t) => ({ value: t, text: t }))}
                        value={draft.storeGroups}
                        onChange={(next) => set('storeGroups', next)}
                      />
                    </div>
                  ) : null}
                  {match('店铺名称', ...stores) ? (
                    <div className="adv-block-field">
                      <span className="adv-label adv-label--block">店铺名称</span>
                      <CheckGroup
                        selectAll
                        options={stores.map((t) => ({ value: t, text: t }))}
                        value={draft.stores}
                        onChange={(next) => set('stores', next)}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {showBuyer ? (
              <div
                className="adv-section"
                ref={(el) => {
                  sectionRefs.current.buyer = el;
                }}
              >
                <div className="adv-section-title">买家信息</div>
                <div className="adv-box adv-col">
                  {match('买家国家', '常用国家', ...allCountries) ? (
                    <div className="adv-block-field">
                      <span className="adv-label adv-label--block">买家国家</span>
                      <div className="adv-country-group">
                        <label className="adv-check adv-group-label">
                          <input
                            type="checkbox"
                            checked={COMMON_COUNTRIES.every((c) => draft.countries.includes(c))}
                            onChange={() => {
                              const all = COMMON_COUNTRIES.every((c) => draft.countries.includes(c));
                              set(
                                'countries',
                                all
                                  ? draft.countries.filter((c) => !COMMON_COUNTRIES.includes(c))
                                  : Array.from(new Set([...draft.countries, ...COMMON_COUNTRIES])),
                              );
                            }}
                          />
                          <span>常用国家</span>
                        </label>
                        <div className="adv-country-chips">
                          {COMMON_COUNTRIES.map((country) => (
                            <label className="adv-check" key={country}>
                              <input
                                type="checkbox"
                                checked={draft.countries.includes(country)}
                                onChange={(event) =>
                                  set(
                                    'countries',
                                    event.target.checked
                                      ? [...draft.countries, country]
                                      : draft.countries.filter((c) => c !== country),
                                  )
                                }
                              />
                              <span>{country}</span>
                            </label>
                          ))}
                        </div>
                        <div className="adv-country-eu">
                          <button
                            type="button"
                            className="adv-link"
                            onClick={() => setEuExpanded((v) => !v)}
                          >
                            {euExpanded ? '收起' : '展开'}
                            {euExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </button>
                        </div>
                        {euExpanded ? (
                          <>
                            <label className="adv-check adv-group-label">
                              <input
                                type="checkbox"
                                checked={EU_COUNTRIES.every((c) => draft.countries.includes(c))}
                                onChange={() => {
                                  const all = EU_COUNTRIES.every((c) => draft.countries.includes(c));
                                  set(
                                    'countries',
                                    all
                                      ? draft.countries.filter((c) => !EU_COUNTRIES.includes(c))
                                      : Array.from(new Set([...draft.countries, ...EU_COUNTRIES])),
                                  );
                                }}
                              />
                              <span>欧盟国家</span>
                            </label>
                            <div className="adv-country-chips">
                              {[...EU_COUNTRIES, ...OTHER_COUNTRIES].map((country) => (
                                <label className="adv-check" key={country}>
                                  <input
                                    type="checkbox"
                                    checked={draft.countries.includes(country)}
                                    onChange={(event) =>
                                      set(
                                        'countries',
                                        event.target.checked
                                          ? [...draft.countries, country]
                                          : draft.countries.filter((c) => c !== country),
                                      )
                                    }
                                  />
                                  <span>{country}</span>
                                </label>
                              ))}
                            </div>
                          </>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <div className="adv-foot">
          <button type="button" className="mo-btn adv-btn-cancel" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="mo-btn mo-btn--primary adv-btn-confirm"
            onClick={() => onApply(draft)}
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}
