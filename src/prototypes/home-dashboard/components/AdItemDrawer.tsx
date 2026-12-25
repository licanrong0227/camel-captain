import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { accOfProd, buildAdTrend, buildItemRows, buildPlanRows, buildStoreSnapshot, buildWordRows, finalize, round2 } from '../data/aggregate';
import type { AdTrendView } from '../data/adTrend';
import { getDataset } from '../data/generate';
import { fmtInt, fmtMoney, fmtMoneyAxis, fmtPct, fmtRoas } from '../data/format';
import { METRIC_TIPS } from '../data/metricTips';
import { AD_TYPE_LABEL, type AdType, type ExclusionConfig, type ItemRow, type OrderRow, type PlanRow, type ProdReportRow } from '../data/types';
import { Chart } from './Chart';
import { MetricHelp } from './MetricHelp';

type DrawerTrendMetric =
  | 'cost'
  | 'storeAdCost'
  | 'gmv'
  | 'productGmv'
  | 'storeGmv'
  | 'costShare'
  | 'share'
  | 'orders'
  | 'click'
  | 'roas';
type DrawerScope = 'item' | 'store' | 'plan';

function allDrawerKeys(scope: DrawerScope): DrawerTrendMetric[] {
  if (scope === 'plan') return ['cost', 'storeAdCost', 'gmv', 'costShare', 'share', 'roas'];
  if (scope === 'store') return ['cost', 'gmv', 'storeGmv', 'share', 'roas'];
  return ['cost', 'storeAdCost', 'gmv', 'productGmv', 'storeGmv', 'costShare', 'share', 'roas'];
}

function resolveInitialMetric(initial: AdTrendView | undefined, scope: DrawerScope): DrawerTrendMetric {
  if (scope === 'plan') {
    if (initial === 'cost' || initial === 'gmv' || initial === 'share' || initial === 'roas') return initial;
    return 'gmv';
  }
  if (initial === 'storeGmv') return 'storeGmv';
  if (initial === 'cost' || initial === 'gmv' || initial === 'share' || initial === 'roas') return initial;
  return 'cost';
}

function toDrawerKey(key: string, scope: DrawerScope): DrawerTrendMetric | null {
  if (key === 'storeGmv') return scope === 'plan' ? null : 'storeGmv';
  if (key === 'productGmv') return scope === 'item' ? 'productGmv' : null;
  if (key === 'ratio') return 'share';
  if (key === 'cost' || key === 'gmv' || key === 'roas') return key;
  return null;
}

export function AdItemDrawer({
  row,
  store,
  plan,
  prodRows,
  allProdRows,
  orderRows,
  from,
  to,
  exclusionEnabled,
  configs,
  initialMetric,
  kpiKeys,
  onClose,
}: {
  row?: ItemRow;
  store?: { storeId: number; storeName: string; alias: string };
  plan?: { planKey: string; planName: string; groupName: string; adType: AdType; storeId: number; storeName: string };
  prodRows: ProdReportRow[];
  allProdRows?: ProdReportRow[];
  orderRows: OrderRow[];
  from: string;
  to: string;
  exclusionEnabled?: boolean;
  configs?: ExclusionConfig[];
  initialMetric?: AdTrendView;
  kpiKeys?: string[];
  onClose: () => void;
}) {
  const scope: DrawerScope = plan ? 'plan' : store ? 'store' : 'item';
  const visibleKeys = useMemo<DrawerTrendMetric[]>(() => {
    const fallback = allDrawerKeys(scope);
    if (scope === 'plan' || !kpiKeys || !kpiKeys.length) return fallback;
    const mapped = kpiKeys.map((key) => toDrawerKey(key, scope)).filter((key): key is DrawerTrendMetric => key !== null);
    if (scope === 'store') return mapped.length ? mapped : fallback;
    const next = mapped.length ? [...mapped] : [...fallback];
    if (!next.includes('storeAdCost')) {
      const costIndex = next.indexOf('cost');
      next.splice(costIndex >= 0 ? costIndex + 1 : 0, 0, 'storeAdCost');
    }
    if (!next.includes('productGmv')) {
      const gmvIndex = next.indexOf('gmv');
      const storeIndex = next.indexOf('storeGmv');
      if (gmvIndex >= 0) next.splice(gmvIndex + 1, 0, 'productGmv');
      else if (storeIndex >= 0) next.splice(storeIndex, 0, 'productGmv');
      else next.push('productGmv');
    }
    if (!next.includes('costShare')) {
      const shareIndex = next.indexOf('share');
      const storeIndex = next.indexOf('storeGmv');
      if (shareIndex >= 0) next.splice(shareIndex, 0, 'costShare');
      else if (storeIndex >= 0) next.splice(storeIndex + 1, 0, 'costShare');
      else next.push('costShare');
    }
    return next;
  }, [kpiKeys, scope]);
  const [metric, setMetric] = useState<DrawerTrendMetric>(() => {
    const initial = resolveInitialMetric(initialMetric, scope);
    return visibleKeys.includes(initial) ? initial : visibleKeys[0];
  });
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const requestClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(onClose, 220);
  }, [closing, onClose]);
  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') requestClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [requestClose]);

  const subjectRows = plan
    ? prodRows.filter((item) => `${item.storeId}__${item.adType}__${item.planName}__${item.groupName}` === plan.planKey)
    : store
      ? prodRows.filter((item) => item.storeId === store.storeId)
      : prodRows.filter((item) => item.storeId === row?.storeId && item.itemcode === row?.itemcode);
  const metrics = finalize(accOfProd(subjectRows));
  const [planSort, setPlanSort] = useState<{ key: 'cost' | 'orders' | 'gmv' | 'roas'; dir: 'asc' | 'desc' }>({ key: 'cost', dir: 'desc' });
  const splitRows = useMemo(() => {
    const source: Array<{ cost: number; orders: number; gmv: number; roas: number | null }> = scope === 'plan'
      ? buildItemRows(subjectRows)
      : buildPlanRows(subjectRows);
    const sorted = [...source].sort((a, b) => {
      const left = a[planSort.key];
      const right = b[planSort.key];
      const leftOk = typeof left === 'number' && Number.isFinite(left);
      const rightOk = typeof right === 'number' && Number.isFinite(right);
      if (!leftOk && !rightOk) return 0;
      if (!leftOk) return 1;
      if (!rightOk) return -1;
      return planSort.dir === 'asc' ? left - right : right - left;
    });
    return scope === 'plan' ? (sorted as ItemRow[]).slice(0, 8) : (sorted as PlanRow[]).slice(0, 8);
  }, [subjectRows, planSort, scope]);
  const togglePlanSort = (key: typeof planSort.key) => {
    setPlanSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }));
  };
  const planMark = (key: typeof planSort.key) => (planSort.key === key ? (planSort.dir === 'asc' ? '↑' : '↓') : '↕');
  const wordSource = plan
    ? orderRows.filter((item) => item.storeId === plan.storeId && item.planName === plan.planName)
    : store
      ? orderRows.filter((item) => item.storeId === store.storeId)
      : orderRows.filter((item) => item.orderItemcode === row?.itemcode);
  const wordRows = buildWordRows(wordSource).sort((a, b) => b.gmv - a.gmv).slice(0, 6);
  const trend = buildAdTrend(subjectRows, from, to);
  const totalDaily = useMemo(() => {
    const map = new Map<string, number>();
    const storeId = store ? store.storeId : plan ? plan.storeId : row?.storeId;
    if (storeId === undefined) return map;
    const snapshot = buildStoreSnapshot([storeId], 'TOTAL', from, to, exclusionEnabled ?? false, configs ?? []);
    snapshot.dates.forEach((date, index) => map.set(date, snapshot.series.confirmGmv[index] ?? 0));
    return map;
  }, [store, plan, row, from, to, exclusionEnabled, configs]);
  const totalGmv = Array.from(totalDaily.values()).reduce((sum, value) => sum + value, 0);
  const storeCostDaily = useMemo(() => {
    const map = new Map<string, number>();
    const storeId = store ? store.storeId : plan ? plan.storeId : row?.storeId;
    if (storeId === undefined) return map;
    const source = allProdRows ?? prodRows;
    buildAdTrend(source.filter((item) => item.storeId === storeId), from, to).forEach((point) => map.set(point.date, point.cost));
    return map;
  }, [store, plan, row, allProdRows, prodRows, from, to]);
  const storeAdCostTotal = round2(Array.from(storeCostDaily.values()).reduce((sum, value) => sum + value, 0));
  const productDaily = useMemo(() => {
    const map = new Map<string, number>();
    if (scope !== 'item' || !row) return map;
    getDataset().itemDay.forEach((item) => {
      if (item.storeId !== row.storeId || item.itemcode !== row.itemcode) return;
      if (item.date < from || item.date > to) return;
      map.set(item.date, round2((map.get(item.date) ?? 0) + item.gmv));
    });
    return map;
  }, [scope, row, from, to]);
  const costShare = storeAdCostTotal > 0 ? metrics.cost / storeAdCostTotal : null;
  const share = totalGmv > 0 ? metrics.gmv / totalGmv : null;
  const cards: Array<{ key: DrawerTrendMetric; label: string; value: string; danger: boolean; tip: string }> = plan
    ? [
        { key: 'cost', label: '广告消耗', value: fmtMoney(metrics.cost), danger: false, tip: METRIC_TIPS.cost },
        { key: 'storeAdCost', label: '整店广告消耗', value: fmtMoney(storeAdCostTotal), danger: false, tip: METRIC_TIPS.storeAdCost },
        { key: 'gmv', label: '广告 GMV', value: fmtMoney(metrics.gmv), danger: false, tip: METRIC_TIPS.gmv },
        { key: 'costShare', label: '广告消耗占比', value: fmtPct(costShare), danger: false, tip: METRIC_TIPS.costRatio },
        { key: 'share', label: '广告 GMV 占比', value: fmtPct(share), danger: false, tip: METRIC_TIPS.ratio },
        { key: 'roas', label: '投产比', value: fmtRoas(metrics.roas), danger: metrics.roas !== null && metrics.roas < 1, tip: METRIC_TIPS.roas },
      ]
    : [
        { key: 'cost', label: '广告消耗', value: fmtMoney(metrics.cost), danger: false, tip: METRIC_TIPS.cost },
        ...(scope === 'item'
          ? [{ key: 'storeAdCost' as DrawerTrendMetric, label: '整店广告消耗', value: fmtMoney(storeAdCostTotal), danger: false, tip: METRIC_TIPS.storeAdCost }]
          : []),
        { key: 'gmv', label: scope === 'item' ? '广告归因订单 GMV' : '广告 GMV', value: fmtMoney(metrics.gmv), danger: false, tip: scope === 'item' ? METRIC_TIPS.itemGmv : METRIC_TIPS.gmv },
        ...(scope === 'item'
          ? [{ key: 'productGmv' as DrawerTrendMetric, label: '商品 GMV', value: fmtMoney(row?.productGmv ?? 0), danger: false, tip: METRIC_TIPS.productGmv }]
          : []),
        { key: 'storeGmv', label: '整店 GMV', value: fmtMoney(totalGmv), danger: false, tip: scope === 'item' ? METRIC_TIPS.itemStoreGmv : METRIC_TIPS.storeGmv },
        ...(scope === 'item'
          ? [{ key: 'costShare' as DrawerTrendMetric, label: '广告消耗占比', value: fmtPct(costShare), danger: false, tip: METRIC_TIPS.costRatio }]
          : []),
        { key: 'share', label: '广告 GMV 占比', value: fmtPct(share), danger: false, tip: scope === 'item' ? METRIC_TIPS.itemRatio : METRIC_TIPS.ratio },
        { key: 'roas', label: '投产比', value: fmtRoas(metrics.roas), danger: metrics.roas !== null && metrics.roas < 1, tip: METRIC_TIPS.roas },
      ];
  const visibleCards = visibleKeys
    .map((key) => cards.find((card) => card.key === key))
    .filter((card): card is (typeof cards)[number] => Boolean(card));
  const metricLabel = cards.find((card) => card.key === metric)?.label ?? '广告消耗';
  const trendValues = trend.map((point) => {
    if (metric === 'storeAdCost') return storeCostDaily.get(point.date) ?? 0;
    if (metric === 'costShare') {
      const dayStoreCost = storeCostDaily.get(point.date) ?? 0;
      return dayStoreCost > 0 ? point.cost / dayStoreCost : null;
    }
    if (metric === 'productGmv') return productDaily.get(point.date) ?? 0;
    if (metric === 'storeGmv') return totalDaily.get(point.date) ?? 0;
    if (metric === 'share') {
      const dayGmv = totalDaily.get(point.date) ?? 0;
      return dayGmv > 0 ? point.gmv / dayGmv : null;
    }
    return point[metric];
  });
  const isPctMetric = metric === 'costShare' || metric === 'share';
  const formatTrend = (value: number | null) => {
    if (isPctMetric) return fmtPct(value);
    if (metric === 'roas') return fmtRoas(value);
    if (metric === 'orders' || metric === 'click') return fmtInt(value);
    return fmtMoney(value);
  };
  const axisTrend = isPctMetric
    ? (value: number) => `${(value * 100).toFixed(0)}%`
    : metric === 'roas'
      ? (value: number) => `${value.toFixed(1)}x`
      : metric === 'orders' || metric === 'click'
        ? undefined
        : fmtMoneyAxis;

  return createPortal(
    <>
      <div className={`hd-drawer-mask${closing ? ' is-closing' : ''}`} onMouseDown={(event) => event.target === event.currentTarget && requestClose()} />
      <div className={`hd-drawer${closing ? ' is-closing' : ''}`} role="dialog" aria-modal="true" aria-label={plan ? '计划广告明细' : scope === 'store' ? '店铺广告明细' : '商品广告明细'}>
      <div className="hd-drawer-header">
        <div className="hd-drawer-title">
          {plan ? (
            <span className="hd-drawer-store-avatar">计</span>
          ) : scope === 'store' ? (
            <span className="hd-drawer-store-avatar">{store?.storeName.slice(0, 1)}</span>
          ) : row?.thumb ? (
            <img src={row.thumb} alt="" />
          ) : (
            <span className="hd-drawer-thumb-ph" />
          )}
          <div className="hd-drawer-title-text">
            <strong>{plan ? (plan.planName || '全店自动') : scope === 'store' ? store?.storeName : row?.name}</strong>
            <span>
              {plan
                ? `${AD_TYPE_LABEL[plan.adType]} · 广告组：${plan.groupName || '-'} · 店铺：${plan.storeName}`
                : scope === 'store'
                  ? (store?.alias || '店铺广告明细')
                  : `${row?.itemcode} · ${row?.storeName}`}
            </span>
          </div>
        </div>
        <button type="button" className="hd-excl-close" onClick={requestClose} aria-label="关闭"><X size={18} /></button>
      </div>
      <div className="hd-drawer-body" data-annotation-id="hd-sd-ad-drawer-detail">
        <div className={`hd-drawer-metrics is-${visibleCards.length >= 8 ? 'eight' : visibleCards.length === 6 ? 'six' : visibleCards.length === 5 ? 'five' : 'four'}`}>
          {visibleCards.map((card) => (
            <button
              type="button"
              className={`hd-drawer-kpi${metric === card.key ? ' is-active' : ''}`}
              key={card.key}
              onClick={() => setMetric(card.key)}
            >
              <span>{card.label}<MetricHelp tip={card.tip} /></span>
              <strong className={card.danger ? 'is-danger' : ''}>{card.value}</strong>
            </button>
          ))}
        </div>

        <div className="hd-drawer-section">
          <Chart
            labels={trend.map((point) => point.date.slice(5).replace('-', '/'))}
            series={[{ key: metric, label: metricLabel, color: '#ff8a3d', values: trendValues, area: true }]}
            height={180}
            formatValue={formatTrend}
            axisFormat={axisTrend}
            tipRows={(index) => [{ label: metricLabel, value: formatTrend(trendValues[index]), color: '#ff8a3d' }]}
            ariaLabel={`${plan ? plan.planName || '全店自动' : scope === 'store' ? store?.storeName : row?.name} ${metricLabel}趋势`}
          />
        </div>

        {[
          {
            title: '流量',
            items: [
              { label: '曝光量', value: fmtInt(metrics.imp), tip: METRIC_TIPS.imp },
              { label: '点击量', value: fmtInt(metrics.click), tip: METRIC_TIPS.click },
              { label: '点击率', value: fmtPct(metrics.ctr), tip: METRIC_TIPS.ctr },
              { label: '点击单价', value: fmtMoney(metrics.cpc), tip: METRIC_TIPS.cpc },
            ],
          },
          {
            title: '转化',
            items: [
              { label: '订单数', value: fmtInt(metrics.orders), tip: METRIC_TIPS.orders },
              { label: '转化率', value: fmtPct(metrics.cvr), tip: METRIC_TIPS.cvr },
              { label: '单均花费', value: fmtMoney(metrics.cpa), tip: METRIC_TIPS.cpa },
            ],
          },
        ].map((group) => (
          <div className="hd-drawer-metric-group" key={group.title}>
            <div className="hd-drawer-metric-title">{group.title}</div>
            <div className="hd-drawer-metrics">
              {group.items.map((item) => (
                <div className="hd-drawer-kpi is-static" key={item.label}>
                  <span>{item.label}<MetricHelp tip={item.tip} /></span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="hd-drawer-section">
          <div className="hd-drawer-section-head"><span>{plan ? '按商品拆分' : '按计划拆分'}</span></div>
          <table className={`hd-mini-table${plan ? ' is-item-split' : ''}`}>
            <thead>
              <tr>
                {plan ? <th>商品</th> : <><th>广告类型</th><th>计划 / 广告组</th></>}
                <th className="is-sortable" onClick={() => togglePlanSort('cost')}>消耗 <MetricHelp tip={METRIC_TIPS.cost} /> {planMark('cost')}</th>
                <th className="is-sortable" onClick={() => togglePlanSort('orders')}>订单 <MetricHelp tip={METRIC_TIPS.orders} /> {planMark('orders')}</th>
                <th className="is-sortable" onClick={() => togglePlanSort('gmv')}>GMV <MetricHelp tip={METRIC_TIPS.gmv} /> {planMark('gmv')}</th>
                <th className="is-sortable" onClick={() => togglePlanSort('roas')}>投产比 <MetricHelp tip={METRIC_TIPS.roas} /> {planMark('roas')}</th>
              </tr>
            </thead>
            <tbody>
              {plan
                ? (splitRows as ItemRow[]).map((item) => (
                    <tr key={item.key}>
                      <td title={item.name}>
                        <span className="hd-item-cell">
                          {item.thumb ? <img src={item.thumb} alt="" /> : <span className="hd-item-thumb-ph" />}
                          <span className="hd-item-text">
                            <strong>{item.name}</strong>
                            <em>{item.itemcode} · {item.storeName}</em>
                          </span>
                        </span>
                      </td>
                      <td>{fmtMoney(item.cost)}</td>
                      <td>{fmtInt(item.orders)}</td>
                      <td>{fmtMoney(item.gmv)}</td>
                      <td className={item.roas !== null && item.roas < 1 ? 'is-danger' : ''}>{fmtRoas(item.roas)}</td>
                    </tr>
                  ))
                : (splitRows as PlanRow[]).map((planRow) => (
                    <tr key={planRow.key}>
                      <td>{AD_TYPE_LABEL[planRow.adType]}</td>
                      <td title={`${planRow.planName} 广告组：${planRow.groupName || '-'}`}>{planRow.planName || '全店自动'} · 广告组：{planRow.groupName || '-'}</td>
                      <td>{fmtMoney(planRow.cost)}</td>
                      <td>{fmtInt(planRow.orders)}</td>
                      <td>{fmtMoney(planRow.gmv)}</td>
                      <td className={planRow.roas !== null && planRow.roas < 1 ? 'is-danger' : ''}>{fmtRoas(planRow.roas)}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        <div className="hd-drawer-section">
          <div className="hd-drawer-section-head"><span>带单成单词</span><span className="hd-muted">按 GMV 降序 Top 6</span></div>
          {wordRows.length === 0 ? <div className="hd-empty">暂无成单词数据</div> : (
            <ul className="hd-word-list">
              {wordRows.map((word) => (
                <li key={word.key}>
                  <span className="hd-word-name">{word.word || '无搜索词（自动广告）'}</span>
                  <span className="hd-word-meta">{word.orderCount} 单 · {fmtMoney(word.gmv)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      </div>
    </>,
    document.body,
  );
}
