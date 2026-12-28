import React, { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Order, OrderPurchaseMethod, Product } from '../data/orders';
import {
  ORDER_PURCHASE_METHOD_LABELS,
  summarizePurchase,
  type OrderPurchaseSelection,
} from '../data/orders';
import './order-purchase.css';

export interface OrderPurchaseItem {
  order: Order;
  product: Product;
  productIndex: number;
}

const METHODS: OrderPurchaseMethod[] = ['online', 'invite', 'manual'];
const METHOD_DESC: Record<OrderPurchaseMethod, string> = {
  online: '去 1688 等平台下单，由接口同步采购进度',
  invite: '发送给系统供应商，由供应商确认并发货',
  manual: '生成采购单，导出表格线下对接后回填',
};
const SUPPLIERS = ['东莞市长安迈泽服装厂', '义乌市晨光服饰有限公司', '广州白云区皮具厂', '测试供应商'];

function itemKey(item: OrderPurchaseItem): string {
  return `${item.order.id}-${item.productIndex}`;
}

function mergeKey(product: Product): string {
  const spec = product.skuCode || product.attrs.map((attr) => `${attr.label}:${attr.value}`).join(' ');
  return `${product.itemCode || product.id}||${spec}`;
}

function specText(product: Product): string {
  return product.attrs.map((attr) => `${attr.label}: ${attr.value}`).join(' ') || '-';
}

export function OrderPurchaseDialog({
  items,
  initialMethod,
  onClose,
  onSubmit,
  notify,
}: {
  items: OrderPurchaseItem[];
  initialMethod?: OrderPurchaseMethod;
  onClose: () => void;
  onSubmit: (payload: {
    method: OrderPurchaseMethod;
    supplier: string;
    remark: string;
    selections: OrderPurchaseSelection[];
  }) => void;
  notify: (type: 'warning' | 'error' | 'success', text: string) => void;
}) {
  const [method, setMethod] = useState<OrderPurchaseMethod>(initialMethod || 'online');
  const [selected, setSelected] = useState<Record<string, boolean>>(() => {
    const next: Record<string, boolean> = {};
    items.forEach((item) => {
      if (summarizePurchase(item.product).remaining > 0) next[itemKey(item)] = true;
    });
    return next;
  });
  const [qtyMap, setQtyMap] = useState<Record<string, string>>(() => {
    const next: Record<string, string> = {};
    items.forEach((item) => {
      const remaining = summarizePurchase(item.product).remaining;
      if (remaining > 0) next[itemKey(item)] = String(remaining);
    });
    return next;
  });
  const [supplier, setSupplier] = useState('');
  const [remark, setRemark] = useState('');
  const [error, setError] = useState('');
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  const rows = useMemo(
    () =>
      items.map((item) => ({
        item,
        key: itemKey(item),
        summary: summarizePurchase(item.product),
      })),
    [items],
  );

  const chosenRows = rows.filter((row) => selected[row.key] && row.summary.remaining > 0);

  const mergedGroups = useMemo(() => {
    const map = new Map<
      string,
      { title: string; img: string; sku: string; qty: number; sourceOrders: Map<string, number>; count: number }
    >();
    chosenRows.forEach(({ item }) => {
      const key = mergeKey(item.product);
      const qty = Math.max(0, Math.floor(Number(qtyMap[itemKey(item)]) || 0));
      const group =
        map.get(key) ||
        {
          title: item.product.itemName,
          img: item.product.img,
          sku: item.product.skuCode || specText(item.product),
          qty: 0,
          sourceOrders: new Map<string, number>(),
          count: 0,
        };
      group.qty += qty;
      group.count += 1;
      group.sourceOrders.set(item.order.platOrderNo, (group.sourceOrders.get(item.order.platOrderNo) || 0) + qty);
      map.set(key, group);
    });
    return Array.from(map.values());
  }, [chosenRows, qtyMap]);

  const toggleRow = (key: string, remaining: number) => {
    if (remaining <= 0) return;
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
    setError('');
  };

  const patchQty = (key: string, raw: string) => {
    const digits = raw.replace(/[^\d]/g, '');
    setQtyMap((prev) => ({ ...prev, [key]: digits }));
    setError('');
  };

  const stepQty = (key: string, remaining: number, delta: number) => {
    const current = Math.floor(Number(qtyMap[key]) || 0);
    const next = current <= 0 ? 1 : Math.min(remaining, Math.max(1, current + delta));
    setQtyMap((prev) => ({ ...prev, [key]: String(next) }));
    setError('');
  };

  const submit = () => {
    if (chosenRows.length === 0) {
      const msg = '请至少选择一个需要采购的订单商品';
      setError(msg);
      notify('warning', msg);
      return;
    }
    const selections: OrderPurchaseSelection[] = [];
    for (let i = 0; i < chosenRows.length; i += 1) {
      const row = chosenRows[i];
      const planQty = Math.floor(Number(qtyMap[row.key]) || 0);
      if (planQty <= 0) {
        const msg = `第 ${i + 1} 个订单商品的计划数量须为大于 0 的正整数`;
        setError(msg);
        notify('warning', msg);
        return;
      }
      if (planQty > row.summary.remaining) {
        const msg = `计划数量不能超过订单未采购数量（${row.item.product.itemName} 待采购 ${row.summary.remaining} 件）`;
        setError(msg);
        notify('warning', msg);
        return;
      }
      selections.push({
        orderId: row.item.order.id,
        orderNo: row.item.order.platOrderNo,
        productIndex: row.item.productIndex,
        product: row.item.product,
        qty: planQty,
      });
    }
    onSubmit({ method, supplier: method === 'manual' ? supplier.trim() : '', remark: remark.trim(), selections });
  };

  return (
    <div className="mo-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-po-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="发起采购"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">发起采购</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body mo-po-body">
          <div className="mo-po-field">
            <div className="mo-po-label">
              <em>*</em>采购方式
            </div>
            <div className="mo-po-methods">
              {METHODS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`mo-po-method${method === value ? ' is-active' : ''}`}
                  onClick={() => {
                    setMethod(value);
                    setError('');
                  }}
                >
                  <span className={`mo-po-method-badge is-${value}`}>{ORDER_PURCHASE_METHOD_LABELS[value]}</span>
                  <span className="mo-po-method-desc">{METHOD_DESC[value]}</span>
                </button>
              ))}
            </div>
            <div className="mo-po-hint">
              一张采购单只使用一种采购方式；线上采购可跨平台下单，邀约采购可发送给多个供应商；建单后直接进入采购单详情继续完成采购。
            </div>
          </div>

          <div className="mo-po-field">
            <div className="mo-po-label">
              <em>*</em>选择订单商品
            </div>
            <div className="mo-po-items">
              {rows.map(({ item, key, summary }) => {
                const eligible = summary.remaining > 0;
                const checked = !!selected[key] && eligible;
                const statusText =
                  summary.state === '未采购'
                    ? summary.hasActivePo
                      ? '采购中'
                      : '未采购'
                    : summary.state;
                return (
                  <div
                    key={key}
                    className={`mo-po-item${checked ? ' is-checked' : ''}${eligible ? '' : ' is-disabled'}`}
                    onClick={() => toggleRow(key, summary.remaining)}
                  >
                    <span className={`mo-po-check${checked ? ' is-checked' : ''}`} aria-hidden="true">
                      {checked ? <Check size={11} strokeWidth={3} /> : null}
                    </span>
                    <button
                      type="button"
                      className="mo-po-thumb-btn"
                      aria-label="查看大图"
                      onClick={(event) => {
                        event.stopPropagation();
                        setPreviewImg(item.product.img);
                      }}
                    >
                      <img className="mo-po-thumb" src={item.product.img} alt="" />
                    </button>
                    <div className="mo-po-item-main">
                      <div className="mo-po-item-title" title={item.product.itemName}>
                        {item.product.itemName}
                      </div>
                      <div className="mo-po-item-meta">
                        <span>平台订单 {item.order.platOrderNo}</span>
                        <span>线上产品编码 {item.product.itemCode || '-'}</span>
                        <span>SKU {item.product.skuCode || '-'}</span>
                        <span>{specText(item.product)}</span>
                      </div>
                      <div className="mo-po-item-state">
                        <span className={`mo-po-state is-${statusText === '已采购' ? 'done' : statusText === '未采购' ? 'none' : 'doing'}`}>
                          {statusText}
                        </span>
                        <span className="mo-po-remain">
                          {eligible ? `订单未采购 ${summary.remaining} 件` : '已采购完成，无需发起采购'}
                        </span>
                      </div>
                    </div>
                    {checked ? (
                      <div className="mo-po-qty" onClick={(event) => event.stopPropagation()}>
                        <span>计划数量</span>
                        <div className="mo-po-stepper">
                          <button
                            type="button"
                            className="mo-po-step-btn"
                            aria-label="减少计划数量"
                            disabled={(Number(qtyMap[key]) || 0) <= 1}
                            onClick={() => stepQty(key, summary.remaining, -1)}
                          >
                            −
                          </button>
                          <input
                            className="mo-po-qty-input"
                            value={qtyMap[key] ?? ''}
                            inputMode="numeric"
                            aria-label="计划数量"
                            onChange={(event) => patchQty(key, event.target.value)}
                          />
                          <button
                            type="button"
                            className="mo-po-step-btn"
                            aria-label="增加计划数量"
                            disabled={(Number(qtyMap[key]) || 0) >= summary.remaining}
                            onClick={() => stepQty(key, summary.remaining, 1)}
                          >
                            +
                          </button>
                        </div>
                        <span>件</span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {mergedGroups.length > 0 ? (
            <div className="mo-po-merged">
              <div className="mo-po-merged-head">
                <span>合并后的采购明细</span>
                <span className="mo-po-merged-count">
                  已选 {chosenRows.length} 条订单商品，按「线上产品编码 + SKU 规格型号」合并为 {mergedGroups.length} 行
                </span>
              </div>
              <div className="mo-po-merged-list">
                {mergedGroups.map((group) => (
                  <div className="mo-po-merged-row" key={`${group.title}-${group.sku}`}>
                    <button
                      type="button"
                      className="mo-po-thumb-btn mo-po-merged-thumb-btn"
                      aria-label="查看大图"
                      onClick={() => setPreviewImg(group.img)}
                    >
                      <img className="mo-po-thumb mo-po-merged-thumb" src={group.img} alt="" />
                    </button>
                    <div className="mo-po-merged-info">
                      <div className="mo-po-merged-title">{group.title}</div>
                      <div className="mo-po-merged-meta">
                        SKU {group.sku} · 计划 {group.qty} 件 · 来源订单{' '}
                        {Array.from(group.sourceOrders.entries())
                          .map(([orderNo, qty]) => `${orderNo} × ${qty}`)
                          .join('、')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mo-po-hint">
                相同商品的多个订单合并为同一采购明细行，共享计划数量与后续执行；创建后将直接进入采购单详情，继续下单、发起邀约或回填。
              </div>
            </div>
          ) : null}

          {method === 'manual' ? (
            <div className="mo-po-field">
              <label className="mo-po-label">供应商（选填）</label>
              <input
                className="mo-po-input"
                placeholder="可填系统内供应商或系统外的线下供应商，也可留空"
                value={supplier}
                onChange={(event) => {
                  setSupplier(event.target.value);
                  setError('');
                }}
              />
              <div className="mo-po-supplier-chips">
                {SUPPLIERS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={`mo-po-supplier-chip${supplier.trim() === name ? ' is-active' : ''}`}
                    onClick={() => {
                      setSupplier(name);
                      setError('');
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div className="mo-po-hint">建单后仍可在采购单的导出、回填或编辑采购信息中补充或修改供应商。</div>
            </div>
          ) : null}

          <div className="mo-po-field mo-po-inline-field">
            <label className="mo-po-label">备注</label>
            <textarea
              className="mo-po-textarea"
              placeholder="选填，例如供应商要求、交期说明"
              value={remark}
              onChange={(event) => setRemark(event.target.value)}
            />
          </div>

          {error ? <div className="mo-po-error">{error}</div> : null}
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="mo-btn mo-btn--primary" onClick={submit}>
              确定创建采购单
            </button>
          </div>
        </div>
      </div>
      {previewImg ? (
        <div
          className="mo-po-lightbox"
          onMouseDown={(event) => event.stopPropagation()}
          onClick={() => setPreviewImg(null)}
        >
          <img src={previewImg} alt="" />
        </div>
      ) : null}
    </div>
  );
}
