import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import type { Order, Product } from '../data/orders';
import { money, sumQty } from '../data/orders';
import type { ToastType } from './ui';
import { SelectBox } from './SelectBox';

interface PackageDraft {
  products: { product: Product; qty: number }[];
  deliveryNos: string[];
}

function QtyInput({ value, max, onChange }: { value: number; max: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) setText(String(value));
  }, [value]);

  const handleRaw = (raw: string) => {
    if (raw === '') {
      setText('');
      onChange(0);
      return;
    }
    const digits = raw.replace(/[^\d]/g, '');
    let n = digits === '' ? 0 : parseInt(digits, 10);
    if (n > max) n = max;
    setText(digits === '' ? '' : String(n));
    onChange(n);
  };

  const step = (delta: number) => {
    const next = Math.max(0, Math.min(max, (Number.isNaN(value) ? 0 : value) + delta));
    onChange(next);
    setText(String(next));
  };

  return (
    <div className="split-qty">
      <input
        className="split-qty-input"
        value={text}
        inputMode="numeric"
        onFocus={() => {
          focusedRef.current = true;
        }}
        onBlur={() => {
          focusedRef.current = false;
          setText(String(value));
        }}
        onChange={(event) => handleRaw(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
        }}
      />
      <div className="split-qty-controls">
        <button
          type="button"
          className="split-qty-step"
          tabIndex={-1}
          disabled={value >= max}
          onClick={() => step(1)}
        >
          <svg width="8" height="5" viewBox="0 0 8 5" fill="none">
            <path d="M1 4l3-3 3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          type="button"
          className="split-qty-step"
          tabIndex={-1}
          disabled={value <= 0}
          onClick={() => step(-1)}
        >
          <svg width="8" height="5" viewBox="0 0 8 5" fill="none">
            <path d="M1 1l3 3 3-3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export type SplitInitialScenario = 'qty-over' | 'qty-remaining' | 'less-packages' | 'track-unassigned';

export function SplitDialog({
  open,
  order,
  onClose,
  onConfirm,
  notify,
  initialScenario,
  scenarioToken,
}: {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onConfirm: (packages: PackageDraft[]) => void;
  notify: (type: ToastType, text: string) => void;
  initialScenario?: SplitInitialScenario;
  scenarioToken?: number;
}) {
  const [qtys, setQtys] = useState<number[][]>([]);
  const [assignments, setAssignments] = useState<number[]>([]);
  const [trackError, setTrackError] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const submitTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (submitTimer.current) {
      window.clearTimeout(submitTimer.current);
      submitTimer.current = null;
    }
    setSubmitting(false);
    setTrackError([]);
    if (open && order) {
      setQtys(order.products.map(() => [0]));
      setAssignments(order.logistics.deliveryNos.map(() => -1));
    }
  }, [open, order?.id, scenarioToken]);

  useEffect(() => {
    if (!open || !order || !initialScenario) return;
    const draft = order.products.map(() => [0, 0]);
    if (initialScenario === 'qty-over') {
      if (draft[0] && order.products[0]) draft[0][0] = order.products[0].quantity + 1;
      setQtys(draft);
      setAssignments(order.logistics.deliveryNos.map(() => -1));
      setTrackError([]);
      notify('error', '包裹数量之和不能超过原订单数量');
    } else if (initialScenario === 'qty-remaining') {
      if (draft[0] && order.products[0]) draft[0][0] = 1;
      setQtys(draft);
      setAssignments(order.logistics.deliveryNos.map(() => -1));
      setTrackError([]);
      notify('warning', '请将所有商品数量分配到包裹中，剩余数量须为 0');
    } else if (initialScenario === 'less-packages') {
      order.products.forEach((product, ri) => {
        draft[ri][0] = product.quantity;
      });
      setQtys(draft);
      setAssignments(order.logistics.deliveryNos.map(() => -1));
      setTrackError([]);
      notify('warning', '至少需要拆成 2 个有商品的包裹');
    } else if (initialScenario === 'track-unassigned') {
      if (order.products[0]) {
        draft[0][0] = Math.max(1, order.products[0].quantity - 1);
        draft[0][1] = 1;
      }
      order.products.slice(1).forEach((product, idx) => {
        draft[idx + 1][1] = product.quantity;
      });
      setQtys(draft);
      setAssignments(order.logistics.deliveryNos.map(() => -1));
      setTrackError(order.logistics.deliveryNos.length > 0 ? [0] : []);
      notify('warning', `请为运单号 ${order.logistics.deliveryNos[0] || ''} 指定所属包裹`);
    }
  }, [open, order?.id, initialScenario, scenarioToken]);

  useEffect(
    () => () => {
      if (submitTimer.current) window.clearTimeout(submitTimer.current);
    },
    [],
  );

  if (!open || !order) return null;

  const addPackage = () => {
    setQtys((prev) => prev.map((row) => [...row, 0]));
    setTrackError([]);
  };

  const removePackage = (colIndex: number) => {
    if (colIndex <= 0) return;
    setQtys((prev) => prev.map((row) => row.filter((_, idx) => idx !== colIndex)));
    setAssignments((prev) => prev.map((a) => (a === colIndex ? -1 : a > colIndex ? a - 1 : a)));
    setTrackError([]);
  };

  const setQty = (rowIndex: number, colIndex: number, value: number) => {
    setQtys((prev) => prev.map((row, ri) => (ri === rowIndex ? row.map((v, ci) => (ci === colIndex ? value : v)) : row)));
  };

  const pkgCount = qtys[0]?.length ?? 1;
  const remainOf = (rowIndex: number) => {
    const base = order.products[rowIndex].quantity;
    const sum = (qtys[rowIndex] || []).reduce((acc, n) => acc + n, 0);
    return base - sum;
  };

  const colTotals = Array.from({ length: pkgCount }, (_, ci) =>
    qtys.reduce((acc, row) => acc + (row[ci] || 0), 0),
  );
  const validPkgCount = colTotals.filter((n) => n > 0).length;
  const totalPieces = colTotals.reduce((acc, n) => acc + n, 0);

  const handleConfirm = () => {
    if (submitting) return;
    const remains = order.products.map((_, ri) => remainOf(ri));
    if (remains.some((n) => n < 0)) {
      notify('error', '包裹数量之和不能超过原订单数量');
      return;
    }
    if (remains.some((n) => n !== 0)) {
      notify('warning', '请将所有商品数量分配到包裹中，剩余数量须为 0');
      return;
    }
    const validCols = colTotals.map((n, idx) => ({ n, idx })).filter((x) => x.n > 0).map((x) => x.idx);
    if (validCols.length < 2) {
      notify('warning', '至少需要拆成 2 个有商品的包裹');
      return;
    }
    const trackNos = order.logistics.deliveryNos;
    const missingTracks = trackNos.map((_, ti) => ti).filter((ti) => !validCols.includes(assignments[ti] ?? -1));
    if (missingTracks.length > 0) {
      setTrackError(missingTracks);
      notify('warning', `请为运单号 ${trackNos[missingTracks[0]]} 指定所属包裹`);
      return;
    }
    const packages: PackageDraft[] = validCols.map((ci) => ({
      products: order.products
        .map((product, ri) => ({ product, qty: qtys[ri]?.[ci] || 0 }))
        .filter((item) => item.qty > 0),
      deliveryNos: trackNos.filter((_, ti) => assignments[ti] === ci),
    }));
    setSubmitting(true);
    submitTimer.current = window.setTimeout(() => {
      submitTimer.current = null;
      setSubmitting(false);
      onConfirm(packages);
    }, 450);
  };

  return (
    <div className="mo-overlay">
      <div
        className="mo-dialog mo-split-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="拆包"
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">拆包</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          <div className="split-top">
            <div className="split-tip">为每个包裹填写商品数量，所有包裹数量之和不能超过原订单数量</div>
            <button type="button" className="mo-btn mo-btn--outline-primary" onClick={addPackage}>
              <Plus size={14} />
              <span>添加包裹</span>
            </button>
          </div>
          <div className="split-table-wrap">
            <table className="split-table">
              <thead>
                <tr>
                  <th className="split-th-info">商品信息</th>
                  <th className="split-th-qty">原数量</th>
                  {Array.from({ length: pkgCount }).map((_, ci) => (
                    <th className="split-th-pkg" key={ci}>
                      <span>包裹{ci + 1}</span>
                      {ci > 0 ? (
                        <button
                          type="button"
                          className="split-del-col"
                          aria-label={`删除包裹${ci + 1}`}
                          onClick={() => removePackage(ci)}
                        >
                          <X size={11} />
                        </button>
                      ) : null}
                    </th>
                  ))}
                  <th className="split-th-qty">剩余</th>
                </tr>
              </thead>
              <tbody>
                {order.products.map((product, ri) => {
                  const remain = remainOf(ri);
                  return (
                    <tr key={`${product.id}-${ri}`}>
                      <td className="split-td-info">
                        <div className="split-prod">
                          <img className="split-prod-img" src={product.img} alt="" />
                          <div className="split-prod-info">
                            <div className="split-prod-title">{product.itemName}</div>
                            <div className="split-prod-meta">
                              {product.attrs.map((a) => (
                                <span key={a.label} className="split-attr">
                                  <em>{a.label}：</em>
                                  {a.value}
                                </span>
                              ))}
                              <span className="split-meta-sep">|</span>
                              <span>
                                USD {money(product.price)} × {product.quantity}
                              </span>
                              <span className="split-meta-sep">|</span>
                              <span>SkuCode: {product.skuCode}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="split-td-qty">{product.quantity}</td>
                      {Array.from({ length: pkgCount }).map((_, ci) => (
                        <td className="split-td-qty" key={ci}>
                          <QtyInput
                            value={qtys[ri]?.[ci] ?? 0}
                            max={product.quantity}
                            onChange={(value) => setQty(ri, ci, value)}
                          />
                        </td>
                      ))}
                      <td className={`split-td-qty split-remain${remain < 0 ? ' is-neg' : ''}`}>{remain}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {order.logistics.deliveryNos.length > 0 ? (
            <div className="split-track-section">
              <div className="split-track-head">
                <span className="split-track-title">
                  运单号分配
                  <span className="split-track-required">*</span>
                </span>
                <span className="split-track-sub">主订单已申请运单号，请为该运单号指定所属包裹</span>
              </div>
              <div className="split-track-list">
                {order.logistics.deliveryNos.map((no, ti) => {
                  const assigned = assignments[ti] ?? -1;
                  return (
                    <div className={`split-track-row${trackError.includes(ti) ? ' is-error' : ''}`} key={no}>
                      <span className="split-track-label">运单号</span>
                      <span className="split-track-no">{no}</span>
                      <span className="split-track-arrow">→</span>
                      <SelectBox
                        value={assigned >= 0 && assigned < pkgCount ? `包裹${assigned + 1}` : '请选择包裹'}
                        options={Array.from({ length: pkgCount }, (_, ci) => `包裹${ci + 1}`)}
                        onChange={(v) => {
                          const ci = Array.from({ length: pkgCount }, (_, i) => `包裹${i + 1}`).indexOf(v);
                          setAssignments((prev) => prev.map((a, i) => (i === ti ? ci : a)));
                          setTrackError((prev) => prev.filter((i) => i !== ti));
                        }}
                        width={136}
                        size="small"
                        portal
                        className={trackError.includes(ti) ? 'is-error' : ''}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
        <div className="mo-dialog-foot mo-dialog-foot--split">
          <div className="split-summary">
            共拆 <span className="summary-num">{validPkgCount}</span> 个包裹，
            <span className="summary-num">{totalPieces}</span> 件商品
          </div>
          <div className="mo-dialog-actions">
            <button type="button" className="mo-btn" onClick={onClose}>
              取消
            </button>
            <button
              type="button"
              className="mo-btn mo-btn--primary"
              disabled={submitting}
              onClick={handleConfirm}
            >
              {submitting ? <Loader2 size={14} className="mo-spin" /> : null}
              <span>确认拆包</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function splitTotalQty(order: Order): number {
  return sumQty(order.products);
}
