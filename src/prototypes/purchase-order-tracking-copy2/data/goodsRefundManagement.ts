export type GoodsRefundScope = 'goods' | 'order';

export interface GoodsRefundRecord {
  id: string;
  scope: GoodsRefundScope;
  goodsKey?: string;
  amount: number | string;
  happenedAt: string;
  returnGoods?: boolean;
  returnQty?: number | string;
  source?: string;
}

export interface GoodsRefundGoodsInput {
  key: string;
  goodsCost: number;
}

export interface GoodsRefundGoodsSummary {
  sameMonth: number;
  crossMonth: number;
  total: number;
}

export interface GoodsRefundAllocationResult {
  byGoods: Record<string, GoodsRefundGoodsSummary>;
  allocations: Record<string, Record<string, number>>;
  sameMonthTotal: number;
  crossMonthTotal: number;
}

export interface GoodsRefundPeriodInfo {
  crossMonth: boolean;
  monthKey: string;
  monthLabel: string;
  hint: string;
}

function round2(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function refundMonthKey(value: string): string {
  const text = String(value || '').trim();
  if (!text) return '';
  const match = /^(\d{4})[-/](\d{1,2})/.exec(text);
  if (match) return `${match[1]}-${pad2(Number(match[2]))}`;
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}`;
}

export function refundMonthLabel(value: string): string {
  const key = refundMonthKey(value);
  if (!key) return '';
  const [year, month] = key.split('-');
  return `${year} 年 ${Number(month)} 月`;
}

export function parseGoodsRefundAmount(value: number | string | undefined | null): number {
  if (value === undefined || value === null) return 0;
  const text = String(value).trim();
  if (!text) return 0;
  const amount = Number(text);
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return round2(amount);
}

export function goodsRefundPeriodInfo(
  refund: Pick<GoodsRefundRecord, 'happenedAt'>,
  purchaseTime: string,
  orderNo: string,
): GoodsRefundPeriodInfo {
  const monthKey = refundMonthKey(refund.happenedAt);
  const purchaseMonth = refundMonthKey(purchaseTime);
  if (!monthKey) {
    return { crossMonth: false, monthKey: '', monthLabel: '', hint: '' };
  }
  const label = refundMonthLabel(monthKey);
  const crossMonth = Boolean(purchaseMonth && purchaseMonth !== monthKey);
  if (crossMonth) {
    return {
      crossMonth,
      monthKey,
      monthLabel: label,
      hint: `记入 ${label}，回溯关联原采购单 ${orderNo || '-'}`,
    };
  }
  return {
    crossMonth,
    monthKey,
    monthLabel: label,
    hint: `记入当月（${label}），直接冲减原商品成本`,
  };
}

export function allocateGoodsRefunds(
  refunds: GoodsRefundRecord[],
  goods: GoodsRefundGoodsInput[],
  purchaseTime: string,
): GoodsRefundAllocationResult {
  const byGoods: Record<string, GoodsRefundGoodsSummary> = {};
  goods.forEach((item) => {
    byGoods[item.key] = { sameMonth: 0, crossMonth: 0, total: 0 };
  });
  const allocations: Record<string, Record<string, number>> = {};
  let sameMonthTotal = 0;
  let crossMonthTotal = 0;
  const purchaseMonth = refundMonthKey(purchaseTime);

  refunds.forEach((refund) => {
    const amount = parseGoodsRefundAmount(refund.amount);
    const perGoods: Record<string, number> = {};
    allocations[refund.id] = perGoods;
    if (amount <= 0 || !goods.length) return;

    if (refund.scope === 'goods') {
      if (!refund.goodsKey || !byGoods[refund.goodsKey]) return;
      perGoods[refund.goodsKey] = amount;
    } else {
      const weights = goods.map((item) => Math.max(0, Number(item.goodsCost) || 0));
      const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
      const shares = goods.map((item, index) => {
        if (weightTotal > 0) return round2((amount * weights[index]) / weightTotal);
        return round2(amount / goods.length);
      });
      const allocated = round2(shares.reduce((sum, share) => sum + share, 0));
      const diff = round2(amount - allocated);
      if (diff !== 0 && shares.length > 0) {
        let maxIndex = 0;
        for (let i = 1; i < shares.length; i += 1) {
          const currentWeight = weightTotal > 0 ? weights[i] : 1;
          const maxWeight = weightTotal > 0 ? weights[maxIndex] : 1;
          if (currentWeight > maxWeight) maxIndex = i;
        }
        shares[maxIndex] = round2(shares[maxIndex] + diff);
      }
      goods.forEach((item, index) => {
        if (shares[index] > 0) perGoods[item.key] = shares[index];
      });
    }

    const happenedMonth = refundMonthKey(refund.happenedAt);
    const crossMonth = Boolean(purchaseMonth && happenedMonth && purchaseMonth !== happenedMonth);
    Object.entries(perGoods).forEach(([goodsKey, value]) => {
      const summary = byGoods[goodsKey];
      if (!summary) return;
      if (crossMonth) {
        summary.crossMonth = round2(summary.crossMonth + value);
        crossMonthTotal = round2(crossMonthTotal + value);
      } else {
        summary.sameMonth = round2(summary.sameMonth + value);
        sameMonthTotal = round2(sameMonthTotal + value);
      }
      summary.total = round2(summary.sameMonth + summary.crossMonth);
    });
  });

  return { byGoods, allocations, sameMonthTotal, crossMonthTotal };
}

export function goodsRefundReturnQtyByGoods(refunds: GoodsRefundRecord[]): Record<string, number> {
  const result: Record<string, number> = {};
  refunds.forEach((refund) => {
    if (refund.scope !== 'goods' || !refund.goodsKey || !refund.returnGoods) return;
    const qty = Number(refund.returnQty);
    if (!Number.isFinite(qty) || qty <= 0) return;
    const integerQty = Math.floor(qty);
    if (integerQty <= 0) return;
    result[refund.goodsKey] = (result[refund.goodsKey] || 0) + integerQty;
  });
  return result;
}
