export type PurchaseMethod = 'online' | 'invite' | 'manual';

export type PoStatus = 'pending' | 'purchasing' | 'completed' | 'archived' | 'void';

export type ExecutionStatus =
  | 'pending_order'
  | 'pending_payment'
  | 'pending_ship'
  | 'pending_confirm'
  | 'pending_backfill'
  | 'in_transit'
  | 'pending_inbound'
  | 'inbound'
  | 'abnormal'
  | 'void';

export type ExecutionType = 'online' | 'invite' | 'manual' | 'manual_external';

export type PayStatus = 'paid' | 'unpaid' | 'na';

export interface ExecutionLine {
  id: string;
  detailLineId: string;
  qty: number;
  unitPrice: number;
  voided?: boolean;
  voidReason?: string;
}

export interface AmountAdjustment {
  name: string;
  mode: 'add' | 'minus';
  value: number;
}

export function computeAdjustmentNet(adjustments?: AmountAdjustment[]): number {
  if (!Array.isArray(adjustments)) return 0;
  return round2(
    adjustments.reduce((sum, item) => {
      const value = Number(item?.value) || 0;
      return sum + (item?.mode === 'minus' ? -value : value);
    }, 0),
  );
}

export interface PurchaseExecution {
  id: string;
  type: ExecutionType;
  channel: string;
  platform?: string;
  supplier?: string;
  account?: string;
  channelOrderNo: string;
  payStatus: PayStatus;
  status: ExecutionStatus;
  shipMethod?: string;
  carrier?: string;
  trackingNo?: string;
  plateNo?: string;
  contactName?: string;
  contactPhone?: string;
  shippingFee: number;
  refundAmount?: number;
  shippingRefund?: number;
  adjustments?: AmountAdjustment[];
  remark?: string;
  createdAt: string;
  exportedAt?: string;
  syncedAt?: string;
  abnormalReason?: string;
  voidReason?: string;
  accountHistory?: { from: string; to: string; time: string; oldOrderNo: string; newOrderNo: string }[];
  lines: ExecutionLine[];
}

export interface SourceOrder {
  orderNo: string;
  qty: number;
}

export interface DetailLine {
  id: string;
  productCode: string;
  skuSpec: string;
  title: string;
  image: string;
  sourceOrders: SourceOrder[];
  planQty: number;
  closedQty: number;
  inboundQty: number;
}

export interface PurchaseLog {
  id: string;
  time: string;
  action: string;
  content: string;
}

export interface PurchaseOrder {
  id: number;
  no: string;
  method: PurchaseMethod;
  creator: string;
  createdAt: string;
  remark: string;
  lines: DetailLine[];
  executions: PurchaseExecution[];
  logs: PurchaseLog[];
  voided?: boolean;
  voidReason?: string;
  archived?: boolean;
  archivedAt?: string;
  costOnly?: boolean;
  source?: 'order' | 'manualPage' | 'externalImport';
  supplierName?: string;
}

export interface InOutRecord {
  id: number;
  time: string;
  type: 'inbound' | 'outbound';
  source: '扫码入库' | '扫码出库' | '手动登记' | '订单一键出库';
  poId?: number;
  poNo: string;
  platformOrderNo: string;
  platformSku: string;
  title: string;
  image: string;
  qty: number;
  cumulative: number;
  total: number;
  status: '部分入库' | '全部入库' | '部分出库' | '全部出库';
  operator: string;
  remark: string;
  reversed?: boolean;
  reverseReason?: string;
}

export const PURCHASE_METHOD_LABELS: Record<PurchaseMethod, string> = {
  online: '线上采购',
  invite: '邀约采购',
  manual: '手工采购',
};

export const PO_STATUS_LABELS: Record<PoStatus, string> = {
  pending: '待采购',
  purchasing: '采购中',
  completed: '已完成',
  archived: '已归档',
  void: '已作废',
};

export const PO_STATUS_ORDER: PoStatus[] = ['pending', 'purchasing', 'completed', 'archived', 'void'];

export const EXECUTION_STATUS_LABELS: Record<ExecutionStatus, string> = {
  pending_order: '待下单',
  pending_payment: '待付款',
  pending_ship: '待发货',
  pending_confirm: '待确认',
  pending_backfill: '待回填',
  in_transit: '运输中',
  pending_inbound: '待入库',
  inbound: '已入库',
  abnormal: '异常',
  void: '已作废',
};

export const EXECUTION_TYPE_LABELS: Record<ExecutionType, string> = {
  online: '线上订单',
  invite: '供应商邀约',
  manual: '手工回填',
  manual_external: '外部导入',
};

export const ONLINE_PLATFORMS = ['1688', '淘宝', '拼多多', '其他平台'];

export const PURCHASE_ACCOUNT_LIST = [
  { id: 1, name: '1688-测试账号A', platform: '1688', authorized: true },
  { id: 2, name: '1688-测试账号B', platform: '1688', authorized: true },
  { id: 3, name: '淘宝-运营账号B', platform: '淘宝', authorized: true },
  { id: 4, name: '淘宝-采购账号A', platform: '淘宝', authorized: true },
  { id: 5, name: '拼多多-测试账号C', platform: '拼多多', authorized: true },
];

export const SYS_SUPPLIERS = ['测试供应商', '李灿荣供应商', '广州箱包工厂', '深圳皮具供应商', '义乌箱包厂', '杭州服饰供应商', '义乌饰品厂', '东莞市长安迈泽服装厂', '义乌市晨光服饰有限公司', '广州白云区皮具厂', '温州市瓯海区鞋业有限公司', '杭州市临平区服饰厂'];

const ACTUAL_STATUSES: ExecutionStatus[] = [
  'pending_payment',
  'pending_ship',
  'in_transit',
  'pending_inbound',
  'inbound',
];

export function countsAsActual(status: ExecutionStatus): boolean {
  return ACTUAL_STATUSES.includes(status);
}

export function executionVoided(exec: PurchaseExecution): boolean {
  return exec.status === 'void' && !!exec.voidReason;
}

function lineVoided(exec: PurchaseExecution, line: ExecutionLine): boolean {
  return !!line.voided || exec.status === 'void';
}

export interface LineStats {
  planQty: number;
  actualQty: number;
  pendingQty: number;
  closedQty: number;
  inboundQty: number;
  pendingInboundQty: number;
  goodsCost: number;
}

export function computeLineStats(po: PurchaseOrder, line: DetailLine): LineStats {
  if (po.voided) {
    return {
      planQty: line.planQty,
      actualQty: 0,
      pendingQty: 0,
      closedQty: line.closedQty,
      inboundQty: 0,
      pendingInboundQty: 0,
      goodsCost: 0,
    };
  }
  if (po.costOnly) {
    const execLine = po.executions[0]?.lines.find((item) => item.detailLineId === line.id);
    const qty = execLine ? execLine.qty : line.planQty;
    const goodsCost = execLine ? execLine.qty * execLine.unitPrice : 0;
    return {
      planQty: line.planQty,
      actualQty: qty,
      pendingQty: 0,
      closedQty: 0,
      inboundQty: 0,
      pendingInboundQty: 0,
      goodsCost,
    };
  }

  let actual = 0;
  let goodsCost = 0;
  po.executions.forEach((exec) => {
    if (!countsAsActual(exec.status)) return;
    exec.lines.forEach((execLine) => {
      if (execLine.detailLineId !== line.id || lineVoided(exec, execLine)) return;
      const qty = exec.status === 'abnormal' ? 0 : execLine.qty;
      actual += qty;
      goodsCost += qty * execLine.unitPrice;
    });
  });
  actual = Math.min(actual, line.planQty);
  const stopped = !!po.voided || !!po.archived;
  const pending = stopped ? 0 : Math.max(0, line.planQty - actual - line.closedQty);
  const inbound = Math.min(line.inboundQty, actual);
  const pendingInbound = stopped ? 0 : Math.max(0, actual - inbound);
  return {
    planQty: line.planQty,
    actualQty: actual,
    pendingQty: pending,
    closedQty: line.closedQty,
    inboundQty: inbound,
    pendingInboundQty: pendingInbound,
    goodsCost,
  };
}

export interface PoTotals {
  planQty: number;
  actualQty: number;
  pendingQty: number;
  closedQty: number;
  inboundQty: number;
  pendingInboundQty: number;
  goodsCost: number;
  shippingFee: number;
  refundAmount: number;
  shippingRefund: number;
  adjustmentAmount: number;
  totalCost: number;
}

export interface ExecutionCost {
  goodsCost: number;
  shippingFee: number;
  refundAmount: number;
  shippingRefund: number;
  adjustmentAmount: number;
  total: number;
}

export function computeExecutionCost(exec: PurchaseExecution): ExecutionCost {
  const goodsCost = round2(
    exec.lines.filter((line) => !line.voided).reduce((sum, line) => sum + line.qty * line.unitPrice, 0),
  );
  const shippingFee = round2(exec.shippingFee || 0);
  const refundAmount = round2(exec.refundAmount || 0);
  const shippingRefund = round2(exec.shippingRefund || 0);
  const adjustmentAmount = computeAdjustmentNet(exec.adjustments);
  return {
    goodsCost,
    shippingFee,
    refundAmount,
    shippingRefund,
    adjustmentAmount,
    total: round2(goodsCost + shippingFee - refundAmount + shippingRefund + adjustmentAmount),
  };
}

export function canSyncExecution(exec: PurchaseExecution): boolean {
  return exec.type === 'online' && exec.status !== 'void' && !!exec.channelOrderNo.trim();
}

export function generateOnlineOrderNo(seed: number | string = Date.now()): string {
  return `32469${String(seed).replace(/\D/g, '').slice(-8).padStart(8, '0')}`;
}

export function computePoTotals(po: PurchaseOrder): PoTotals {
  let goodsCost = 0;
  let planQty = 0;
  let actualQty = 0;
  let pendingQty = 0;
  let closedQty = 0;
  let inboundQty = 0;
  let pendingInboundQty = 0;
  po.lines.forEach((line) => {
    const stats = computeLineStats(po, line);
    goodsCost += stats.goodsCost;
    planQty += stats.planQty;
    actualQty += stats.actualQty;
    pendingQty += stats.pendingQty;
    closedQty += stats.closedQty;
    inboundQty += stats.inboundQty;
    pendingInboundQty += stats.pendingInboundQty;
  });
  let shippingFee = 0;
  let refundAmount = 0;
  let shippingRefund = 0;
  let adjustmentAmount = 0;
  if (!po.voided) {
    po.executions.forEach((exec) => {
      if (!countsAsActual(exec.status)) return;
      shippingFee += exec.shippingFee || 0;
      refundAmount += exec.refundAmount || 0;
      shippingRefund += exec.shippingRefund || 0;
      adjustmentAmount += computeAdjustmentNet(exec.adjustments);
    });
  }
  return {
    planQty,
    actualQty,
    pendingQty,
    closedQty,
    inboundQty,
    pendingInboundQty,
    goodsCost: Math.round(goodsCost * 100) / 100,
    shippingFee: round2(shippingFee),
    refundAmount: round2(refundAmount),
    shippingRefund: round2(shippingRefund),
    adjustmentAmount: round2(adjustmentAmount),
    totalCost: round2(goodsCost + shippingFee - refundAmount + shippingRefund + adjustmentAmount),
  };
}

export function applyPoVoid(po: PurchaseOrder, reason: string): PurchaseOrder {
  return {
    ...po,
    voided: true,
    voidReason: reason,
    executions: po.executions.map((exec) =>
      exec.status === 'void'
        ? exec
        : { ...exec, status: 'void', voidReason: exec.voidReason || `随采购单作废：${reason}` },
    ),
  };
}

export function getActiveExecutions(po: PurchaseOrder): PurchaseExecution[] {
  return po.executions.filter((exec) => exec.status !== 'void');
}

export function computePoStatus(po: PurchaseOrder): PoStatus {
  if (po.voided) return 'void';
  if (po.costOnly) return 'completed';
  if (po.archived) return 'archived';
  const activeExecs = getActiveExecutions(po);
  let planQty = 0;
  let actualQty = 0;
  let pendingQty = 0;
  let closedQty = 0;
  let inboundQty = 0;
  let pendingInboundQty = 0;
  po.lines.forEach((line) => {
    const stats = computeLineStats(po, line);
    planQty += stats.planQty;
    actualQty += stats.actualQty;
    pendingQty += stats.pendingQty;
    closedQty += stats.closedQty;
    inboundQty += stats.inboundQty;
    pendingInboundQty += stats.pendingInboundQty;
  });
  if (activeExecs.length === 0 && actualQty === 0 && pendingQty === 0 && planQty > 0 && closedQty >= planQty) {
    return 'void';
  }
  if (actualQty > 0 && pendingQty === 0 && pendingInboundQty === 0 && inboundQty >= actualQty) {
    return 'completed';
  }
  if (activeExecs.length === 0) return 'pending';
  return 'purchasing';
}

export function formatPoNo(seq: number, date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `PO${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${String(seq).padStart(4, '0')}`;
}

export function formatNow(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}:${pad(date.getSeconds())}`;
}

export function round2(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function fmtMoney(value: number): string {
  return `¥${round2(value).toFixed(2)}`;
}

export function parseTimeValue(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(value || '').trim());
  if (!match) return 0;
  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
    Number(match[6] || 0),
  ).getTime();
}

const IMG = {
  bag: 'https://image.dhgate.com/f3/albu/bw/y/02/72e01dd2-3bf7-4eef-a81e-4421515084b4.jpg',
  shoes: 'https://image.dhgate.com/f3/albu/bw/n/15/baf4f832-9339-4d3e-9b7a-724a365354de.jpg',
  cross: 'https://image.dhgate.com/f3/albu/bw/l/22/448e4174-1166-4072-bed1-6bd87d3b41a4.png',
  tassel: 'https://image.dhgate.com/f3/albu/bw/n/16/c4721f75-75d8-4638-bebf-6d82ec6bd5db.jpg',
  turquoise: 'https://image.dhgate.com/f3/albu/bw/l/24/29e79e13-9f4a-4d2d-8e01-dc761c0a7311.jpg',
  luxury: 'https://image.dhgate.com/f3/albu/bw/g/01/4339ab29-f15e-4dcb-b55f-1d840a52963e.jpg',
  rainboot: 'https://image.dhgate.com/f3/albu/bw/m/16/736651e6-9db0-4fc6-b139-82ef48bdbf75.jpeg',
  shoulder: 'https://image.dhgate.com/f3/albu/bw/l/14/e03fda58-de8c-4c65-bcab-f5087b2bc53c.jpg',
};

export const PRODUCTS = {
  miniBag: {
    productCode: '1108649788',
    skuSpec: 'SC-MINI-20',
    title: 'Hot Selling Designer Cow Leather Diamond Quilted Drawstring Bag',
    image: IMG.bag,
  },
  dadShoes: {
    productCode: '1140678887',
    skuSpec: 'DR-37-GB',
    title: 'Designer Shoes DR Parisian Home Luxury Track Dad Shoes',
    image: IMG.shoes,
  },
  crossBag: {
    productCode: '1101970196',
    skuSpec: 'o044khjfnn',
    title: "Fashion Women's Patent Leather Crossbody Bag",
    image: IMG.cross,
  },
  tasselBag: {
    productCode: '1140794932',
    skuSpec: 'f19f5b-14-893179184847',
    title: 'Designer Women Tassel Handbags Large Shoulder Crossbody Bag',
    image: IMG.tassel,
  },
  turquoiseBag: {
    productCode: '1098945523',
    skuSpec: 'vi3k7ik1jz',
    title: "2026 Women's Turquoise Crystal-Embellished Logo Bag",
    image: IMG.turquoise,
  },
  monogramBag: {
    productCode: '1123519396',
    skuSpec: '9qc1gdy736',
    title: 'Classic Designer Bag Fullnever Monogram Canvas Luxury',
    image: IMG.luxury,
  },
  rainBoots: {
    productCode: '1106527389',
    skuSpec: 'a0wy193udk',
    title: "Designer Quality Brand Women's Rubber Rain Boots",
    image: IMG.rainboot,
  },
  shoulderBag: {
    productCode: '1098327144',
    skuSpec: 'tnfqe2fxye',
    title: 'Luxury Bag Shoulder Crossbody Bag Purse Designer 2026',
    image: IMG.shoulder,
  },
};

let logSeq = 1;
function log(time: string, action: string, content: string): PurchaseLog {
  return { id: `log-${logSeq++}`, time, action, content };
}

let idSeq = 1;
function lineId(): string {
  return `line-${idSeq++}`;
}
function execId(): string {
  return `exec-${idSeq++}`;
}

function makeLine(
  product: { productCode: string; skuSpec: string; title: string; image: string },
  planQty: number,
  sourceOrders: SourceOrder[],
  inboundQty = 0,
  closedQty = 0,
): DetailLine {
  return {
    id: lineId(),
    productCode: product.productCode,
    skuSpec: product.skuSpec,
    title: product.title,
    image: product.image,
    sourceOrders,
    planQty,
    closedQty,
    inboundQty,
  };
}

interface ExecLineInput {
  line: DetailLine;
  qty: number;
  unitPrice: number;
  voided?: boolean;
  voidReason?: string;
}

function makeExec(
  type: ExecutionType,
  status: ExecutionStatus,
  createdAt: string,
  lines: ExecLineInput[],
  extra: Partial<PurchaseExecution> = {},
): PurchaseExecution {
  return {
    id: execId(),
    type,
    channel: '',
    channelOrderNo: '',
    payStatus: 'na',
    status,
    shippingFee: 0,
    createdAt,
    lines: lines.map((item) => ({
      id: `el-${idSeq++}`,
      detailLineId: item.line.id,
      qty: item.qty,
      unitPrice: item.unitPrice,
      voided: item.voided,
      voidReason: item.voidReason,
    })),
    ...extra,
  };
}

export function buildSeedPurchaseOrders(): PurchaseOrder[] {
  logSeq = 1;
  idSeq = 1;
  const orders: PurchaseOrder[] = [];

  // 1 待采购 · 线上采购
  {
    const l1 = makeLine(PRODUCTS.miniBag, 3, [
      { orderNo: '324406130366', qty: 1 },
      { orderNo: '324406130368', qty: 2 },
    ]);
    const createdAt = '2026-12-28 09:12:00';
    orders.push({
      id: 1,
      no: 'PO202612280001',
      method: 'online',
      creator: '林采购',
      createdAt,
      remark: '圣诞补货，2 个订单合并采购',
      source: 'order',
      lines: [l1],
      executions: [],
      logs: [log(createdAt, '创建采购单', '线上采购，来源订单 324406130366、324406130368，计划采购 3 件')],
    });
  }

  // 2 待采购 · 手工采购
  {
    const l1 = makeLine(PRODUCTS.tasselBag, 4, [
      { orderNo: '324648168517', qty: 2 },
      { orderNo: '324648155710', qty: 2 },
    ]);
    const createdAt = '2026-12-28 09:40:00';
    orders.push({
      id: 2,
      no: 'PO202612280002',
      method: 'manual',
      creator: '周运营',
      createdAt,
      remark: '',
      source: 'manualPage',
      supplierName: '深圳皮具供应商',
      lines: [l1],
      executions: [],
      logs: [log(createdAt, '创建采购单', '手工采购，来源订单 324648168517、324648155710，计划采购 4 件')],
    });
  }

  // 3 采购中 · 线上采购（多平台、分批、部分入库）
  {
    const l1 = makeLine(PRODUCTS.miniBag, 9, [
      { orderNo: '324406130366', qty: 4 },
      { orderNo: '324406130368', qty: 5 },
    ], 2);
    const l2 = makeLine(PRODUCTS.crossBag, 4, [{ orderNo: '324683001001', qty: 4 }]);
    const createdAt = '2026-12-27 10:05:00';
    const e1 = makeExec('online', 'pending_ship', '2026-12-27 10:30:00', [
      { line: l1, qty: 5, unitPrice: 32 },
      { line: l2, qty: 2, unitPrice: 29 },
    ], {
      channel: '1688',
      platform: '1688',
      account: '1688-测试账号A',
      channelOrderNo: '3246901234501',
      payStatus: 'paid',
      shippingFee: 12,
      remark: '首批 1688 下单',
    });
    const e2 = makeExec('online', 'pending_payment', '2026-12-27 11:05:00', [
      { line: l1, qty: 1, unitPrice: 34 },
      { line: l2, qty: 2, unitPrice: 30 },
    ], {
      channel: '淘宝',
      platform: '淘宝',
      account: '淘宝-运营账号B',
      channelOrderNo: '3245002345678',
      payStatus: 'unpaid',
      remark: '补齐尾数',
    });
    const e3 = makeExec('online', 'in_transit', '2026-12-27 14:20:00', [
      { line: l1, qty: 2, unitPrice: 33 },
    ], {
      channel: '1688',
      platform: '1688',
      account: '1688-测试账号A',
      channelOrderNo: '3246901234502',
      payStatus: 'paid',
      shipMethod: '快递',
      carrier: '顺丰速运',
      trackingNo: 'SF778899001122',
      remark: '卖家已发货',
    });
    orders.push({
      id: 3,
      no: 'PO202612270001',
      method: 'online',
      creator: '林采购',
      createdAt,
      remark: '多平台分批下单，已有一批部分入库',
      source: 'order',
      lines: [l1, l2],
      executions: [e1, e2, e3],
      logs: [
        log(createdAt, '创建采购单', '线上采购，来源订单 324406130366、324406130368、324683001001，计划采购 13 件'),
        log('2026-12-27 10:30:00', '新增执行', '1688 订单 3246901234501，1688-测试账号A，执行数量 7 件'),
        log('2026-12-27 11:05:00', '新增执行', '淘宝订单 3245002345678，淘宝-运营账号B，执行数量 3 件'),
        log('2026-12-27 14:20:00', '新增执行', '1688 订单 3246901234502，1688-测试账号A，执行数量 2 件'),
        log('2026-12-27 16:20:00', '登记入库', 'SKU SC-MINI-20 入库 2 件，国内运单号 SF112233445533'),
      ],
    });
  }

  // 4 采购中 · 线上采购（待付款 + 异常）
  {
    const l1 = makeLine(PRODUCTS.dadShoes, 6, [
      { orderNo: '324682047990', qty: 2 },
      { orderNo: '324648168515', qty: 4 },
    ]);
    const createdAt = '2026-12-26 09:20:00';
    const e1 = makeExec('online', 'pending_payment', '2026-12-26 09:35:00', [
      { line: l1, qty: 4, unitPrice: 45 },
    ], {
      channel: '1688',
      platform: '1688',
      account: '1688-测试账号A',
      channelOrderNo: '3246920261226',
      payStatus: 'unpaid',
      remark: '订单号已自动回填，待付款',
    });
    const e2 = makeExec('online', 'abnormal', '2026-12-26 10:10:00', [
      { line: l1, qty: 2, unitPrice: 46 },
    ], {
      channel: '淘宝',
      platform: '淘宝',
      account: '淘宝-运营账号B',
      channelOrderNo: '3245002345679',
      payStatus: 'unpaid',
      abnormalReason: '交易关闭，买家已退款',
    });
    orders.push({
      id: 4,
      no: 'PO202612260001',
      method: 'online',
      creator: '林采购',
      createdAt,
      remark: '一单待付款，一单渠道关闭待重新下单',
      source: 'order',
      lines: [l1],
      executions: [e1, e2],
      logs: [
        log(createdAt, '创建采购单', '线上采购，来源订单 324682047990、324648168515，计划采购 6 件'),
        log('2026-12-26 09:35:00', '新增执行', '1688 平台，1688-测试账号A，系统自动回填订单号 3246920261226，执行数量 4 件'),
        log('2026-12-26 10:10:00', '新增执行', '淘宝订单 3245002345679，执行数量 2 件'),
        log('2026-12-26 15:40:00', '渠道异常', '淘宝订单 3245002345679 交易关闭（买家已退款），不计入实际采购'),
      ],
    });
  }

  // 5 采购中 · 邀约采购（多供应商、短供、驳回、运输中）
  {
    const l1 = makeLine(PRODUCTS.miniBag, 10, [
      { orderNo: '324406130366', qty: 4 },
      { orderNo: '324683001001', qty: 3 },
      { orderNo: '324406130368', qty: 3 },
    ]);
    const l2 = makeLine(PRODUCTS.monogramBag, 4, [{ orderNo: '324445752751', qty: 4 }]);
    const createdAt = '2026-12-25 14:00:00';
    const i1 = makeExec('invite', 'pending_inbound', '2026-12-25 14:20:00', [
      { line: l1, qty: 6, unitPrice: 30 },
    ], {
      channel: '供应商：广州箱包工厂',
      supplier: '广州箱包工厂',
      channelOrderNo: 'YQ202612250001-01',
      shipMethod: '快递',
      carrier: '顺丰速运',
      trackingNo: 'SF334455667788',
      shippingFee: 10,
      remark: '供应商确认可供应 6 件（原计划 10 件，短供 4 件）',
    });
    const i2 = makeExec('invite', 'in_transit', '2026-12-25 14:25:00', [
      { line: l1, qty: 2, unitPrice: 32 },
    ], {
      channel: '供应商：李灿荣供应商',
      supplier: '李灿荣供应商',
      channelOrderNo: 'YQ202612250001-02',
      shipMethod: '货拉拉',
      plateNo: '粤A·8K621',
      contactName: '王师傅',
      contactPhone: '13800138001',
      shippingFee: 30,
    });
    const i3 = makeExec('invite', 'abnormal', '2026-12-25 14:30:00', [
      { line: l2, qty: 4, unitPrice: 58 },
    ], {
      channel: '供应商：测试供应商',
      supplier: '测试供应商',
      channelOrderNo: 'YQ202612250001-03',
      abnormalReason: '供应商已拒绝：尺码缺货',
    });
    const i4 = makeExec('invite', 'in_transit', '2026-12-25 15:10:00', [
      { line: l1, qty: 2, unitPrice: 31 },
    ], {
      channel: '供应商：深圳皮具供应商',
      supplier: '深圳皮具供应商',
      channelOrderNo: 'YQ202612250001-04',
      shipMethod: '自送',
      contactName: '陈师傅',
      contactPhone: '13800138002',
      shippingFee: 0,
      remark: '供应商自行送货上门，预计今日 18:00 前到达',
    });
    orders.push({
      id: 5,
      no: 'PO202612250001',
      method: 'invite',
      creator: '周运营',
      createdAt,
      remark: '多供应商邀约，含快递、货拉拉、自送与短供驳回',
      source: 'order',
      lines: [l1, l2],
      executions: [i1, i2, i3, i4],
      logs: [
        log(createdAt, '创建采购单', '邀约采购，来源订单 324406130366、324683001001、324406130368、324445752751，计划采购 14 件'),
        log('2026-12-25 14:20:00', '发起邀约', '供应商 广州箱包工厂，邀约编号 YQ202612250001-01，计划 10 件'),
        log('2026-12-25 14:25:00', '发起邀约', '供应商 李灿荣供应商，邀约编号 YQ202612250001-02，计划 2 件'),
        log('2026-12-25 14:30:00', '发起邀约', '供应商 测试供应商，邀约编号 YQ202612250001-03，计划 4 件'),
        log('2026-12-25 15:10:00', '发起邀约', '供应商 深圳皮具供应商，邀约编号 YQ202612250001-04，计划 2 件'),
        log('2026-12-25 16:00:00', '供应商确认', '广州箱包工厂确认可供应 6 件，实际采购更新为 6 件'),
        log('2026-12-25 17:10:00', '供应商确认', '李灿荣供应商确认 2 件并发货，货拉拉 粤A·8K621，联系人 王师傅'),
        log('2026-12-25 17:40:00', '供应商确认', '深圳皮具供应商确认 2 件并自送，联系人 陈师傅'),
        log('2026-12-25 18:20:00', '供应商驳回', '测试供应商驳回：尺码缺货'),
      ],
    });
  }

  // 6 采购中 · 手工采购（已导出未回填）
  {
    const l1 = makeLine(PRODUCTS.miniBag, 5, [
      { orderNo: '324406130366', qty: 2 },
      { orderNo: '324683001001', qty: 3 },
    ]);
    const l2 = makeLine(PRODUCTS.tasselBag, 3, [{ orderNo: '324648168517', qty: 3 }]);
    const createdAt = '2026-12-25 16:10:00';
    const m1 = makeExec('manual', 'pending_backfill', '2026-12-25 16:30:00', [
      { line: l1, qty: 5, unitPrice: 0 },
      { line: l2, qty: 3, unitPrice: 0 },
    ], {
      channel: '手工采购',
      supplier: '广州箱包工厂',
      exportedAt: '2026-12-25 16:30:00',
      remark: '已导出采购表格发送供应商，等待回填',
    });
    orders.push({
      id: 6,
      no: 'PO202612250002',
      method: 'manual',
      creator: '林采购',
      createdAt,
      remark: '已导出采购表格，等待线下回填',
      source: 'manualPage',
      supplierName: '广州箱包工厂',
      lines: [l1, l2],
      executions: [m1],
      logs: [
        log(createdAt, '创建采购单', '手工采购，来源订单 324406130366、324683001001、324648168517，计划采购 8 件'),
        log('2026-12-25 16:30:00', '导出采购表格', '导出 2 个 SKU，共 8 件，发送给供应商 广州箱包工厂'),
      ],
    });
  }

  // 7 采购中 · 手工采购（已回填待入库）
  {
    const l1 = makeLine(PRODUCTS.tasselBag, 3, [{ orderNo: '324648168517', qty: 3 }]);
    const createdAt = '2026-12-24 15:10:00';
    const m1 = makeExec('manual', 'pending_inbound', '2026-12-24 16:30:00', [
      { line: l1, qty: 3, unitPrice: 88 },
    ], {
      channel: '手工采购',
      supplier: '深圳皮具供应商',
      channelOrderNo: '',
      trackingNo: 'ZTO99887766',
      shippingFee: 12,
      exportedAt: '2026-12-24 15:30:00',
      remark: '已线下回填，等待仓库入库',
    });
    orders.push({
      id: 7,
      no: 'PO202612240001',
      method: 'manual',
      creator: '周运营',
      createdAt,
      remark: '已手工回填，待入库',
      source: 'manualPage',
      supplierName: '深圳皮具供应商',
      lines: [l1],
      executions: [m1],
      logs: [
        log(createdAt, '创建采购单', '手工采购，来源订单 324648168517，计划采购 3 件'),
        log('2026-12-24 15:30:00', '导出采购表格', '导出 1 个 SKU，共 3 件，发送给供应商 深圳皮具供应商'),
        log('2026-12-24 16:30:00', '手动录入回填', '实际采购 3 件，单价 ¥88.00，采购运费 ¥12.00，国内运单号 ZTO99887766'),
      ],
    });
  }

  // 8 已完成 · 线上采购
  {
    const l1 = makeLine(PRODUCTS.crossBag, 2, [{ orderNo: '324683001001', qty: 2 }], 2);
    const createdAt = '2026-12-23 09:40:00';
    const e1 = makeExec('online', 'inbound', '2026-12-23 10:05:00', [
      { line: l1, qty: 2, unitPrice: 28 },
    ], {
      channel: '1688',
      platform: '1688',
      account: '1688-测试账号A',
      channelOrderNo: '3246901234001',
      payStatus: 'paid',
      shipMethod: '快递',
      carrier: '顺丰速运',
      trackingNo: 'SF112233445566',
      shippingFee: 8,
    });
    orders.push({
      id: 8,
      no: 'PO202612230001',
      method: 'online',
      creator: '林采购',
      createdAt,
      remark: '全部入库',
      source: 'order',
      lines: [l1],
      executions: [e1],
      logs: [
        log(createdAt, '创建采购单', '线上采购，来源订单 324683001001，计划采购 2 件'),
        log('2026-12-23 10:05:00', '新增执行', '1688 订单 3246901234001，1688-测试账号A，执行数量 2 件'),
        log('2026-12-23 15:10:00', '登记入库', 'SKU o044khjfnn 入库 2 件，采购单全部入库'),
      ],
    });
  }

  // 9 已完成 · 邀约采购
  {
    const l1 = makeLine(PRODUCTS.monogramBag, 4, [{ orderNo: '324445752751', qty: 4 }], 4);
    const createdAt = '2026-12-22 10:00:00';
    const i1 = makeExec('invite', 'inbound', '2026-12-22 10:20:00', [
      { line: l1, qty: 4, unitPrice: 56 },
    ], {
      channel: '供应商：广州箱包工厂',
      supplier: '广州箱包工厂',
      channelOrderNo: 'YQ202612220001-01',
      shipMethod: '快递',
      carrier: '顺丰速运',
      trackingNo: 'SF998877665544',
      shippingFee: 0,
    });
    orders.push({
      id: 9,
      no: 'PO202612220001',
      method: 'invite',
      creator: '周运营',
      createdAt,
      remark: '',
      source: 'order',
      lines: [l1],
      executions: [i1],
      logs: [
        log(createdAt, '创建采购单', '邀约采购，来源订单 324445752751，计划采购 4 件'),
        log('2026-12-22 10:20:00', '发起邀约', '供应商 广州箱包工厂，邀约编号 YQ202612220001-01'),
        log('2026-12-23 11:05:00', '登记入库', 'SKU 9qc1gdy736 入库 4 件，采购单全部入库'),
      ],
    });
  }

  // 10 已完成 · 手工采购
  {
    const l1 = makeLine(PRODUCTS.dadShoes, 2, [{ orderNo: '324648168515', qty: 2 }], 2);
    const createdAt = '2026-12-22 11:20:00';
    const m1 = makeExec('manual', 'inbound', '2026-12-22 11:40:00', [
      { line: l1, qty: 2, unitPrice: 47 },
    ], {
      channel: '手工采购',
      supplier: '深圳皮具供应商',
      trackingNo: 'YT5566778899',
      shippingFee: 6,
      exportedAt: '2026-12-22 11:40:00',
    });
    orders.push({
      id: 10,
      no: 'PO202612220002',
      method: 'manual',
      creator: '林采购',
      createdAt,
      remark: '',
      source: 'manualPage',
      supplierName: '深圳皮具供应商',
      lines: [l1],
      executions: [m1],
      logs: [
        log(createdAt, '创建采购单', '手工采购，来源订单 324648168515，计划采购 2 件'),
        log('2026-12-22 11:40:00', '手动录入回填', '实际采购 2 件，单价 ¥47.00，采购运费 ¥6.00'),
        log('2026-12-22 17:40:00', '登记入库', 'SKU DR-37-GB 入库 2 件，采购单全部入库'),
      ],
    });
  }

  // 11 已完成 · 外部导入仅成本
  {
    const l1 = makeLine(PRODUCTS.tasselBag, 5, []);
    const createdAt = '2026-12-18 10:25:00';
    const e1 = makeExec('manual_external', 'inbound', createdAt, [
      { line: l1, qty: 5, unitPrice: 45 },
    ], {
      channel: '1688',
      platform: '1688',
      supplier: '广州箱包工厂',
      channelOrderNo: '3246901230001',
      payStatus: 'paid',
      shippingFee: 18,
    });
    orders.push({
      id: 11,
      no: 'PO202612180001',
      method: 'manual',
      creator: '林采购',
      createdAt,
      remark: '外部采购单导入，仅维护成本',
      source: 'externalImport',
      supplierName: '广州箱包工厂',
      costOnly: true,
      lines: [l1],
      executions: [e1],
      logs: [log(createdAt, '导入手工采购单', '外部导入，仅成本，不参与采购跟踪与入库流转；采购总额 ¥243.00')],
    });
  }

  // 12 已完成 · 外部导入仅成本
  {
    const l1 = makeLine(PRODUCTS.turquoiseBag, 8, []);
    const createdAt = '2026-12-18 15:45:00';
    const e1 = makeExec('manual_external', 'inbound', createdAt, [
      { line: l1, qty: 8, unitPrice: 22 },
    ], {
      channel: '线下采购',
      supplier: '深圳皮具供应商',
      channelOrderNo: '',
      payStatus: 'paid',
      shippingFee: 12,
    });
    orders.push({
      id: 12,
      no: 'PO202612180002',
      method: 'manual',
      creator: '林采购',
      createdAt,
      remark: '外部采购单导入，仅维护成本',
      source: 'externalImport',
      supplierName: '深圳皮具供应商',
      costOnly: true,
      lines: [l1],
      executions: [e1],
      logs: [log(createdAt, '导入手工采购单', '外部导入，仅成本，不参与采购跟踪与入库流转；采购总额 ¥188.00')],
    });
  }

  // 13 已归档 · 手工采购待回填
  {
    const l1 = makeLine(PRODUCTS.miniBag, 4, [{ orderNo: '324406130368', qty: 4 }]);
    const createdAt = '2026-12-17 09:30:00';
    const m1 = makeExec('manual', 'pending_backfill', '2026-12-17 09:50:00', [
      { line: l1, qty: 4, unitPrice: 0 },
    ], {
      channel: '手工采购',
      supplier: '广州箱包工厂',
      exportedAt: '2026-12-17 09:50:00',
    });
    orders.push({
      id: 13,
      no: 'PO202612170001',
      method: 'manual',
      creator: '周运营',
      createdAt,
      remark: '已线下对接，不再回填',
      source: 'manualPage',
      supplierName: '广州箱包工厂',
      lines: [l1],
      executions: [m1],
      archived: true,
      archivedAt: '2026-12-19 09:00:00',
      logs: [
        log(createdAt, '创建采购单', '手工采购，来源订单 324406130368，计划采购 4 件'),
        log('2026-12-17 09:50:00', '导出采购表格', '导出 1 个 SKU，共 4 件，发送给供应商 广州箱包工厂'),
        log('2026-12-19 09:00:00', '归档采购单', '不再跟踪该手工采购单：已线下对接，不再回填'),
      ],
    });
  }

  // 14 已作废 · 手工采购（含作废执行行）
  {
    const l1 = makeLine(PRODUCTS.shoulderBag, 3, [{ orderNo: '318189277037', qty: 3 }]);
    const createdAt = '2026-12-16 10:00:00';
    const m1 = makeExec('manual', 'void', '2026-12-16 10:20:00', [
      { line: l1, qty: 3, unitPrice: 0, voided: true, voidReason: '商品已下架，不再采购' },
    ], {
      channel: '手工采购',
      supplier: '广州箱包工厂',
      voidReason: '重复建单，已作废执行',
    });
    orders.push({
      id: 14,
      no: 'PO202612160001',
      method: 'manual',
      creator: '林采购',
      createdAt,
      remark: '',
      source: 'manualPage',
      supplierName: '广州箱包工厂',
      lines: [l1],
      executions: [m1],
      voided: true,
      voidReason: '订单已取消，不再采购',
      logs: [
        log(createdAt, '创建采购单', '手工采购，来源订单 318189277037，计划采购 3 件'),
        log('2026-12-16 10:20:00', '导出采购表格', '导出 1 个 SKU，共 3 件'),
        log('2026-12-16 11:00:00', '作废执行行', 'SKU tnfqe2fxye，原因：商品已下架，不再采购'),
        log('2026-12-16 11:10:00', '作废采购单', '原因：订单已取消，不再采购'),
      ],
    });
  }

  return orders;
}

export function clonePurchaseOrders(): PurchaseOrder[] {
  return JSON.parse(JSON.stringify(buildSeedPurchaseOrders()));
}

export function buildSeedInOutRecords(orders: PurchaseOrder[]): InOutRecord[] {
  const line = (poId: number, index = 0): DetailLine => orders.find((po) => po.id === poId)!.lines[index];
  const poOf = (poId: number) => orders.find((po) => po.id === poId)!;
  const records: InOutRecord[] = [
    {
      id: 1,
      time: '2026-12-23 15:10:00',
      type: 'inbound',
      source: '扫码入库',
      poId: 8,
      poNo: poOf(8).no,
      platformOrderNo: '3246901234001',
      platformSku: line(8).skuSpec,
      title: line(8).title,
      image: line(8).image,
      qty: 2,
      cumulative: 2,
      total: 2,
      status: '全部入库',
      operator: '仓管-小陈',
      remark: '扫码入库，采购单全部入库',
    },
    {
      id: 2,
      time: '2026-12-23 11:05:00',
      type: 'inbound',
      source: '手动登记',
      poId: 9,
      poNo: poOf(9).no,
      platformOrderNo: 'YQ202612220001-01',
      platformSku: line(9).skuSpec,
      title: line(9).title,
      image: line(9).image,
      qty: 4,
      cumulative: 4,
      total: 4,
      status: '全部入库',
      operator: '仓管-小陈',
      remark: '采购单详情登记入库',
    },
    {
      id: 3,
      time: '2026-12-22 17:40:00',
      type: 'inbound',
      source: '手动登记',
      poId: 10,
      poNo: poOf(10).no,
      platformOrderNo: '324648168515',
      platformSku: line(10).skuSpec,
      title: line(10).title,
      image: line(10).image,
      qty: 2,
      cumulative: 2,
      total: 2,
      status: '全部入库',
      operator: '仓管-小陈',
      remark: '采购单详情登记入库',
    },
    {
      id: 4,
      time: '2026-12-27 16:20:00',
      type: 'inbound',
      source: '扫码入库',
      poId: 3,
      poNo: poOf(3).no,
      platformOrderNo: '3246901234501',
      platformSku: line(3).skuSpec,
      title: line(3).title,
      image: line(3).image,
      qty: 2,
      cumulative: 2,
      total: 8,
      status: '部分入库',
      operator: '仓管-小陈',
      remark: '第一批到货 2 件',
    },
    {
      id: 5,
      time: '2026-12-28 09:50:00',
      type: 'outbound',
      source: '扫码出库',
      poId: 3,
      poNo: poOf(3).no,
      platformOrderNo: '324683001001',
      platformSku: line(3, 1).skuSpec,
      title: line(3, 1).title,
      image: line(3, 1).image,
      qty: 1,
      cumulative: 1,
      total: 4,
      status: '部分出库',
      operator: '仓管-小陈',
      remark: '包裹 PKG324683001001',
    },
    {
      id: 6,
      time: '2026-12-28 09:35:00',
      type: 'outbound',
      source: '订单一键出库',
      poId: 3,
      poNo: poOf(3).no,
      platformOrderNo: '324406130368',
      platformSku: line(3).skuSpec,
      title: line(3).title,
      image: line(3).image,
      qty: 1,
      cumulative: 1,
      total: 2,
      status: '部分出库',
      operator: '运营-小周',
      remark: '订单 324406130368 一键出库',
    },
    {
      id: 7,
      time: '2026-12-28 09:30:00',
      type: 'outbound',
      source: '订单一键出库',
      poId: 3,
      poNo: poOf(3).no,
      platformOrderNo: '324406130366',
      platformSku: line(3).skuSpec,
      title: line(3).title,
      image: line(3).image,
      qty: 1,
      cumulative: 1,
      total: 1,
      status: '全部出库',
      operator: '运营-小周',
      remark: '订单 324406130366 一键出库',
    },
    {
      id: 8,
      time: '2026-12-27 10:15:00',
      type: 'outbound',
      source: '扫码出库',
      poId: 10,
      poNo: poOf(10).no,
      platformOrderNo: '324648168515',
      platformSku: line(10).skuSpec,
      title: line(10).title,
      image: line(10).image,
      qty: 1,
      cumulative: 1,
      total: 2,
      status: '部分出库',
      operator: '仓管-小陈',
      remark: '包裹 PKG324648168515',
    },
  ];
  return records;
}

export const OUTBOUND_DEMO_PACKAGES = [
  {
    code: 'PKG324683001001',
    orderNo: '324683001001',
    skuSpec: PRODUCTS.crossBag.skuSpec,
    title: PRODUCTS.crossBag.title,
    image: PRODUCTS.crossBag.image,
    total: 4,
    poId: 3,
    poNo: 'PO202612270001',
  },
  {
    code: 'PKG324648168515',
    orderNo: '324648168515',
    skuSpec: PRODUCTS.tasselBag.skuSpec,
    title: PRODUCTS.tasselBag.title,
    image: PRODUCTS.tasselBag.image,
    total: 3,
    poId: 7,
    poNo: 'PO202612240001',
  },
];

export const INBOUND_DEMO_CODES = [
  { code: 'SF334455667788', hint: '邀约采购 · 广州箱包工厂（6 件）' },
  { code: '3246901234502', hint: '1688 在途订单（2 件）' },
  { code: 'PO202612240001', hint: '手工采购已回填待入库（3 件）' },
];

export interface InboundEntry {
  lineId: string;
  qty: number;
  remark?: string;
}

export function registerInbound(
  orders: PurchaseOrder[],
  records: InOutRecord[],
  poId: number,
  entries: InboundEntry[],
  source: '手动登记' | '扫码入库',
  operator: string,
): {
  orders: PurchaseOrder[];
  records: InOutRecord[];
  added: InOutRecord[];
  completedNow: boolean;
} {
  const po = orders.find((item) => item.id === poId);
  if (!po) return { orders, records, added: [], completedNow: false };
  const beforeStatus = computePoStatus(po);
  const now = formatNow();
  const newRecords: InOutRecord[] = [];
  const newLogs: PurchaseLog[] = [];
  let maxId = records.reduce((max, record) => Math.max(max, record.id), 0);
  const ts = Date.now();
  const newLines = po.lines.map((line) => {
    const entry = entries.find((item) => item.lineId === line.id);
    if (!entry || entry.qty <= 0) return line;
    const stats = computeLineStats(po, line);
    const qty = Math.min(Math.floor(entry.qty), stats.pendingInboundQty);
    if (qty <= 0) return line;
    const cumulative = line.inboundQty + qty;
    const total = stats.actualQty;
    const execWithNo = po.executions.find(
      (exec) =>
        exec.status !== 'void' &&
        !!exec.channelOrderNo &&
        exec.lines.some((execLine) => execLine.detailLineId === line.id && !execLine.voided),
    );
    const platformOrderNo = execWithNo?.channelOrderNo || line.sourceOrders[0]?.orderNo || '';
    maxId += 1;
    newRecords.push({
      id: maxId,
      time: now,
      type: 'inbound',
      source,
      poId: po.id,
      poNo: po.no,
      platformOrderNo,
      platformSku: line.skuSpec,
      title: line.title,
      image: line.image,
      qty,
      cumulative,
      total,
      status: cumulative >= total ? '全部入库' : '部分入库',
      operator,
      remark: entry.remark || '采购单入库',
    });
    newLogs.push({
      id: `log-${ts}-${line.id}`,
      time: now,
      action: source === '手动登记' ? '登记入库' : '扫码入库',
      content: `${line.skuSpec} 入库 ${qty} 件（累计 ${cumulative}/${total}）`,
    });
    return { ...line, inboundQty: cumulative };
  });
  const updatedPo: PurchaseOrder = {
    ...po,
    lines: newLines,
    logs: [...newLogs, ...po.logs],
  };
  const completedNow = beforeStatus !== 'completed' && computePoStatus(updatedPo) === 'completed';
  return {
    orders: orders.map((item) => (item.id === poId ? updatedPo : item)),
    records: [...newRecords, ...records],
    added: newRecords,
    completedNow,
  };
}
