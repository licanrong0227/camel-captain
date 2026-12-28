import React, { useEffect, useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Order } from '../data/orders';
import { money } from '../data/orders';
import type { ToastType } from './ui';

export interface MergeTrackChoice {
  deliveryNo?: string;
  reapplyTrackNo?: boolean;
  provider?: string;
}

export type MergeInitialScenario = 'less-than-2';

export function MergeDialog({
  open,
  orders,
  onClose,
  onConfirm,
  notify,
  initialScenario,
  scenarioToken,
}: {
  open: boolean;
  orders: Order[];
  onClose: () => void;
  onConfirm: (selectedOrders: Order[], choice: MergeTrackChoice) => void;
  notify: (type: ToastType, text: string) => void;
  initialScenario?: MergeInitialScenario;
  scenarioToken?: number;
}) {
  const [checkedIds, setCheckedIds] = useState<Set<number>>(new Set());
  const [selectedTrackNo, setSelectedTrackNo] = useState<string>('__reapply__');
  const [selectedChannel, setSelectedChannel] = useState<string>('');

  const idsKey = orders.map((o) => o.id).join(',');
  const trackOptions = useMemo(() => {
    const list: string[] = [];
    orders.forEach((o) => {
      const no = o.logistics.deliveryNos[0];
      if (no && !list.includes(no)) list.push(no);
    });
    return list;
  }, [idsKey, open]);

  useEffect(() => {
    if (!open) return;
    setCheckedIds(new Set(orders.map((o) => o.id)));
    setSelectedTrackNo(trackOptions[0] || '__reapply__');
    setSelectedChannel('');
  }, [open, idsKey, scenarioToken]);

  useEffect(() => {
    if (!open || initialScenario !== 'less-than-2' || orders.length < 2) return;
    setCheckedIds(new Set([orders[0].id]));
    notify('warning', '请至少勾选 2 个订单进行合包');
  }, [open, idsKey, initialScenario, scenarioToken]);

  if (!open) return null;

  const checkedOrders = orders.filter((o) => checkedIds.has(o.id));
  const channelOptions = Array.from(
    new Set(checkedOrders.map((o) => (o.logistics.provider || '').trim()).filter(Boolean)),
  );
  const missingChannelCount = checkedOrders.filter((o) => !(o.logistics.provider || '').trim()).length;
  const activeChannel = channelOptions.includes(selectedChannel) ? selectedChannel : channelOptions[0] || '';

  const toggleRow = (id: number) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allChecked = orders.length > 0 && orders.every((o) => checkedIds.has(o.id));
  const someChecked = orders.some((o) => checkedIds.has(o.id));

  const toggleAll = () => {
    if (allChecked) setCheckedIds(new Set());
    else setCheckedIds(new Set(orders.map((o) => o.id)));
  };

  const handleConfirm = () => {
    const selected = orders.filter((o) => checkedIds.has(o.id));
    if (selected.length < 2) {
      notify('warning', '请至少勾选 2 个订单进行合包');
      return;
    }
    if (trackOptions.length > 1 && !selectedTrackNo) {
      notify('warning', '请选择运单号处理方式');
      return;
    }
    let choice: MergeTrackChoice;
    if (trackOptions.length > 1) {
      choice = selectedTrackNo === '__reapply__' ? { reapplyTrackNo: true } : { deliveryNo: selectedTrackNo };
    } else {
      choice = { reapplyTrackNo: true };
    }
    const selectedChannels = Array.from(
      new Set(selected.map((o) => (o.logistics.provider || '').trim()).filter(Boolean)),
    );
    if (selectedChannels.length > 1) {
      if (!activeChannel) {
        notify('warning', '请选择物流渠道');
        return;
      }
      choice = { ...choice, provider: activeChannel };
    } else if (selectedChannels.length === 1) {
      choice = { ...choice, provider: selectedChannels[0] };
    }
    onConfirm(selected, choice);
  };

  return (
    <div className="mo-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-merge-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="合包"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">合包</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          <div className="merge-table-wrap">
            <table className="merge-table">
              <thead>
                <tr>
                  <th className="merge-th-check">
                    <span
                      className={`mo-check${allChecked ? ' is-checked' : someChecked ? ' is-indeterminate' : ''}`}
                      onClick={toggleAll}
                    >
                      {allChecked ? <Check size={12} strokeWidth={3} /> : someChecked ? <i className="mo-check-dash" /> : null}
                    </span>
                  </th>
                  <th className="merge-th-buyer">买家</th>
                  <th className="merge-th-no">平台订单号</th>
                  <th className="merge-th-product">产品</th>
                  <th className="merge-th-store">店铺</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const product = order.products[0];
                  const checked = checkedIds.has(order.id);
                  const initial = (order.buyer.contactName || order.buyer.name || '-').trim().charAt(0).toUpperCase();
                  return (
                    <tr key={order.id} className={checked ? 'is-checked' : ''} onClick={() => toggleRow(order.id)}>
                      <td className="merge-td-check">
                        <span className={`mo-check${checked ? ' is-checked' : ''}`}>
                          {checked ? <Check size={12} strokeWidth={3} /> : null}
                        </span>
                      </td>
                      <td>
                        <div className="merge-buyer">
                          <span className="merge-buyer-avatar">{initial}</span>
                          <span className="merge-buyer-name">{order.buyer.contactName || '-'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="merge-order-no">{order.platOrderNo || '-'}</div>
                        <div className="merge-order-id">ID: {order.id}</div>
                      </td>
                      <td>
                        <div className="merge-product">
                          <img className="merge-product-img" src={product.img} alt="" />
                          <div className="merge-product-meta">
                            <div className="merge-product-title">{product.itemName || '-'}</div>
                            <div className="merge-product-sku">
                              <span>
                                USD {money(product.price)} × {product.quantity}
                              </span>
                              <span className="merge-sku-sep">|</span>
                              <span>SkuCode: {product.skuCode}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="merge-store-name" title={order.storeName}>
                          {order.storeName || '-'}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {channelOptions.length > 1 ? (
            <div className="merge-track-section">
              <div className="merge-track-tip">
                所选订单物流渠道不一致，合包后需统一为同一物流渠道，请选择要使用的物流渠道：
              </div>
              <div className="merge-track-radios">
                {channelOptions.map((channel) => (
                  <button
                    type="button"
                    key={channel}
                    className={`merge-track-radio${activeChannel === channel ? ' is-checked' : ''}`}
                    onClick={() => setSelectedChannel(channel)}
                  >
                    <span className="merge-radio-dot" />
                    <span>{channel}</span>
                  </button>
                ))}
              </div>
              {missingChannelCount > 0 ? (
                <div className="merge-track-subtip">
                  未选择物流渠道的 {missingChannelCount} 个订单将共用所选的物流渠道。
                </div>
              ) : null}
            </div>
          ) : channelOptions.length === 1 && missingChannelCount > 0 ? (
            <div className="merge-track-section">
              <div className="merge-track-tip">
                有 {missingChannelCount} 个订单未选择物流渠道，合包后将共用已选渠道订单的物流渠道：{channelOptions[0]}。
              </div>
            </div>
          ) : null}

          {trackOptions.length > 1 ? (
            <div className="merge-track-section">
              <div className="merge-track-tip">所选订单已申请不同运单号，请选择沿用哪个运单号，或选择重新申请：</div>
              <div className="merge-track-radios">
                {trackOptions.map((no) => (
                  <button
                    type="button"
                    key={no}
                    className={`merge-track-radio${selectedTrackNo === no ? ' is-checked' : ''}`}
                    onClick={() => setSelectedTrackNo(no)}
                  >
                    <span className="merge-radio-dot" />
                    <span>{no}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className={`merge-track-radio${selectedTrackNo === '__reapply__' ? ' is-checked' : ''}`}
                  onClick={() => setSelectedTrackNo('__reapply__')}
                >
                  <span className="merge-radio-dot" />
                  <span>重新申请运单号</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="mo-btn mo-btn--primary" onClick={handleConfirm}>
              确认合包
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
