import {
  buildSeedPurchaseOrders,
  countsAsActual,
  type PurchaseOrder,
} from './purchaseManagement';

export type ReportSource = 'online' | 'invite' | 'manual';

export interface ReportRow {
  key: string;
  source: ReportSource;
  purchaseNo: string;
  platformOrderNo: string;
  productCode: string;
  skuSpec: string;
  purchaseQty: number;
  purchaseAmount: number;
  shippingFee: number;
  channel: string;
  channelOrderNo: string;
  supplierName: string;
  purchaseTime: string;
  domesticTrackingNo: string;
}

export const SOURCE_LABEL: Record<ReportSource, string> = {
  online: '线上采购',
  invite: '邀约采购',
  manual: '手工采购',
};

export const CHANNEL_OPTIONS = ['1688', '淘宝', '拼多多', '其他平台', '手工采购', '线下采购'];

const round2 = (value: number) => Math.round(value * 100) / 100;

function formatDateTime(value: string): string {
  const text = String(value || '').trim();
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2}))?/.exec(text);
  if (!match) return text.slice(0, 16);
  return `${match[1]} ${match[2]}:${match[3] || '00'}`;
}

function buildRows(orders: PurchaseOrder[]): ReportRow[] {
  const result: ReportRow[] = [];
  orders.forEach((po) => {
    if (po.voided) return;
    po.executions.forEach((exec) => {
      if (exec.status === 'void' || !countsAsActual(exec.status)) return;
      const validLines = exec.lines.filter((line) => !line.voided);
      if (!validLines.length) return;
      const totalQty = validLines.reduce((sum, line) => sum + line.qty, 0);
      const feeBase = exec.shippingFee || 0;
      let allocatedFee = 0;
      validLines.forEach((execLine, index) => {
        const detailLine = po.lines.find((line) => line.id === execLine.detailLineId);
        if (!detailLine) return;
        let fee: number;
        if (index === validLines.length - 1) {
          fee = round2(feeBase - allocatedFee);
        } else if (totalQty > 0) {
          fee = round2((feeBase * execLine.qty) / totalQty);
        } else {
          fee = round2(feeBase / validLines.length);
        }
        allocatedFee = round2(allocatedFee + fee);
        const orderNos = detailLine.sourceOrders.map((item) => item.orderNo).filter(Boolean);
        result.push({
          key: `${po.id}-${exec.id}-${execLine.id}`,
          source: po.method,
          purchaseNo: po.no,
          platformOrderNo: orderNos.length ? orderNos.join('、') : '-',
          productCode: detailLine.productCode,
          skuSpec: detailLine.skuSpec,
          purchaseQty: execLine.qty,
          purchaseAmount: round2(execLine.qty * execLine.unitPrice),
          shippingFee: fee,
          channel: exec.platform || exec.channel || '手工采购',
          channelOrderNo: exec.channelOrderNo || '',
          supplierName: exec.supplier || po.supplierName || '',
          purchaseTime: formatDateTime(exec.createdAt),
          domesticTrackingNo: exec.trackingNo || exec.plateNo || '',
        });
      });
    });
  });
  return result.sort((a, b) => (a.purchaseTime < b.purchaseTime ? 1 : a.purchaseTime > b.purchaseTime ? -1 : 0));
}

export const REPORT_ROWS: ReportRow[] = buildRows(buildSeedPurchaseOrders());

export const REPORT_SUPPLIERS: string[] = Array.from(
  new Set(REPORT_ROWS.map((row) => row.supplierName).filter(Boolean)),
).sort((a, b) => a.localeCompare(b, 'zh-CN'));
