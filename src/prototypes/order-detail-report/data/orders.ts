/**
 * 订单明细报表数据：前 50 条来自线上测试环境真实订单，其余按固定种子生成，保证筛选/排序/分页可用。
 */

export type PurchaseItem = { orderNo: string; shippingNo: string; status: number; amount: number; orderDate: string };
export type IntlTrack = { no: string; state: number; onNet: number; onNetTime: string | null; lastUpdateTime: string | null };

export type OrderRow = {
  id: number;
  orderNo: string;
  orderId: string;
  storeName: string;
  platStatus: string;
  orderStatus: string;
  qty: number;
  orderAmount: number;
  actualPrice: number;
  commission: number;
  gatewayFee: number;
  goodsCost: number;
  logisticCost: number;
  orderDate: string;
  payDate: string | null;
  auditDate: string | null;
  purchaseDate: string | null;
  applyTrackNoDate: string | null;
  deliveryDate: string | null;
  outboundDate: string | null;
  deliveryDeadline: string | null;
  labels: number[];
  purchaseItems: PurchaseItem[];
  intl: IntlTrack[];
};

export const NOW_TS = new Date('2026-12-22T11:20:00').getTime();

export const PLATFORM_STATUS_LIST: Record<string, { label: string; color: string }> = {"101003":{"label":"等待买家付款","color":"#E6A23C"},"101009":{"label":"等待买家确认收货","color":""},"102001":{"label":"买家已付款，等待平台确认","color":""},"102006":{"label":"人工确认收货","color":""},"102007":{"label":"超过预定期限，自动确认收货","color":""},"102111":{"label":"交易成功","color":""},"103001":{"label":"等待发货","color":""},"103002":{"label":"已部分发货","color":""},"105001":{"label":"买家申请退款，等待协商结果","color":""},"105002":{"label":"退款协议已达成","color":""},"105003":{"label":"部分退款后，等待发货","color":""},"105004":{"label":"买家取消退款申请","color":""},"106001":{"label":"退款/退货协商中，等待协议达成","color":""},"106002":{"label":"买家投诉到平台","color":""},"106003":{"label":"协议已达成，执行中","color":""},"111000":{"label":"订单取消","color":"#F56C6C"},"111111":{"label":"交易关闭","color":""}};

export const STORES = [{"id":1998,"name":"designer_shoesclothe"},{"id":1999,"name":"hoodiecoatsjacket02"},{"id":2000,"name":"master_shoe668"},{"id":2002,"name":"sujing321"}];

export const LABELS = [{"id":25,"name":"测试","color":"#F56C6C"},{"id":32,"name":"哈吉米","color":"#E6A23C"},{"id":40,"name":"补发单","color":"#E6A23C"}];

export const TRACK_STATE_LABELS: Record<number, string> = { 0: '未查询到物流信息', 1: '物流商已收货', 2: '运输中', 3: '运输过久', 4: '投递失败', 5: '到达待取', 6: '已妥投' };

export const PURCHASE_STATUS_LABELS: Record<number, string> = { 0: '待发货', 1: '已发货', 2: '已签收', 3: '已取消' };

export const BASE_ROWS: OrderRow[] = [
 {
  id: 104323,
  orderNo: "324729053655",
  orderId: "8aaad416a25e8b1001a29bc1eef54c45",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 11:18:27",
  payDate: "2026-12-22 11:18:32",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 11:18:32",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104324,
  orderNo: "324729051412",
  orderId: "8aaadd1da25e892501a29bc1c35b48fa",
  storeName: "hoodiecoatsjacket02",
  platStatus: "101003",
  orderStatus: "",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 11:18:16",
  payDate: null,
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: null,
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104326,
  orderNo: "324729040383",
  orderId: "8aaa1c9da25e8b3801a29bc12fc70eb2",
  storeName: "hoodiecoatsjacket02",
  platStatus: "111000",
  orderStatus: "",
  qty: 1,
  orderAmount: 67.63,
  actualPrice: 52.07,
  commission: 13.19,
  gatewayFee: 2.37,
  logisticCost: 0,
  orderDate: "2026-12-22 11:17:38",
  payDate: null,
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: null,
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104321,
  orderNo: "324729037042",
  orderId: "8aaa1643a25e8b3501a29bc0cbe62169",
  storeName: "designer_shoesclothe",
  platStatus: "101003",
  orderStatus: "",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 11:17:13",
  payDate: null,
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: null,
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104328,
  orderNo: "324728991871",
  orderId: "8aaaf29ea25e8b3f01a29bbfbd0443c8",
  storeName: "master_shoe668",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 134.99,
  actualPrice: 96.76,
  commission: 33.75,
  gatewayFee: 4.48,
  logisticCost: 0,
  orderDate: "2026-12-22 11:16:03",
  payDate: "2026-12-22 11:16:09",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2027-01-04 11:16:09",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104322,
  orderNo: "324728997441",
  orderId: "8aaa9892a25e8af801a29bbe9f722b62",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 61.98,
  actualPrice: 47.79,
  commission: 12.09,
  gatewayFee: 2.1,
  logisticCost: 0,
  orderDate: "2026-12-22 11:14:50",
  payDate: "2026-12-22 11:14:55",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 11:14:55",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104320,
  orderNo: "324728820840",
  orderId: "8aaae320a25e8b4501a29bb32e9502cb",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 61.98,
  actualPrice: 47.72,
  commission: 12.09,
  gatewayFee: 2.17,
  logisticCost: 0,
  orderDate: "2026-12-22 11:02:19",
  payDate: "2026-12-22 11:02:24",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 11:02:24",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104327,
  orderNo: "324728761662",
  orderId: "8aaaf29ea25e8b3f01a29baf205e2adb",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 12.31,
  actualPrice: 10.34,
  commission: 1.54,
  gatewayFee: 0.43,
  logisticCost: 0,
  orderDate: "2026-12-22 10:57:55",
  payDate: "2026-12-22 10:57:59",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-30 10:57:59",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104319,
  orderNo: "324728636356",
  orderId: "8aaaf29ea25e8b3f01a29ba90bff2018",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 12.31,
  actualPrice: 10.35,
  commission: 1.54,
  gatewayFee: 0.42,
  logisticCost: 0,
  orderDate: "2026-12-22 10:51:16",
  payDate: "2026-12-22 10:51:22",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 10:51:22",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104325,
  orderNo: "324728649286",
  orderId: "8aaa1c9da25e8b3801a29ba811276544",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 2,
  orderAmount: 19.12,
  actualPrice: 16.06,
  commission: 2.39,
  gatewayFee: 0.67,
  logisticCost: 0,
  orderDate: "2026-12-22 10:50:12",
  payDate: "2026-12-22 10:50:16",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 10:50:16",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104315,
  orderNo: "324728574603",
  orderId: "8aaa1c9da25e8b3801a29ba378606075",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 4,
  orderAmount: 38.19,
  actualPrice: 32.08,
  commission: 4.77,
  gatewayFee: 1.34,
  logisticCost: 0,
  orderDate: "2026-12-22 10:45:11",
  payDate: "2026-12-22 10:45:57",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 10:45:57",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104311,
  orderNo: "324728409514",
  orderId: "8aaa82d5a25e891b01a29b98d2406835",
  storeName: "designer_shoesclothe",
  platStatus: "101003",
  orderStatus: "",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 10:33:33",
  payDate: null,
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: null,
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104312,
  orderNo: "324728341956",
  orderId: "8aaa2542a25e892201a29b962def759c",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 4,
  orderAmount: 38.19,
  actualPrice: 32.08,
  commission: 4.77,
  gatewayFee: 1.34,
  logisticCost: 0,
  orderDate: "2026-12-22 10:30:40",
  payDate: "2026-12-22 10:30:55",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 10:30:55",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104316,
  orderNo: "324728309087",
  orderId: "8aaa888ea25e88f801a29b92cd7b69f2",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 10:26:58",
  payDate: "2026-12-22 10:27:15",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 10:27:15",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104317,
  orderNo: "324728312451",
  orderId: "8aaafa2aa25e891e01a29b91ba4e55e3",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 10:25:48",
  payDate: "2026-12-22 10:25:53",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 10:25:53",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104313,
  orderNo: "324728189171",
  orderId: "8aaadd1da25e892501a29b8e5ea17b1f",
  storeName: "designer_shoesclothe",
  platStatus: "101003",
  orderStatus: "",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 10:22:08",
  payDate: null,
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: null,
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104314,
  orderNo: "324728217480",
  orderId: "8aaadd1da25e892501a29b8c8e117744",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.05,
  commission: 1.2,
  gatewayFee: 0.33,
  logisticCost: 0,
  orderDate: "2026-12-22 10:20:09",
  payDate: "2026-12-22 10:20:14",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 10:20:14",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104307,
  orderNo: "324728072258",
  orderId: "8aaa9892a25e8af801a29b8249b24ddf",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.05,
  commission: 1.2,
  gatewayFee: 0.33,
  logisticCost: 0,
  orderDate: "2026-12-22 10:08:56",
  payDate: "2026-12-22 10:09:01",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 10:09:01",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104310,
  orderNo: "324727940854",
  orderId: "8aaad416a25e8b1001a29b7bb11b537c",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.05,
  commission: 1.2,
  gatewayFee: 0.33,
  logisticCost: 0,
  orderDate: "2026-12-22 10:01:44",
  payDate: "2026-12-22 10:01:51",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 10:01:51",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104308,
  orderNo: "324727901680",
  orderId: "8aaa07fba25e890201a29b7653285251",
  storeName: "designer_shoesclothe",
  platStatus: "101003",
  orderStatus: "",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 09:55:52",
  payDate: null,
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: null,
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104309,
  orderNo: "324727800117",
  orderId: "8aaa8e00a25e892301a29b6f3c2e1b43",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 09:48:07",
  payDate: "2026-12-22 09:51:32",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 09:51:32",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104304,
  orderNo: "324727787745",
  orderId: "8aaada19a25e8b1f01a29b6e47756082",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.57,
  actualPrice: 8.05,
  commission: 1.2,
  gatewayFee: 0.32,
  logisticCost: 0,
  orderDate: "2026-12-22 09:47:05",
  payDate: "2026-12-22 09:47:11",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 09:47:11",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104305,
  orderNo: "324727712551",
  orderId: "8aaa9892a25e8af801a29b6962243661",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 2,
  orderAmount: 19.12,
  actualPrice: 16.06,
  commission: 2.39,
  gatewayFee: 0.67,
  logisticCost: 0,
  orderDate: "2026-12-22 09:41:44",
  payDate: "2026-12-22 09:42:08",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 09:42:08",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104300,
  orderNo: "324727637950",
  orderId: "8aaaf36da25e8b1b01a29b64b6cb5637",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 09:36:38",
  payDate: "2026-12-22 09:36:42",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 09:36:42",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104301,
  orderNo: "324727578759",
  orderId: "8aaa92b7a25e88e601a29b6075d636ee",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 09:31:59",
  payDate: "2026-12-22 09:32:04",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 09:32:04",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104302,
  orderNo: "324727523622",
  orderId: "8aaa07fba25e890201a29b5d6e253fd3",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 37.99,
  actualPrice: 29.25,
  commission: 7.41,
  gatewayFee: 1.33,
  logisticCost: 0,
  orderDate: "2026-12-22 09:28:41",
  payDate: "2026-12-22 09:28:46",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 09:28:46",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104306,
  orderNo: "324727387168",
  orderId: "8aaaf29ea25e8b3f01a29b588583469a",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 2,
  orderAmount: 19.12,
  actualPrice: 16.08,
  commission: 2.39,
  gatewayFee: 0.65,
  logisticCost: 0,
  orderDate: "2026-12-22 09:23:19",
  payDate: "2026-12-22 09:23:23",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 09:23:23",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104303,
  orderNo: "324727386673",
  orderId: "8aaadd1da25e892501a29b547b55441d",
  storeName: "designer_shoesclothe",
  platStatus: "111000",
  orderStatus: "",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.07,
  commission: 1.2,
  gatewayFee: 0.31,
  logisticCost: 0,
  orderDate: "2026-12-22 09:18:54",
  payDate: "2026-12-22 09:18:58",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 09:18:58",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104297,
  orderNo: "324727353438",
  orderId: "8aaa82d5a25e891b01a29b52271125d8",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 09:16:21",
  payDate: "2026-12-22 09:16:26",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 09:16:26",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104298,
  orderNo: "324727229803",
  orderId: "8aaa0ae7a25e890801a29b49d9300d5d",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.15,
  commission: 1.2,
  gatewayFee: 0.23,
  logisticCost: 0,
  orderDate: "2026-12-22 09:07:17",
  payDate: "2026-12-22 09:07:22",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 09:07:22",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104296,
  orderNo: "324727084818",
  orderId: "8aaa033aa25e8b1c01a29b3ff79a4835",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 08:56:30",
  payDate: "2026-12-22 08:56:34",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 08:56:34",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104295,
  orderNo: "324727059565",
  orderId: "8aaae320a25e8b4501a29b3f7dab0729",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 61.98,
  actualPrice: 47.72,
  commission: 12.09,
  gatewayFee: 2.17,
  logisticCost: 0,
  orderDate: "2026-12-22 08:55:58",
  payDate: "2026-12-22 08:56:04",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 08:56:04",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104287,
  orderNo: "324726861982",
  orderId: "8aaa82d5a25e891b01a29b30f70b116a",
  storeName: "designer_shoesclothe",
  platStatus: "111000",
  orderStatus: "",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.06,
  commission: 1.2,
  gatewayFee: 0.32,
  logisticCost: 0,
  orderDate: "2026-12-22 08:40:06",
  payDate: null,
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: null,
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104288,
  orderNo: "324726835094",
  orderId: "8aaaf29ea25e8b3f01a29b2f27df27e2",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 37.99,
  actualPrice: 29.25,
  commission: 7.41,
  gatewayFee: 1.33,
  logisticCost: 0,
  orderDate: "2026-12-22 08:38:08",
  payDate: "2026-12-22 08:38:13",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 08:38:13",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104286,
  orderNo: "324726838352",
  orderId: "8aaada19a25e8b1f01a29b2f1ec1383c",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 2,
  orderAmount: 19.12,
  actualPrice: 16.08,
  commission: 2.39,
  gatewayFee: 0.65,
  logisticCost: 0,
  orderDate: "2026-12-22 08:38:05",
  payDate: "2026-12-22 08:38:10",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 08:38:10",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104289,
  orderNo: "324726658268",
  orderId: "8aaa1c9da25e8b3801a29b235a1d5f64",
  storeName: "hoodiecoatsjacket02",
  platStatus: "101003",
  orderStatus: "",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.05,
  commission: 1.2,
  gatewayFee: 0.33,
  logisticCost: 0,
  orderDate: "2026-12-22 08:25:14",
  payDate: null,
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: null,
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104281,
  orderNo: "324726553519",
  orderId: "8aaa888ea25e88f801a29b1d0a2211be",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 08:18:21",
  payDate: "2026-12-22 08:18:26",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 08:18:26",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104279,
  orderNo: "324726479900",
  orderId: "8aaa888ea25e88f801a29b192c1810c7",
  storeName: "hoodiecoatsjacket02",
  platStatus: "101009",
  orderStatus: "shipped",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 08:14:07",
  payDate: "2026-12-22 08:14:12",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 08:14:12",
  labels: [],
  purchaseItems: [],
  intl: [
   {
    no: "BYT92614861341819",
    state: 0,
    onNet: 0,
    onNetTime: null,
    lastUpdateTime: null
   }
  ],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104282,
  orderNo: "324726476619",
  orderId: "8aaa033aa25e8b1c01a29b18072e33b5",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 2,
  orderAmount: 19.12,
  actualPrice: 16.06,
  commission: 2.39,
  gatewayFee: 0.67,
  logisticCost: 0,
  orderDate: "2026-12-22 08:12:52",
  payDate: "2026-12-22 08:14:42",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 08:14:42",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104278,
  orderNo: "324726282016",
  orderId: "8aaaf36da25e8b1b01a29b11873a240b",
  storeName: "designer_shoesclothe",
  platStatus: "101009",
  orderStatus: "shipped",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 08:05:46",
  payDate: "2026-12-22 08:05:51",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 08:05:51",
  labels: [],
  purchaseItems: [],
  intl: [
   {
    no: "BYT92614861341484",
    state: 0,
    onNet: 0,
    onNetTime: null,
    lastUpdateTime: null
   }
  ],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104280,
  orderNo: "324726269047",
  orderId: "8aaae320a25e8b4501a29b0b15b171b9",
  storeName: "hoodiecoatsjacket02",
  platStatus: "101009",
  orderStatus: "shipped",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 07:58:44",
  payDate: "2026-12-22 08:04:59",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 08:04:59",
  labels: [],
  purchaseItems: [],
  intl: [
   {
    no: "BYT92614861342096",
    state: 0,
    onNet: 0,
    onNetTime: null,
    lastUpdateTime: null
   }
  ],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104277,
  orderNo: "324726194514",
  orderId: "8aaadd1da25e892501a29b0739b21590",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.05,
  commission: 1.2,
  gatewayFee: 0.33,
  logisticCost: 0,
  orderDate: "2026-12-22 07:54:31",
  payDate: "2026-12-22 07:54:36",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 07:54:36",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104273,
  orderNo: "324726080461",
  orderId: "8aaa92b7a25e88e601a29affb94504e2",
  storeName: "hoodiecoatsjacket02",
  platStatus: "101009",
  orderStatus: "shipped",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 07:46:19",
  payDate: "2026-12-22 07:55:19",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 07:55:19",
  labels: [],
  purchaseItems: [],
  intl: [
   {
    no: "BYT92614861341541",
    state: 0,
    onNet: 0,
    onNetTime: null,
    lastUpdateTime: null
   }
  ],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104274,
  orderNo: "324726012833",
  orderId: "8aaa0e3ba25e892701a29afa6fe72413",
  storeName: "hoodiecoatsjacket02",
  platStatus: "101009",
  orderStatus: "shipped",
  qty: 10,
  orderAmount: 25.21,
  actualPrice: 21.25,
  commission: 3.15,
  gatewayFee: 0.81,
  logisticCost: 0,
  orderDate: "2026-12-22 07:40:33",
  payDate: "2026-12-22 07:40:37",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 07:40:37",
  labels: [],
  purchaseItems: [],
  intl: [
   {
    no: "UL883241247YP",
    state: 0,
    onNet: 0,
    onNetTime: null,
    lastUpdateTime: null
   }
  ],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104272,
  orderNo: "324725894824",
  orderId: "8aaa0e3ba25e892701a29af2b05521b5",
  storeName: "designer_shoesclothe",
  platStatus: "101009",
  orderStatus: "shipped",
  qty: 1,
  orderAmount: 9.58,
  actualPrice: 8.04,
  commission: 1.2,
  gatewayFee: 0.34,
  logisticCost: 0,
  orderDate: "2026-12-22 07:32:05",
  payDate: "2026-12-22 07:32:09",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-31 07:32:09",
  labels: [],
  purchaseItems: [],
  intl: [
   {
    no: "BYT92614861340480",
    state: 0,
    onNet: 0,
    onNetTime: null,
    lastUpdateTime: null
   }
  ],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104275,
  orderNo: "324725801903",
  orderId: "8aaad416a25e8b1001a29aec508b7412",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 10,
  orderAmount: 128.73,
  actualPrice: 108.13,
  commission: 16.09,
  gatewayFee: 4.51,
  logisticCost: 0,
  orderDate: "2026-12-22 07:25:07",
  payDate: "2026-12-22 07:25:13",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-30 07:25:13",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104264,
  orderNo: "324723584479",
  orderId: "8aaa92b7a25e88e601a29ae4df3c7b90",
  storeName: "hoodiecoatsjacket02",
  platStatus: "101009",
  orderStatus: "shipped",
  qty: 1,
  orderAmount: 12.31,
  actualPrice: 10.34,
  commission: 1.54,
  gatewayFee: 0.43,
  logisticCost: 0,
  orderDate: "2026-12-22 07:17:00",
  payDate: "2026-12-22 07:19:35",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-30 07:19:35",
  labels: [],
  purchaseItems: [],
  intl: [
   {
    no: "BYT92614861342046",
    state: 0,
    onNet: 0,
    onNetTime: null,
    lastUpdateTime: null
   }
  ],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104263,
  orderNo: "324725651294",
  orderId: "8aaa82d5a25e891b01a29ae3d12b6f10",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 1,
  orderAmount: 22.58,
  actualPrice: 17.39,
  commission: 4.4,
  gatewayFee: 0.79,
  logisticCost: 0,
  orderDate: "2026-12-22 07:15:50",
  payDate: "2026-12-22 07:15:55",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 07:15:55",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104260,
  orderNo: "324725632819",
  orderId: "8aaada19a25e8b1f01a29ae31423158d",
  storeName: "designer_shoesclothe",
  platStatus: "103001",
  orderStatus: "new",
  qty: 2,
  orderAmount: 75.32,
  actualPrice: 58.27,
  commission: 14.69,
  gatewayFee: 2.36,
  logisticCost: 0,
  orderDate: "2026-12-22 07:15:02",
  payDate: "2026-12-22 07:15:07",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-28 07:15:07",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 },
 {
  id: 104267,
  orderNo: "324725610616",
  orderId: "8aaa1643a25e8b3501a29ae179f8648e",
  storeName: "hoodiecoatsjacket02",
  platStatus: "103001",
  orderStatus: "new",
  qty: 9,
  orderAmount: 99.18,
  actualPrice: 83.36,
  commission: 12.4,
  gatewayFee: 3.42,
  logisticCost: 0,
  orderDate: "2026-12-22 07:13:17",
  payDate: "2026-12-22 07:13:22",
  auditDate: null,
  applyTrackNoDate: null,
  deliveryDate: null,
  deliveryDeadline: "2026-12-30 07:13:22",
  labels: [],
  purchaseItems: [],
  intl: [],
  goodsCost: 0,
  purchaseDate: null,
  outboundDate: null
 }
];


export const ORDER_TARGET = { count: 19313, qty: 81345, amount: 682378.48 };

const HOUR = 3600000;
const DAY = 86400000;

export function parseTs(value: string | null | undefined): number {
  if (!value) return 0;
  const ts = new Date(value.replace(' ', 'T')).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

export function formatTime(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function buildSynthetic(): OrderRow[] {
  const rnd = mulberry32(20261222);
  const need = ORDER_TARGET.count - BASE_ROWS.length;
  const storePool = ['designer_shoesclothe', 'hoodiecoatsjacket02', 'designer_shoesclothe', 'hoodiecoatsjacket02', 'master_shoe668', 'designer_shoesclothe', 'sujing321'];
  const pricePool = [9.58, 9.58, 9.58, 9.58, 12.31, 12.31, 19.12, 19.12, 38.19, 38.19, 61.98, 61.98, 134.99, 134.99, 134.99];
  const qtyPool = [3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6, 2];
  const labelPool = [25, 32, 40];

  type Draft = {
    row: OrderRow;
    rawAmount: number;
    orderTs: number;
    payTs: number;
  };
  const drafts: Draft[] = [];

  let cursor = new Date('2026-12-22T07:00:00').getTime();
  let idCursor = 104259;
  let dhlSeq = 0;

  for (let i = 0; i < need; i += 1) {
    cursor -= Math.floor((3 + rnd() * 23) * 60000);
    const orderTs = cursor;
    const orderDate = formatTime(orderTs);
    const storeName = storePool[Math.floor(rnd() * storePool.length)];
    const qty = qtyPool[Math.floor(rnd() * qtyPool.length)];

    const sr = rnd();
    let platStatus = '103001';
    if (sr >= 0.43 && sr < 0.68) platStatus = '101009';
    else if (sr >= 0.68 && sr < 0.82) platStatus = '102111';
    else if (sr >= 0.82 && sr < 0.92) platStatus = '101003';
    else if (sr >= 0.92 && sr < 0.95) platStatus = '111000';
    else if (sr >= 0.95 && sr < 0.97) platStatus = '105001';
    else if (sr >= 0.97) platStatus = '102001';

    const hasPay = platStatus !== '101003' && platStatus !== '111000';
    const payTs = hasPay ? orderTs + Math.floor(5 + rnd() * 85) * 1000 : 0;
    const payDate = hasPay ? formatTime(payTs) : null;
    const deadlineDays = rnd() < 0.7 ? 5 : 7;
    const deliveryDeadline = hasPay ? formatTime(payTs + deadlineDays * DAY) : null;

    let orderStatus = 'new';
    if (hasPay) {
      const osr = rnd();
      if (platStatus === '101009') orderStatus = 'shipped';
      else if (platStatus === '102111') orderStatus = 'completed';
      else if (platStatus === '103001' || platStatus === '102001') {
        if (osr < 0.3) orderStatus = 'picking';
        else if (osr < 0.46) orderStatus = 'distribution';
      }
    } else if (platStatus === '111000') {
      orderStatus = 'cancelled';
    }
    if (orderStatus === 'cancelled') orderStatus = '';

    const purchased = hasPay && (orderStatus === 'picking' || orderStatus === 'distribution' || orderStatus === 'shipped' || orderStatus === 'completed');
    const auditDate = hasPay && rnd() < 0.72 ? formatTime(orderTs + Math.floor(4 + rnd() * 26) * 60000) : null;

    const purchaseItems: PurchaseItem[] = [];
    let purchaseDate: string | null = null;
    let outboundDate: string | null = null;
    let applyTrackNoDate: string | null = null;
    let deliveryDate: string | null = null;
    let logisticCost = 0;
    let goodsCost = 0;
    const intl: IntlTrack[] = [];

    const unitPrice = pricePool[Math.floor(rnd() * pricePool.length)];
    const rawAmount = round2(qty * unitPrice * (0.84 + rnd() * 0.16));

    if (purchased) {
      const pTs = payTs + Math.floor((1 + rnd() * 18) * HOUR);
      purchaseDate = formatTime(Math.min(pTs, NOW_TS - 2 * HOUR));
      const cnt = rnd() < 0.13 ? 2 : 1;
      const rmbUnit = unitPrice * (4.1 + rnd() * 0.5);
      let baseQty = qty;
      for (let k = 0; k < cnt; k += 1) {
        const itemQty = k === cnt - 1 ? baseQty : Math.max(1, Math.ceil(baseQty / cnt));
        if (k < cnt - 1) baseQty -= itemQty;
        dhlSeq += 1;
        const pdate = purchaseDate.slice(0, 10).replace(/-/g, '');
        const statusPick = rnd();
        const pStatus = orderStatus === 'shipped' || orderStatus === 'completed'
          ? (statusPick < 0.85 ? 2 : 1)
          : (statusPick < 0.4 ? 1 : statusPick < 0.7 ? 0 : 2);
        const amount = round2(itemQty * rmbUnit);
        goodsCost += amount;
        const shippingNo = statusPick < 0.08 ? '' : `YT${String(7812000000000 + dhlSeq * 173).slice(0, 13)}`;
        purchaseItems.push({
          orderNo: `CG${pdate}${String(1000 + dhlSeq).slice(-4)}`,
          shippingNo,
          status: pStatus,
          amount,
          orderDate: purchaseDate,
        });
      }
      goodsCost = round2(goodsCost);

      if (orderStatus === 'shipped' || orderStatus === 'completed') {
        const outTs = Math.min(parseTs(purchaseDate) + Math.floor((10 + rnd() * 16) * HOUR), NOW_TS - 4 * HOUR);
        outboundDate = formatTime(outTs);
        applyTrackNoDate = formatTime(outTs + Math.floor((1 + rnd() * 5) * HOUR));
        deliveryDate = formatTime(parseTs(applyTrackNoDate) + Math.floor((1 + rnd() * 4) * HOUR));
        logisticCost = round2(18 + rnd() * 95);
        const trackCnt = rnd() < 0.09 ? 2 : 1;
        for (let k = 0; k < trackCnt; k += 1) {
          const stPick = rnd();
          const state = orderStatus === 'completed'
            ? (stPick < 0.78 ? 6 : 5)
            : (stPick < 0.2 ? 0 : stPick < 0.45 ? 1 : stPick < 0.78 ? 2 : 3);
          const hasNet = state !== 0 && rnd() < 0.86;
          intl.push({
            no: `BYT${String(92614000000000 + dhlSeq * 97 + k * 131).slice(0, 14)}`,
            state,
            onNet: hasNet ? 1 : 0,
            onNetTime: hasNet ? formatTime(parseTs(deliveryDate) + Math.floor((4 + rnd() * 30) * HOUR)) : null,
            lastUpdateTime: state > 0 && state < 5 ? formatTime(NOW_TS - Math.floor((1 + rnd() * 9) * DAY)) : null,
          });
        }
      }
    }

    let labels: number[] = [];
    if (rnd() < 0.16) {
      labels = [labelPool[Math.floor(rnd() * labelPool.length)]];
      if (rnd() < 0.22) {
        const extra = labelPool[Math.floor(rnd() * labelPool.length)];
        if (!labels.includes(extra)) labels.push(extra);
      }
    }

    const hexSeed = mulberry32(idCursor * 7919);
    let orderId = '';
    for (let k = 0; k < 32; k += 1) {
      orderId += Math.floor(hexSeed() * 16).toString(16);
    }

    const row: OrderRow = {
      id: idCursor,
      orderNo: String(324700000000 - i * 137 - (i % 7) * 11),
      orderId,
      storeName,
      platStatus,
      orderStatus,
      qty,
      orderAmount: rawAmount,
      actualPrice: round2(rawAmount * 0.785),
      commission: round2(rawAmount * 0.152),
      gatewayFee: round2(rawAmount * 0.035),
      goodsCost,
      logisticCost,
      orderDate,
      payDate,
      auditDate,
      purchaseDate,
      applyTrackNoDate,
      deliveryDate,
      outboundDate,
      deliveryDeadline,
      labels,
      purchaseItems,
      intl,
    };
    drafts.push({ row, rawAmount, orderTs, payTs });
    idCursor -= 1;
  }

  // 校准总销量
  let totalQty = BASE_ROWS.reduce((s, r) => s + r.qty, 0) + drafts.reduce((s, d) => s + d.row.qty, 0);
  let qtyDiff = ORDER_TARGET.qty - totalQty;
  for (let i = drafts.length - 1; i >= 0 && qtyDiff !== 0; i -= 1) {
    if (qtyDiff < 0 && drafts[i].row.qty > 1) {
      drafts[i].row.qty -= 1;
      qtyDiff += 1;
    } else if (qtyDiff > 0) {
      drafts[i].row.qty += 1;
      qtyDiff -= 1;
    }
  }

  // 校准总金额：按比例缩放合成行金额，再按分回补尾差
  const baseAmount = BASE_ROWS.reduce((s, r) => s + r.orderAmount, 0);
  const targetSyn = ORDER_TARGET.amount - baseAmount;
  const rawSum = drafts.reduce((s, d) => s + d.rawAmount, 0);
  const k = targetSyn / rawSum;
  let centsSum = 0;
  for (const d of drafts) {
    const amount = round2(d.rawAmount * k);
    d.row.orderAmount = amount;
    d.row.actualPrice = round2(amount * 0.785);
    d.row.commission = round2(amount * 0.152);
    d.row.gatewayFee = round2(amount * 0.035);
    centsSum += Math.round(amount * 100);
  }
  let residualCents = Math.round(targetSyn * 100) - centsSum;
  for (let i = drafts.length - 1; i >= 0 && residualCents !== 0; i -= 1) {
    const step = residualCents > 0 ? 1 : -1;
    const row = drafts[i].row;
    row.orderAmount = round2(row.orderAmount + step / 100);
    row.actualPrice = round2(row.orderAmount * 0.785);
    row.commission = round2(row.orderAmount * 0.152);
    row.gatewayFee = round2(row.orderAmount * 0.035);
    residualCents -= step;
  }

  return drafts.map((d) => d.row);
}

let cachedOrders: OrderRow[] | null = null;

export function getOrders(): OrderRow[] {
  if (!cachedOrders) {
    cachedOrders = [...BASE_ROWS, ...buildSynthetic()];
  }
  return cachedOrders;
}

// ===== 业务计算 =====
export function formatMoney(value: number | null | undefined): string {
  if (value == null) return '-';
  const n = Number(value);
  return Number.isNaN(n) ? '-' : n.toFixed(2);
}

export function getOrderStatusLabel(code: string): string {
  return PLATFORM_STATUS_LIST[code]?.label || '-';
}

export function getPurchaseOrderSum(row: OrderRow): number | null {
  if (!row.purchaseItems.length) return null;
  return row.purchaseItems.reduce((s, p) => s + p.amount, 0);
}

export function getPurchaseWarning(row: OrderRow): { text: string; cls: string } {
  if (row.purchaseItems.length) return { text: '已采购', cls: 'status-purchased' };
  if (row.payDate) {
    const hours = Math.max(0, Math.floor((NOW_TS - parseTs(row.payDate)) / HOUR));
    return { text: `超${hours}小时未下单`, cls: hours >= 72 ? 'status-danger' : hours >= 48 ? 'status-warning' : 'status-info' };
  }
  return { text: '-', cls: '' };
}

export function getDeliveryWarning(row: OrderRow): { text: string; remain: boolean } | null {
  if (!row.deliveryDeadline) return null;
  if (row.orderStatus !== 'picking' && row.orderStatus !== 'distribution') return null;
  const diff = parseTs(row.deliveryDeadline) - NOW_TS;
  const abs = Math.abs(diff);
  const days = Math.floor(abs / DAY);
  const hours = Math.floor((abs % DAY) / HOUR);
  return { text: `${diff >= 0 ? '发货剩余' : '发货超时'}${days}天${hours}时`, remain: diff >= 0 };
}

export function getOnNetStatusText(row: OrderRow): string {
  const track = row.intl[0];
  if (!track) return '-';
  if (track.onNet === 1) return '已上网';
  if (row.payDate) {
    const days = Math.max(0, Math.floor((NOW_TS - parseTs(row.payDate)) / DAY));
    return `超过${days}天未上网`;
  }
  return '-';
}

export function getTrackBreakText(row: OrderRow): string {
  const track = row.intl[0];
  if (!track) return '';
  if (track.state === 5 || track.state === 6) return '-';
  if (!track.lastUpdateTime) return '';
  const days = Math.max(0, Math.floor((NOW_TS - parseTs(track.lastUpdateTime)) / DAY));
  return `超过${days}天未更新`;
}

export function getTrackBreakDays(row: OrderRow): number | null {
  const track = row.intl[0];
  if (!track || track.state === 5 || track.state === 6 || !track.lastUpdateTime) return null;
  return Math.max(0, Math.floor((NOW_TS - parseTs(track.lastUpdateTime)) / DAY));
}

export function getIntlPairs(row: OrderRow): { no: string; stateLabel: string }[] {
  return row.intl.filter((t) => t.no).map((t) => ({ no: t.no, stateLabel: TRACK_STATE_LABELS[t.state] || '-' }));
}
