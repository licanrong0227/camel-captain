import brushImg from '../assets/order-brush.png';
import toteImg from '../assets/order-tote.png';
import chainImg from '../assets/order-chain.png';
import clogsImg from '../assets/order-clogs.png';
import burgundyImg from '../assets/order-burgundy.png';
import {
  generateOnlineOrderNo,
  type DetailLine,
  type ExecutionStatus,
  type ExecutionType,
  type PurchaseExecution,
  type PurchaseMethod,
  type PurchaseOrder,
} from '../../purchase-order-tracking-copy/data/purchaseManagement';

export const USD_CNY_RATE = 6.71;

export type TabKey = 'all' | 'new' | 'picking' | 'warehouse' | 'shipping' | 'completed' | 'void';

export interface TabDef {
  key: TabKey;
  label: string;
}

export const TABS: TabDef[] = [
  { key: 'all', label: '全部订单' },
  { key: 'new', label: '新订单' },
  { key: 'picking', label: '采购配货' },
  { key: 'warehouse', label: '仓库处理' },
  { key: 'shipping', label: '物流运输' },
  { key: 'completed', label: '已妥投' },
  { key: 'void', label: '已作废' },
];

export interface ProductAttr {
  label: string;
  value: string;
}

export type PurchaseStatus =
  | '待采购'
  | '待确认'
  | '待发货'
  | '运输中'
  | '已签收待入库'
  | '已入库'
  | '已出库'
  | '已拒绝'
  | '已作废';

export type OrderPurchaseMethod = 'online' | 'invite' | 'manual';

export type OrderPoStatus = 'pending' | 'purchasing' | 'completed' | 'archived' | 'void';

export const ORDER_PURCHASE_METHOD_LABELS: Record<OrderPurchaseMethod, string> = {
  online: '线上采购',
  invite: '邀约采购',
  manual: '手工采购',
};

export interface PurchaseSourceOrder {
  orderNo: string;
  qty: number;
}

export interface PurchaseRecord {
  purchaseNo: string;
  platform: '1688' | '线下采购' | '其他平台' | '线上采购' | '邀约采购' | '手工采购';
  supplier: string;
  quantity: number;
  status: PurchaseStatus;
  createdAt: string;
  totalAmount?: number;
  method?: OrderPurchaseMethod;
  planQty?: number;
  totalPlanQty?: number;
  actualQty?: number;
  closedQty?: number;
  inboundQty?: number;
  poStatus?: OrderPoStatus;
  sourceOrders?: PurchaseSourceOrder[];
  remark?: string;
}

export interface VirtualPurchaseRecord {
  purchaseNo: string;
  platformOrderNo: string;
  totalAmount: number;
  createdAt: string;
}

export const VIRTUAL_PURCHASES: VirtualPurchaseRecord[] = [
  { purchaseNo: 'VP20261220000001', platformOrderNo: '323800622108', totalAmount: 23.5, createdAt: '2026-12-20 10:15:00' },
  { purchaseNo: 'VP20261219000001', platformOrderNo: '323800621801', totalAmount: 15, createdAt: '2026-12-19 17:20:00' },
];

export function orderPurchaseCost(order: Order): number {
  const entityTotal = order.products.reduce(
    (sum, product) =>
      sum +
      (product.purchases || [])
        .filter(isCountedPurchase)
        .reduce((inner, record) => inner + (record.totalAmount || 0), 0),
    0,
  );
  const virtualTotal = VIRTUAL_PURCHASES.filter((item) => item.platformOrderNo === order.platOrderNo).reduce(
    (sum, item) => sum + item.totalAmount,
    0,
  );
  return Math.round((entityTotal + virtualTotal) * 100) / 100;
}

export type PurchaseState = '未采购' | '部分采购' | '已采购';

export type LogisticsStage =
  | '未查询到物流信息'
  | '物流商已收货'
  | '运输中'
  | '运输过久'
  | '投递失败'
  | '到达待取';

export type PaymentStage = '待请款' | '请款成功' | '请款失败';

export interface PurchaseSummary {
  state: PurchaseState;
  ordered: number;
  purchased: number;
  remaining: number;
  records: PurchaseRecord[];
  hasActivePo: boolean;
}

export function isCountedPurchase(record: PurchaseRecord): boolean {
  return record.status !== '已拒绝' && record.status !== '已作废';
}

export function summarizePurchase(product: Product): PurchaseSummary {
  const records = product.purchases || [];
  const countedQty = records.filter(isCountedPurchase).reduce((sum, r) => sum + r.quantity, 0);
  const purchased = Math.min(countedQty, product.quantity);
  const remaining = Math.max(0, product.quantity - purchased);
  const state: PurchaseState = purchased <= 0 ? '未采购' : remaining > 0 ? '部分采购' : '已采购';
  const hasActivePo = records.some(
    (record) => !!record.method && (record.poStatus === 'pending' || record.poStatus === 'purchasing'),
  );
  return { state, ordered: product.quantity, purchased, remaining, records, hasActivePo };
}

function purchase(
  purchaseNo: string,
  platform: PurchaseRecord['platform'],
  supplier: string,
  quantity: number,
  status: PurchaseStatus,
  createdAt: string,
  totalAmount = 0,
): PurchaseRecord {
  return { purchaseNo, platform, supplier, quantity, status, createdAt, totalAmount };
}

export function createPurchaseRecord(input: {
  platform: PurchaseRecord['platform'];
  supplier?: string;
  quantity: number;
  platformOrderNo?: string;
}): PurchaseRecord {
  const offline = input.platform === '线下采购';
  const now = new Date();
  const pad = (value: number, length = 2) => String(value).padStart(length, '0');
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const seq = pad(Math.floor(Math.random() * 999999) + 1, 6);
  const createdAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  return {
    purchaseNo: offline ? `PO${datePart}${seq}` : (input.platformOrderNo || '').trim(),
    platform: input.platform,
    supplier: offline ? input.supplier || '' : '-',
    quantity: input.quantity,
    status: '待确认',
    createdAt,
  };
}

export function findOrderProduct(orders: Order[], orderId: number, productIndex: number): Product | null {
  for (const order of orders) {
    if (order.id === orderId) return order.products[productIndex] || null;
    if (order.childOrders) {
      const hit = findOrderProduct(order.childOrders, orderId, productIndex);
      if (hit) return hit;
    }
  }
  return null;
}

export function appendProductPurchase(
  orders: Order[],
  orderId: number,
  productIndex: number,
  record: PurchaseRecord,
): Order[] {
  const updateList = (list: Order[]): Order[] => {
    let changed = false;
    const next = list.map((order) => {
      if (order.id === orderId) {
        if (!order.products[productIndex]) return order;
        changed = true;
        return {
          ...order,
          products: order.products.map((product, index) =>
            index === productIndex ? { ...product, purchases: [...(product.purchases || []), record] } : product,
          ),
        };
      }
      if (order.childOrders) {
        const nextChildren = updateList(order.childOrders);
        if (nextChildren !== order.childOrders) {
          changed = true;
          return { ...order, childOrders: nextChildren };
        }
      }
      return order;
    });
    return changed ? next : list;
  };
  return updateList(orders);
}

export function collectPurchaseNos(orders: Order[]): string[] {
  const result: string[] = [];
  const walk = (list: Order[]) => {
    list.forEach((order) => {
      order.products.forEach((product) => (product.purchases || []).forEach((record) => result.push(record.purchaseNo)));
      if (order.childOrders) walk(order.childOrders);
    });
  };
  walk(orders);
  return result;
}

export interface OrderPurchaseSelection {
  orderId: number;
  orderNo: string;
  productIndex: number;
  product: Product;
  qty: number;
}

export function buildOrderPurchaseRecords(input: {
  method: OrderPurchaseMethod;
  supplier?: string;
  remark?: string;
  selections: OrderPurchaseSelection[];
  existingNos: string[];
}): { poNo: string; mergedLineCount: number; records: { orderId: number; productIndex: number; record: PurchaseRecord }[] } {
  const now = new Date();
  const pad = (value: number, length = 2) => String(value).padStart(length, '0');
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const prefix = `PO${datePart}`;
  let maxSeq = 0;
  input.existingNos.forEach((no) => {
    if (no.startsWith(prefix)) {
      const tail = no.slice(prefix.length);
      if (/^\d+$/.test(tail)) maxSeq = Math.max(maxSeq, parseInt(tail, 10));
    }
  });
  const poNo = `${prefix}${String(maxSeq + 1).padStart(6, '0')}`;
  const createdAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  const groups = new Map<
    string,
    {
      selections: OrderPurchaseSelection[];
      sourceOrders: PurchaseSourceOrder[];
      totalPlanQty: number;
    }
  >();
  input.selections.forEach((selection) => {
    const { product } = selection;
    const spec = product.skuCode || product.attrs.map((attr) => `${attr.label}:${attr.value}`).join(' ');
    const key = `${product.itemCode || product.id}||${spec}`;
    const group = groups.get(key) || { selections: [], sourceOrders: [], totalPlanQty: 0 };
    group.selections.push(selection);
    const source = group.sourceOrders.find((item) => item.orderNo === selection.orderNo);
    if (source) source.qty += selection.qty;
    else group.sourceOrders.push({ orderNo: selection.orderNo, qty: selection.qty });
    group.totalPlanQty += selection.qty;
    groups.set(key, group);
  });

  const platform: PurchaseRecord['platform'] =
    input.method === 'manual' ? '手工采购' : input.method === 'invite' ? '邀约采购' : '线上采购';
  const records: { orderId: number; productIndex: number; record: PurchaseRecord }[] = [];
  groups.forEach((group) => {
    group.selections.forEach((selection) => {
      records.push({
        orderId: selection.orderId,
        productIndex: selection.productIndex,
        record: {
          purchaseNo: poNo,
          platform,
          method: input.method,
          supplier: input.method === 'manual' ? input.supplier || '' : '-',
          quantity: 0,
          actualQty: 0,
          planQty: selection.qty,
          totalPlanQty: group.totalPlanQty,
          closedQty: 0,
          inboundQty: 0,
          poStatus: 'pending',
          status: '待采购',
          createdAt,
          totalAmount: 0,
          sourceOrders: group.sourceOrders.map((item) => ({ ...item })),
          remark: input.remark,
        },
      });
    });
  });
  return { poNo, mergedLineCount: groups.size, records };
}

export function buildOrderPurchaseOrder(orders: Order[], poNo: string): PurchaseOrder | null {
  const collected: { record: PurchaseRecord; product: Product; order: Order }[] = [];
  const walk = (list: Order[]) => {
    list.forEach((order) => {
      order.products.forEach((product) => {
        (product.purchases || []).forEach((record) => {
          if (record.purchaseNo === poNo) collected.push({ record, product, order });
        });
      });
      if (order.childOrders) walk(order.childOrders);
    });
  };
  walk(orders);
  if (!collected.length) return null;

  const methodOf = (record: PurchaseRecord): PurchaseMethod => {
    if (record.method) return record.method;
    if (record.platform === '线下采购' || record.platform === '手工采购') return 'manual';
    if (record.platform === '邀约采购') return 'invite';
    return 'online';
  };
  const method = methodOf(collected[0].record);
  const specOf = (product: Product) =>
    product.skuCode || product.attrs.map((attr) => `${attr.label}:${attr.value}`).join(' ') || '-';
  const productKey = (product: Product) => `${product.itemCode || product.id}||${specOf(product)}`;

  const grouped = new Map<string, { product: Product; records: { record: PurchaseRecord; order: Order }[] }>();
  collected.forEach(({ record, product, order }) => {
    const key = productKey(product);
    const group = grouped.get(key) || { product, records: [] };
    group.records.push({ record, order });
    grouped.set(key, group);
  });

  const lineIdByKey = new Map<string, string>();
  const lines: DetailLine[] = Array.from(grouped.entries()).map(([key, group], index) => {
    const lineId = `order-po-line-${poNo}-${index}`;
    lineIdByKey.set(key, lineId);
    const planQty = group.records.reduce((sum, { record }) => sum + (record.planQty ?? record.quantity), 0);
    const closedQty = group.records.reduce((sum, { record }) => sum + (record.closedQty ?? 0), 0);
    const explicitSource = group.records.flatMap(({ record }) => record.sourceOrders || []);
    const sourceMap = new Map<string, number>();
    if (explicitSource.length > 0) {
      explicitSource.forEach((item) => {
        sourceMap.set(item.orderNo, Math.max(sourceMap.get(item.orderNo) || 0, item.qty));
      });
    } else {
      group.records.forEach(({ record, order }) => {
        const qty = record.planQty ?? record.quantity;
        sourceMap.set(order.platOrderNo, (sourceMap.get(order.platOrderNo) || 0) + qty);
      });
    }
    const inboundQty = group.records.reduce((sum, { record }) => {
      if (record.inboundQty !== undefined) return sum + record.inboundQty;
      return sum + (record.status === '已入库' || record.status === '已出库' ? record.quantity : 0);
    }, 0);
    return {
      id: lineId,
      productCode: group.product.itemCode || group.product.id,
      skuSpec: specOf(group.product),
      title: group.product.itemName,
      image: group.product.img,
      sourceOrders: Array.from(sourceMap.entries()).map(([orderNo, qty]) => ({ orderNo, qty })),
      planQty,
      closedQty,
      inboundQty,
    };
  });

  const executionStatus = (record: PurchaseRecord): ExecutionStatus => {
    if (record.method && record.poStatus) {
      if (record.poStatus === 'void') return 'void';
      const actual = record.actualQty ?? 0;
      const inbound = record.inboundQty ?? 0;
      if (actual > 0 && inbound >= actual) return 'inbound';
      if (actual > 0) return 'pending_inbound';
      if (method === 'manual') return 'pending_backfill';
      if (method === 'invite') return 'pending_confirm';
      return 'pending_payment';
    }
    switch (record.status) {
      case '已拒绝':
      case '已作废':
        return 'void';
      case '待确认':
        return method === 'manual' ? 'pending_backfill' : method === 'invite' ? 'pending_confirm' : 'pending_payment';
      case '待发货':
        return 'pending_ship';
      case '运输中':
        return 'in_transit';
      case '已签收待入库':
        return 'pending_inbound';
      case '已入库':
      case '已出库':
        return 'inbound';
      default:
        return method === 'manual' ? 'pending_backfill' : method === 'invite' ? 'pending_confirm' : 'pending_payment';
    }
  };
  const execType: ExecutionType = method === 'online' ? 'online' : method === 'invite' ? 'invite' : 'manual';

  const executions: PurchaseExecution[] = [];
  collected.forEach(({ record, product }, index) => {
    const legacy = !record.method || !record.poStatus;
    const actualQty = legacy
      ? record.status === '已拒绝' || record.status === '已作废'
        ? 0
        : record.quantity
      : record.actualQty ?? 0;
    const status = executionStatus(record);
    if (actualQty <= 0 && status !== 'void') return;
    const lineId = lineIdByKey.get(productKey(product));
    if (!lineId) return;
    const execQty = actualQty > 0 ? actualQty : record.planQty ?? record.quantity;
    const unitPrice =
      record.totalAmount && actualQty > 0 ? Math.round((record.totalAmount / actualQty) * 100) / 100 : 0;
    const supplier = record.supplier && record.supplier !== '-' ? record.supplier : undefined;
    const platform = method === 'online' ? (record.platform === '1688' ? '1688' : '其他平台') : undefined;
    const voidReason =
      status === 'void' ? (record.status === '已拒绝' ? '供应商已拒绝' : '执行已作废') : undefined;
    executions.push({
      id: `order-po-exec-${poNo}-${index}`,
      type: execType,
      channel: method === 'manual' ? '手工采购' : method === 'invite' ? '供应商邀约' : platform || '1688',
      platform,
      supplier: method === 'online' ? undefined : supplier,
      account: method === 'online' ? '1688-测试账号A（已授权）' : undefined,
      channelOrderNo:
        method === 'online' && status !== 'void'
          ? generateOnlineOrderNo(`${poNo.replace(/\D/g, '')}${index + 1}`)
          : '',
      payStatus: method === 'online' ? (status === 'pending_payment' ? 'unpaid' : 'paid') : 'na',
      status,
      shippingFee: 0,
      remark: record.remark,
      createdAt: record.createdAt,
      voidReason,
      lines: [
        {
          id: `order-po-exec-line-${poNo}-${index}`,
          detailLineId: lineId,
          qty: execQty,
          unitPrice,
          voided: status === 'void' || undefined,
          voidReason: status === 'void' ? '执行已作废' : undefined,
        },
      ],
    });
  });

  const totalPlanQty = lines.reduce((sum, line) => sum + line.planQty, 0);
  const dateDigits = poNo.replace(/\D/g, '').slice(-9);
  const id = Number(dateDigits) || Date.now();
  const voidRecord = collected.find(
    ({ record }) => record.poStatus === 'void' || (!record.poStatus && record.status === '已作废'),
  );
  const voided = Boolean(voidRecord);
  const archived =
    !voided && collected.some(({ record }) => record.poStatus === 'archived');
  const createdAt = collected[0].record.createdAt;
  const methodLabel = ORDER_PURCHASE_METHOD_LABELS[method];
  const supplierName =
    collected.find(({ record }) => record.supplier && record.supplier !== '-')?.record.supplier || undefined;
  const remark = collected.find(({ record }) => record.remark)?.record.remark || '';
  const logs: PurchaseOrder['logs'] = [];
  if (voided) {
    logs.push({
      id: `order-po-log-${poNo}-void`,
      time: createdAt,
      action: '作废采购单',
      content: voidRecord?.record.remark || '采购单已作废',
    });
  } else if (archived) {
    logs.push({
      id: `order-po-log-${poNo}-archived`,
      time: createdAt,
      action: '归档采购单',
      content: '手工采购单已归档',
    });
  }
  logs.push({
    id: `order-po-log-${poNo}-created`,
    time: createdAt,
    action: '创建采购单',
    content: `${methodLabel}，计划采购 ${totalPlanQty} 件${supplierName ? `，供应商 ${supplierName}` : ''}`,
  });
  return {
    id,
    no: poNo,
    method,
    creator: '订单采购',
    createdAt,
    remark,
    supplierName: method === 'manual' ? supplierName : undefined,
    source: 'order',
    voided,
    voidReason: voided ? voidRecord?.record.remark || '采购单已作废' : undefined,
    archived,
    archivedAt: archived ? createdAt : undefined,
    lines,
    executions,
    logs,
  };
}

export interface ProductSource {
  platform: string;
  url: string;
}

export interface Product {
  id: string;
  itemName: string;
  img: string;
  sources: ProductSource[];
  purchases?: PurchaseRecord[];
  attrs: ProductAttr[];
  price: number;
  quantity: number;
  stock: number;
  skuCode: string;
  itemCode: string;
  localPair: string;
  remarkBuyer: string;
  remarkSeller: string;
  pickingRemark: string;
}

export interface DeclareRow {
  id: string;
  imgUrl: string;
  englishName: string;
  chineseName: string;
  quantity: string;
  unitValue: string;
  unitWeight: string;
  nsPid: string;
  sPid: string;
  mPid: string;
  length: string;
  width: string;
  height: string;
  customCode: string;
  meterial: string;
  use: string;
  feature: string[];
}

export interface OtherCostItem {
  name: string;
  mode: 'add' | 'minus';
  value: number;
}

export interface OrderCosts {
  shipping: number;
  packaging: number;
}

export interface OrderDelivery {
  packageNo?: string;
  deliveryNo?: string;
  shippingChannel?: string;
  estimateWeight?: string;
  logisticWeight?: string;
  sellerWeight?: string;
  length?: string;
  width?: string;
  height?: string;
}

export interface Buyer {
  name: string;
  contactName: string;
  countryName: string;
  countryCode: string;
  countryKey: string;
  state: string;
  city: string;
  zip: string;
  postalcode: string;
  street: string;
  houseNumber: string;
  addressLine1: string;
  addressLine2: string;
  shortAddress: string;
  mobile: string;
  telephone: string;
  email?: string;
  vatNumber?: string;
}

export interface OrderTimes {
  create: string;
  pay: string;
  audit: string;
  purchase: string;
  tracking: string;
  ship: string;
  outbound: string;
  online: string;
  deadline: string;
}

export interface OrderWarnings {
  purchase: string;
  ship: string;
  onlineStatus: string;
  trackUpdate: string;
}

export interface Logistics {
  provider: string;
  deliveryNos: string[];
  trackSubmitted?: boolean;
}

export interface Order {
  id: number;
  platOrderNo: string;
  tags: string[];
  statusKey: Exclude<TabKey, 'all'>;
  storeId: number;
  storeName: string;
  products: Product[];
  buyer: Buyer;
  times: OrderTimes;
  warnings: OrderWarnings;
  logistics: Logistics;
  salesUsd: number;
  incomeUsd: number;
  packageNo?: string;
  mergeStatus?: number;
  orderStatus?: string;
  splitParentId?: number;
  childOrders?: Order[];
  declares?: DeclareRow[];
  costs?: OrderCosts;
  otherCosts?: OtherCostItem[];
  delivery?: OrderDelivery;
  orderRemark?: string;
  pickingRemark?: string;
  buyerRemark?: string;
  applyRequested?: boolean;
  logisticsStage?: LogisticsStage;
  paymentStage?: PaymentStage;
  disputeRefund?: DisputeRefund;
}

export interface DisputeRefund {
  mode: 'full' | 'partial';
  amountUsd: number;
}

export type RowKind = 'normal' | 'split-original' | 'split-child';

export interface OrderRowRef {
  key: string;
  order: Order;
  kind: RowKind;
  groupMainId?: number;
  parentOrder?: Order;
}

export interface OrderBlock {
  id: number;
  type: 'normal' | 'merged' | 'split' | 'split-child';
  main: Order;
  rows: OrderRowRef[];
}

export const DEFAULT_PROVIDER = 'Seller-Defined STD Logitstics';

export function cny(usd: number): number {
  return Math.round(usd * USD_CNY_RATE * 100) / 100;
}

export function money(n: number): string {
  return n.toFixed(2);
}

export function sumSales(products: Product[]): number {
  return Math.round(products.reduce((sum, p) => sum + p.price * p.quantity, 0) * 100) / 100;
}

export function sumQty(products: Product[]): number {
  return products.reduce((sum, p) => sum + p.quantity, 0);
}

function times(partial: Partial<OrderTimes>): OrderTimes {
  return {
    create: '-',
    pay: '-',
    audit: '-',
    purchase: '-',
    tracking: '-',
    ship: '-',
    outbound: '-',
    online: '-',
    deadline: '-',
    ...partial,
  };
}

function buyer(partial: Buyer): Buyer {
  return partial;
}

const ALEX: Buyer = buyer({
  name: 'Alex M.',
  contactName: 'Alex M.',
  countryName: '美国',
  countryCode: 'US',
  countryKey: 'US',
  state: 'New York',
  city: 'New York',
  zip: '10940',
  postalcode: '10940',
  street: 'Main Street',
  houseNumber: '12',
  addressLine1: '12 Main Street',
  addressLine2: '',
  shortAddress: '',
  mobile: '+1 555-0101',
  telephone: '+1 555-0101',
});

const LENA: Buyer = buyer({
  name: 'Lena K.',
  contactName: 'Lena K.',
  countryName: '德国',
  countryCode: 'DE',
  countryKey: 'DE',
  state: 'Berlin',
  city: 'Berlin',
  zip: '10115',
  postalcode: '10115',
  street: 'Chausseestrasse',
  houseNumber: '8',
  addressLine1: 'Chausseestrasse 8',
  addressLine2: '',
  shortAddress: '',
  mobile: '+49 30 5550102',
  telephone: '+49 30 5550102',
});

const EMMA: Buyer = buyer({
  name: 'Emma W.',
  contactName: 'Emma W.',
  countryName: '英国',
  countryCode: 'UK',
  countryKey: 'GB',
  state: 'England',
  city: 'London',
  zip: 'E14 0DJ',
  postalcode: 'E14 0DJ',
  street: 'East India Dock Road',
  houseNumber: '21',
  addressLine1: '21 East India Dock Road',
  addressLine2: '',
  shortAddress: '',
  mobile: '+44 20 5550103',
  telephone: '+44 20 5550103',
});

const CAMILLE: Buyer = buyer({
  name: 'Camille D.',
  contactName: 'Camille D.',
  countryName: '法国',
  countryCode: 'FR',
  countryKey: 'FR',
  state: 'Paris',
  city: 'Paris',
  zip: '75011',
  postalcode: '75011',
  street: 'Rue de la Roquette',
  houseNumber: '35',
  addressLine1: '35 Rue de la Roquette',
  addressLine2: '',
  shortAddress: '',
  mobile: '+33 1 5550104',
  telephone: '+33 1 5550104',
});

const SOPHIE: Buyer = buyer({
  name: 'Sophie L.',
  contactName: 'Sophie L.',
  countryName: '法国',
  countryCode: 'FR',
  countryKey: 'FR',
  state: 'Auvergne-Rhone-Alpes',
  city: 'Lyon',
  zip: '69001',
  postalcode: '69001',
  street: 'Rue de la Republique',
  houseNumber: '18',
  addressLine1: '18 Rue de la Republique',
  addressLine2: '',
  shortAddress: '',
  mobile: '+33 4 5550105',
  telephone: '+33 4 5550105',
});

export function pBrush(qty = 1, purchases?: PurchaseRecord[]): Product {
  return {
    id: 'p-brush',
    itemName: "Men's White Graphic Print Crew Neck T-Shirt with Short Sleeves",
    img: brushImg,
    sources: [
      { platform: '1688', url: 'https://detail.1688.com/offer/838582300239.html' },
      { platform: '1688', url: 'https://detail.1688.com/offer/839104512766.html' },
    ],
    purchases,
    attrs: [
      { label: '颜色', value: '白色' },
      { label: '尺码', value: 'M' },
    ],
    price: 54.62,
    quantity: qty,
    stock: 6,
    skuCode: '667cf71',
    itemCode: '1116615775',
    localPair: `1116615775 · 667cf71 × ${qty}`,
    remarkBuyer: '-',
    remarkSeller: '-',
    pickingRemark: '-',
  };
}

export function pTote(qty = 1, purchases?: PurchaseRecord[]): Product {
  return {
    id: 'p-tote',
    itemName: "Women's Black Large-Capacity Tote Bag with Long Shoulder Strap",
    img: toteImg,
    sources: [{ platform: '1688', url: 'https://detail.1688.com/offer/789012345678.html' }],
    purchases,
    attrs: [
      { label: '颜色', value: '黑色' },
      { label: 'Options', value: '大号' },
    ],
    price: 32.0,
    quantity: qty,
    stock: 4,
    skuCode: 'h649nbkwe8',
    itemCode: '1116615823',
    localPair: `1116615823 · h649nbkwe8 × ${qty}`,
    remarkBuyer: '-',
    remarkSeller: '-',
    pickingRemark: '-',
  };
}

export function pChain(qty = 1, purchases?: PurchaseRecord[]): Product {
  return {
    id: 'p-chain',
    itemName: 'Ivory Soft Leather Underarm Bag with Circular Clasp',
    img: chainImg,
    sources: [
      { platform: '1688', url: 'https://detail.1688.com/offer/679012345678.html' },
      { platform: '其他平台', url: 'https://item.taobao.com/item.htm?id=684120579321' },
    ],
    purchases,
    attrs: [
      { label: '颜色', value: '象牙白' },
      { label: 'Options', value: '小号' },
    ],
    price: 24.0,
    quantity: qty,
    stock: 3,
    skuCode: 'ivc24sbg',
    itemCode: '1116615824',
    localPair: `1116615824 · ivc24sbg × ${qty}`,
    remarkBuyer: '-',
    remarkSeller: '-',
    pickingRemark: '-',
  };
}

export function pClogs(qty = 1, purchases?: PurchaseRecord[]): Product {
  return {
    id: 'p-clogs',
    itemName: 'Khaki Closed-Toe Clogs with Buckle Strap and Non-Slip Sole',
    img: clogsImg,
    sources: [{ platform: '1688', url: 'https://detail.1688.com/offer/821556703341.html' }],
    purchases,
    attrs: [
      { label: '颜色', value: '卡其' },
      { label: '尺码', value: 'EU 41' },
    ],
    price: 17.1,
    quantity: qty,
    stock: 8,
    skuCode: '669b6f137',
    itemCode: '1116615847',
    localPair: `1116615847 · 669b6f137 × ${qty}`,
    remarkBuyer: '-',
    remarkSeller: '-',
    pickingRemark: '-',
  };
}

export function pBurgundy(qty = 1, purchases?: PurchaseRecord[]): Product {
  return {
    id: 'p-burgundy',
    itemName: "Women's Grey Two-Piece Set with Zip Front Top and Wide-Leg Pants",
    img: burgundyImg,
    sources: [
      { platform: '1688', url: 'https://detail.1688.com/offer/831204567890.html' },
      { platform: '其他平台', url: 'https://item.taobao.com/item.htm?id=691205478866' },
    ],
    purchases,
    attrs: [
      { label: '颜色', value: '灰色' },
      { label: '尺码', value: 'M' },
    ],
    price: 26.12,
    quantity: qty,
    stock: 5,
    skuCode: '4895ipu53b',
    itemCode: '1116615799',
    localPair: `1116615799 · 4895ipu53b × ${qty}`,
    remarkBuyer: '-',
    remarkSeller: '-',
    pickingRemark: '-',
  };
}

function cloneProduct(p: Product, qty?: number, overrides?: Partial<Product>): Product {
  const nextQty = qty ?? p.quantity;
  return {
    ...p,
    attrs: p.attrs.map((a) => ({ ...a })),
    sources: p.sources.map((s) => ({ ...s })),
    quantity: nextQty,
    localPair: p.localPair.replace(/×\s*\d+$/, `× ${nextQty}`),
    ...overrides,
  };
}

export function createInitialOrders(): Order[] {
  const splitOrigin: Order = {
    id: 80099,
    platOrderNo: '323800620960',
    tags: ['部分发货'],
    statusKey: 'shipping',
    storeId: 2,
    storeName: '日常精选',
    products: [pTote(1, [purchase('PO20261214000002', '线下采购', '测试供应商', 1, '已出库', '2026-12-14 10:25:35', 68)]), cloneProduct(pClogs(1), 1, { itemCode: '1116615943', localPair: '1116615943 · 669b6f137 × 1' })],
    buyer: LENA,
    times: times({
      create: '2026-11-15 10:35:00',
      pay: '2026-11-15 10:38:00',
      ship: '2026-11-15 12:42:00',
      deadline: '2026-11-29 10:38:00',
    }),
    warnings: { purchase: '-', ship: '-', onlineStatus: '已上网', trackUpdate: '-' },
    logistics: { provider: DEFAULT_PROVIDER, deliveryNos: [] },
    salesUsd: 49.1,
    incomeUsd: 40.26,
    childOrders: [
      {
        id: 80251,
        platOrderNo: '323800620960',
        tags: ['已发货'],
        statusKey: 'shipping',
        storeId: 2,
        storeName: '日常精选',
        products: [cloneProduct(pTote(1), 1, { itemCode: '1116615919', localPair: '1116615919 · h649nbkwe8 × 1', purchases: [purchase('PO20261221000001', '线下采购', '测试供应商', 1, '运输中', '2026-12-21 14:32:13', 68)] })],
        buyer: LENA,
        times: times({
          create: '2026-11-15 10:35:00',
          pay: '2026-11-15 10:38:00',
          ship: '2026-11-15 12:42:00',
          deadline: '2026-11-29 10:38:00',
        }),
        warnings: { purchase: '超7小时未下单', ship: '发货剩余2天6时', onlineStatus: '已上网', trackUpdate: '-' },
        logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834275CN'] },
        salesUsd: 32.0,
        incomeUsd: 0,
        packageNo: '80251',
        splitParentId: 80099,
        logisticsStage: '运输中',
      },
      {
        id: 80252,
        platOrderNo: '323800620960',
        tags: ['等待发货'],
        statusKey: 'shipping',
        storeId: 2,
        storeName: '日常精选',
        products: [cloneProduct(pClogs(1), 1, { itemCode: '1116615943', localPair: '1116615943 · 669b6f137 × 1' })],
        buyer: LENA,
        times: times({
          create: '2026-11-15 10:35:00',
          pay: '2026-11-15 10:38:00',
          ship: '2026-11-15 12:42:00',
          deadline: '2026-11-29 10:38:00',
        }),
        warnings: { purchase: '超7小时未下单', ship: '发货剩余2天6时', onlineStatus: '-', trackUpdate: '-' },
        logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834276CN'] },
        salesUsd: 17.1,
        incomeUsd: 0,
        packageNo: '80252',
        splitParentId: 80099,
        logisticsStage: '未查询到物流信息',
      },
    ],
  };

  const mergedMain: Order = {
    id: 80102,
    platOrderNo: '323800620274',
    tags: ['已退款', '已发货'],
    statusKey: 'shipping',
    storeId: 2,
    storeName: '日常精选',
    products: [pTote(1, [purchase('PO20261212000001', '线下采购', '测试供应商', 1, '已入库', '2026-12-12 17:10:54', 68), purchase('PO20261215000001', '1688', '义乌市服饰供应商', 1, '已入库', '2026-12-15 09:30:12', 32)]), pChain(1, [purchase('PO20261208000001', '线下采购', '测试供应商', 1, '已出库', '2026-12-08 14:10:31', 45)])],
    buyer: LENA,
    times: times({
      create: '2026-11-15 10:35:00',
      pay: '2026-11-15 10:38:00',
      ship: '2026-11-18 16:02:00',
      deadline: '2026-11-29 10:38:00',
    }),
    warnings: { purchase: '-', ship: '-', onlineStatus: '已上网', trackUpdate: '-' },
    logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['261119M73NMH'] },
    salesUsd: 56.0,
    incomeUsd: 45.92,
    packageNo: '261119M73NMH',
    mergeStatus: 2,
    logisticsStage: '到达待取',
  };

  const mergedMember: Order = {
    id: 80103,
    platOrderNo: '323800620411',
    tags: ['已支付', '已发货'],
    statusKey: 'shipping',
    storeId: 2,
    storeName: '日常精选',
    products: [pClogs(1, [purchase('PO20261212000001', '线下采购', '测试供应商', 1, '已入库', '2026-12-12 17:10:54', 68)])],
    buyer: LENA,
    times: times({
      create: '2026-11-16 00:10:00',
      pay: '2026-11-16 00:13:00',
      purchase: '2026-11-16 01:06:00',
      ship: '2026-11-18 16:02:00',
      deadline: '2026-11-20 10:13:00',
    }),
    warnings: { purchase: '-', ship: '-', onlineStatus: '-', trackUpdate: '-' },
    logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['261119M73NMH'] },
    salesUsd: 17.1,
    incomeUsd: 14.02,
    packageNo: '261119M73NMH',
    mergeStatus: 2,
  };

  const mergedPickingA: Order = {
    id: 80114,
    platOrderNo: '323800623016',
    tags: ['已支付', '等待发货'],
    statusKey: 'picking',
    storeId: 2,
    storeName: '日常精选',
    products: [pTote(1)],
    buyer: LENA,
    times: times({
      create: '2026-12-23 09:20:00',
      pay: '2026-12-23 09:23:00',
      audit: '2026-12-23 10:05:00',
      purchase: '2026-12-23 11:40:00',
      deadline: '2027-01-06 09:23:00',
    }),
    warnings: { purchase: '-', ship: '发货剩余12天', onlineStatus: '-', trackUpdate: '-' },
    logistics: { provider: DEFAULT_PROVIDER, deliveryNos: [] },
    salesUsd: 26.12,
    incomeUsd: 21.42,
    packageNo: '261219K7M3Q',
    mergeStatus: 2,
  };

  const mergedPickingB: Order = {
    id: 80115,
    platOrderNo: '323800623102',
    tags: ['已支付', '等待发货'],
    statusKey: 'picking',
    storeId: 2,
    storeName: '日常精选',
    products: [pChain(1)],
    buyer: LENA,
    times: times({
      create: '2026-12-23 18:02:00',
      pay: '2026-12-23 18:04:00',
      audit: '2026-12-23 18:30:00',
      deadline: '2027-01-06 18:04:00',
    }),
    warnings: { purchase: '未采购', ship: '发货剩余12天', onlineStatus: '-', trackUpdate: '-' },
    logistics: { provider: DEFAULT_PROVIDER, deliveryNos: [] },
    salesUsd: 22.9,
    incomeUsd: 18.78,
    packageNo: '261219K7M3Q',
    mergeStatus: 2,
  };

  const mergedNewA: Order = {
    id: 80116,
    platOrderNo: '323800623301',
    tags: ['已支付', '等待发货'],
    statusKey: 'new',
    storeId: 2,
    storeName: '日常精选',
    products: [pTote(1)],
    buyer: LENA,
    times: times({
      create: '2026-12-25 09:10:00',
      pay: '2026-12-25 09:12:00',
      deadline: '2026-12-31 09:12:00',
    }),
    warnings: { purchase: '-', ship: '发货剩余5天22时', onlineStatus: '-', trackUpdate: '-' },
    logistics: { provider: DEFAULT_PROVIDER, deliveryNos: [] },
    salesUsd: 32.0,
    incomeUsd: 26.24,
    packageNo: '261225H8K2P',
    mergeStatus: 2,
  };

  const mergedNewB: Order = {
    id: 80117,
    platOrderNo: '323800623305',
    tags: ['已支付', '等待发货'],
    statusKey: 'new',
    storeId: 2,
    storeName: '日常精选',
    products: [pChain(1)],
    buyer: LENA,
    times: times({
      create: '2026-12-25 09:20:00',
      pay: '2026-12-25 09:22:00',
      deadline: '2026-12-31 09:22:00',
    }),
    warnings: { purchase: '-', ship: '发货剩余5天22时', onlineStatus: '-', trackUpdate: '-' },
    logistics: { provider: DEFAULT_PROVIDER, deliveryNos: [] },
    salesUsd: 24.0,
    incomeUsd: 19.62,
    packageNo: '261225H8K2P',
    mergeStatus: 2,
  };

  const mergedSubmittedA: Order = {
    id: 80119,
    platOrderNo: '323800624001',
    tags: ['已支付', '等待发货'],
    statusKey: 'warehouse',
    storeId: 2,
    storeName: '日常精选',
    products: [pTote(1)],
    buyer: LENA,
    times: times({
      create: '2026-12-24 09:10:00',
      pay: '2026-12-24 09:12:00',
      audit: '2026-12-24 10:05:00',
      purchase: '2026-12-24 11:40:00',
      tracking: '2026-12-24 15:20:00',
      deadline: '2027-01-07 09:12:00',
    }),
    warnings: { purchase: '-', ship: '发货剩余12天', onlineStatus: '-', trackUpdate: '-' },
    logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834399CN'], trackSubmitted: true },
    salesUsd: 32.0,
    incomeUsd: 26.24,
    packageNo: '261224P8T5K',
    mergeStatus: 2,
  };

  const mergedSubmittedB: Order = {
    id: 80120,
    platOrderNo: '323800624002',
    tags: ['已支付', '等待发货'],
    statusKey: 'warehouse',
    storeId: 2,
    storeName: '日常精选',
    products: [pChain(1)],
    buyer: LENA,
    times: times({
      create: '2026-12-24 09:20:00',
      pay: '2026-12-24 09:22:00',
      audit: '2026-12-24 10:08:00',
      purchase: '2026-12-24 11:42:00',
      tracking: '2026-12-24 15:20:00',
      deadline: '2027-01-07 09:22:00',
    }),
    warnings: { purchase: '-', ship: '发货剩余12天', onlineStatus: '-', trackUpdate: '-' },
    logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834399CN'], trackSubmitted: true },
    salesUsd: 24.0,
    incomeUsd: 19.62,
    packageNo: '261224P8T5K',
    mergeStatus: 2,
  };

  return [
    {
      id: 80111,
      platOrderNo: '323800622108',
      tags: ['已支付', '等待发货'],
      statusKey: 'new',
      storeId: 1,
      storeName: 'sneakerhub8',
      products: [
        pBrush(2, [
          purchase('PO20261221000008', '线下采购', '测试供应商', 1, '已签收待入库', '2026-12-21 18:50:00', 42.5),
          purchase('PO20261221000006', '线下采购', '李灿荣供应商', 2, '已拒绝', '2026-12-21 18:12:40', 85),
          purchase('PO20261217000001', '线下采购', '测试供应商', 2, '已作废', '2026-12-17 16:46:19', 85),
        ]),
        pClogs(1),
      ],
      buyer: ALEX,
      times: times({
        create: '2026-11-19 09:10:00',
        pay: '2026-11-19 09:13:00',
        purchase: '2026-11-19 10:02:00',
        deadline: '2026-12-03 09:13:00',
      }),
      warnings: { purchase: '-', ship: '发货剩余4天22时', onlineStatus: '-', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834280CN'] },
      salesUsd: 126.34,
      incomeUsd: 103.6,
    },
    mergedNewA,
    mergedNewB,
    mergedSubmittedA,
    mergedSubmittedB,
    {
      id: 80112,
      platOrderNo: '323800622135',
      tags: ['已支付', '已退款', '已签收'],
      statusKey: 'completed',
      storeId: 2,
      storeName: '日常精选',
      products: [
        cloneProduct(pTote(1, [purchase('PO20261208000002', '线下采购', '测试供应商', 1, '已出库', '2026-12-08 15:20:18', 68)]), 1, {
          sources: [],
        }),
      ],
      buyer: LENA,
      times: times({
        create: '2026-11-14 11:20:00',
        pay: '2026-11-14 11:23:00',
        purchase: '2026-11-14 12:05:00',
        ship: '2026-11-15 09:30:00',
        deadline: '2026-11-26 11:23:00',
      }),
      warnings: { purchase: '-', ship: '-', onlineStatus: '已上网', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834266CN'] },
      salesUsd: 32.0,
      incomeUsd: 20.0,
      disputeRefund: { mode: 'partial', amountUsd: 12.0 },
    },
    {
      id: 80113,
      platOrderNo: '323800622300',
      tags: ['已支付', '已退款', '已签收'],
      statusKey: 'completed',
      storeId: 2,
      storeName: '日常精选',
      products: [pTote(1, [purchase('PO20261209000003', '线下采购', '测试供应商', 1, '已出库', '2026-12-09 10:08:42', 68)])],
      buyer: LENA,
      times: times({
        create: '2026-11-15 08:40:00',
        pay: '2026-11-15 08:43:00',
        purchase: '2026-11-15 09:20:00',
        ship: '2026-11-16 10:15:00',
        deadline: '2026-11-27 08:43:00',
      }),
      warnings: { purchase: '-', ship: '-', onlineStatus: '已上网', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834318CN'] },
      salesUsd: 32.0,
      incomeUsd: 0,
      disputeRefund: { mode: 'full', amountUsd: 32.0 },
    },
    {
      id: 80100,
      platOrderNo: '323800620000',
      tags: ['已支付', '已签收'],
      statusKey: 'completed',
      storeId: 1,
      storeName: 'sneakerhub8',
      products: [pBrush(1, [purchase('PO20261212000001', '线下采购', '测试供应商', 1, '已入库', '2026-12-12 17:10:54', 68)])],
      buyer: ALEX,
      times: times({
        create: '2026-11-15 10:35:00',
        ship: '2026-11-15 12:42:00',
        deadline: '2026-11-29 10:38:00',
      }),
      warnings: { purchase: '-', ship: '-', onlineStatus: '已上网', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834222CN'] },
      salesUsd: 54.62,
      incomeUsd: 44.79,
    },
    mergedMain,
    mergedMember,
    mergedPickingA,
    mergedPickingB,
    splitOrigin,
    {
      id: 80101,
      platOrderNo: '323800620137',
      tags: ['已支付', '已发货'],
      statusKey: 'shipping',
      storeId: 3,
      storeName: 'clothes',
      products: [pBurgundy(1, [purchase('PO20261208000001', '线下采购', '测试供应商', 1, '已出库', '2026-12-08 14:10:31', 45)])],
      buyer: EMMA,
      times: times({
        create: '2026-11-17 09:10:00',
        pay: '2026-11-17 09:13:00',
        ship: '2026-11-17 11:17:00',
        deadline: '2026-11-27 05:13:00',
      }),
      warnings: { purchase: '-', ship: '-', onlineStatus: '已上网', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834239CN'] },
      salesUsd: 26.12,
      incomeUsd: 21.42,
      logisticsStage: '物流商已收货',
    },
    {
      id: 80104,
      platOrderNo: '323800621501',
      tags: ['已支付', '等待发货'],
      statusKey: 'new',
      storeId: 2,
      storeName: '日常精选',
      products: [pTote(1)],
      buyer: CAMILLE,
      times: times({
        create: '2026-11-16 00:10:00',
        pay: '2026-11-16 00:13:00',
        purchase: '2026-11-16 01:06:00',
        deadline: '2026-11-20 10:13:00',
      }),
      warnings: { purchase: '-', ship: '发货剩余2天6时', onlineStatus: '-', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: [] },
      salesUsd: 32.0,
      incomeUsd: 26.24,
    },
    {
      id: 80105,
      platOrderNo: '323800621502',
      tags: ['已支付', '等待发货'],
      statusKey: 'new',
      storeId: 2,
      storeName: '日常精选',
      products: [pChain(1, [purchase('PO20261221000004', '线下采购', '李灿荣供应商', 1, '待发货', '2026-12-21 17:18:46', 45)])],
      buyer: CAMILLE,
      times: times({
        create: '2026-11-16 00:10:00',
        pay: '2026-11-16 00:13:00',
        purchase: '2026-11-16 01:06:00',
        deadline: '2026-11-20 10:13:00',
      }),
      warnings: { purchase: '-', ship: '发货剩余2天6时', onlineStatus: '-', trackUpdate: '-' },
      logistics: { provider: 'DHL eCommerce Packet Plus', deliveryNos: [] },
      salesUsd: 24.0,
      incomeUsd: 19.62,
    },
    {
      id: 80118,
      platOrderNo: '323800621503',
      tags: ['已支付', '等待发货'],
      statusKey: 'new',
      storeId: 2,
      storeName: '日常精选',
      products: [pTote(1)],
      buyer: CAMILLE,
      times: times({
        create: '2026-11-16 00:12:00',
        pay: '2026-11-16 00:15:00',
        deadline: '2026-11-20 10:15:00',
      }),
      warnings: { purchase: '-', ship: '发货剩余2天6时', onlineStatus: '-', trackUpdate: '-' },
      logistics: { provider: '', deliveryNos: [] },
      salesUsd: 32.0,
      incomeUsd: 26.24,
    },
    {
      id: 80106,
      platOrderNo: '323800621601',
      tags: ['已支付', '已发货'],
      statusKey: 'shipping',
      storeId: 1,
      storeName: 'sneakerhub8',
      products: [pBrush(1, [purchase('PO20261214000002', '线下采购', '测试供应商', 1, '已出库', '2026-12-14 10:25:35', 68)])],
      buyer: ALEX,
      times: times({
        create: '2026-11-16 09:00:00',
        pay: '2026-11-16 09:02:00',
        ship: '2026-11-16 15:20:00',
        deadline: '2026-11-28 09:02:00',
      }),
      warnings: { purchase: '-', ship: '-', onlineStatus: '已上网', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834301CN'] },
      salesUsd: 54.62,
      incomeUsd: 44.79,
      logisticsStage: '运输过久',
    },
    {
      id: 80107,
      platOrderNo: '323800621602',
      tags: ['已支付', '已发货'],
      statusKey: 'shipping',
      storeId: 1,
      storeName: 'sneakerhub8',
      products: [pTote(1, [purchase('PO20261217000002', '线下采购', '测试供应商', 1, '运输中', '2026-12-17 16:46:19', 68)])],
      buyer: ALEX,
      times: times({
        create: '2026-11-16 09:10:00',
        pay: '2026-11-16 09:12:00',
        ship: '2026-11-16 16:05:00',
        deadline: '2026-11-28 09:12:00',
      }),
      warnings: { purchase: '-', ship: '-', onlineStatus: '已上网', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834302CN'] },
      salesUsd: 32.0,
      incomeUsd: 26.24,
      logisticsStage: '投递失败',
    },
    {
      id: 80108,
      platOrderNo: '323800621801',
      tags: ['已支付', '等待发货'],
      statusKey: 'new',
      storeId: 4,
      storeName: '包包',
      products: [
        pTote(2, [purchase('PO20261219000003', '线下采购', '测试供应商', 1, '运输中', '2026-12-19 16:55:16', 68)]),
        pChain(1),
      ],
      buyer: SOPHIE,
      times: times({
        create: '2026-11-18 09:20:00',
        pay: '2026-11-18 09:22:00',
        deadline: '2026-11-30 09:22:00',
      }),
      warnings: { purchase: '-', ship: '发货剩余2天6时', onlineStatus: '-', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: [] },
      salesUsd: 88.0,
      incomeUsd: 72.1,
    },
    {
      id: 80109,
      platOrderNo: '323800621902',
      tags: ['等待买家付款'],
      statusKey: 'new',
      storeId: 1,
      storeName: 'sneakerhub8',
      products: [pBrush(1)],
      buyer: ALEX,
      times: times({ create: '2026-11-15 10:35:00' }),
      warnings: { purchase: '-', ship: '-', onlineStatus: '-', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: [] },
      salesUsd: 54.62,
      incomeUsd: 44.79,
    },
    {
      id: 80110,
      platOrderNo: '323800622010',
      tags: ['已支付', '已签收'],
      statusKey: 'completed',
      storeId: 3,
      storeName: 'clothes',
      products: [pTote(1, [purchase('PO20261208000001', '线下采购', '测试供应商', 1, '已出库', '2026-12-08 14:10:31', 45)])],
      buyer: LENA,
      times: times({
        create: '2026-11-12 14:20:00',
        pay: '2026-11-12 14:23:00',
        ship: '2026-11-13 10:05:00',
        deadline: '2026-11-25 14:23:00',
      }),
      warnings: { purchase: '-', ship: '-', onlineStatus: '已上网', trackUpdate: '-' },
      logistics: { provider: DEFAULT_PROVIDER, deliveryNos: ['LP425834288CN'] },
      salesUsd: 32.0,
      incomeUsd: 26.24,
      paymentStage: '请款失败',
    },
  ];
}

export function buildBlocks(orders: Order[]): OrderBlock[] {
  return orders.flatMap<OrderBlock>((order) => {
    if (order.childOrders && order.childOrders.length > 0) {
      return order.childOrders.map<OrderBlock>((child) => ({
        id: child.id,
        type: 'split-child',
        main: child,
        rows: [
          {
            key: `order-${child.id}`,
            order: child,
            kind: 'split-child',
            groupMainId: order.id,
            parentOrder: order,
          },
        ],
      }));
    }
    return [
      {
        id: order.id,
        type: isMergedOrder(order) ? 'merged' : 'normal',
        main: order,
        rows: [{ key: `order-${order.id}`, order, kind: 'normal' }],
      },
    ];
  });
}

export function isHighRiskOrder(order: Order): boolean {
  const w = order.warnings;
  const alerts = [w.purchase, w.ship, w.trackUpdate].filter(Boolean);
  return order.tags.includes('高风险') || alerts.some((text) => text.includes('超'));
}

export function orderLogisticsStage(order: Order): LogisticsStage {
  if (order.logisticsStage) return order.logisticsStage;
  const hasNo = (order.logistics.deliveryNos || []).some(Boolean);
  if (!hasNo || order.warnings.onlineStatus === '-') return '未查询到物流信息';
  if (order.tags.includes('已签收')) return '到达待取';
  return '运输中';
}

export function orderSubmittedToPlatform(order: Order): boolean {
  return order.times.tracking !== '-' || Boolean(order.logistics.trackSubmitted);
}

export function orderPaymentStage(order: Order): PaymentStage {
  if (order.paymentStage) return order.paymentStage;
  return order.applyRequested ? '请款成功' : '待请款';
}

export function isMergedOrder(order: Order): boolean {
  return Number(order.mergeStatus) === 2 && Boolean(order.packageNo);
}

export function getPackageMembers(orders: Order[], packageNo: string): Order[] {
  return orders.filter((o) => isMergedOrder(o) && o.packageNo === packageNo);
}

export function isOrderMergedRow(row: OrderRowRef): boolean {
  return isMergedOrder(row.order);
}

export function addressKey(b: Buyer): string {
  return [b.countryKey, b.state, b.city, b.postalcode, b.street, b.houseNumber, b.addressLine1, b.addressLine2, b.shortAddress]
    .map((s) => (s || '').trim().toLowerCase())
    .join('|');
}

export function contactKey(b: Buyer): string {
  return [b.contactName, b.mobile, b.telephone].map((s) => (s || '').trim().toLowerCase()).join('|');
}

export function validateMergePackageRows(rows: OrderRowRef[]): string | null {
  if (rows.length < 2) return '请至少选择 2 个订单进行合包';
  if (rows.some((r) => r.kind === 'split-child')) return '拆包子单不能参与合包';
  if (rows.some((r) => r.kind === 'split-original' || (r.order.childOrders && r.order.childOrders.length > 0))) {
    return '已拆包订单不能参与合包，请先取消拆包';
  }
  if (rows.some((r) => isOrderMergedRow(r))) return '所选订单中存在已合包订单，请先解除合包';
  const first = rows[0].order;
  if (rows.some((r) => addressKey(r.order.buyer) !== addressKey(first.buyer))) {
    return '所选订单收货地址不一致，无法合包';
  }
  if (rows.some((r) => contactKey(r.order.buyer) !== contactKey(first.buyer))) {
    return '所选订单收件人/联系方式不一致，无法合包';
  }
  if (rows.some((r) => r.order.storeId !== first.storeId)) {
    return '所选订单不属于同一店铺，无法合包';
  }
  if (rows.some((r) => r.order.logistics.trackSubmitted)) {
    return '所选订单中存在已提交到平台的运单号，无法合包';
  }
  return null;
}

let packageSeq = 100;

export function genMergePackageNo(): string {
  packageSeq += 1;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tail = '';
  for (let i = 0; i < 5; i += 1) {
    tail += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `261219${tail}${packageSeq % 10}`;
}

let packageIdSeq = 80252;
let syntheticIdSeq = 81000;

export function genSplitPackageId(): string {
  packageIdSeq += 1;
  return String(packageIdSeq);
}

export function genSyntheticOrderId(): number {
  syntheticIdSeq += 1;
  return syntheticIdSeq;
}

export function cloneBuyer(b: Buyer): Buyer {
  return { ...b };
}

export function cloneOrderShallow(o: Order): Order {
  return {
    ...o,
    tags: [...o.tags],
    products: o.products.map((p) => cloneProduct(p)),
    buyer: cloneBuyer(o.buyer),
    times: { ...o.times },
    warnings: { ...o.warnings },
    logistics: { ...o.logistics, deliveryNos: [...o.logistics.deliveryNos] },
  };
}

export function cloneProductWithQty(p: Product, qty: number): Product {
  return cloneProduct(p, qty);
}

export function orderDisplayTotalRows(orders: Order[]): number {
  return orders.length;
}
