/**
 * @name 采购单跟踪
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, CircleAlert, Copy, ImageOff, Pencil, X } from 'lucide-react';
import './style.css';
import { AnnotationViewer, useProtoDevState, type AnnotationSourceDocument } from '@axhub/annotation';
import annotationSourceDocument from './annotation-source.json';
import { TopBar } from './components/TopBar';
import AddressPage from './components/AddressPage';
import PurchaseManagementPage from './components/PurchaseManagementPage';
import VirtualPurchasePage from './components/VirtualPurchasePage';
import ReportPage from './components/ReportPage';
import InboundOutboundPage from './components/InboundOutboundPage';
import PoDetailDialog from './components/PoDetailDialog';
import {
  buildSeedInOutRecords,
  clonePurchaseOrders,
  registerInbound,
  type InOutRecord,
  type PurchaseOrder,
} from './data/inboundPurchaseManagement';
import { Select, type SelectOption } from './components/Select';
import { DateRange } from './components/DateRange';
import {
  ClosePurchaseDialog,
  CloseRemainDialog,
  EditDialog,
  TraceDialog,
  BatchSearchDialog,
  VoidDialog,
  type EditDialogData,
  type EditLog,
  type EditSubmitPayload,
  type TraceStep,
} from './components/Dialogs';
import UnifiedExportDialog from '../common/UnifiedExportDialog';
import { EXPORT_PAGE_KEYS, type ExportSourcePage } from '../common/unified-export-data';
import ExportCreatedDialog from '../common/ExportCreatedDialog';
import { PURCHASE_ACCOUNTS, PURCHASE_PLATFORMS } from './components/purchasePlatforms';
import { defineHashPageRoute, useHashPage } from '../../common/useHashPage';
import ordersJson from './data/orders.json';
import { createPurchaseRecords } from './data/purchaseManagement';
import { buildWaybillAllocations, createSeedWaybills } from './data/freightManagement';

const ROUTE = defineHashPageRoute(
  [
    { id: 'purchase-order-management', title: '采购单管理' },
    { id: 'purchase-order-tracking', title: '采购单跟踪' },
    { id: 'virtual-purchase-orders', title: '手工采购' },
    { id: 'inbound-outbound-management', title: '出入库管理' },
    { id: 'shipping-address-management', title: '收货地址管理' },
    { id: 'purchase-report', title: '采购报表' },
  ],
  { defaultPageId: 'purchase-order-management' },
);

type Row = Record<string, any>;
type ToastType = 'success' | 'warning' | 'error' | 'info';
interface ToastState {
  id: number;
  type: ToastType;
  text: string;
}

const PRODUCT_SOURCES = PURCHASE_PLATFORMS;

function resolveExportSourcePage(value: unknown): ExportSourcePage {
  return typeof value === 'string' && (EXPORT_PAGE_KEYS as string[]).includes(value)
    ? (value as ExportSourcePage)
    : 'procurement-logistics';
}


const ORDER_STATUS_LIST: { label: string; value: number; statusClass: string }[] = [
  { label: '订单取消', value: 111000, statusClass: 'status-red' },
  { label: '等待买家付款', value: 101003, statusClass: 'status-yellow' },
  { label: '买家已付款，等待平台确认', value: 102001, statusClass: 'status-yellow' },
  { label: '等待发货', value: 103001, statusClass: 'status-yellow' },
  { label: '买家申请退款，等待协商结果', value: 105001, statusClass: 'status-red' },
  { label: '退款协议已达成', value: 105002, statusClass: 'status-red' },
  { label: '部分退款后，等待发货', value: 105003, statusClass: 'status-yellow' },
  { label: '买家取消退款申请', value: 105004, statusClass: 'status-yellow' },
  { label: '已部分发货', value: 103002, statusClass: 'status-green' },
  { label: '等待买家确认收货', value: 101009, statusClass: 'status-green' },
  { label: '退款/退货协商中，等待协议达成', value: 106001, statusClass: 'status-red' },
  { label: '买家投诉到平台', value: 106002, statusClass: 'status-red' },
  { label: '协议已达成，执行中', value: 106003, statusClass: 'status-red' },
  { label: '人工确认收货', value: 102006, statusClass: 'status-green' },
  { label: '超过预定期限，自动确认收货', value: 102007, statusClass: 'status-green' },
  { label: '交易成功', value: 102111, statusClass: 'status-green' },
  { label: '交易关闭', value: 111111, statusClass: 'status-gray' },
];

const PURCHASE_STATUS_LIST = [
  { label: '等待买家付款', value: 1 },
  { label: '等待卖家发货', value: 2 },
  { label: '等待物流公司揽件', value: 3 },
  { label: '等待买家收货', value: 4 },
  { label: '等待买家签收', value: 5 },
  { label: '买家已签收', value: 6 },
  { label: '已收货', value: 7 },
  { label: '交易成功', value: 8 },
  { label: '交易关闭', value: 9 },
  { label: '交易终止', value: 10 },
  { label: '退款中', value: 11 },
  { label: '退款成功', value: 12 },
  { label: '退款关闭', value: 13 },
];

const SEARCH_TYPE_OPTIONS: SelectOption[] = [
  { label: '采购单号', value: 'purchaseOrderNo' },
  { label: '平台订单号', value: 'saleOrderNo' },
  { label: '采购渠道订单号', value: 'platformOrderNo' },
  { label: '国内物流单号', value: 'domesticShippingNo' },
  { label: '国际物流单号', value: 'internationalShippingNo' },
];

const NODE_TYPES_OPTIONS = [
  { label: '未查询到物流信息', value: 0 },
  { label: '物流商已收货', value: 1 },
  { label: '运输中', value: 2 },
  { label: '运输过久', value: 3 },
  { label: '投递失败', value: 4 },
  { label: '到达待取', value: 5 },
  { label: '已妥投', value: 6 },
];

const BASE_STATUS_OPTIONS: { status: number | ''; label: string }[] = [
  { status: 0, label: '待确认' },
  { status: 10, label: '待发货' },
  { status: 20, label: '运输中' },
  { status: 30, label: '已签收待入库' },
  { status: 40, label: '已入库' },
  { status: 50, label: '已出库' },
  { status: 3, label: '已拒绝' },
  { status: 60, label: '超时未响应' },
  { status: 70, label: '已取消' },
  { status: 4, label: '已作废' },
  { status: 80, label: '已关闭' },
];

interface QueryParams {
  status: number | '';
  saleOrderStatus: any;
  purchaseStatus: any;
  platformCode?: string;
  buyerAccountId?: any;
  purchaseAccountId?: any;
  payStatus: any;
  shippingStatus: (string | number)[];
  deliveryStatus?: any;
  receiptStatus?: any;
  searchType: string;
  searchValue: string;
  pageIndex: number;
  pageSize: number;
}

function createDefaultParams(): QueryParams {
  const params: QueryParams = {
    status: '',
    saleOrderStatus: '',
    purchaseStatus: '',
    platformCode: undefined,
    buyerAccountId: undefined,
    purchaseAccountId: undefined,
    payStatus: '',
    shippingStatus: [],
    deliveryStatus: undefined,
    receiptStatus: undefined,
    searchType: 'platformOrderNo',
    searchValue: '',
    pageIndex: 1,
    pageSize: 10,
  };
  try {
    const query = new URLSearchParams(window.location.search);
    const searchType = query.get('searchType');
    const searchValue = query.get('searchValue');
    if (searchType && SEARCH_TYPE_OPTIONS.some((opt) => opt.value === searchType)) {
      params.searchType = searchType;
    }
    if (searchValue) {
      params.searchValue = normalizeMultilineSearchValue(searchValue);
    }
  } catch (error) {
    // ignore invalid query strings
  }
  return params;
}

const PURCHASE_STATUS_BY_TEXT: Record<string, number[]> = {
  待确认: [1],
  待发货: [2],
  运输中: [3, 4, 5],
  已签收待入库: [5, 6],
  已入库: [7, 8],
  已出库: [],
  已拒绝: [11, 12, 13],
  超时未响应: [],
  已取消: [],
  已作废: [],
  已关闭: [],
};

function splitSpecVarietals(spec: string): { label: string; value: string }[] {
  return String(spec || '')
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const idx = part.indexOf(':');
      if (idx < 0) return { label: '规格', value: part };
      return { label: part.slice(0, idx).trim(), value: part.slice(idx + 1).trim() };
    })
    .filter((item) => item.label && item.value);
}

function buildInviteTrackingRows(): Row[] {
  const records = createPurchaseRecords().filter((record) => record.method === 'invite');
  const rows: Row[] = [];
  let seq = 0;
  records.forEach((record) => {
    const goodsList = record.goods || [];
    const weights = goodsList.map((item) => Number(item.planQty) || 0);
    const totalWeight = weights.reduce((sum, qty) => sum + qty, 0);
    const totalFee = Number(record.shippingFee) || 0;
    let allocatedFee = 0;
    goodsList.forEach((item, index) => {
      const planQty = Number(item.planQty) || 0;
      const actualQty = Number(item.actualQty) || 0;
      const unitPrice = Number(item.unitPrice) || 0;
      const goodsCost = Number(item.goodsCost) || 0;
      const resolvedCost = goodsCost > 0 ? goodsCost : Math.round(unitPrice * planQty * 100) / 100;
      let fee = 0;
      if (totalWeight > 0) {
        if (index === goodsList.length - 1) {
          fee = Math.round((totalFee - allocatedFee) * 100) / 100;
        } else {
          fee = Math.round(((totalFee * planQty) / totalWeight) * 100) / 100;
          allocatedFee = Math.round((allocatedFee + fee) * 100) / 100;
        }
      }
      const trackingNo = String(item.trackingNo || '').trim();
      const isVoid = record.lifecycle === 'void';
      const isCompleted = record.lifecycle === 'completed';
      const itemAbnormal = item.abnormalStatus;
      let status = 0;
      let statusText = '待确认';
      let supplyStatus = 0;
      let supplyQty = 0;
      if (isVoid) {
        status = 4;
        statusText = '已作废';
        supplyStatus = 6;
      } else if (itemAbnormal === 'rejected') {
        status = 3;
        statusText = '已拒绝';
        supplyStatus = 3;
      } else if (itemAbnormal === 'timeout') {
        status = 60;
        statusText = '超时未响应';
        supplyStatus = 4;
      } else if (itemAbnormal === 'cancelled') {
        status = 70;
        statusText = '已取消';
        supplyStatus = 5;
      } else if (itemAbnormal === 'void') {
        status = 4;
        statusText = '已作废';
        supplyStatus = 6;
      } else if (isCompleted) {
        status = 40;
        statusText = '已入库';
        supplyStatus = 2;
        supplyQty = planQty;
      } else if (actualQty > 0 && trackingNo) {
        status = 20;
        statusText = '运输中';
        supplyStatus = 2;
        supplyQty = actualQty;
      } else if (actualQty > 0) {
        status = 10;
        statusText = '待发货';
        supplyStatus = 1;
        supplyQty = actualQty;
      }
      seq += 1;
      const specs = splitSpecVarietals(item.productSpec);
      const varietals = [
        ...(item.title ? [{ label: '商品名称', value: String(item.title) }] : []),
        ...specs,
      ];
      const skuInfo = [
        ...(item.skuCode ? [{ label: 'SKU规格型号', value: String(item.skuCode) }] : []),
        ...specs,
      ];
      const carrier = trackingNo.startsWith('SF')
        ? '顺丰速运'
        : trackingNo.startsWith('ZTO')
          ? '中通快递'
          : trackingNo.startsWith('YT')
            ? '圆通速递'
            : '快递';
      const rowId = 600 + seq;
      rows.push({
        id: rowId,
        purchaseId: 6000 + seq,
        saleOrderNo: String(item.platformOrderNo || ''),
        saleItemName: String(item.title || ''),
        saleItemCode: String(item.productCode || ''),
        saleItemSku: String(item.skuCode || ''),
        saleOrderId: 0,
        saleSkuVarietals: varietals,
        image: String(item.image || ''),
        purchaseUrl: '',
        purchaseItemCode: String(item.productCode || ''),
        purchaseItemSku: String(item.skuCode || ''),
        purchaseRemark: '',
        purchaseQty: planQty,
        price: unitPrice,
        totalPrice: resolvedCost,
        receiptStatus: isCompleted ? 2 : 0,
        receiptQty: isCompleted ? planQty : 0,
        receiptRemark: '',
        receiptAt: isCompleted ? record.purchaseTime : null,
        deliveryStatus: 0,
        deliveryQty: 0,
        deliveryRemark: '',
        deliveryAt: null,
        saleOrder: {
          orderId: 0,
          orderNo: String(item.platformOrderNo || ''),
          storeId: 0,
          storeName: '',
          orderStatus: '',
          orderStatusText: '',
          orderAmount: resolvedCost,
          orderDate: record.purchaseTime,
          submitDate: null,
          payDate: record.purchaseTime,
          labels: null,
          buyerRemark: '',
          orderRemark: '',
          orderRemarkImg: [],
          pickingRemark: '',
          pickingRemarkImg: [],
          reissueRemark: '',
          packageNo: '',
          isSplitOrder: false,
        },
        purchaseOrder: {
          purchaseId: 6000 + seq,
          orderNo: record.orderNo,
          platformCode: 'invite',
          platformName: record.channel || '邀约采购',
          platformOrderNo: record.orderNo,
          platformStatus: '0',
          buyerNo: '',
          payStatus: isVoid ? 0 : 1,
          orderAmount: resolvedCost,
          unitPrice,
          goodsCost: resolvedCost,
          shippingFee: fee,
          refundAmount: Number(item.refundAmount) || 0,
          shippingRefund: 0,
          payTime: null,
          buyerId: '',
          buyerAccount: '',
          status: 0,
          orderDate: record.purchaseTime,
          createdAt: record.purchaseTime,
          supplierId: 0,
          supplierName: record.suppliers[0] || '',
          purchaseAccountId: 0,
          purchaseAccountName: '',
          shippingTrace: trackingNo ? `快递;快递单号:${trackingNo}` : '',
          shippingNo: trackingNo,
          shippingStatus: trackingNo ? 1 : 0,
          signedAt: isCompleted ? record.purchaseTime : null,
        },
        platformCode: '',
        internationalLogistics: [],
        status,
        statusText,
        purchaseStatus: undefined,
        purchaseStatusText: '',
        purchaseSpecId: String(item.skuCode || ''),
        purchaseSkuInfo: skuInfo,
        purchaseItemImage: String(item.image || ''),
        orderProducts: null,
        supplyQty,
        supplyStatus,
        isPrintLabel: 0,
        userNickname: record.purchasers[0] || '',
        supplierShipRecord: trackingNo
          ? {
              shipMethod: 1,
              expressCompany: carrier,
              trackingNo,
              shipAt: record.purchaseTime,
            }
          : null,
        rejectReason: '',
        voidReason: '',
      });
    });
  });
  return rows;
}

function cloneRows(): Row[] {
  const rows: Row[] = JSON.parse(JSON.stringify((ordersJson as any).rows || []));
  const counters: Record<string, number> = {};
  rows.forEach((row: Row) => {
    const po = row.purchaseOrder || {};
    if (po.platformCode === 'offline' || po.platformName === '线下采购') {
      row.purchaseStatus = undefined;
      row.purchaseStatusText = '';
      return;
    }
    const text = String(row.statusText || '').trim();
    const candidates = PURCHASE_STATUS_BY_TEXT[text] || [8];
    if (!candidates.length) {
      row.purchaseStatus = undefined;
      row.purchaseStatusText = '';
      return;
    }
    const index = counters[text] || 0;
    counters[text] = index + 1;
    const status = candidates[index % candidates.length];
    row.purchaseStatus = status;
    row.purchaseStatusText = PURCHASE_STATUS_LIST.find((item) => item.value === status)?.label || '';
  });
  return [...buildInviteTrackingRows(), ...rows];
}

/* ---------- 成本与日志辅助 ---------- */
const roundMoney = (value: any) => Math.round((Number(value) || 0) * 100) / 100;
const fmtMoney = (value: number) => `¥${roundMoney(value).toFixed(2)}`;
const fmtSignedMoney = (value: number) => `${value < 0 ? '− ' : ''}¥${Math.abs(roundMoney(value)).toFixed(2)}`;

function isOfflinePurchaseRow(row: Row): boolean {
  const po = row.purchaseOrder || {};
  return po.platformCode === 'offline' || po.platformName === '线下采购';
}

type NormalizedAdjustment = { name: string; mode: 'add' | 'minus'; value: number };

function normalizeAdjustments(list: any): NormalizedAdjustment[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((item: any) => ({
      name: String(item && item.name ? item.name : '').trim(),
      mode: (item && item.mode === 'minus' ? 'minus' : 'add') as 'add' | 'minus',
      value: roundMoney(item && item.value),
    }))
    .filter((item) => item.name || item.value);
}

function formatAdjustmentItems(items: NormalizedAdjustment[]): string {
  if (!items.length) return '无';
  return items
    .map((item) => `${item.name || '未命名修正项'} ${item.mode === 'minus' ? '减' : '加'} ${fmtMoney(item.value)}`)
    .join('、');
}

interface PurchaseBaseline {
  qty: number;
  unitPrice: number;
  goodsCost: number;
  shippingFee: number;
  refundAmount: number;
  shippingRefund: number;
  adjustments: NormalizedAdjustment[];
  adjustmentNet: number;
  total: number;
  online: boolean;
  synced: boolean;
}

function getPurchaseBaseline(row: Row): PurchaseBaseline {
  const po = row.purchaseOrder || {};
  const qty = Number(row.purchaseQty) || 0;
  const rawUnit = po.unitPrice === null || po.unitPrice === undefined || po.unitPrice === '' ? NaN : Number(po.unitPrice);
  const rawGoods = po.goodsCost === null || po.goodsCost === undefined || po.goodsCost === '' ? NaN : Number(po.goodsCost);
  const rawAmount = po.orderAmount === null || po.orderAmount === undefined || po.orderAmount === '' ? NaN : Number(po.orderAmount);
  let unitPrice = Number.isFinite(rawUnit) && rawUnit > 0 ? roundMoney(rawUnit) : NaN;
  if (!Number.isFinite(unitPrice)) {
    if (qty > 0 && Number.isFinite(rawGoods) && rawGoods > 0) unitPrice = roundMoney(rawGoods / qty);
    else if (qty > 0 && Number.isFinite(rawAmount) && rawAmount > 0) unitPrice = roundMoney(rawAmount / qty);
    else unitPrice = 0;
  }
  let goodsCost = Number.isFinite(rawGoods) && rawGoods > 0 ? roundMoney(rawGoods) : NaN;
  if (!Number.isFinite(goodsCost)) goodsCost = qty > 0 && unitPrice > 0 ? roundMoney(unitPrice * qty) : 0;
  const shippingFee = roundMoney(po.shippingFee);
  const refundAmount = roundMoney(po.refundAmount);
  const shippingRefund = roundMoney(po.shippingRefund);
  const adjustments = normalizeAdjustments(po.adjustments);
  const adjustmentNet = roundMoney(
    adjustments.reduce((sum, item) => sum + (item.mode === 'minus' ? -item.value : item.value), 0),
  );
  const total = roundMoney(goodsCost + shippingFee - refundAmount + shippingRefund + adjustmentNet);
  const online = !isOfflinePurchaseRow(row);
  return {
    qty,
    unitPrice,
    goodsCost,
    shippingFee,
    refundAmount,
    shippingRefund,
    adjustments,
    adjustmentNet,
    total,
    online,
    synced: online ? po.amountSynced === true : false,
  };
}

function getReadonlyRowCost(row: Row, freightShare?: number) {
  const baseline = getPurchaseBaseline(row);
  const closedQty = Number(row.closedQty) || 0;
  const effectiveQty = Math.max(0, baseline.qty - closedQty);
  const goodsCost = closedQty > 0 ? roundMoney(baseline.unitPrice * effectiveQty) : baseline.goodsCost;
  let shippingFee = freightShare === undefined ? baseline.shippingFee : freightShare;
  if (closedQty > 0 && baseline.qty > 0) {
    shippingFee = roundMoney((shippingFee * effectiveQty) / baseline.qty);
  }
  const total = roundMoney(
    goodsCost + shippingFee - baseline.refundAmount + baseline.shippingRefund + baseline.adjustmentNet,
  );
  return { ...baseline, goodsCost, shippingFee, total, closedQty, effectiveQty };
}

function canCloseRemaining(row: Row): boolean {
  const status = String((row && row.statusText) || '').trim();
  if (['已入库', '已出库', '已作废', '已拒绝', '超时未响应', '已取消', '已关闭'].includes(status)) return false;
  return remainingReceiptQty(row) > 0;
}

const CLOSED_PURCHASE_STATUS = 80;

function isClosedPurchaseRow(row: Row): boolean {
  return String(row.status) === String(CLOSED_PURCHASE_STATUS) || String(row.statusText || '').trim() === '已关闭';
}

function rowStatusKey(row: Row): number | string {
  return isClosedPurchaseRow(row) ? CLOSED_PURCHASE_STATUS : row.status;
}

function canClosePurchase(row: Row): boolean {
  return ['已拒绝', '超时未响应'].includes(String((row && row.statusText) || '').trim());
}

function remainingReceiptQty(row: Row): number {
  const wh = getEarliestWarehouseInfo(row);
  const qty = Number(row && row.purchaseQty) || 0;
  const received = Number(wh && wh.receiptQty) || 0;
  return Math.max(0, qty - received);
}

function getRowUnitPrice(row: Row): number | null {
  const po = row.purchaseOrder || {};
  const qty = Number(row.purchaseQty) || 0;
  const rawUnit = Number(po.unitPrice);
  if (rawUnit > 0) return roundMoney(rawUnit);
  const rawGoods = Number(po.goodsCost);
  if (qty > 0 && rawGoods > 0) return roundMoney(rawGoods / qty);
  const rawAmount = Number(po.orderAmount);
  if (qty > 0 && rawAmount > 0) return roundMoney(rawAmount / qty);
  return null;
}

function getRowPurchaseTime(row: Row): number {
  const po = row.purchaseOrder || {};
  const raw = po.orderDate || po.createdAt || po.payTime;
  const ms = raw ? new Date(raw).getTime() : NaN;
  return Number.isNaN(ms) ? 0 : ms;
}

/* ---------- 时间与字段辅助 ---------- */
function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function parseTime(value: any): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatNow(): string {
  return parseTime(new Date().toISOString());
}

function normalizeMultilineSearchValue(value: string): string {
  if (!value) return '';
  return String(value)
    .split(/[\r\n,\s]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .join(',');
}

function getIntlLogisticsList(row: Row): any[] {
  if (!row) return [];
  const keys = ['internationalLogisticsList', 'internationalLogisticses', 'internationalLogistics'];
  for (const key of keys) {
    const val = row[key];
    if (Array.isArray(val) && val.length) return val.filter(Boolean);
    if (val && !Array.isArray(val) && typeof val === 'object') return [val];
  }
  return [];
}

function getIntlLogisticsTime(item: any): number {
  if (!item) return Infinity;
  const time = item.deliveryDate || item.applyTrackNoDate || item.shipTime || item.submitDate || item.createdAt || item.createTime;
  if (!time) return Infinity;
  const ms = new Date(time).getTime();
  return Number.isNaN(ms) ? Infinity : ms;
}

function getEarliestIntlLogistics(row: Row): any {
  const list = getIntlLogisticsList(row);
  if (!list.length) return null;
  if (list.length === 1) return list[0];
  return list.slice().sort((a, b) => getIntlLogisticsTime(a) - getIntlLogisticsTime(b))[0];
}

function getEarliestWarehouseInfo(row: Row) {
  const base: Record<string, any> = {
    receiptStatus: null,
    receiptQty: 0,
    deliveryStatus: null,
    deliveryQty: 0,
    deliveryAt: null,
    receiptAt: null,
    signedAt: null,
  };
  if (!row) return base;
  const intl = getEarliestIntlLogistics(row);
  const hasInfo = !!(
    intl &&
    (intl.receiptStatus != null ||
      intl.deliveryStatus != null ||
      intl.receiptQty != null ||
      intl.deliveryQty != null ||
      intl.deliveryAt ||
      intl.receiptAt ||
      intl.warehouseInfo)
  );
  const wh = (intl && intl.warehouseInfo) || {};
  if (hasInfo) {
    return {
      receiptStatus: intl.receiptStatus != null ? intl.receiptStatus : wh.receiptStatus != null ? wh.receiptStatus : row.receiptStatus,
      receiptQty: intl.receiptQty != null ? intl.receiptQty : wh.receiptQty != null ? wh.receiptQty : row.receiptQty,
      deliveryStatus: intl.deliveryStatus != null ? intl.deliveryStatus : wh.deliveryStatus != null ? wh.deliveryStatus : row.deliveryStatus,
      deliveryQty: intl.deliveryQty != null ? intl.deliveryQty : wh.deliveryQty != null ? wh.deliveryQty : row.deliveryQty,
      deliveryAt: intl.deliveryAt || wh.deliveryAt || row.deliveryAt,
      receiptAt: intl.receiptAt || wh.receiptAt || row.receiptAt,
      signedAt: intl.signedAt || wh.signedAt || (row.purchaseOrder && row.purchaseOrder.signedAt),
    };
  }
  return {
    receiptStatus: row.receiptStatus,
    receiptQty: row.receiptQty,
    deliveryStatus: row.deliveryStatus,
    deliveryQty: row.deliveryQty,
    deliveryAt: row.deliveryAt,
    receiptAt: row.receiptAt,
    signedAt: row.purchaseOrder && row.purchaseOrder.signedAt,
  };
}

function receiptStatusLabel(value: any): string {
  const map: Record<string, string> = { 0: '未入库', 1: '部分入库', 2: '全部入库' };
  return map[String(value)] !== undefined ? map[String(value)] : value != null && value !== '' ? String(value) : '-';
}

function deliveryStatusLabel(value: any): string {
  const map: Record<string, string> = { 0: '未出库', 1: '部分出库', 2: '全部出库' };
  return map[String(value)] !== undefined ? map[String(value)] : value != null && value !== '' ? String(value) : '-';
}

function platformStatusInfo(row: Row): { label: string; cls: string } {
  const status = row.saleOrder && row.saleOrder.orderStatus;
  const found = ORDER_STATUS_LIST.find((item) => String(item.value) === String(status));
  if (!found) return { label: '-', cls: '' };
  return { label: found.label, cls: found.statusClass || 'is-accent' };
}

function purchaseStatusTagTone(statusText: string): string {
  const map: Record<string, string> = {
    待确认: 'warn',
    待发货: 'orange',
    运输中: 'blue',
    已签收待入库: 'blue',
    已入库: 'success',
    已出库: 'success',
    已拒绝: 'danger',
    超时未响应: 'danger',
    已取消: 'gray',
    已作废: 'gray',
    已关闭: 'gray',
  };
  return map[statusText] || 'gray';
}

const PURCHASE_STATUS_TONE: Record<number, string> = {
  1: 'warn',
  2: 'orange',
  3: 'orange',
  4: 'blue',
  5: 'blue',
  6: 'success',
  7: 'success',
  8: 'success',
  9: 'gray',
  10: 'gray',
  11: 'warn',
  12: 'danger',
  13: 'gray',
};

function purchaseOrderStatusInfo(row: Row): { label: string; tone: string } {
  const found = PURCHASE_STATUS_LIST.find((item) => String(item.value) === String(row.purchaseStatus));
  if (!found) return { label: '-', tone: 'gray' };
  return { label: found.label, tone: PURCHASE_STATUS_TONE[found.value] || 'gray' };
}

function platformStatusTagTone(cls: string): string {
  if (cls === 'status-yellow') return 'warn';
  if (cls === 'status-red') return 'danger';
  if (cls === 'status-green') return 'success';
  if (cls === 'status-gray') return 'gray';
  return 'orange';
}

function intlStatusLabel(item: any): string {
  if (!item || item.logisticsStatus == null || item.logisticsStatus === '') return '-';
  const found = NODE_TYPES_OPTIONS.find((n) => String(n.value) === String(item.logisticsStatus));
  return found ? found.label : '-';
}

function supplyStatusLabel(value: any): string {
  const map: Record<string, string> = { 0: '待确认', 1: '已确认', 2: '已发货', 3: '已拒绝', 4: '超时未响应', 5: '买家已取消', 6: '已作废', 7: '已关闭' };
  return map[String(value)] !== undefined ? map[String(value)] : '-';
}

function shipMethodLabel(row: Row): string {
  const method = row.supplierShipRecord && row.supplierShipRecord.shipMethod;
  if (method === 1) return '快递';
  if (method === 2) return '货拉拉';
  if (method === 3) return '自送';
  return '-';
}

function shipMethodDetail(row: Row): string {
  const record: any = row.supplierShipRecord;
  if (!record) return '';
  if (record.shipMethod === 1) {
    return [record.expressCompany, record.trackingNo].filter(Boolean).join(' ');
  }
  if (record.shipMethod === 2 || record.shipMethod === 3) {
    const contact = [record.contactName, record.contactPhone].filter(Boolean).join(' ');
    return [contact, record.plateNo].filter(Boolean).join(' · ');
  }
  return '';
}

function printLabelText(row: Row): string {
  if (row.isPrintLabel === 0) return '未打印';
  if (row.isPrintLabel === 1) return '已打印';
  return '-';
}

function decodeHtmlEntities(text: any): string {
  return String(text || '')
    .replace(/&#0*39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function resolveProductVarietals(row: Row): { label: string; value: string }[] {
  const source = Array.isArray(row.saleSkuVarietals) ? row.saleSkuVarietals.filter(Boolean) : [];
  if (source.length) return source;
  const fallback: { label: string; value: string }[] = [];
  if (row.saleItemSku) fallback.push({ label: 'SKU编码', value: String(row.saleItemSku) });
  const title = decodeHtmlEntities(row.saleItemName || row.saleItemTitle || '');
  if (title) fallback.push({ label: '商品名称', value: title });
  if (!fallback.length && row.saleItemCode) fallback.push({ label: '商品编码', value: String(row.saleItemCode) });
  if (!fallback.length && row.saleOrderNo) fallback.push({ label: '平台订单号', value: String(row.saleOrderNo) });
  return fallback;
}

function matchSearchField(row: Row, type: string): string[] {
  const po = row.purchaseOrder || {};
  switch (type) {
    case 'purchaseOrderNo':
      return [po.orderNo || ''];
    case 'saleOrderNo':
      return [row.saleOrderNo || ''];
    case 'domesticShippingNo':
      return [po.shippingNo || ''];
    case 'internationalShippingNo':
      return getIntlLogisticsList(row).map((item) => String(item.trackingNo || ''));
    case 'platformOrderNo':
    default:
      return [po.platformOrderNo || ''];
  }
}

function inDateRange(value: any, range: string[]): boolean {
  if (!range || !range[0] && !range[1]) return true;
  if (!value) return false;
  const day = String(value).slice(0, 10);
  const start = range[0] || '';
  const end = range[1] || '';
  if (start && day < start) return false;
  if (end && day > end) return false;
  return true;
}

/* ---------- 小组件 ---------- */
function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  className = '',
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  className?: string;
}) {
  return (
    <span
      className={`pt-checkbox${checked ? ' is-checked' : ''}${indeterminate ? ' is-indeterminate' : ''} ${className}`}
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      onClick={(event) => {
        event.stopPropagation();
        onChange();
      }}
    >
      {checked ? (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.2 6.2l2.6 2.6L9.8 3.6" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : indeterminate ? (
        <span className="pt-checkbox-minus" />
      ) : null}
    </span>
  );
}

const TOAST_ICONS: Record<ToastType, React.ReactNode> = {
  success: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#67c23a" />
      <path d="M4.2 8.2l2.6 2.6L11.8 5.6" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  error: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#f56c6c" />
      <path d="M5 5l6 6M11 5l-6 6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  warning: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#e6a23c" />
      <path d="M8 4.2v5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="11.4" r="1" fill="#fff" />
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#909399" />
      <path d="M8 7.2v4.4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="4.8" r="1" fill="#fff" />
    </svg>
  ),
};

const TAB_PATH_FIRST_FILL =
  'M0 10 C0 4 4 0 10 0 H278 C302 0 316 5 326 14 L354 36 C366 44 378 48 400 48 H0 Z';
const TAB_PATH_OTHER_FILL =
  'M0 48 C22 48 34 44 46 36 L74 14 C84 5 98 0 122 0 H278 C302 0 316 5 326 14 L354 36 C366 44 378 48 400 48 H0 Z';
const TAB_PATH_FIRST_STROKE =
  'M0 10 C0 4 4 0 10 0 H278 C302 0 316 5 326 14 L354 36 C366 44 378 48 400 48';
const TAB_PATH_OTHER_STROKE =
  'M0 48 C22 48 34 44 46 36 L74 14 C84 5 98 0 122 0 H278 C302 0 316 5 326 14 L354 36 C366 44 378 48 400 48';

export default function PurchaseOrderTrackingPage() {
  const { page, setPage } = useHashPage(ROUTE);
  const [trackingPreset, setTrackingPreset] = useState<{ searchType: string; searchValue: string; key: number } | null>(
    null,
  );
  const [managementPreset, setManagementPreset] = useState<{ orderNo: string; key: number } | null>(null);
  const presetSeq = useRef(0);
  const [inoutOrders, setInoutOrders] = useState<PurchaseOrder[]>(() => clonePurchaseOrders());
  const [inoutRecords, setInoutRecords] = useState<InOutRecord[]>(() => buildSeedInOutRecords(clonePurchaseOrders()));
  const [inoutDetailPoId, setInoutDetailPoId] = useState<number | null>(null);

  // 标注运行时 1.0.19 的 :host 重置会把标注层压到弹窗遮罩下方，这里在宿主 shadowRoot 内补规则把标注层抬高
  useEffect(() => {
    const ensureAnnotationLayer = () => {
      const host = document.getElementById('__axhub_annotation_host__');
      const root = host?.shadowRoot;
      if (!root || root.getElementById('annotation-host-layer-fix')) return false;
      const style = document.createElement('style');
      style.id = 'annotation-host-layer-fix';
      style.textContent =
        ':host { all: initial !important; display: block !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important; pointer-events: none !important; }';
      root.appendChild(style);
      return true;
    };
    if (!ensureAnnotationLayer()) {
      const timer = window.setInterval(() => {
        if (ensureAnnotationLayer()) window.clearInterval(timer);
      }, 200);
      const observer = new MutationObserver(() => {
        ensureAnnotationLayer();
      });
      observer.observe(document.documentElement, { childList: true });
      return () => {
        window.clearInterval(timer);
        observer.disconnect();
      };
    }
    return undefined;
  }, []);

  const handleNavigate = (title: string) => {
    setInoutDetailPoId(null);
    if (title === '采购单管理') {
      setManagementPreset(null);
      setPage('purchase-order-management');
    }
    else if (title === '收货地址管理') setPage('shipping-address-management');
    else if (title === '手工采购' || title === '补录采购单') setPage('virtual-purchase-orders');
    else if (title === '采购报表') setPage('purchase-report');
    else if (title === '出入库管理') setPage('inbound-outbound-management');
    else if (title === '采购单跟踪') {
      setTrackingPreset(null);
      setPage('purchase-order-tracking');
    }
  };

  const handleInoutInbound = (
    poId: number,
    entries: { lineId: string; qty: number; remark: string }[],
    source: '手动登记' | '扫码入库',
    operator: string,
  ) => {
    const result = registerInbound(inoutOrders, inoutRecords, poId, entries, source, operator);
    setInoutOrders(result.orders);
    setInoutRecords(result.records);
  };

  const externalInoutDetailPo =
    page === 'inbound-outbound-management' && inoutDetailPoId != null
      ? inoutOrders.find((item) => item.id === inoutDetailPoId)
      : undefined;

  const handleTrackFromManagement = (orderNo: string) => {
    presetSeq.current += 1;
    setTrackingPreset({ searchType: 'purchaseOrderNo', searchValue: orderNo, key: presetSeq.current });
    setPage('purchase-order-tracking');
  };

  const handleMaintainFromTracking = (orderNo: string) => {
    presetSeq.current += 1;
    setManagementPreset({ orderNo, key: presetSeq.current });
    setPage('purchase-order-management');
  };

  return (
    <>
      {page === 'purchase-order-management' ? (
        <PurchaseManagementPage
          key={managementPreset ? `management-preset-${managementPreset.key}` : 'management-default'}
          onNavigate={handleNavigate}
          onTrackOrder={handleTrackFromManagement}
          presetOrderNo={managementPreset?.orderNo}
        />
      ) : page === 'shipping-address-management' ? (
        <AddressPage onNavigate={handleNavigate} />
      ) : page === 'virtual-purchase-orders' ? (
        <VirtualPurchasePage onNavigate={handleNavigate} />
      ) : page === 'purchase-report' ? (
        <ReportPage onNavigate={handleNavigate} />
      ) : page === 'inbound-outbound-management' ? (
        <InboundOutboundPage
          orders={inoutOrders}
          records={inoutRecords}
          setOrders={setInoutOrders}
          setRecords={setInoutRecords}
          onNavigate={handleNavigate}
        />
      ) : (
        <TrackingPage
          key={trackingPreset ? `tracking-preset-${trackingPreset.key}` : 'tracking-default'}
          onNavigate={handleNavigate}
          onMaintainCost={handleMaintainFromTracking}
          presetSearch={trackingPreset}
        />
      )}
      {externalInoutDetailPo ? (
        <PoDetailDialog
          key={externalInoutDetailPo.id}
          po={externalInoutDetailPo}
          onClose={() => setInoutDetailPoId(null)}
          setOrders={setInoutOrders}
          onInbound={handleInoutInbound}
          onOpenInbound={() => handleNavigate('出入库管理')}
        />
      ) : null}
      <AnnotationViewer
        source={annotationSourceDocument as unknown as AnnotationSourceDocument}
        options={{
          currentPageId: page,
          onDirectoryRoute: (node) => {
            if (typeof node.route === 'string' && /^[a-z0-9-]+$/u.test(node.route)) {
              setInoutDetailPoId(null);
              setPage(node.route);
            }
          },
          toolbarEdge: 'right',
          showToolbar: true,
          showThemeToggle: true,
          showColorFilter: true,
          emptyWhenNoData: true,
        }}
      />
    </>
  );
}

function TrackingPage({
  onNavigate,
  onMaintainCost,
  presetSearch,
}: {
  onNavigate: (title: string) => void;
  onMaintainCost: (orderNo: string) => void;
  presetSearch?: { searchType: string; searchValue: string } | null;
}) {
  const [rows, setRows] = useState<Row[]>(() => cloneRows());
  const [params, setParams] = useState<QueryParams>(() => {
    const base = createDefaultParams();
    if (presetSearch && SEARCH_TYPE_OPTIONS.some((opt) => opt.value === presetSearch.searchType)) {
      return {
        ...base,
        searchType: presetSearch.searchType,
        searchValue: normalizeMultilineSearchValue(presetSearch.searchValue),
      };
    }
    return base;
  });
  const [dateRange1, setDateRange1] = useState<string[]>([]);
  const [dateRange2, setDateRange2] = useState<string[]>([]);
  const [dateRange3, setDateRange3] = useState<string[]>([]);
  const [queryExpanded, setQueryExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectAllLoading, setSelectAllLoading] = useState(false);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [crossPageActive, setCrossPageActive] = useState(false);
  const [excludedIds, setExcludedIds] = useState<number[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [platformOrderEdit, setPlatformOrderEdit] = useState<{ rowId: number; value: string } | null>(null);
  const [jumpText, setJumpText] = useState('');

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);
  const toastSeq = useRef(0);
  const loadingTimer = useRef<number | null>(null);
  const actionTimer = useRef<number | null>(null);

  const [editTargetId, setEditTargetId] = useState<number | null>(null);
  const [editData, setEditData] = useState<EditDialogData | null>(null);
  const [editKey, setEditKey] = useState(0);
  const [costLogs, setCostLogs] = useState<Record<string, EditLog[]>>({});
  const [closeRemainState, setCloseRemainState] = useState<{
    key: number;
    rowId: number;
    orderNo: string;
    productTitle: string;
    sku: string;
    qty: number;
  } | null>(null);
  const [traceState, setTraceState] = useState<{ title: string; steps: TraceStep[]; loading: boolean } | null>(null);
  const [batchSearchOpen, setBatchSearchOpen] = useState(false);
  const [batchSearchKey, setBatchSearchKey] = useState(0);
  const protoState = useProtoDevState<Record<string, unknown>>();
  const exportSourcePage = resolveExportSourcePage(protoState.export_source_page);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportCreatedOpen, setExportCreatedOpen] = useState(false);
  const [voidState, setVoidState] = useState<{ key: number; ids: number[]; orderNo: string } | null>(null);
  const [closePurchaseState, setClosePurchaseState] = useState<{
    key: number;
    rowId: number;
    orderNo: string;
    supplierName: string;
    statusText: string;
  } | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const seedFreightMap = useMemo(() => {
    const seedRecords = createPurchaseRecords();
    const seedWaybills = createSeedWaybills(createPurchaseRecords());
    const allocations = buildWaybillAllocations(seedWaybills, seedRecords);
    const map = new Map<string, number>();
    allocations.forEach((allocation) => {
      allocation.entries.forEach((entry) => {
        map.set(entry.goodsKey, roundMoney((map.get(entry.goodsKey) || 0) + entry.share));
      });
    });
    return map;
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
      if (actionTimer.current) window.clearTimeout(actionTimer.current);
    },
    [],
  );

  const notify = useCallback((type: ToastType, text: string) => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, type, text });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const copyValue = useCallback(
    (value: any) => {
      const text = String(value || '');
      if (!text || text === '-') return;
      const fallbackCopy = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        } catch {
          // ignore
        }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          () => notify('success', `已复制：${text}`),
          () => {
            fallbackCopy();
            notify('success', `已复制：${text}`);
          },
        );
      } else {
        fallbackCopy();
        notify('success', `已复制：${text}`);
      }
    },
    [notify],
  );

  /* ---------- 过滤 ---------- */
  const matchesNonStatus = useCallback(
    (row: Row): boolean => {
      const po = row.purchaseOrder || {};
      if (params.platformCode && po.platformCode !== params.platformCode) return false;
      if (params.saleOrderStatus !== '' && params.saleOrderStatus !== undefined && params.saleOrderStatus !== null) {
        if (String(row.saleOrder && row.saleOrder.orderStatus) !== String(params.saleOrderStatus)) return false;
      }
      if (params.purchaseStatus !== '' && params.purchaseStatus !== undefined && params.purchaseStatus !== null) {
        if (String(row.purchaseStatus) !== String(params.purchaseStatus)) return false;
      }
      if (params.payStatus !== '' && params.payStatus !== undefined && params.payStatus !== null) {
        if (String(po.payStatus) !== String(params.payStatus)) return false;
      }
      if (params.shippingStatus && params.shippingStatus.length) {
        const hit = params.shippingStatus.some((st) => String(st) === String(row.status));
        if (!hit) return false;
      }
      if (params.buyerAccountId !== undefined && params.buyerAccountId !== '' && params.buyerAccountId !== null) {
        const acc = PURCHASE_ACCOUNTS.find((a) => String(a.id) === String(params.buyerAccountId));
        if (!acc || String(po.buyerAccount || '') !== acc.name) return false;
      }
      if (params.purchaseAccountId !== undefined && params.purchaseAccountId !== '' && params.purchaseAccountId !== null) {
        if (String(po.purchaseAccountId || 0) !== String(params.purchaseAccountId)) return false;
      }
      if (params.deliveryStatus !== undefined && params.deliveryStatus !== '' && params.deliveryStatus !== null) {
        if (String(row.deliveryStatus) !== String(params.deliveryStatus)) return false;
      }
      if (params.receiptStatus !== undefined && params.receiptStatus !== '' && params.receiptStatus !== null) {
        if (String(row.receiptStatus) !== String(params.receiptStatus)) return false;
      }
      const normalizedSearch = normalizeMultilineSearchValue(params.searchValue);
      if (normalizedSearch) {
        const terms = normalizedSearch.split(',').map((t) => t.toLowerCase());
        const fields = matchSearchField(row, params.searchType).map((v) => v.toLowerCase());
        const fuzzy = terms.length === 1;
        const hit = terms.some((term) => fields.some((field) => (fuzzy ? field.includes(term) : field === term)));
        if (!hit) return false;
      }
      if (dateRange1.length && !inDateRange(row.saleOrder && row.saleOrder.payDate, dateRange1)) return false;
      if (dateRange2.length && !inDateRange(po.signedAt, dateRange2)) return false;
      if (dateRange3.length && !inDateRange(getEarliestWarehouseInfo(row).deliveryAt || row.deliveryAt, dateRange3)) return false;
      return true;
    },
    [params.platformCode, params.saleOrderStatus, params.purchaseStatus, params.payStatus, params.shippingStatus, params.buyerAccountId, params.purchaseAccountId, params.deliveryStatus, params.receiptStatus, params.searchType, params.searchValue, dateRange1, dateRange2, dateRange3],
  );

  const nonStatusRows = useMemo(() => rows.filter(matchesNonStatus), [rows, matchesNonStatus]);

  const statusOptions = useMemo(() => {
    const options = BASE_STATUS_OPTIONS.map((opt) => ({
      status: opt.status,
      label: opt.label,
      value: nonStatusRows.filter((row) => String(rowStatusKey(row)) === String(opt.status)).length,
    }));
    const allCount = nonStatusRows.length;
    return [{ status: '' as const, label: '全部', value: allCount }, ...options];
  }, [nonStatusRows]);

  const filteredRows = useMemo(() => {
    if (params.status === '') return nonStatusRows;
    return nonStatusRows.filter((row) => String(rowStatusKey(row)) === String(params.status));
  }, [nonStatusRows, params.status]);

  const total = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));
  const currentPage = Math.min(params.pageIndex, totalPages);
  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * params.pageSize;
    return filteredRows.slice(start, start + params.pageSize);
  }, [filteredRows, currentPage, params.pageSize]);

  useEffect(() => {
    if (params.pageIndex > totalPages) {
      setParams((prev) => ({ ...prev, pageIndex: totalPages }));
    }
  }, [params.pageIndex, totalPages]);

  /* ---------- 选择逻辑 ---------- */
  const effectiveSelectedCount = crossPageActive ? Math.max(0, total - excludedIds.length) : selectedIds.length;

  const effectiveSelectedIds = useMemo(() => {
    if (crossPageActive) {
      const excluded = new Set(excludedIds);
      return filteredRows.filter((row) => !excluded.has(row.id)).map((row) => row.id);
    }
    return selectedIds;
  }, [crossPageActive, excludedIds, filteredRows, selectedIds]);

  const isCurrentPageFullySelected = useMemo(() => {
    if (!pageRows.length) return false;
    if (crossPageActive) return pageRows.every((row) => !excludedIds.includes(row.id));
    const set = new Set(selectedIds);
    return pageRows.every((row) => set.has(row.id));
  }, [pageRows, crossPageActive, excludedIds, selectedIds]);

  const isHeaderAllSelected = isCurrentPageFullySelected;
  const isHeaderIndeterminate = useMemo(() => {
    if (!pageRows.length || isCurrentPageFullySelected) return false;
    if (crossPageActive) {
      const selectedCount = pageRows.filter((row) => !excludedIds.includes(row.id)).length;
      return selectedCount > 0 && selectedCount < pageRows.length;
    }
    const set = new Set(selectedIds);
    const count = pageRows.filter((row) => set.has(row.id)).length;
    return count > 0 && count < pageRows.length;
  }, [pageRows, isCurrentPageFullySelected, crossPageActive, excludedIds, selectedIds]);

  const showCrossPageOption = crossPageActive || isCurrentPageFullySelected;
  const excludedCount = excludedIds.length;

  const resetSelectionState = useCallback(() => {
    setSelectedIds([]);
    setCrossPageActive(false);
    setExcludedIds([]);
    setSelectAllLoading(false);
  }, []);

  const clearSelection = useCallback(() => {
    resetSelectionState();
  }, [resetSelectionState]);

  const syncSelectedFromCrossPage = useCallback(
    (nextExcluded: number[]) => {
      const excluded = new Set(nextExcluded);
      setSelectedIds(filteredRows.filter((row) => !excluded.has(row.id)).map((row) => row.id));
    },
    [filteredRows],
  );

  const activateCrossPageSelect = useCallback(() => {
    if (!total) {
      notify('warning', '暂无数据');
      return;
    }
    setSelectAllLoading(true);
    window.setTimeout(() => {
      setSelectAllLoading(false);
      setCrossPageActive(true);
      setExcludedIds([]);
      const allIds = filteredRows.map((row) => row.id);
      setSelectedIds(allIds);
    }, 320);
  }, [total, filteredRows, notify]);

  const deactivateCrossPage = useCallback(() => {
    const excluded = new Set(excludedIds);
    const currentPageIds = pageRows.filter((row) => !excluded.has(row.id)).map((row) => row.id);
    setCrossPageActive(false);
    setExcludedIds([]);
    setSelectedIds(currentPageIds);
  }, [excludedIds, pageRows]);

  const handleCrossPageToggle = useCallback(() => {
    if (selectAllLoading) return;
    if (crossPageActive) deactivateCrossPage();
    else activateCrossPageSelect();
  }, [selectAllLoading, crossPageActive, deactivateCrossPage, activateCrossPageSelect]);

  const handleRowCheckbox = useCallback(
    (row: Row) => {
      if (crossPageActive) {
        if (excludedIds.includes(row.id)) {
          const next = excludedIds.filter((id) => id !== row.id);
          setExcludedIds(next);
          syncSelectedFromCrossPage(next);
        } else {
          const next = [...excludedIds, row.id];
          setExcludedIds(next);
          syncSelectedFromCrossPage(next);
        }
        return;
      }
      setSelectedIds((prev) => (prev.includes(row.id) ? prev.filter((id) => id !== row.id) : [...prev, row.id]));
    },
    [crossPageActive, excludedIds, syncSelectedFromCrossPage],
  );

  const selectAllCurrentPage = useCallback(
    (select: boolean) => {
      if (crossPageActive) {
        if (select) {
          const pageIds = pageRows.map((row) => row.id);
          const next = excludedIds.filter((id) => !pageIds.includes(id));
          setExcludedIds(next);
          syncSelectedFromCrossPage(next);
        } else {
          const pageIds = pageRows.map((row) => row.id);
          const next = [...excludedIds, ...pageIds.filter((id) => !excludedIds.includes(id))];
          setExcludedIds(next);
          syncSelectedFromCrossPage(next);
        }
        return;
      }
      if (select) {
        setSelectedIds((prev) => {
          const set = new Set(prev);
          pageRows.forEach((row) => set.add(row.id));
          return Array.from(set);
        });
      } else {
        const pageIds = pageRows.map((row) => row.id);
        setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
      }
    },
    [crossPageActive, pageRows, excludedIds, syncSelectedFromCrossPage],
  );

  const handleHeaderCheckboxClick = useCallback(() => {
    if (crossPageActive) {
      if (isHeaderAllSelected || isHeaderIndeterminate || isCurrentPageFullySelected) {
        resetSelectionState();
      } else {
        selectAllCurrentPage(true);
      }
      return;
    }
    const target = !!isHeaderIndeterminate || !isHeaderAllSelected;
    selectAllCurrentPage(target);
  }, [crossPageActive, isHeaderAllSelected, isHeaderIndeterminate, isCurrentPageFullySelected, resetSelectionState, selectAllCurrentPage]);

  /* ---------- 刷新列表（模拟加载） ---------- */
  const reloadList = useCallback(() => {
    setLoading(true);
    if (loadingTimer.current) window.clearTimeout(loadingTimer.current);
    loadingTimer.current = window.setTimeout(() => setLoading(false), 220);
  }, []);

  const handleQuery = useCallback(() => {
    setParams((prev) => ({ ...prev, pageIndex: 1 }));
    resetSelectionState();
    reloadList();
  }, [resetSelectionState, reloadList]);

  const switchOrderStatus = useCallback(
    (status: number | '') => {
      setParams((prev) => ({ ...prev, status, shippingStatus: [], pageIndex: 1 }));
      resetSelectionState();
      setExpandedId(null);
      reloadList();
    },
    [resetSelectionState, reloadList],
  );

  const resetQuery = useCallback(() => {
    setDateRange1([]);
    setDateRange2([]);
    setDateRange3([]);
    setParams(createDefaultParams());
    resetSelectionState();
    setExpandedId(null);
    reloadList();
  }, [resetSelectionState, reloadList]);

  /* ---------- 行操作 ---------- */
  const refreshAfterBatch = useCallback(
    (clearSelectionToo = true) => {
      if (clearSelectionToo) resetSelectionState();
      setExpandedId(null);
      reloadList();
    },
    [resetSelectionState, reloadList],
  );

  const applyRowsUpdate = useCallback((ids: number[], updater: (row: Row) => Row) => {
    const idSet = new Set(ids);
    setRows((prev) => prev.map((row) => (idSet.has(row.id) ? updater({ ...row, purchaseOrder: { ...(row.purchaseOrder || {}) }, saleOrder: { ...(row.saleOrder || {}) } }) : row)));
  }, []);

  const startPlatformOrderEdit = useCallback((row: Row) => {
    const po = row.purchaseOrder || {};
    setPlatformOrderEdit({ rowId: row.id, value: String(po.platformOrderNo || '') });
  }, []);

  const savePlatformOrderEdit = useCallback(() => {
    if (!platformOrderEdit) return;
    const value = platformOrderEdit.value.trim();
    if (!value) {
      notify('warning', '请输入采购单号');
      return;
    }
    applyRowsUpdate([platformOrderEdit.rowId], (target) => ({
      ...target,
      purchaseOrder: { ...(target.purchaseOrder || {}), platformOrderNo: value },
    }));
    setPlatformOrderEdit(null);
    notify('success', '修改成功，正在同步订单信息…');
    if (actionTimer.current) window.clearTimeout(actionTimer.current);
    actionTimer.current = window.setTimeout(() => {
      notify('success', '同步成功');
    }, 900);
  }, [platformOrderEdit, applyRowsUpdate, notify]);

  const handleVoid = useCallback(
    (row?: Row) => {
      const ids = row ? [row.id] : effectiveSelectedIds;
      if (!ids.length) return;
      const orderNo = row ? String((row.purchaseOrder && row.purchaseOrder.orderNo) || '') : '';
      setVoidState({ key: Date.now(), ids, orderNo });
    },
    [effectiveSelectedIds],
  );

  const confirmVoid = useCallback(
    (reason: string) => {
      if (!voidState) return;
      applyRowsUpdate(voidState.ids, (target) => ({
        ...target,
        status: 4,
        statusText: '已作废',
        voidReason: reason,
      }));
      setVoidState(null);
      notify('success', '作废成功');
      refreshAfterBatch();
    },
    [voidState, applyRowsUpdate, notify, refreshAfterBatch],
  );

  const handleClosePurchase = useCallback((row: Row) => {
    const po = row.purchaseOrder || {};
    setClosePurchaseState({
      key: Date.now(),
      rowId: row.id,
      orderNo: String(po.orderNo || ''),
      supplierName: String(po.supplierName || ''),
      statusText: String(row.statusText || ''),
    });
  }, []);

  const confirmClosePurchase = useCallback(() => {
    if (!closePurchaseState) return;
    applyRowsUpdate([closePurchaseState.rowId], (target) => {
      const prevStatus = String(target.statusText || '').trim();
      const closedReason = prevStatus === '已拒绝' ? '供应商已拒绝' : '供应商超时未响应';
      return {
        ...target,
        status: CLOSED_PURCHASE_STATUS,
        statusText: '已关闭',
        supplyStatus: 7,
        closedReason,
        updatedAt: formatNow(),
      };
    });
    setClosePurchaseState(null);
    notify('success', '已关闭采购单');
    refreshAfterBatch();
  }, [closePurchaseState, applyRowsUpdate, notify, refreshAfterBatch]);

  const handleReinvite = useCallback(
    (row?: Row) => {
      const ids = row ? [row.id] : effectiveSelectedIds;
      if (!ids.length) return;
      const eligibleIds = ids.filter((id) => {
        const target = rows.find((item) => item.id === id);
        const status = Number(target && target.supplyStatus);
        return status === 3 || status === 4;
      });
      if (!eligibleIds.length) {
        notify('warning', '仅供应商已拒绝或超时未响应的采购单可重新邀约');
        return;
      }
      applyRowsUpdate(eligibleIds, (target) => ({
        ...target,
        status: 0,
        statusText: '待确认',
        supplyStatus: 0,
        rejectReason: '',
      }));
      notify('success', '已重新邀约供应商');
      refreshAfterBatch();
    },
    [effectiveSelectedIds, rows, applyRowsUpdate, notify, refreshAfterBatch],
  );

  const handleReceipt = useCallback(
    (row?: Row) => {
      const ids = row ? [row.id] : effectiveSelectedIds;
      if (!ids.length) return;
      const eligibleIds = ids.filter((id) => {
        const target = rows.find((item) => item.id === id);
        return !!target && ['待确认', '待发货', '运输中', '已签收待入库'].includes(String(target.statusText || '').trim());
      });
      if (!eligibleIds.length) {
        notify('warning', '仅待确认、待发货、运输中、已签收待入库的采购单可入库');
        return;
      }
      applyRowsUpdate(eligibleIds, (target) => ({
        ...target,
        status: 40,
        statusText: '已入库',
        receiptStatus: 2,
        receiptQty: target.purchaseQty || 0,
        receiptAt: formatNow(),
      }));
      notify('success', '入库成功');
      refreshAfterBatch();
    },
    [effectiveSelectedIds, applyRowsUpdate, notify, refreshAfterBatch],
  );

  const handleDelivery = useCallback(
    (row?: Row) => {
      const ids = row ? [row.id] : effectiveSelectedIds;
      if (!ids.length) return;
      const eligibleIds = ids.filter((id) => {
        const target = rows.find((item) => item.id === id);
        return !!target && String(target.statusText || '').trim() === '已入库';
      });
      if (!eligibleIds.length) {
        notify('warning', '仅已入库的采购单可出库');
        return;
      }
      applyRowsUpdate(eligibleIds, (target) => ({
        ...target,
        status: 50,
        statusText: '已出库',
        deliveryStatus: 2,
        deliveryQty: target.purchaseQty || 0,
        deliveryAt: formatNow(),
      }));
      notify('success', '出库成功');
      refreshAfterBatch();
    },
    [effectiveSelectedIds, applyRowsUpdate, notify, refreshAfterBatch],
  );

  const openCloseRemain = useCallback((row: Row) => {
    const po = row.purchaseOrder || {};
    setCloseRemainState({
      key: Date.now(),
      rowId: row.id,
      orderNo: String(po.orderNo || ''),
      productTitle: String(row.saleItemName || row.saleItemTitle || '-'),
      sku: String(row.saleItemSku || row.purchaseItemSku || ''),
      qty: remainingReceiptQty(row),
    });
  }, []);

  const confirmCloseRemain = useCallback(
    (payload: { reason: string; remark: string; qty: number }) => {
      if (!closeRemainState) return;
      const { rowId, qty } = closeRemainState;
      const reasonText =
        payload.reason === '其他' && payload.remark.trim() ? `其他：${payload.remark.trim()}` : payload.reason;
      applyRowsUpdate([rowId], (target) => ({
        ...target,
        statusText: '已关闭',
        closedQty: qty,
        closedReason: reasonText,
        updatedAt: formatNow(),
      }));
      setCloseRemainState(null);
      notify('success', `已关闭剩余 ${qty} 件`);
    },
    [closeRemainState, applyRowsUpdate, notify],
  );

  const handlePay = useCallback(
    (row: Row) => {
      const po = row.purchaseOrder || {};
      if (!po.purchaseId) return;
      notify('success', '支付页面已打开，请在新窗口完成付款');
    },
    [notify],
  );

  /* ---------- 编辑 ---------- */
  const findLastPurchasePrice = useCallback(
    (row: Row): number | null => {
      const sku = String(row.saleItemSku || row.purchaseItemSku || '').trim();
      if (!sku) return null;
      const currentPurchaseId = Number((row.purchaseOrder && row.purchaseOrder.purchaseId) ?? row.purchaseId);
      const candidates = rows
        .filter((item) => item.id !== row.id)
        .filter(
          (item) => Number((item.purchaseOrder && item.purchaseOrder.purchaseId) ?? item.purchaseId) !== currentPurchaseId,
        )
        .filter((item) => String(item.saleItemSku || item.purchaseItemSku || '').trim() === sku)
        .filter((item) => !['已拒绝', '超时未响应', '已取消', '已作废'].includes(String(item.statusText || '')))
        .map((item) => ({ time: getRowPurchaseTime(item), price: getRowUnitPrice(item) }))
        .filter((item): item is { time: number; price: number } => item.price !== null && item.price > 0)
        .sort((a, b) => b.time - a.time);
      return candidates.length ? candidates[0].price : null;
    },
    [rows],
  );

  const buildEditData = useCallback((row: Row): EditDialogData => {
    const po = row.purchaseOrder || {};
    const isOfflineRow = po.platformCode === 'offline' || po.platformName === '线下采购';
    const syncQty = Number(row.purchaseQty) || 1;
    const syncedUnitPrice =
      Number(po.unitPrice) > 0
        ? Number(po.unitPrice)
        : Number(row.price) > 0
          ? Number(row.price)
          : Number(po.orderAmount) > 0
            ? Math.round((Number(po.orderAmount) / syncQty) * 100) / 100
            : 68;
    const onlineSyncData = isOfflineRow
      ? undefined
      : {
          unitPrice: syncedUnitPrice,
          purchaseQty: syncQty,
          shippingFee: Number(po.shippingFee) > 0 ? Number(po.shippingFee) : 8,
          refundAmount: Number(po.refundAmount) || 0,
          shippingRefund: Number(po.shippingRefund) || 0,
        };
    const readonlyCost = getReadonlyRowCost(
      row,
      seedFreightMap.get(`${po.orderNo || ''}-${row.id}`),
    );
    return {
      costSnapshot: {
        goodsCost: readonlyCost.goodsCost,
        shippingFee: readonlyCost.shippingFee,
        refundAmount: readonlyCost.refundAmount,
        shippingRefund: readonlyCost.shippingRefund,
        adjustmentNet: readonlyCost.adjustmentNet,
        total: readonlyCost.total,
      },
      id: po.purchaseId ?? row.purchaseId,
      purchaseOrderNo: po.orderNo || '',
      supplierName: po.supplierName || '',
      statusText: row.statusText || '',
      supplyStatus: row.supplyStatus,
      platformCode: po.platformCode || '',
      platformName: po.platformName || '',
      platformOrderNo: po.platformOrderNo || po.orderNo || '',
      buyerAccount: po.buyerAccount || '',
      purchaseAccountId: po.purchaseAccountId ? Number(po.purchaseAccountId) : '',
      purchaseAccountName: po.purchaseAccountName || '',
      orderAmount: po.orderAmount === null || po.orderAmount === undefined ? '' : po.orderAmount,
      goodsCost: po.goodsCost === null || po.goodsCost === undefined ? '' : po.goodsCost,
      unitPrice: po.unitPrice === null || po.unitPrice === undefined ? '' : po.unitPrice,
      shippingFee: po.shippingFee === null || po.shippingFee === undefined ? '' : po.shippingFee,
      refundAmount: po.refundAmount === null || po.refundAmount === undefined ? '' : po.refundAmount,
      shippingRefund: po.shippingRefund === null || po.shippingRefund === undefined ? '' : po.shippingRefund,
      adjustments: Array.isArray(po.adjustments) ? po.adjustments : undefined,
      onlineSynced: po.amountSynced === true,
      onlineSyncData,
      shippingNo: po.shippingNo || '',
      remark: row.purchaseRemark || '',
      purchaseQty: row.purchaseQty === null || row.purchaseQty === undefined ? '' : row.purchaseQty,
      productImage: row.image || '',
      productTitle: row.saleItemName || row.saleItemTitle || '-',
      saleItemSku: row.saleItemSku || row.purchaseItemSku || '',
      saleOrderNo: row.saleOrderNo || '',
      lastPurchasePrice: findLastPurchasePrice(row),
    };
  }, [findLastPurchasePrice, seedFreightMap]);

  const openEditDialog = useCallback(
    (row: Row) => {
      setEditTargetId(row.id);
      setEditData(buildEditData(row));
      setEditKey((k) => k + 1);
    },
    [buildEditData],
  );

  const editRow = useMemo(() => rows.find((row) => row.id === editTargetId) || null, [rows, editTargetId]);

  const buildLogs = useCallback(
    (data: EditDialogData): EditLog[] => {
      const row = editRow || rows.find((r) => (r.purchaseOrder && r.purchaseOrder.purchaseId) === data.id) || null;
      const po = (row && row.purchaseOrder) || {};
      const operator = (row && row.userNickname) || po.userNickname || '李灿荣';
      const persisted = costLogs[String(data.id)] || [];
      const logs: EditLog[] = [];
      if (po.createdAt) {
        logs.push({
          createdAt: po.createdAt,
          actionText: '创建采购单',
          operateName: operator,
          content: `创建采购单 ${po.orderNo || ''}，平台订单号 ${row && row.saleOrderNo ? row.saleOrderNo : '-'}`,
        });
      }
      if (po.shippingNo) {
        logs.push({
          createdAt: new Date(new Date(po.createdAt || Date.now()).getTime() + 3600000).toISOString(),
          actionText: '填写物流单号',
          operateName: operator,
          content: `国内运单号更新为 ${po.shippingNo}`,
        });
      }
      if (row && row.deliveryAt) {
        logs.push({
          createdAt: row.deliveryAt,
          actionText: '确认出库',
          operateName: operator,
          content: `采购单出库 ${row.deliveryQty || row.purchaseQty || 0} 件`,
        });
      }
      const hasAdjustLog = persisted.some((log) => log.actionText === '修正金额');
      if (row && !hasAdjustLog) {
        const baseline = getPurchaseBaseline(row);
        if (baseline.adjustments.length) {
          const baseTotal = roundMoney(baseline.total - baseline.adjustmentNet);
          logs.push({
            createdAt: po.updatedAt || new Date().toISOString(),
            actionText: '修正金额',
            operateName: operator,
            content: `修正项：${formatAdjustmentItems(baseline.adjustments)}（合计 ${fmtSignedMoney(baseline.adjustmentNet)}）；修正金额 ¥ 0.00 → ${fmtSignedMoney(baseline.adjustmentNet)}；采购总额 ${fmtMoney(baseTotal)} → ${fmtMoney(baseline.total)}`,
          });
        }
      }
      logs.push(...persisted);
      return logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },
    [editRow, rows, costLogs],
  );

  const submitEditForm = useCallback(
    (payload: EditSubmitPayload) => {
      if (!payload.id) {
        notify('error', '缺少采购单ID');
        return;
      }
      const targetId = editTargetId;
      setRows((prev) =>
        prev.map((row) => {
          const po = row.purchaseOrder || {};
          if (Number(po.purchaseId ?? row.purchaseId) !== Number(payload.id) && row.id !== targetId) return row;
          const nextPo = { ...po };
          if (Number(po.purchaseId ?? row.purchaseId) === Number(payload.id)) {
            nextPo.platformCode = payload.platformCode;
            nextPo.platformName = payload.platformName;
            nextPo.buyerAccount = payload.buyerAccount;
            nextPo.platformOrderNo = payload.platformOrderNo;
            nextPo.purchaseAccountId = payload.purchaseAccountId === '' ? 0 : payload.purchaseAccountId;
            nextPo.purchaseAccountName = payload.purchaseAccountName;
            nextPo.updatedAt = new Date().toISOString();
          }
          const nextRow: Row = { ...row, purchaseOrder: nextPo, purchaseRemark: payload.remark };
          return nextRow;
        }),
      );
      notify('success', '保存成功');
      setEditData(null);
      setEditTargetId(null);
      reloadList();
    },
    [editTargetId, notify, reloadList],
  );

  /* ---------- 物流轨迹 ---------- */
  const handleLogisticsTrace = useCallback(
    (row: Row) => {
      const po = row.purchaseOrder || {};
      if (po.platformCode === 'offline') {
        notify('error', '线下采购暂无法提供物流轨迹');
        return;
      }
      const intl = getEarliestIntlLogistics(row);
      const billNo = (intl && intl.trackingNo) || po.shippingNo || '';
      const baseTime = new Date(po.orderDate || po.createdAt || Date.now()).getTime();
      const steps: TraceStep[] = [];
      if (intl && intl.trackingNo) {
        const make = (offsetHours: number, remark: string) => ({
          acceptTime: parseTime(new Date(baseTime + offsetHours * 3600000).toISOString()),
          remark,
        });
        steps.push(
          { ...make(44, `【广州市】快件已到达 ${intl.shippingChannelName || '国际转运中心'}，等待航班起运`), _order: 3 } as any,
          { ...make(26, `【深圳市】快件已离开 深圳国际转运中心，发往 广州国际交换站`), _order: 2 } as any,
          { ...make(9, `【深圳市】物流商已收货，运单号 ${billNo}`), _order: 1 } as any,
        );
        if (po.shippingNo) {
          steps.push({ ...make(2, `【深圳市】国内快件已签收，快递单号 ${po.shippingNo}`), _order: 0 } as any);
        }
        steps.sort((a: any, b: any) => b._order - a._order);
        steps.forEach((step: any) => delete step._order);
      }
      setTraceState({
        title: billNo ? `${billNo}-物流轨迹` : '物流轨迹',
        steps,
        loading: false,
      });
    },
    [notify],
  );

  /* ---------- 批量查找 ---------- */
  const openBatchSearchDialog = useCallback(() => {
    setBatchSearchKey((k) => k + 1);
    setBatchSearchOpen(true);
  }, []);

  const confirmBatchSearch = useCallback(
    (payload: { searchType: string; searchValue: string }) => {
      setBatchSearchOpen(false);
      const normalized = normalizeMultilineSearchValue(payload.searchValue);
      if (!normalized) return;
      setParams((prev) => ({
        ...prev,
        searchType: payload.searchType || 'platformOrderNo',
        searchValue: normalized,
        pageIndex: 1,
      }));
      resetSelectionState();
      reloadList();
    },
    [resetSelectionState, reloadList],
  );

  /* ---------- 导出 ---------- */
  const handleExport = useCallback(() => {
    setExportOpen(true);
  }, []);

  /* ---------- 分页 ---------- */
  const goPage = (page: number) => {
    const target = Math.min(Math.max(1, page), totalPages);
    setParams((prev) => ({ ...prev, pageIndex: target }));
  };

  const submitJump = () => {
    const num = Number(String(jumpText).trim());
    if (Number.isFinite(num) && num >= 1) {
      goPage(Math.floor(num));
      setJumpText('');
    }
  };

  const pagerItems = useMemo(() => {
    const pages = totalPages;
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
    const list: (number | string)[] = [1];
    if (currentPage > 4) list.push('prev-more');
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(pages - 1, currentPage + 1);
    for (let p = start; p <= end; p += 1) list.push(p);
    if (currentPage < pages - 3) list.push('next-more');
    list.push(pages);
    return list;
  }, [totalPages, currentPage]);

  const isRowExcluded = (row: Row) => crossPageActive && excludedIds.includes(row.id);
  const isRowSelected = (row: Row) => {
    if (crossPageActive) return !excludedIds.includes(row.id);
    return selectedIds.includes(row.id);
  };

  const platformSelectOptions: SelectOption[] = PRODUCT_SOURCES.map((s) => ({ label: s.name, value: s.code }));
  const orderStatusSelectOptions: SelectOption[] = ORDER_STATUS_LIST.map((s) => ({ label: s.label, value: s.value }));
  const firstRejectRowId = pageRows.find((row) => row.statusText === '已拒绝')?.id;
  const accountSelectOptions: SelectOption[] = PURCHASE_ACCOUNTS.map((a) => ({ label: a.name, value: a.id }));
  const purchaseAccountSelectOptions: SelectOption[] = PURCHASE_ACCOUNTS.map((a) => ({ label: a.platformUserName, value: a.id }));
  const payStatusOptions: SelectOption[] = [
    { label: '全部', value: '' },
    { label: '已付款', value: 1 },
    { label: '未付款', value: 0 },
  ];
  const deliveryStatusOptions: SelectOption[] = [
    { label: '未出库', value: 0 },
    { label: '部分出库', value: 1 },
    { label: '全部出库', value: 2 },
  ];
  const receiptStatusOptions: SelectOption[] = [
    { label: '未入库', value: 0 },
    { label: '部分入库', value: 1 },
    { label: '全部入库', value: 2 },
  ];
  const pageSizeOptions: SelectOption[] = [
    { label: '10条/页', value: 10 },
    { label: '20条/页', value: 20 },
    { label: '50条/页', value: 50 },
  ];

  const updateParam = (key: keyof QueryParams, value: any) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="hd-page pt-page">
      <TopBar activeMenu="采购" onNavigate={onNavigate} />
      <div className="pt-body">
        <div className="pt-breadcrumb">
          <span className="crumb-link">采购</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-link">采购管理</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">采购单跟踪</span>
        </div>

        <div className="commodity-page logistics-page">
          <div className="products-card">
            <div className="order-status-tabs commodity-tabs pt-tracking-tabs no-copy">
              <div className="tabs-track">
                {statusOptions.map((tab, index) => {
                  const active = String(params.status) === String(tab.status);
                  const isFirst = index === 0;
                  return (
                    <div
                      key={String(tab.status)}
                      className={`tab-item${active ? ' active' : ''}${isFirst ? ' is-first' : ''}`}
                      onClick={() => switchOrderStatus(tab.status as any)}
                    >
                      {active ? (
                        <svg className="tab-shape" viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true">
                          <defs>
                            <linearGradient id={`ptTabStroke-${index}`} x1="0" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
                              {!isFirst ? <stop offset="0%" stopColor="#f5c4a0" stopOpacity="0" /> : null}
                              {!isFirst ? <stop offset="16%" stopColor="#f5c4a0" stopOpacity="1" /> : null}
                              {isFirst ? <stop offset="0%" stopColor="#f5c4a0" stopOpacity="1" /> : null}
                              <stop offset="84%" stopColor="#f5c4a0" stopOpacity="1" />
                              <stop offset="100%" stopColor="#f5c4a0" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          <path fill="#fff" d={isFirst ? TAB_PATH_FIRST_FILL : TAB_PATH_OTHER_FILL} />
                          <path
                            fill="none"
                            stroke={`url(#ptTabStroke-${index})`}
                            strokeWidth="1"
                            vectorEffect="non-scaling-stroke"
                            d={isFirst ? TAB_PATH_FIRST_STROKE : TAB_PATH_OTHER_STROKE}
                          />
                        </svg>
                      ) : null}
                      {active ? (
                        <span className="tab-icon" aria-hidden="true">
                          <svg width="24" height="24" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="10" fill="#fff1e5" />
                            <circle cx="12" cy="12" r="6" fill="#ff781f" />
                          </svg>
                        </span>
                      ) : null}
                      <span className="tab-title">
                        {tab.label}（{tab.value}）
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="logistics-body">
              <div className="page-query-form search-form">
                <div className="page-query-form__primary">
                  <div className="page-query-form__fields">
                    <div className="pt-form-row">
                      <div className="pt-query-item">
                        <Select
                          value={params.searchType}
                          options={SEARCH_TYPE_OPTIONS}
                          placeholder="请选择查询条件"
                          width={140}
                          onChange={(v) => updateParam('searchType', String(v))}
                        />
                      </div>
                      <div className="pt-query-item">
                        <div className="pt-input-wrap pt-search-input" style={{ width: 180 }}>
                          <input
                            className="pt-input"
                            placeholder={`请输入${SEARCH_TYPE_OPTIONS.find((item) => item.value === params.searchType)?.label || '关键字'}`}
                            value={params.searchValue}
                            onChange={(event) => updateParam('searchValue', event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') handleQuery();
                            }}
                          />
                          {params.searchValue ? (
                            <span
                              className="pt-input-clear"
                              role="button"
                              title="清空"
                              onClick={() => updateParam('searchValue', '')}
                            >
                              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                                <circle cx="6" cy="6" r="6" fill="#c0c4cc" />
                                <path d="M4 4l4 4M8 4l-4 4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
                              </svg>
                            </span>
                          ) : null}
                          <button
                            type="button"
                            className="pt-search-zoom"
                            title="批量查找"
                            aria-label="批量查找"
                            onClick={openBatchSearchDialog}
                          >
                            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
                              <path d="M9.5 2.5H13.5V6.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M13.5 2.5L9.2 6.8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                              <path d="M6.5 13.5H2.5V9.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                              <path d="M2.5 13.5L6.8 9.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                            </svg>
                          </button>
                        </div>
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">采购渠道</span>
                        <Select
                          value={params.platformCode === undefined ? '' : params.platformCode}
                          options={platformSelectOptions}
                          placeholder="请选择"
                          width={140}
                          clearable
                          onChange={(v) => updateParam('platformCode', v === '' ? undefined : v)}
                        />
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">平台订单状态</span>
                        <Select
                          value={params.saleOrderStatus}
                          options={orderStatusSelectOptions}
                          placeholder="请选择"
                          width={140}
                          clearable
                          onChange={(v) => updateParam('saleOrderStatus', v === '' ? '' : v)}
                        />
                      </div>
                      <button
                        type="button"
                        className="query-expand-btn"
                        onClick={() => setQueryExpanded((v) => !v)}
                      >
                        <span>{queryExpanded ? '收起' : '展开'}</span>
                        <svg width="12" height="12" viewBox="0 0 12 12" style={{ transform: queryExpanded ? 'rotate(180deg)' : 'none' }} aria-hidden="true">
                          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="page-query-form__actions">
                    <button type="button" className="pt-btn pt-btn--primary pt-btn--search" onClick={handleQuery}>
                      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                        <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        <path d="M9.2 9.2L12.4 12.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                      </svg>
                      <span>搜索</span>
                    </button>
                    <button type="button" className="pt-btn" onClick={resetQuery}>
                      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                        <path d="M11.8 6.2A5 5 0 1 1 10 2.6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                        <path d="M10.4 1v2.6H7.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span>重置</span>
                    </button>
                    <button type="button" className="pt-btn cm-btn-ghost" onClick={handleExport}>导出</button>
                  </div>
                </div>

                {queryExpanded ? (
                  <div className="page-query-form__more">
                    <div className="pt-form-row">
                      <div className="pt-query-item">
                        <span className="pt-query-label">买手号</span>
                        <Select
                          value={params.buyerAccountId === undefined ? '' : params.buyerAccountId}
                          options={accountSelectOptions}
                          placeholder="请选择"
                          width={140}
                          clearable
                          filterable
                          onChange={(v) => updateParam('buyerAccountId', v === '' ? undefined : v)}
                        />
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">采购账号</span>
                        <Select
                          value={params.purchaseAccountId === undefined ? '' : params.purchaseAccountId}
                          options={purchaseAccountSelectOptions}
                          placeholder="请选择"
                          width={140}
                          clearable
                          filterable
                          onChange={(v) => updateParam('purchaseAccountId', v === '' ? undefined : v)}
                        />
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">付款状态</span>
                        <Select
                          value={params.payStatus}
                          options={payStatusOptions}
                          placeholder="请选择"
                          width={140}
                          clearable
                          onChange={(v) => updateParam('payStatus', v === '' ? '' : v)}
                        />
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">付款时间</span>
                        <DateRange value={dateRange1} onChange={setDateRange1} width={300} />
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">签收时间</span>
                        <DateRange value={dateRange2} onChange={setDateRange2} width={300} />
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">出库日期</span>
                        <DateRange value={dateRange3} onChange={setDateRange3} width={300} />
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">出库状态</span>
                        <Select
                          value={params.deliveryStatus === undefined ? '' : params.deliveryStatus}
                          options={deliveryStatusOptions}
                          placeholder="请选择"
                          width={140}
                          clearable
                          onChange={(v) => updateParam('deliveryStatus', v === '' ? undefined : v)}
                        />
                      </div>
                      <div className="pt-query-item">
                        <span className="pt-query-label">入库状态</span>
                        <Select
                          value={params.receiptStatus === undefined ? '' : params.receiptStatus}
                          options={receiptStatusOptions}
                          placeholder="请选择"
                          width={140}
                          clearable
                          onChange={(v) => updateParam('receiptStatus', v === '' ? undefined : v)}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="procurement-logistics-table-wrapper">
                {showCrossPageOption ? (
                  <div className="cross-page-select-float">
                    <span
                      className={`header-select-all-trigger${selectAllLoading ? ' is-loading' : ''}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleCrossPageToggle();
                      }}
                    >
                      <Checkbox checked={crossPageActive} onChange={handleCrossPageToggle} className="header-select-all-checkbox" />
                    </span>
                    <span
                      className={`cross-page-select-label${selectAllLoading ? ' is-loading' : ''}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleCrossPageToggle();
                      }}
                    >
                      跨页全选 {total} 项
                    </span>
                    {crossPageActive && excludedCount > 0 ? (
                      <span className="excluded-count-tip">已排除 {excludedCount} 项</span>
                    ) : null}
                    {effectiveSelectedCount > 0 ? (
                      <span
                        className="cross-page-clear-selection"
                        onClick={(event) => {
                          event.stopPropagation();
                          clearSelection();
                        }}
                      >
                        取消选中
                      </span>
                    ) : null}
                  </div>
                ) : null}

                <div className="pt-table-scroll">
                  <table className="order-list-table pt-table">
                    <colgroup>
                      <col style={{ width: 1 }} />
                      <col style={{ width: 50 }} />
                      <col style={{ width: 200 }} />
                      <col style={{ width: 200 }} />
                      <col style={{ width: 200 }} />
                      <col style={{ width: 180 }} />
                      <col style={{ width: 200 }} />
                      <col style={{ width: 200 }} />
                      <col style={{ width: 180 }} />
                      <col style={{ width: 120 }} />
                      <col style={{ width: 200 }} />
                      <col style={{ width: 200 }} />
                      <col style={{ width: 160 }} />
                      <col style={{ width: 180 }} />
                      <col style={{ width: 120 }} />
                      <col style={{ width: 120 }} />
                      <col style={{ width: 140 }} />
                      <col style={{ width: 80 }} />
                      <col style={{ width: 80 }} />
                      <col style={{ width: 180 }} />
                      <col style={{ width: 130 }} />
                    </colgroup>
                    <thead>
                      <tr>
                        <th className="pt-th-expand" />
                        <th className="is-center selection-column-cell">
                          <span
                            className="header-select-all-trigger"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleHeaderCheckboxClick();
                            }}
                          >
                            <Checkbox
                              checked={isHeaderAllSelected}
                              indeterminate={isHeaderIndeterminate}
                              onChange={handleHeaderCheckboxClick}
                              className="header-select-all-checkbox"
                            />
                          </span>
                        </th>
                        <th>采购单号</th>
                        <th>平台订单号</th>
                        <th>线上产品编码</th>
                        <th>平台产品信息</th>
                        <th>采购渠道</th>
                        <th>采购渠道订单号</th>
                        <th>采购货品信息</th>
                        <th>
                          <div>采购成本</div>
                          <div>RMB</div>
                        </th>
                        <th>国内快递跟踪</th>
                        <th>国际物流跟踪</th>
                        <th>采购账号信息</th>
                        <th>采购时间</th>
                        <th className="is-center">供应商名称</th>
                        <th className="is-center">供应商确认状态</th>
                        <th className="is-center">国内物流签收时间</th>
                        <th className="is-center">发货方式</th>
                        <th className="is-center">发货标签</th>
                        <th>出入库时间</th>
                        <th>出入库信息</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((row) => {
                        const po = row.purchaseOrder || {};
                        const pStatus = platformStatusInfo(row);
                        const channelStatus = purchaseOrderStatusInfo(row);
                        const intl = getEarliestIntlLogistics(row);
                        const wh = getEarliestWarehouseInfo(row);
                        const expanded = expandedId === row.id;
                        const selected = isRowSelected(row);
                        const excluded = isRowExcluded(row);
                        const varietals: any[] = resolveProductVarietals(row);
                        const rejectReason = String((row as any).rejectReason || '').trim();
                        const voidReason = String((row as any).voidReason || '').trim();
                        const closedQty = Number(row.closedQty) || 0;
                        const closedReason = String(row.closedReason || '').trim();
                        const closedReasonText =
                          closedQty > 0
                            ? `关闭原因：${closedReason || '-'}，少发 ${closedQty} 件`
                            : closedReason
                              ? `关闭原因：${closedReason}`
                              : '';
                        const purchaseStatusReason = rejectReason
                          ? `拒绝原因：${rejectReason}`
                          : voidReason
                            ? `作废原因：${voidReason}`
                            : closedReasonText;
                        const platformStatusReason = String(
                          (row as any).platformReason || (row as any).platformStatusReason || (po as any).closeReason || '',
                        ).trim();
                        const purchaseSkuInfo: any[] = Array.isArray(row.purchaseSkuInfo) ? row.purchaseSkuInfo : [];
                        const isOfflinePurchase = po.platformCode === 'offline' || po.platformName === '线下采购';
                        const rowCost = getReadonlyRowCost(row, seedFreightMap.get(`${po.orderNo || ''}-${row.id}`));
                        const canClose = canCloseRemaining(row);
                        return (
                          <React.Fragment key={row.id}>
                            <tr
                              className={`pt-row${excluded ? ' row-selection-excluded' : ''}`}
                              onClick={() => {
                                setExpandedId((prev) => (prev === row.id ? null : row.id));
                              }}
                            >
                              <td className="pt-td-expand" />
                              <td className="is-center selection-column-cell" onClick={(event) => event.stopPropagation()}>
                                <Checkbox checked={selected} onChange={() => handleRowCheckbox(row)} />
                              </td>
                              <td>
                                <span
                                  className={`pt-copy-pill${po.platformOrderNo ? '' : ' is-empty'}`}
                                  role="button"
                                  tabIndex={po.platformOrderNo ? 0 : -1}
                                  title={po.platformOrderNo ? '点击复制' : undefined}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    copyValue(po.platformOrderNo);
                                  }}
                                  onKeyDown={(event) => {
                                    if (po.platformOrderNo && (event.key === 'Enter' || event.key === ' ')) {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      copyValue(po.platformOrderNo);
                                    }
                                  }}
                                >
                                  <span className="pt-copy-pill__text">{po.platformOrderNo || '-'}</span>
                                  {po.platformOrderNo ? <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" /> : null}
                                </span>
                                {row.statusText ? (
                                  <div
                                    className={`pt-status-tag pt-status-tag--${purchaseStatusTagTone(row.statusText)}${purchaseStatusReason ? ' has-reason' : ''}`}
                                    data-annotation-id={row.id === firstRejectRowId ? 'purchase-status-mapping' : undefined}
                                    tabIndex={purchaseStatusReason ? 0 : undefined}
                                  >
                                    {row.statusText}
                                    {purchaseStatusReason ? (
                                      <>
                                        <CircleAlert size={12} className="pt-status-tag__warn" aria-hidden="true" />
                                        <span className="pt-status-tag__tip" role="tooltip">{purchaseStatusReason}</span>
                                      </>
                                    ) : null}
                                  </div>
                                ) : null}
                                {!row.statusText && pStatus.label !== '-' ? <span className="pt-code-align-spacer" aria-hidden="true" /> : null}
                              </td>
                              <td>
                                <span
                                  className={`pt-copy-pill${row.saleOrderNo ? '' : ' is-empty'}`}
                                  role="button"
                                  tabIndex={row.saleOrderNo ? 0 : -1}
                                  title={row.saleOrderNo ? '点击复制' : undefined}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    copyValue(row.saleOrderNo);
                                  }}
                                  onKeyDown={(event) => {
                                    if (row.saleOrderNo && (event.key === 'Enter' || event.key === ' ')) {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      copyValue(row.saleOrderNo);
                                    }
                                  }}
                                >
                                  <span className="pt-copy-pill__text">{row.saleOrderNo || '-'}</span>
                                  {row.saleOrderNo ? <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" /> : null}
                                </span>
                                {pStatus.label !== '-' ? (
                                  <div
                                    className={`pt-status-tag pt-status-tag--${platformStatusTagTone(pStatus.cls)}${platformStatusReason ? ' has-reason' : ''}`}
                                    tabIndex={platformStatusReason ? 0 : undefined}
                                  >
                                    {pStatus.label}
                                    {platformStatusReason ? (
                                      <>
                                        <CircleAlert size={12} className="pt-status-tag__warn" aria-hidden="true" />
                                        <span className="pt-status-tag__tip" role="tooltip">{platformStatusReason}</span>
                                      </>
                                    ) : null}
                                  </div>
                                ) : null}
                                {pStatus.label === '-' && row.statusText ? <span className="pt-code-align-spacer" aria-hidden="true" /> : null}
                              </td>
                              <td>
                                <span
                                  className={`pt-copy-pill${row.saleItemCode ? '' : ' is-empty'}`}
                                  role="button"
                                  tabIndex={row.saleItemCode ? 0 : -1}
                                  title={row.saleItemCode ? '点击复制' : undefined}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    copyValue(row.saleItemCode);
                                  }}
                                  onKeyDown={(event) => {
                                    if (row.saleItemCode && (event.key === 'Enter' || event.key === ' ')) {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      copyValue(row.saleItemCode);
                                    }
                                  }}
                                >
                                  <span className="pt-copy-pill__text">{row.saleItemCode || '-'}</span>
                                  {row.saleItemCode ? <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" /> : null}
                                </span>
                                {row.statusText || pStatus.label !== '-' ? <span className="pt-code-align-spacer" aria-hidden="true" /> : null}
                              </td>
                              <td>
                                {row.image ? (
                                  <img
                                    className="pt-thumb"
                                    src={row.image}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      setPreviewSrc(row.image);
                                    }}
                                  />
                                ) : null}
                                {varietals.length ? (
                                  <div>
                                    {varietals.map((item: any, idx: number) => (
                                      <div
                                        key={idx}
                                        className={item.label === '商品名称' ? 'pt-varietal-title' : undefined}
                                        title={item.label === '商品名称' ? item.value : undefined}
                                      >
                                        {item.label}:<b>{item.value}</b>
                                      </div>
                                    ))}
                                  </div>
                                ) : null}
                              </td>
                              <td>
                                <div className="pt-platform-cell">
                                  <span className="pt-platform-name">{(po.platformName || '-') as any}</span>
                                </div>
                              </td>
                              <td>
                                <div className="pt-platform-cell">
                                  {po.platformCode === '1688' || po.platformName === '1688' ? (
                                    platformOrderEdit && platformOrderEdit.rowId === row.id ? (
                                      <div
                                        className="pt-platform-order-edit"
                                        onClick={(event) => event.stopPropagation()}
                                        onKeyDown={(event) => event.stopPropagation()}
                                      >
                                        <input
                                          className="pt-platform-order-input"
                                          autoFocus
                                          value={platformOrderEdit.value}
                                          placeholder="请输入单号"
                                          aria-label="1688 采购单号"
                                          onChange={(event) =>
                                            setPlatformOrderEdit((prev) => (prev ? { ...prev, value: event.target.value } : prev))
                                          }
                                          onKeyDown={(event) => {
                                            if (event.key === 'Enter') {
                                              event.preventDefault();
                                              savePlatformOrderEdit();
                                            } else if (event.key === 'Escape') {
                                              event.preventDefault();
                                              setPlatformOrderEdit(null);
                                            }
                                          }}
                                        />
                                        <button
                                          type="button"
                                          className="pt-inline-icon-btn pt-inline-icon-btn--confirm"
                                          title="保存"
                                          aria-label="保存"
                                          onMouseDown={(event) => event.preventDefault()}
                                          onClick={(event) => {
                                            event.stopPropagation();
                                            savePlatformOrderEdit();
                                          }}
                                        >
                                          <Check size={13} />
                                        </button>
                                        <button
                                          type="button"
                                          className="pt-inline-icon-btn"
                                          title="取消"
                                          aria-label="取消"
                                          onMouseDown={(event) => event.preventDefault()}
                                          onClick={(event) => {
                                            event.stopPropagation();
                                            setPlatformOrderEdit(null);
                                          }}
                                        >
                                          <X size={13} />
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="pt-platform-order" onClick={(event) => event.stopPropagation()}>
                                        <span className={`pt-platform-order-pill${po.platformOrderNo ? '' : ' is-empty'}`}>
                                          <span
                                            className="pt-platform-order-copy"
                                            role="button"
                                            tabIndex={po.platformOrderNo ? 0 : -1}
                                            title={po.platformOrderNo ? `点击复制：${po.platformOrderNo}` : '未填写单号'}
                                            onClick={() => copyValue(po.platformOrderNo)}
                                            onKeyDown={(event) => {
                                              if (po.platformOrderNo && (event.key === 'Enter' || event.key === ' ')) {
                                                event.preventDefault();
                                                copyValue(po.platformOrderNo);
                                              }
                                            }}
                                          >
                                            <span className="pt-copy-pill__text pt-platform-order-text">
                                              <span className="pt-platform-order-label">订单号：</span>
                                              <span className="pt-platform-order-value">{po.platformOrderNo || '-'}</span>
                                            </span>
                                          </span>
                                          <span className="pt-platform-order-actions">
                                            {po.platformOrderNo ? (
                                              <>
                                                <button
                                                  type="button"
                                                  className="pt-platform-order-icon-btn"
                                                  title="复制单号"
                                                  aria-label="复制单号"
                                                  onClick={() => copyValue(po.platformOrderNo)}
                                                >
                                                  <Copy size={11} aria-hidden="true" />
                                                </button>
                                                <span className="pt-platform-order-sep" aria-hidden="true">|</span>
                                              </>
                                            ) : null}
                                            <button
                                              type="button"
                                              className="pt-platform-order-icon-btn"
                                              title="编辑单号"
                                              aria-label="编辑单号"
                                              onClick={() => startPlatformOrderEdit(row)}
                                            >
                                              <Pencil size={12} />
                                            </button>
                                          </span>
                                        </span>
                                      </div>
                                    )
                                  ) : (
                                    <span className="pt-platform-name">-</span>
                                  )}
                                  {channelStatus.label !== '-' ? (
                                    <div className={`pt-status-tag pt-status-tag--${channelStatus.tone}`}>{channelStatus.label}</div>
                                  ) : null}
                                </div>
                              </td>
                              <td>
                                {purchaseSkuInfo.length || row.purchaseItemImage ? (
                                  <div>
                                    {row.purchaseItemImage ? (
                                      <img
                                        className="pt-thumb"
                                        src={row.purchaseItemImage}
                                        alt=""
                                        referrerPolicy="no-referrer"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setPreviewSrc(row.purchaseItemImage);
                                        }}
                                      />
                                    ) : (
                                      <span className="pt-thumb-placeholder" role="img" aria-label="暂无采购商品图片">
                                        <ImageOff size={18} aria-hidden="true" />
                                      </span>
                                    )}
                                    {purchaseSkuInfo.length ? (
                                      <div>
                                        {purchaseSkuInfo.map((item: any, idx: number) => (
                                          <div key={idx}>
                                            {item.label}:<b>{item.value}</b>
                                          </div>
                                        ))}
                                      </div>
                                    ) : null}
                                  </div>
                                ) : (
                                  <div>-</div>
                                )}
                              </td>
                              <td>
                                <div>采购数量: {row.purchaseQty || '0'}</div>
                                <div>供货数量: {row.supplyQty || '0'}</div>
                                <div>商品成本: {fmtMoney(rowCost.goodsCost)}</div>
                                <div>采购运费: {fmtMoney(rowCost.shippingFee)}</div>
                                {rowCost.adjustmentNet !== 0 ? (
                                  <div>修正金额: {fmtSignedMoney(rowCost.adjustmentNet)}</div>
                                ) : null}
                                <div>采购总额: {fmtMoney(rowCost.total)}</div>
                                {closedQty > 0 ? (
                                  <div className="pt-cost-closed-note">
                                    已关闭：少发 {closedQty} 件（{closedReason || '-'}），商品成本按 {rowCost.effectiveQty} 件计
                                  </div>
                                ) : null}
                              </td>
                              <td>
                                <div>
                                  国内运单号:{' '}
                                  {po.shippingNo ? (
                                    <span
                                      className="pt-inline-copy"
                                      role="button"
                                      tabIndex={0}
                                      title="点击复制"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        copyValue(po.shippingNo);
                                      }}
                                      onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                          event.preventDefault();
                                          event.stopPropagation();
                                          copyValue(po.shippingNo);
                                        }
                                      }}
                                    >
                                      <span className="pt-inline-copy__text">{po.shippingNo}</span>
                                      <Copy size={11} className="pt-inline-copy__icon" aria-hidden="true" />
                                    </span>
                                  ) : (
                                    <span>-</span>
                                  )}
                                </div>
                                <div>
                                  国内包裹状态:{' '}
                                  <span className={`cell-value${row.statusText ? ' is-accent' : ''}`}>
                                    {row.statusText || '-'}
                                  </span>
                                </div>
                                <div>国内跟踪信息: {po.shippingTrace || '-'}</div>
                              </td>
                              <td>
                                <div>
                                  国际运单号:{' '}
                                  {intl && intl.trackingNo ? (
                                    <span
                                      className="pt-inline-copy"
                                      role="button"
                                      tabIndex={0}
                                      title="点击复制"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        copyValue(intl.trackingNo);
                                      }}
                                      onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                          event.preventDefault();
                                          event.stopPropagation();
                                          copyValue(intl.trackingNo);
                                        }
                                      }}
                                    >
                                      <span className="pt-inline-copy__text">{intl.trackingNo}</span>
                                      <Copy size={11} className="pt-inline-copy__icon" aria-hidden="true" />
                                    </span>
                                  ) : (
                                    <span>-</span>
                                  )}
                                </div>
                                <div>国际物流状态: {intlStatusLabel(intl)}</div>
                                <div>国际跟踪信息: {(intl && intl.trackingInfo) || '-'}</div>
                              </td>
                              <td>
                                <div>
                                  买手号:{' '}
                                  <span
                                    className={po.buyerAccount ? 'pt-copy' : ''}
                                    title={po.buyerAccount ? '点击复制' : undefined}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      copyValue(po.buyerAccount);
                                    }}
                                  >
                                    {po.buyerAccount || '-'}
                                  </span>
                                </div>
                                <div>
                                  采购账号:{' '}
                                  <span
                                    className={po.purchaseAccountName ? 'pt-copy' : ''}
                                    title={po.purchaseAccountName ? '点击复制' : undefined}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      copyValue(po.purchaseAccountName);
                                    }}
                                  >
                                    {po.purchaseAccountName || '-'}
                                  </span>
                                </div>
                                <div>采购员: {(row.userNickname || po.userNickname || '-') as any}</div>
                                <div>
                                  采购付款状态:{' '}
                                  <span className={po.payStatus === 0 ? 'red' : ''}>
                                    {po.payStatus === 1 ? '已付款' : '未付款'}
                                  </span>
                                </div>
                              </td>
                              <td>
                                <div>付款：{parseTime(row.saleOrder && row.saleOrder.payDate) || '-'}</div>
                                <div>采购：{parseTime(po.createdAt) || '-'}</div>
                                <div>提交：{parseTime(row.saleOrder && row.saleOrder.submitDate) || '-'}</div>
                              </td>
                              <td className="is-center">{(po.supplierName || '-') as any}</td>
                              <td className="is-center">{supplyStatusLabel(row.supplyStatus)}</td>
                              <td className="is-center">{parseTime(po.signedAt) || '-'}</td>
                              <td className="is-center">
                                <div>{shipMethodLabel(row)}</div>
                                {shipMethodDetail(row) ? (
                                  <div style={{ color: '#8c8c8c', fontSize: 12 }}>{shipMethodDetail(row)}</div>
                                ) : null}
                              </td>
                              <td className="is-center">{printLabelText(row)}</td>
                              <td>
                                <div>出库： {parseTime(wh.deliveryAt) || '-'}</div>
                                <div>入库： {parseTime(wh.receiptAt) || '-'}</div>
                                <div>签收： {parseTime(wh.signedAt) || '-'}</div>
                              </td>
                              <td>
                                <div>入库状态: {receiptStatusLabel(wh.receiptStatus)}</div>
                                <div>入库数量: {wh.receiptQty || '0'}</div>
                                <div>出库状态: {deliveryStatusLabel(wh.deliveryStatus)}</div>
                                <div>出库数量: {wh.deliveryQty || '0'}</div>
                              </td>
                            </tr>
                            {expanded ? (
                              <tr className="pt-expanded-row">
                                <td colSpan={21}>
                                  <div className="row-action-bar cm-row-actions">
                                    <button
                                      type="button"
                                      className="pt-action-btn"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        openEditDialog(row);
                                      }}
                                    >
                                      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                                        <path d="M8.2 1.6l2.2 2.2-6 6H2.2V7.6l6-6z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
                                      </svg>
                                      <span>编辑</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="pt-action-btn"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        handleDelivery(row);
                                      }}
                                    >
                                      出库
                                    </button>
                                    {po && po.payStatus === 0 ? (
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          handlePay(row);
                                        }}
                                      >
                                        付款
                                      </button>
                                    ) : null}
                                    {[3, 4].includes(Number(row.supplyStatus)) ? (
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          handleReinvite(row);
                                        }}
                                      >
                                        重新邀约
                                      </button>
                                    ) : null}
                                    {canClosePurchase(row) ? (
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          handleClosePurchase(row);
                                        }}
                                      >
                                        关闭采购
                                      </button>
                                    ) : null}
                                    <button
                                      type="button"
                                      className="pt-action-btn"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        handleVoid(row);
                                      }}
                                    >
                                      作废
                                    </button>
                                    <button
                                      type="button"
                                      className="pt-action-btn"
                                      onClick={(event) => {
                                        event.stopPropagation();
                                        handleReceipt(row);
                                      }}
                                    >
                                      入库
                                    </button>
                                    {canClose ? (
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          openCloseRemain(row);
                                        }}
                                      >
                                        关闭剩余
                                      </button>
                                    ) : null}
                                    {isOfflinePurchase ? null : (
                                      <button
                                        type="button"
                                        className="pt-action-btn"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          handleLogisticsTrace(row);
                                        }}
                                      >
                                        物流轨迹
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ) : null}
                          </React.Fragment>
                        );
                      })}
                      {pageRows.length === 0 ? (
                        <tr className="pt-empty-row">
                          <td colSpan={21}>
                            <div className="pt-empty">
                              <svg width="54" height="40" viewBox="0 0 54 40" aria-hidden="true">
                                <rect x="6" y="10" width="42" height="26" rx="4" fill="#f5f7fa" stroke="#dcdfe6" />
                                <path d="M6 18h42" stroke="#e4e7ed" />
                                <circle cx="12" cy="14" r="1.2" fill="#c0c4cc" />
                                <circle cx="17" cy="14" r="1.2" fill="#c0c4cc" />
                              </svg>
                              <div>暂无数据</div>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>

                  {loading ? (
                    <div className="pt-loading-mask">
                      <span className="pt-spinner" aria-hidden="true" />
                    </div>
                  ) : null}
                </div>

                <div className="table-footer">
                  <div className="table-footer__actions">
                    {effectiveSelectedCount > 0 ? (
                      <>
                        <span className="table-footer__selected">已选 {effectiveSelectedCount} 项</span>
                        <button type="button" className="pt-btn cm-btn-batch" onClick={() => handleVoid()}>
                          批量作废
                        </button>
                        <button type="button" className="pt-btn cm-btn-batch" onClick={() => handleReceipt()}>
                          批量入库
                        </button>
                        <button type="button" className="pt-btn cm-btn-batch" onClick={() => handleDelivery()}>
                          批量出库
                        </button>
                      </>
                    ) : null}
                  </div>
                  <div className="table-footer__pagination">
                    <div className="pt-pagination">
                      <span className="pt-pagination-total">共 {total} 条</span>
                      <Select
                        value={params.pageSize}
                        options={pageSizeOptions}
                        width={104}
                        onChange={(v) => {
                          setParams((prev) => ({ ...prev, pageSize: Number(v) || 10, pageIndex: 1 }));
                        }}
                      />
                      <button
                        type="button"
                        className="pt-page-btn pt-page-nav"
                        disabled={currentPage <= 1}
                        onClick={() => goPage(currentPage - 1)}
                        aria-label="上一页"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                          <path d="M7.5 2.5L4 6l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      {pagerItems.map((item) =>
                        typeof item === 'number' ? (
                          <button
                            type="button"
                            key={item}
                            className={`pt-page-btn${item === currentPage ? ' is-active' : ''}`}
                            onClick={() => goPage(item)}
                          >
                            {item}
                          </button>
                        ) : (
                          <span className="pt-page-more" key={item}>
                            …
                          </span>
                        ),
                      )}
                      <button
                        type="button"
                        className="pt-page-btn pt-page-nav"
                        disabled={currentPage >= totalPages}
                        onClick={() => goPage(currentPage + 1)}
                        aria-label="下一页"
                      >
                        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                          <path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <span className="pt-jump">
                        前往
                        <input
                          className="pt-jump-input"
                          value={jumpText}
                          onChange={(event) => setJumpText(event.target.value.replace(/[^\d]/g, ''))}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') submitJump();
                          }}
                          onBlur={submitJump}
                          aria-label="跳转页码"
                        />
                        页
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {editData ? (
        <EditDialog
          key={`edit-${editKey}`}
          data={editData}
          productSources={PRODUCT_SOURCES}
          purchaseAccountList={PURCHASE_ACCOUNTS}
          buildLogs={buildLogs}
          onClose={() => {
            setEditData(null);
            setEditTargetId(null);
          }}
          onSubmit={submitEditForm}
          onCopy={copyValue}
          onNotify={notify}
          onMaintainCost={onMaintainCost}
        />
      ) : null}

      {closeRemainState ? (
        <CloseRemainDialog
          key={closeRemainState.key}
          orderNo={closeRemainState.orderNo}
          productTitle={closeRemainState.productTitle}
          sku={closeRemainState.sku}
          qty={closeRemainState.qty}
          onClose={() => setCloseRemainState(null)}
          onConfirm={confirmCloseRemain}
        />
      ) : null}

      {closePurchaseState ? (
        <ClosePurchaseDialog
          key={closePurchaseState.key}
          orderNo={closePurchaseState.orderNo}
          supplierName={closePurchaseState.supplierName}
          statusLabel={closePurchaseState.statusText}
          onClose={() => setClosePurchaseState(null)}
          onConfirm={confirmClosePurchase}
        />
      ) : null}

      {traceState ? (
        <TraceDialog
          title={traceState.title}
          steps={traceState.steps}
          loading={traceState.loading}
          onClose={() => setTraceState(null)}
        />
      ) : null}

      {batchSearchOpen ? (
        <BatchSearchDialog
          key={batchSearchKey}
          searchTypeOptions={SEARCH_TYPE_OPTIONS}
          initialType={params.searchType}
          onCancel={() => setBatchSearchOpen(false)}
          onConfirm={confirmBatchSearch}
        />
      ) : null}

      <UnifiedExportDialog
        open={exportOpen}
        sourcePage={exportSourcePage}
        annotationId="export-dialog-mapped"
        onClose={() => setExportOpen(false)}
        onExported={() => {
          setExportOpen(false);
          setExportCreatedOpen(true);
        }}
        onNotify={notify}
      />

      {exportCreatedOpen ? <ExportCreatedDialog onClose={() => setExportCreatedOpen(false)} /> : null}

      {voidState ? (
        <VoidDialog
          key={voidState.key}
          count={voidState.ids.length}
          orderNo={voidState.orderNo}
          onClose={() => setVoidState(null)}
          onConfirm={confirmVoid}
        />
      ) : null}

      {previewSrc ? (
        <div className="pt-img-preview" onClick={() => setPreviewSrc(null)}>
          <img src={previewSrc} alt="" referrerPolicy="no-referrer" />
        </div>
      ) : null}

      {toast ? (
        <div className="pt-toast-wrap" key={`toast-${toast.id}`}>
          <div className={`pt-toast pt-toast--${toast.type}`}>
            {TOAST_ICONS[toast.type]}
            <span>{toast.text}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
