export type ColumnDef = {
  key: string;
  label: string;
  width: number;
  unit?: string;
  tooltip?: string;
  sortable?: boolean;
  locked?: boolean;
  field?: string;
};

export type ColumnGroup = {
  key: string;
  title: string;
  configTitle: string;
  items: ColumnDef[];
};

export const COLUMN_GROUPS: ColumnGroup[] = [
  {
    key: 'base',
    title: '基本信息',
    configTitle: '基础信息',
    items: [
      { key: 'order_no', label: '订单号', width: 150, locked: true },
      { key: 'store_name', label: '店铺名称', width: 120 },
      { key: 'order_status', label: '订单状态', width: 100 },
      { key: 'is_makeup_order', label: '订单标记', width: 120 },
    ],
  },
  {
    key: 'price',
    title: '价格/成本信息(多种)',
    configTitle: '价格成本',
    items: [
      { key: 'goods_count', label: '销量', width: 80 },
      { key: 'order_amount', label: '订单金额', width: 110, unit: 'USD', sortable: true, field: 'order_amount' },
      { key: 'actual_price', label: '实收金额', width: 110, unit: 'USD', sortable: true, field: 'actual_price' },
      { key: 'commission_amount', label: '佣金金额', width: 110, unit: 'USD', sortable: true, field: 'commission_amount' },
      { key: 'gateway_fee', label: '支付手续费', width: 120, unit: 'USD', sortable: true, field: 'gateway_fee' },
      { key: 'goods_cost', label: '采购成本', width: 110, unit: 'RMB', sortable: true, field: 'goods_cost' },
      { key: 'logistic_cost', label: '物流成本', width: 110, unit: 'RMB', sortable: true, field: 'logistic_cost' },
    ],
  },
  {
    key: 'time',
    title: '时间信息',
    configTitle: '时间信息',
    items: [
      { key: 'order_date', label: '下单时间', width: 155, tooltip: '平台买家下单的时间（包括未付款的）' },
      { key: 'pay_date', label: '付款时间', width: 155, tooltip: '平台买家支付订单的时间' },
      { key: 'audit_date', label: '审核时间', width: 155, tooltip: '运营在ERP(本系统)审核订单的时间' },
      { key: 'purchase_order_date', label: '采购时间', width: 155, tooltip: '订单下的所有采购单（代发采购）的最晚的时间' },
      { key: 'apply_track_no_date', label: '单号时间', width: 155, tooltip: '国际运单号的创建时间' },
      { key: 'delivery_date', label: '发货时间', width: 155, tooltip: '平台订单在后台显示的发货时间' },
      { key: 'outbound_date', label: '出库时间', width: 155, tooltip: '平台订单号下的多个采购订单下的最晚的出库时间' },
      { key: 'on_net_time', label: '上网时间', width: 155, tooltip: '提交平台后，有第一条物流轨迹的时间，以平台后台为准' },
      { key: 'delivery_deadline', label: '截止时间', width: 155, tooltip: '平台订单在后台显示的截止发货的时间' },
    ],
  },
  {
    key: 'warning',
    title: '预警信息',
    configTitle: '预警信息',
    items: [
      { key: 'purchase_status', label: '采购状态', width: 150 },
      { key: 'delivery_status', label: '发货状态', width: 150 },
      { key: 'on_net_status', label: '上网状态', width: 150 },
      { key: 'no_new_track_days', label: '轨迹断更天数', width: 130 },
    ],
  },
  {
    key: 'purchase',
    title: '采购物流信息',
    configTitle: '采购/物流',
    items: [
      { key: 'purchase_order_info', label: '采购订单号/运单号/国内包裹状态', width: 400 },
      { key: 'delivery_no', label: '国际运单号/国际物流状态', width: 260 },
    ],
  },
];

export const COLUMN_DEF_MAP: Record<string, ColumnDef> = COLUMN_GROUPS.reduce((acc, group) => {
  group.items.forEach((col) => {
    acc[col.key] = col;
  });
  return acc;
}, {} as Record<string, ColumnDef>);

export type ColumnConfig = { groupKey: string; items: { key: string; visible: boolean }[] }[];

export function makeDefaultConfig(): ColumnConfig {
  return COLUMN_GROUPS.map((group) => ({
    groupKey: group.key,
    items: group.items.map((col) => ({ key: col.key, visible: true })),
  }));
}

export function cloneConfig(config: ColumnConfig): ColumnConfig {
  return config.map((group) => ({ groupKey: group.groupKey, items: group.items.map((item) => ({ ...item })) }));
}
