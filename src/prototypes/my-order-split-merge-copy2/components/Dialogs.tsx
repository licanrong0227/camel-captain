import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Link2, MapPin, PackageOpen, Search, Truck, X } from 'lucide-react';
import type { Order, OrderRowRef, Product, PurchaseRecord } from '../data/orders';
import {
  cny,
  money,
  DEFAULT_PROVIDER,
  createPurchaseRecord,
  getPackageMembers,
  isCountedPurchase,
  sumQty,
  summarizePurchase,
} from '../data/orders';
import { Copyable } from './ui';
import { WarningFilled } from './icons';
import { SelectBox } from './SelectBox';

export const CHANNEL_OPTIONS = [
  DEFAULT_PROVIDER,
  'Seller-Defined Expedited Shipping',
  'DHL eCommerce Packet Plus',
];

interface ShippingChannelOption {
  id: number;
  key: string;
  name: string;
}

interface ShippingGroupOption {
  id: string;
  name: string;
  channels: ShippingChannelOption[];
}

const SHIPPING_GROUPS: ShippingGroupOption[] = [
  {
    id: 'dhgate-online',
    name: 'Dhgate线上物流2.0',
    channels: [
      { id: 87, key: 'P1012', name: 'LKA-美国标准专线(普+特)-HP' },
      { id: 89, key: 'P1027', name: 'LKA-美国服装专线(普+特)-HP' },
      { id: 92, key: 'P1044', name: '美国服装专线(普+特)-LL' },
    ],
  },
  {
    id: 'wind-dandelion',
    name: '风吹蒲公英',
    channels: [
      { id: 38, key: '1881', name: '美国小包专线-普货' },
      { id: 39, key: '1941', name: '美国岛屿专线(普货)' },
      { id: 40, key: '2001', name: '全球邮政小包' },
      { id: 41, key: '2061', name: '全球邮政小包-带电' },
      { id: 42, key: '2201', name: '邮政官方E邮宝-线下' },
      { id: 43, key: '2281', name: '燕文精品追踪-普货' },
      { id: 44, key: '1861', name: '测试' },
    ],
  },
];

export function RouteAuditDialog({
  open,
  mergedOrders = [],
  onClose,
  onConfirm,
  onError,
  onViewPackage,
}: {
  open: boolean;
  mergedOrders?: Order[];
  onClose: () => void;
  onConfirm: (channelLabel: string) => void;
  onError: (text: string) => void;
  onViewPackage?: (packageNo: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setKeyword('');
      setSelected(null);
      setExpanded(SHIPPING_GROUPS.reduce<Record<string, boolean>>((acc, group) => {
        acc[group.id] = true;
        return acc;
      }, {}));
    }
  }, [open]);

  if (!open) return null;

  const query = keyword.trim().toLowerCase();
  const mergedPackageNo = mergedOrders[0]?.packageNo || '';
  const groups = SHIPPING_GROUPS.map((group) => ({
    ...group,
    channels: group.channels.filter((channel) => {
      if (!query) return true;
      const label = `${channel.key} ${channel.name}`.toLowerCase();
      return label.includes(query) || group.name.toLowerCase().includes(query);
    }),
  })).filter((group) => group.channels.length > 0);

  const submit = () => {
    for (const group of SHIPPING_GROUPS) {
      const found = group.channels.find((channel) => channel.id === selected);
      if (found) {
        onConfirm(`${found.key} ${found.name}`);
        return;
      }
    }
    onError('请选择物流渠道');
  };

  return (
    <div className="mo-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog route-audit-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="线路审核"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">线路审核</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body route-audit-body">
          {mergedOrders.length > 1 ? (
            <div className="waybill-merge-notice route-audit-merge-notice">
              <div className="waybill-merge-title">
                <WarningFilled size={15} />
                <span>合包提醒</span>
              </div>
              <div>
                该订单已与另外 {mergedOrders.length - 1} 个订单合包，审核后包裹内全部 {mergedOrders.length}{' '}
                个订单将共用所选物流渠道并通过线路审核。
              </div>
              <div className="waybill-merge-orders">
                <span className="waybill-merge-orders-text">
                  合包订单：{mergedOrders.map((order) => order.platOrderNo).join('、')}
                </span>
                {onViewPackage && mergedPackageNo ? (
                  <button
                    type="button"
                    className="waybill-view-package"
                    onClick={() => onViewPackage(mergedPackageNo)}
                  >
                    查看包裹
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
          <div className="route-audit-search">
            <input
              ref={searchRef}
              className="route-audit-search-input"
              placeholder="快速搜索物流线"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
            {keyword ? (
              <button
                type="button"
                className="route-audit-search-clear"
                aria-label="清空搜索"
                onClick={() => {
                  setKeyword('');
                  searchRef.current?.focus();
                }}
              >
                <X size={14} />
              </button>
            ) : null}
            <button
              type="button"
              className="route-audit-search-btn"
              aria-label="搜索"
              onClick={() => searchRef.current?.focus()}
            >
              <Search size={15} />
            </button>
          </div>
          <div className="route-audit-list">
            {groups.length === 0 ? (
              <div className="route-audit-empty">暂无匹配的物流线</div>
            ) : (
              groups.map((group) => {
                const isOpen = query ? true : expanded[group.id] !== false;
                return (
                  <div className="route-audit-group" key={group.id}>
                    <button
                      type="button"
                      className="route-audit-group-head"
                      aria-expanded={isOpen}
                      onClick={() => {
                        if (query) return;
                        setExpanded((prev) => ({ ...prev, [group.id]: !isOpen }));
                      }}
                    >
                      {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      <span>{group.name}</span>
                    </button>
                    {isOpen ? (
                      <div className="route-audit-channels">
                        {group.channels.map((channel) => {
                          const checked = selected === channel.id;
                          return (
                            <label
                              key={channel.id}
                              className={`route-audit-channel${checked ? ' is-checked' : ''}`}
                            >
                              <input
                                type="radio"
                                name="route-audit-channel"
                                checked={checked}
                                onChange={() => setSelected(channel.id)}
                              />
                              <span className="merge-radio-dot" aria-hidden="true" />
                              <span className="route-audit-channel-label">
                                {channel.key} {channel.name}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="mo-btn mo-btn--primary" onClick={submit}>
              审核
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChannelDialog({
  open,
  current,
  hasMerged = false,
  hasIndependent = false,
  onClose,
  onApply,
}: {
  open: boolean;
  current: string;
  hasMerged?: boolean;
  hasIndependent?: boolean;
  onClose: () => void;
  onApply: (provider: string) => void;
}) {
  const [value, setValue] = useState(current);
  useEffect(() => {
    if (open) setValue(current || DEFAULT_PROVIDER);
  }, [open, current]);
  if (!open) return null;
  return (
    <div className="mo-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-small-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="修改物流渠道"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">修改物流渠道</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          {hasMerged ? (
            <div className="waybill-merge-notice">
              <div className="waybill-merge-title">
                <WarningFilled size={15} />
                <span>合包提醒</span>
              </div>
              <div>
                {hasIndependent
                  ? '所选订单包含独立订单和已合包订单，修改物流渠道后，独立订单仅修改所选订单，每个包裹内全部订单（含未勾选的同包裹订单）将同步修改为该物流渠道。'
                  : '所选订单包含已合包订单，修改物流渠道后，每个包裹内全部订单（含未勾选的同包裹订单）将同步修改为该物流渠道。'}
              </div>
            </div>
          ) : null}
          <div className="small-dialog-tip">请选择修改后的物流渠道：</div>
          <div className="channel-options">
            {CHANNEL_OPTIONS.map((item) => (
              <button
                type="button"
                key={item}
                className={`channel-option${value === item ? ' is-checked' : ''}`}
                onClick={() => setValue(item)}
              >
                <span className="merge-radio-dot" />
                <span>{item}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="mo-btn mo-btn--primary" onClick={() => onApply(value)}>
              确定
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ApplyWaybillDialog({
  open,
  members,
  packageNo,
  existing,
  onClose,
  onConfirm,
  onViewPackage,
}: {
  open: boolean;
  members: Order[];
  packageNo: string;
  existing: string;
  onClose: () => void;
  onConfirm: (mode: 'reuse' | 'reapply') => void;
  onViewPackage?: (packageNo: string) => void;
}) {
  const [choice, setChoice] = useState<'reuse' | 'reapply'>('reuse');
  useEffect(() => {
    if (open) setChoice('reuse');
  }, [open, existing]);

  if (!open) return null;
  const packageCount = members.length;
  const allowExisting = packageCount <= 1 && !!existing;
  const reuse = allowExisting && choice === 'reuse';

  return (
    <div className="mo-overlay mo-overlay--confirm" onMouseDown={onClose}>
      <div
        className="mo-confirm mo-apply-waybill-confirm"
        role="dialog"
        aria-modal="true"
        aria-label="申请运单号"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-confirm-head">
          <WarningFilled size={20} color="#FF7D29" />
          <span>申请运单号</span>
        </div>
        <div className="mo-confirm-body">
          {packageCount > 1 ? (
            <div className="waybill-merge-notice">
              <div className="waybill-merge-title">
                <WarningFilled size={15} />
                <span>合包提醒</span>
              </div>
              <div>
                {existing
                  ? `该订单已与另外 ${packageCount - 1} 个订单合包，申请后包裹内全部 ${packageCount} 个订单将重新分配并共用新的运单号。`
                  : `该订单已与另外 ${packageCount - 1} 个订单合包，申请后包裹内全部 ${packageCount} 个订单将共用同一个运单号。`}
              </div>
              <div className="waybill-merge-orders">
                <span className="waybill-merge-orders-text">
                  合包订单：{members.map((member) => member.platOrderNo).join('、')}
                </span>
                {onViewPackage && packageNo ? (
                  <button
                    type="button"
                    className="waybill-view-package"
                    onClick={() => onViewPackage(packageNo)}
                  >
                    查看包裹
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
          {allowExisting ? (
            <>
              <div className="waybill-confirm-tip">
                该订单已申请过运单号（{existing}），请选择处理方式：
              </div>
              <div className="channel-options waybill-apply-options">
                <button
                  type="button"
                  className={`channel-option${choice === 'reuse' ? ' is-checked' : ''}`}
                  onClick={() => setChoice('reuse')}
                >
                  <span className="merge-radio-dot" />
                  <span className="waybill-apply-option-label">直接使用该运单号</span>
                  <span className="waybill-apply-option-sub">{existing}</span>
                </button>
                <button
                  type="button"
                  className={`channel-option${choice === 'reapply' ? ' is-checked' : ''}`}
                  onClick={() => setChoice('reapply')}
                >
                  <span className="merge-radio-dot" />
                  <span className="waybill-apply-option-label">重新申请运单号</span>
                  <span className="waybill-apply-option-sub">由敦煌重新分配</span>
                </button>
              </div>
            </>
          ) : (
            <div className="waybill-confirm-tip">确定申请运单号吗？</div>
          )}
        </div>
        <div className="mo-confirm-foot">
          <button type="button" className="mo-btn" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="mo-btn mo-btn--primary"
            onClick={() => onConfirm(allowExisting ? choice : 'reapply')}
          >
            {reuse ? '确认使用' : '确认申请'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function RowPromptDialog({
  open,
  title,
  tip,
  notice,
  placeholder,
  initial,
  confirmText = '确定',
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  tip?: string;
  notice?: React.ReactNode;
  placeholder?: string;
  initial: string;
  confirmText?: string;
  onClose: () => void;
  onConfirm: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) {
      setValue(initial);
      setError('');
    }
  }, [open, initial]);
  if (!open) return null;
  const submit = () => {
    const next = value.trim();
    if (!next) {
      setError('请输入运单号');
      return;
    }
    onConfirm(next);
  };
  return (
    <div className="mo-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-small-dialog mo-od-prompt"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">{title}</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          {notice ? <div className="mo-od-prompt-notice">{notice}</div> : null}
          {tip ? <div className="mo-od-prompt-tip">{tip}</div> : null}
          <input
            className="mo-input"
            value={value}
            autoFocus
            placeholder={placeholder || '请输入'}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit();
            }}
          />
          {error ? <div className="mo-od-field-error">{error}</div> : null}
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="mo-btn mo-btn--primary" onClick={submit}>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ZipDialog({
  open,
  initial,
  count,
  onClose,
  onApply,
  notify,
}: {
  open: boolean;
  initial: string;
  count: number;
  onClose: () => void;
  onApply: (zip: string) => void;
  notify: (type: 'warning' | 'error' | 'success', text: string) => void;
}) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    if (open) setValue(initial);
  }, [open, initial]);
  if (!open) return null;
  const submit = () => {
    const v = value.trim();
    if (!v) {
      notify('warning', '请输入买家邮编');
      return;
    }
    if (!/^[A-Za-z0-9 -]{3,12}$/.test(v)) {
      notify('warning', '请输入正确的邮编格式');
      return;
    }
    onApply(v);
  };
  return (
    <div className="mo-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-small-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="修改买家邮编"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">修改买家邮编</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          <div className="small-dialog-tip">将选中的 {count} 个订单的买家邮编统一修改为：</div>
          <input
            className="mo-input"
            value={value}
            autoFocus
            placeholder="请输入邮编"
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit();
            }}
          />
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="mo-btn mo-btn--primary" onClick={submit}>
              确定
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const CHILD_TAG_CLASS: Record<string, string> = {
  已支付: 'success',
  已发货: 'success',
  已签收: 'success',
  等待发货: 'warn',
  等待买家付款: 'warn',
  部分发货: 'orange',
  已退款: 'danger',
  已作废: 'gray',
};

export function SplitOriginDialog({
  parent,
  onClose,
  onCancelSplit,
  onCopy,
}: {
  parent: Order | null;
  onClose: () => void;
  onCancelSplit: (parent: Order) => void;
  onCopy: (value: string) => void;
}) {
  const children = parent?.childOrders || [];

  if (!parent) return null;

  const buyer = parent.buyer;

  return (
    <div className="mo-overlay" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-origin-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="原订单信息"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">原订单信息</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          <div className="origin-main-card">
            <div className="origin-main-head">
              <div className="origin-main-title-wrap">
                <div className="o-tags">
                  <span className="o-tag o-tag--purple">原订单</span>
                  {parent.tags.map((tag) => (
                    <span className="o-tag o-tag--gray" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="detail-order-no">
                  <Copyable value={parent.platOrderNo} onCopied={onCopy}>
                    {parent.platOrderNo}
                  </Copyable>
                </div>
                <div className="o-store">
                  <span className="dh-badge">DH</span>
                  <span>{parent.storeName}</span>
                </div>
              </div>
              <div className="detail-hero-side">
                <div>
                  订单 ID：
                  <Copyable value={String(parent.id)} onCopied={onCopy}>
                    {parent.id}
                  </Copyable>
                </div>
                <div>子单数量：{children.length} 个</div>
              </div>
            </div>

            <div className="origin-info-grid">
              <div className="origin-info-block">
                <div className="origin-info-title">
                  <MapPin size={14} />
                  <span>买家信息</span>
                </div>
                <div>
                  姓名：{buyer.name}　联系电话：{buyer.mobile}
                </div>
                <div>
                  国家/地区：{buyer.countryName}({buyer.countryCode})　省/州：{buyer.state}　城市：{buyer.city}
                </div>
                <div>邮编：{buyer.zip}</div>
                <div>
                  详细地址：{buyer.addressLine1}
                  {buyer.addressLine2 ? ` ${buyer.addressLine2}` : ''}
                </div>
              </div>
              <div className="origin-info-block">
                <div className="origin-info-title">
                  <Truck size={14} />
                  <span>物流与时间</span>
                </div>
                <div>物流渠道：按子包裹查看物流</div>
                <div>
                  创建：{parent.times.create}　付款：{parent.times.pay}
                </div>
                <div>
                  发货：{parent.times.ship}　截止：{parent.times.deadline}
                </div>
              </div>
            </div>

            <div className="origin-products">
              <div className="origin-info-title">商品信息（{parent.products.length}）</div>
              {parent.products.map((product, idx) => (
                <div className="origin-product-row" key={`${product.id}-${idx}`}>
                  <img src={product.img} alt="" />
                  <div className="origin-product-main">
                    <div className="origin-product-title">{product.itemName}</div>
                    <div className="origin-product-spec">
                      {product.attrs.map((attr) => (
                        <span key={attr.label}>
                          {attr.label}：{attr.value}
                        </span>
                      ))}
                      <span className="origin-spec-sep">|</span>
                      <span>
                        USD {money(product.price)} × {product.quantity}
                      </span>
                      <span className="origin-spec-sep">|</span>
                      <span>SkuCode: {product.skuCode}</span>
                    </div>
                  </div>
                  <div className="origin-product-amount">USD {money(product.price * product.quantity)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="origin-children-head">
            <span className="origin-children-title">拆分子单（{children.length}）</span>
          </div>

          <div className="origin-table-wrap">
            <table className="origin-table">
              <thead>
                <tr>
                  <th className="origin-th-pkg">子单 / 状态</th>
                  <th className="origin-th-product">商品信息</th>
                  <th className="origin-th-logi">物流信息</th>
                  <th className="origin-th-amount">商品小计</th>
                </tr>
              </thead>
              <tbody>
                {children.map((child) => {
                  const product = child.products[0];
                  return (
                    <tr key={child.id}>
                      <td>
                        <div className="origin-pkg-id">
                          <Copyable value={child.packageNo || ''} onCopied={onCopy}>
                            包裹 ID {child.packageNo || '-'}
                          </Copyable>
                        </div>
                        <div className="o-tags origin-child-tags">
                          <span className="o-tag o-tag--purple">拆包子单</span>
                          {child.tags.map((tag) => (
                            <span key={tag} className={`o-tag o-tag--${CHILD_TAG_CLASS[tag] || 'gray'}`}>
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="origin-child-product">
                          <img src={product.img} alt="" />
                          <div className="origin-child-product-meta">
                            <div className="origin-child-product-title">{product.itemName}</div>
                            <div className="origin-child-product-sku">
                              USD {money(product.price)} × {product.quantity}
                              <span className="origin-spec-sep">|</span>
                              颜色：{product.attrs[0]?.value || '-'}
                              <span className="origin-spec-sep">|</span>
                              SkuCode: {product.skuCode}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="origin-child-logi">{child.logistics.provider || '-'}</div>
                        <div className="origin-child-track">{child.logistics.deliveryNos[0] || '-'}</div>
                      </td>
                      <td className="origin-td-amount">
                        <div className="data-usd">USD {money(child.salesUsd)}</div>
                        <div className="data-cny">CNY {money(cny(child.salesUsd))}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="mo-dialog-foot origin-dialog-foot">
          <button type="button" className="origin-cancel-split" onClick={() => onCancelSplit(parent)}>
            <PackageOpen size={14} />
            <span>取消拆包</span>
          </button>
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn mo-btn--primary" onClick={onClose}>
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PackageDialog({
  packageNo,
  orders,
  stacked = false,
  onClose,
  onViewOrder,
  onUnmerge,
  onCopy,
}: {
  packageNo: string | null;
  orders: Order[];
  stacked?: boolean;
  onClose: () => void;
  onViewOrder: (order: Order) => void;
  onUnmerge: (packageNo: string) => void;
  onCopy: (value: string) => void;
}) {
  if (!packageNo) return null;
  const members = getPackageMembers(orders, packageNo);
  if (members.length === 0) return null;

  const first = members[0];
  const buyer = first.buyer;
  const totalPieces = members.reduce((acc, order) => acc + sumQty(order.products), 0);
  const totalSales = members.reduce((acc, order) => acc + order.salesUsd, 0);
  const sharedDeliveryNo = members.find((order) => order.logistics.deliveryNos[0])?.logistics.deliveryNos[0] || '';

  return (
    <div className={`mo-overlay${stacked ? ' mo-overlay--package-stacked' : ''}`} onMouseDown={onClose}>
      <div
        className="mo-dialog mo-origin-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="包裹信息"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">包裹信息</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          <div className="origin-main-card">
            <div className="origin-main-head">
              <div className="origin-main-title-wrap">
                <div className="o-tags">
                  <span className="o-tag o-tag--purple">已合包</span>
                </div>
                <div className="detail-order-no">
                  <Copyable value={packageNo} onCopied={onCopy}>
                    包裹号 {packageNo}
                  </Copyable>
                </div>
                <div className="o-store">
                  <span className="dh-badge">DH</span>
                  <span>{first.storeName}</span>
                </div>
              </div>
              <div className="detail-hero-side">
                <div>订单数量：{members.length} 个</div>
                <div>商品件数：{totalPieces} 件</div>
              </div>
            </div>

            <div className="origin-info-grid">
              <div className="origin-info-block">
                <div className="origin-info-title">
                  <MapPin size={14} />
                  <span>买家信息</span>
                </div>
                <div>
                  姓名：{buyer.name}　联系电话：{buyer.mobile}
                </div>
                <div>
                  国家/地区：{buyer.countryName}({buyer.countryCode})　省/州：{buyer.state}　城市：{buyer.city}
                </div>
                <div>邮编：{buyer.zip}</div>
                <div>
                  详细地址：{buyer.addressLine1}
                  {buyer.addressLine2 ? ` ${buyer.addressLine2}` : ''}
                </div>
              </div>
              <div className="origin-info-block">
                <div className="origin-info-title">
                  <Truck size={14} />
                  <span>物流与金额</span>
                </div>
                <div>物流渠道：{first.logistics.provider || DEFAULT_PROVIDER}</div>
                <div>运单号：{sharedDeliveryNo || '待统一申请'}</div>
                <div>销售额：USD {money(totalSales)}　CNY {money(cny(totalSales))}</div>
              </div>
            </div>
          </div>

          <div className="origin-children-head">
            <span className="origin-children-title">包裹内订单（{members.length}）</span>
          </div>

          <div className="origin-table-wrap">
            <table className="origin-table origin-table--package">
              <thead>
                <tr>
                  <th className="origin-th-pkg">订单 / 状态</th>
                  <th className="origin-th-product">商品信息</th>
                  <th className="origin-th-amount">销售额</th>
                </tr>
              </thead>
              <tbody>
                {members.map((order) => (
                  <tr key={order.id} className="is-clickable" onClick={() => onViewOrder(order)}>
                    <td>
                      <div className="origin-pkg-id">
                        <Copyable value={order.platOrderNo} onCopied={onCopy}>
                          {order.platOrderNo}
                        </Copyable>
                      </div>
                      <div className="origin-order-id">ID: {order.id}</div>
                      <div className="o-tags origin-child-tags">
                        {order.tags.map((tag) => (
                          <span key={tag} className={`o-tag o-tag--${CHILD_TAG_CLASS[tag] || 'gray'}`}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      {order.products.map((product, idx) => (
                        <div className="origin-child-product" key={`${product.id}-${idx}`}>
                          <img src={product.img} alt="" />
                          <div className="origin-child-product-meta">
                            <div className="origin-child-product-title">{product.itemName}</div>
                            <div className="origin-child-product-sku">
                              USD {money(product.price)} × {product.quantity}
                              <span className="origin-spec-sep">|</span>
                              {product.attrs[0]?.label}：{product.attrs[0]?.value || '-'}
                              <span className="origin-spec-sep">|</span>
                              SkuCode: {product.skuCode}
                            </div>
                          </div>
                        </div>
                      ))}
                    </td>
                    <td className="origin-td-amount">
                      <div className="data-usd">USD {money(order.salesUsd)}</div>
                      <div className="data-cny">CNY {money(cny(order.salesUsd))}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="mo-dialog-foot origin-dialog-foot">
          <button type="button" className="origin-cancel-split" onClick={() => onUnmerge(packageNo)}>
            <PackageOpen size={14} />
            <span>解除合包</span>
          </button>
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn mo-btn--primary" onClick={onClose}>
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface UnmergePackageInfo {
  packageNo: string;
  members: Order[];
  deliveryNo: string;
}

export function UnmergeDialog({
  open,
  packages,
  totalOrders,
  scope,
  onClose,
  onConfirm,
}: {
  open: boolean;
  packages: UnmergePackageInfo[];
  totalOrders: number;
  scope: 'single' | 'batch';
  onClose: () => void;
  onConfirm: (assignments: Record<string, number>) => void;
}) {
  const [assignments, setAssignments] = useState<Record<string, number>>({});

  const assignKey = packages.map((p) => `${p.packageNo}:${p.deliveryNo}:${p.members.map((m) => m.id).join(',')}`).join('|');
  useEffect(() => {
    if (!open) return;
    const next: Record<string, number> = {};
    packages.forEach((p) => {
      if (p.deliveryNo && p.members.length > 0) next[p.packageNo] = p.members[0].id;
    });
    setAssignments(next);
  }, [open, assignKey]);

  if (!open) return null;
  const withWaybill = packages.filter((p) => p.deliveryNo);
  const single = scope === 'single' && packages.length === 1;

  return (
    <div className="mo-overlay mo-overlay--confirm" onMouseDown={onClose}>
      <div
        className="mo-confirm mo-unmerge-confirm"
        role="dialog"
        aria-modal="true"
        aria-label="解除合包"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-confirm-head">
          <WarningFilled size={20} color="#FF7D29" />
          <span>解除合包</span>
        </div>
        <div className="mo-confirm-body">
          <div>
            {single
              ? `确定解除包裹 ${packages[0].packageNo} 的合包吗？包裹内 ${packages[0].members.length} 个订单将恢复为独立订单。`
              : `确定解除选中的 ${packages.length} 个包裹吗？包裹内共 ${totalOrders} 个订单将恢复为独立订单。`}
          </div>
          {withWaybill.map((pkg) => (
            <div className="unmerge-track-block" key={pkg.packageNo}>
              <div className="unmerge-track-tip">
                {single ? (
                  <>
                    该包裹已申请运单号：<b>{pkg.deliveryNo}</b>，请指定该运单号归属的订单：
                  </>
                ) : (
                  <>
                    包裹 <b>{pkg.packageNo}</b> 已申请运单号：<b>{pkg.deliveryNo}</b>，请指定该运单号归属的订单：
                  </>
                )}
              </div>
              <div className="channel-options">
                {pkg.members.map((member) => {
                  const checked = assignments[pkg.packageNo] === member.id;
                  return (
                    <button
                      type="button"
                      key={member.id}
                      className={`channel-option${checked ? ' is-checked' : ''}`}
                      onClick={() =>
                        setAssignments((prev) => ({ ...prev, [pkg.packageNo]: member.id }))
                      }
                    >
                      <span className="merge-radio-dot" />
                      <span>{member.platOrderNo}</span>
                    </button>
                  );
                })}
              </div>
              <div className="unmerge-track-hint">其余订单的运单号将被清空，解除后可分别重新申请运单号。</div>
            </div>
          ))}
        </div>
        <div className="mo-confirm-foot">
          <button type="button" className="mo-btn" onClick={onClose}>
            取消
          </button>
          <button type="button" className="mo-btn mo-btn--primary" onClick={() => onConfirm(assignments)}>
            确定
          </button>
        </div>
      </div>
    </div>
  );
}

const PURCHASE_TAG_CLASS: Record<string, string> = {
  待确认: 'warn',
  待发货: 'warn',
  运输中: 'blue',
  已签收待入库: 'blue',
  已入库: 'success',
  已出库: 'success',
  已拒绝: 'danger',
  已作废: 'gray',
};

const PURCHASE_PLATFORMS: PurchaseRecord['platform'][] = ['1688', '线下采购', '其他平台'];
const PURCHASE_SUPPLIERS = ['测试供应商', '李灿荣供应商', '义乌市晨光服饰有限公司'];
const PURCHASE_SOURCES = [
  'https://detail.1688.com/offer/789012345678.html',
  'https://detail.1688.com/offer/679012345678.html',
];
const PURCHASE_ACCOUNTS = ['骆驼队长1688采购账号', '测试采购账号'];
const OFFLINE_ADDRESS_LABELS = [
  '浙江省 / 金华市 / 义乌市 / 稠城街道商贸大道 88 号 / 李灿荣 / 138****5678 / 322000',
  '广东省 / 广州市 / 白云区 / 机场路 1688 号 / 测试收件人 / 139****1234 / 510000',
];
const SOURCE_UNIT_PRICE = 12.5;

export function PurchaseInfoDialog({
  product,
  onClose,
  onPurchase,
  notify,
}: {
  product: Product | null;
  onClose: () => void;
  onPurchase: (record: PurchaseRecord) => void;
  notify: (type: 'warning' | 'error' | 'success', text: string) => void;
}) {
  const [mode, setMode] = useState<'info' | 'create'>('info');
  const [platform, setPlatform] = useState<PurchaseRecord['platform']>('1688');
  const [platformOrderNo, setPlatformOrderNo] = useState('');
  const [purchaseQty, setPurchaseQty] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [receiptAddress, setReceiptAddress] = useState('');
  const [purchaseLink, setPurchaseLink] = useState('');
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareSkuQty, setCompareSkuQty] = useState(0);
  const [compareAccount, setCompareAccount] = useState('');
  const [compareAddress, setCompareAddress] = useState('');
  const [compareQuoteMode, setCompareQuoteMode] = useState<'fenxiao' | 'general'>('general');
  const [compareAutoPay, setCompareAutoPay] = useState(true);

  const productId = product?.id;
  useEffect(() => {
    setMode('info');
    setCompareOpen(false);
  }, [productId]);

  if (!product) return null;
  const summary = summarizePurchase(product);
  const { state, ordered, purchased, remaining, records } = summary;
  const pillTone = state === '部分采购' ? 'partial' : state === '已采购' ? 'done' : 'none';
  const offline = platform === '线下采购';
  const specText = product.attrs.map((attr) => `${attr.label}: ${attr.value}`).join(' ') || '-';

  const startCreate = () => {
    setPlatform('1688');
    setPlatformOrderNo('');
    setPurchaseQty(String(Math.max(1, remaining)));
    setSupplierName('');
    setReceiptAddress('');
    setPurchaseLink(PURCHASE_SOURCES[0]);
    setCompareOpen(false);
    setMode('create');
  };

  const changePlatform = (next: string) => {
    setPlatform(next as PurchaseRecord['platform']);
    if (next === '线下采购' && !receiptAddress) {
      setReceiptAddress(OFFLINE_ADDRESS_LABELS[0]);
    }
  };

  const openCompare = () => {
    if (!purchaseLink) {
      notify('warning', '请选择采购链接');
      return;
    }
    const wanted = Math.floor(Number(purchaseQty) || 0) || Math.max(1, remaining);
    setCompareSkuQty(Math.min(Math.max(0, wanted), Math.max(0, product.stock)));
    setCompareAccount(PURCHASE_ACCOUNTS[0]);
    setCompareAddress(OFFLINE_ADDRESS_LABELS[0]);
    setCompareQuoteMode('general');
    setCompareAutoPay(true);
    setCompareOpen(true);
  };

  const submitCompare = () => {
    if (compareSkuQty <= 0) {
      notify('warning', '请填写采购数量');
      return;
    }
    if (!compareAccount) {
      notify('warning', '请选择采购账号');
      return;
    }
    if (!compareAddress) {
      notify('warning', '请选择收货地址');
      return;
    }
    notify('success', '下单请求已提交');
    setPlatformOrderNo(String(Date.now()));
    setPurchaseQty(String(compareSkuQty));
    setCompareOpen(false);
  };

  const submitCreate = () => {
    const orderNo = offline ? '' : platformOrderNo.trim();
    if (!offline && !orderNo) {
      notify('warning', '请填写采购平台订单号，或选择线下采购');
      return;
    }
    const qtyNum = Math.floor(Number(purchaseQty) || 0);
    if (qtyNum < 1) {
      notify('warning', '请填写采购数量（正整数）');
      return;
    }
    if (offline) {
      if (!supplierName) {
        notify('warning', '请选择线下采购商品的供应商');
        return;
      }
      if (!receiptAddress) {
        notify('warning', '请选择线下采购商品的收货地址');
        return;
      }
    }
    onPurchase(
      createPurchaseRecord({
        platform,
        quantity: qtyNum,
        supplier: offline ? supplierName : undefined,
        platformOrderNo: offline ? undefined : orderNo,
      }),
    );
    notify('success', '操作成功');
    setMode('info');
  };

  const creating = mode === 'create';

  return (
    <>
      <div className="mo-overlay" onMouseDown={onClose}>
        <div
          className="mo-dialog mo-purchase-dialog"
          role="dialog"
          aria-modal="true"
          aria-label={creating ? '发起采购' : '采购信息'}
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="mo-dialog-head">
            <span className="mo-dialog-title">{creating ? '发起采购' : '采购信息'}</span>
            <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
          <div className="mo-dialog-body">
            <div className="purchase-product">
              <img src={product.img} alt="" />
              <div className="purchase-product-info">
                <div className="purchase-product-title">{product.itemName}</div>
                <div className="prod-spec">
                  {product.attrs.map((attr) => (
                    <span className="prod-attr" key={attr.label}>
                      <em>{attr.label}：</em>
                      {attr.value}
                    </span>
                  ))}
                  <span className="prod-sep">|</span>
                  <span>SkuCode: {product.skuCode}</span>
                  <span className="prod-sep">|</span>
                  <span>线上产品编号：{product.itemCode}</span>
                </div>
              </div>
              <span className={`prod-purchase prod-purchase--${pillTone}`}>{state}</span>
            </div>

            {creating ? (
              <div className="purchase-form">
                {offline ? (
                  <div className="purchase-form-row">
                    <label className="purchase-form-label">供应商名称</label>
                    <div className="purchase-form-control">
                      <SelectBox
                        width={300}
                        value={supplierName}
                        options={PURCHASE_SUPPLIERS}
                        placeholder="请选择供应商"
                        allowClear
                        onChange={setSupplierName}
                      />
                    </div>
                  </div>
                ) : null}
                <div className="purchase-form-row">
                  <label className="purchase-form-label">采购链接</label>
                  <div className="purchase-form-control">
                    {offline ? (
                      <input className="mo-input" value="线下采购无需链接" disabled readOnly />
                    ) : (
                      <>
                        <SelectBox
                          width={300}
                          value={purchaseLink}
                          options={PURCHASE_SOURCES}
                          placeholder="请选择采购链接"
                          onChange={setPurchaseLink}
                        />
                        <button
                          type="button"
                          className="mo-btn mo-btn--primary purchase-link-btn"
                          aria-label="打开采购链接"
                          disabled={!purchaseLink}
                          onClick={() => window.open(purchaseLink, '_blank', 'noopener,noreferrer')}
                        >
                          <Link2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="mo-btn mo-btn--primary"
                          disabled={!purchaseLink}
                          onClick={openCompare}
                        >
                          采购
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="purchase-form-row">
                  <label className="purchase-form-label">采购平台订单号</label>
                  <div className="purchase-form-control">
                    <SelectBox
                      width={120}
                      value={platform}
                      options={PURCHASE_PLATFORMS}
                      onChange={changePlatform}
                    />
                    {offline ? (
                      <input className="mo-input" placeholder="自动生成采购单号" value="" disabled readOnly />
                    ) : (
                      <input
                        className="mo-input"
                        value={platformOrderNo}
                        placeholder="请输入采购平台订单号"
                        onChange={(event) => setPlatformOrderNo(event.target.value)}
                      />
                    )}
                    <span className="restock-qty-tip">
                      补采数量：
                      <input
                        className="mo-input restock-qty-input"
                        type="number"
                        min={1}
                        step={1}
                        disabled={!offline}
                        value={purchaseQty}
                        onChange={(event) => setPurchaseQty(event.target.value)}
                      />
                    </span>
                  </div>
                </div>
                {offline ? (
                  <div className="purchase-form-row">
                    <label className="purchase-form-label">收货地址</label>
                    <div className="purchase-form-control">
                      <SelectBox
                        width={420}
                        value={receiptAddress}
                        options={OFFLINE_ADDRESS_LABELS}
                        placeholder="请选择收货地址"
                        allowClear
                        onChange={setReceiptAddress}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <div className="purchase-stats">
                  <div className="purchase-stat">
                    <span className="purchase-stat-label">订单数量</span>
                    <strong className="purchase-stat-value">{ordered}</strong>
                  </div>
                  <div className="purchase-stat purchase-stat--done">
                    <span className="purchase-stat-label">已采购数量</span>
                    <strong className="purchase-stat-value">{purchased}</strong>
                  </div>
                  <div className="purchase-stat purchase-stat--remain">
                    <span className="purchase-stat-label">未采购数量</span>
                    <strong className="purchase-stat-value">{remaining}</strong>
                  </div>
                  <div className="purchase-stat purchase-stat--stock">
                    <span className="purchase-stat-label">库存数量</span>
                    <strong className="purchase-stat-value">{product.stock}</strong>
                  </div>
                </div>

                <div className="detail-section purchase-section">
                  <div className="detail-section-title purchase-section-head">
                    <span>采购单（{records.length}）</span>
                  </div>
                  {records.length === 0 ? (
                    <div className="purchase-empty">暂无采购单</div>
                  ) : (
                    <table className="purchase-table">
                      <thead>
                        <tr>
                          <th>采购单号</th>
                          <th>采购渠道</th>
                          <th>供应商</th>
                          <th className="is-right">采购数量</th>
                          <th>状态</th>
                          <th>采购时间</th>
                        </tr>
                      </thead>
                      <tbody>
                        {records.map((record) => {
                          const counted = isCountedPurchase(record);
                          return (
                            <tr key={record.purchaseNo} className={counted ? '' : 'is-excluded'}>
                              <td className="purchase-no">
                                <a
                                  className="purchase-no-link"
                                  href={`/prototypes/purchase-order-tracking/?searchType=platformOrderNo&searchValue=${encodeURIComponent(record.purchaseNo)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  {record.purchaseNo}
                                </a>
                              </td>
                              <td>{record.platform}</td>
                              <td className="purchase-supplier">{record.supplier}</td>
                              <td className="is-right">
                                <span className="purchase-qty">{record.quantity}</span>
                              </td>
                              <td>
                                <span className={`o-tag o-tag--${PURCHASE_TAG_CLASS[record.status] || 'gray'}`}>
                                  {record.status}
                                </span>
                              </td>
                              <td className="purchase-time">{record.createdAt}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}
          </div>
          <div className="mo-dialog-foot">
            <div className="mo-dialog-actions mo-dialog-actions--right">
              {creating ? (
                <>
                  <button type="button" className="mo-btn" onClick={() => setMode('info')}>
                    取消
                  </button>
                  <button type="button" className="mo-btn mo-btn--primary" onClick={submitCreate}>
                    确定
                  </button>
                </>
              ) : state === '部分采购' ? (
                <>
                  <button type="button" className="mo-btn" onClick={onClose}>
                    关闭
                  </button>
                  <button type="button" className="mo-btn mo-btn--primary" onClick={startCreate}>
                    发起采购
                  </button>
                </>
              ) : (
                <button type="button" className="mo-btn mo-btn--primary" onClick={onClose}>
                  关闭
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {compareOpen ? (
        <div className="mo-overlay mo-overlay--compare" onMouseDown={() => setCompareOpen(false)}>
          <div
            className="mo-dialog mo-compare-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="编辑采购信息"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mo-dialog-head">
              <span className="mo-dialog-title">编辑采购信息</span>
              <button
                type="button"
                className="mo-dialog-close"
                aria-label="关闭"
                onClick={() => setCompareOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="mo-dialog-body">
              <div className="purchase-compare">
                <div className="purchase-compare-col">
                  <img className="purchase-compare-thumb" src={product.img} alt="" />
                  <div className="purchase-compare-info">
                    <div className="purchase-compare-title">{product.itemName}</div>
                    <div className="purchase-compare-row">
                      <span className="k">采购平台</span>
                      <span className="v">1688</span>
                    </div>
                    <div className="purchase-compare-row">
                      <span className="k">采购源 itemID</span>
                      <span className="v">{product.itemCode}</span>
                    </div>
                    <div className="purchase-compare-row">
                      <span className="k">SKUID</span>
                      <span className="v">{product.skuCode}</span>
                    </div>
                    <div className="purchase-compare-row">
                      <span className="k">规格型号</span>
                      <span className="v">{specText}</span>
                    </div>
                    <div className="purchase-compare-row">
                      <span className="k">供应商名称</span>
                      <span className="v">义乌市晨光服饰有限公司</span>
                    </div>
                  </div>
                </div>
                <div className="purchase-compare-col">
                  <img className="purchase-compare-thumb" src={product.img} alt="" />
                  <div className="purchase-compare-info">
                    <div className="purchase-compare-title">{product.itemName}</div>
                    <div className="purchase-compare-row">
                      <span className="k">下单数量</span>
                      <span className="v">{remaining}件</span>
                    </div>
                    <div className="purchase-compare-row">
                      <span className="k">规格型号</span>
                      <span className="v">{specText}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="purchase-section-label">规格</div>
              <div className="purchase-spec-row">
                <span className="col-spec">{specText}</span>
                <span className="col-price">¥{SOURCE_UNIT_PRICE.toFixed(2)}</span>
                <span className="col-stock">{product.stock} 件</span>
                <span className="col-qty">
                  <input
                    className="mo-input"
                    type="number"
                    min={0}
                    max={product.stock}
                    value={compareSkuQty}
                    onChange={(event) => {
                      const next = Math.max(
                        0,
                        Math.min(product.stock, Math.floor(Number(event.target.value) || 0)),
                      );
                      setCompareSkuQty(next);
                    }}
                  />
                </span>
              </div>
              <div className="purchase-total">
                总金额： <em>¥ {(compareSkuQty * SOURCE_UNIT_PRICE).toFixed(2)}</em>
              </div>
              <div className="purchase-compare-form">
                <div className="purchase-form-row">
                  <label className="purchase-form-label">采购账号</label>
                  <div className="purchase-form-control">
                    <SelectBox
                      width={300}
                      value={compareAccount}
                      options={PURCHASE_ACCOUNTS}
                      placeholder="请选择"
                      onChange={setCompareAccount}
                    />
                  </div>
                </div>
                <div className="purchase-form-row">
                  <label className="purchase-form-label">报价方式</label>
                  <div className="purchase-form-control">
                    <div className="purchase-radio-row">
                      <button
                        type="button"
                        className={`channel-option${compareQuoteMode === 'fenxiao' ? ' is-checked' : ''}`}
                        onClick={() => setCompareQuoteMode('fenxiao')}
                      >
                        <span className="merge-radio-dot" />
                        <span>分销价</span>
                      </button>
                      <button
                        type="button"
                        className={`channel-option${compareQuoteMode === 'general' ? ' is-checked' : ''}`}
                        onClick={() => setCompareQuoteMode('general')}
                      >
                        <span className="merge-radio-dot" />
                        <span>批发价</span>
                      </button>
                    </div>
                  </div>
                </div>
                <div className="purchase-form-row">
                  <label className="purchase-form-label">收货地址</label>
                  <div className="purchase-form-control">
                    <SelectBox
                      width={360}
                      value={compareAddress}
                      options={OFFLINE_ADDRESS_LABELS}
                      placeholder="请选择收货地址"
                      onChange={setCompareAddress}
                    />
                    <button
                      type="button"
                      className="mo-btn mo-btn--primary"
                      disabled={!compareAccount}
                      onClick={() => notify('success', '同步收货地址成功')}
                    >
                      同步采购平台收货地址
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div className="mo-dialog-foot purchase-compare-foot">
              <span className="purchase-auto-pay">
                自动付款
                <button
                  type="button"
                  role="switch"
                  aria-checked={compareAutoPay}
                  aria-label="自动付款"
                  className={`purchase-switch${compareAutoPay ? ' is-on' : ''}`}
                  onClick={() => setCompareAutoPay(!compareAutoPay)}
                >
                  <span className="purchase-switch-dot" />
                </button>
              </span>
              <div className="mo-dialog-actions mo-dialog-actions--right">
                <button type="button" className="mo-btn" onClick={() => setCompareOpen(false)}>
                  取消
                </button>
                <button type="button" className="mo-btn mo-btn--primary" onClick={submitCompare}>
                  下单
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/* ---------- 导入货源 ---------- */
const SOURCE_TEMPLATE_URL = new URL('../assets/source_import.xlsx', import.meta.url).href;


export function ImportSourceDialog({
  open,
  onClose,
  onImported,
  notify,
}: {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
  notify: (type: 'warning' | 'error' | 'success', text: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setFile(null);
      setLoading(false);
    }
  }, [open]);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  if (!open) return null;

  const submit = () => {
    if (loading) return;
    if (!file) {
      notify('warning', '请选择Excel文件');
      return;
    }
    setLoading(true);
    timerRef.current = window.setTimeout(() => {
      setLoading(false);
      notify('success', '导入成功');
      onImported();
    }, 700);
  };

  return (
    <div className="mo-overlay" onMouseDown={loading ? undefined : onClose}>
      <div
        className="mo-dialog mo-import-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="导入货源"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">导入货源</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose} disabled={loading}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-dialog-body">
          <div className="mo-import-panel">
            <div className="mo-import-excel-icon" aria-hidden="true">
              <svg width="58" height="68" viewBox="0 0 58 68" fill="none">
                <path d="M8 4h28l14 14v42a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#fff" stroke="#e4e7ed" strokeWidth="1.5" />
                <path d="M36 4v10a4 4 0 0 0 4 4h10" fill="#f5f7fa" stroke="#e4e7ed" strokeWidth="1.5" />
                <rect x="10" y="28" width="28" height="22" rx="5" fill="#fff" stroke="#d9f0dd" strokeWidth="1.5" />
                <line x1="18" y1="44" x2="30" y2="44" stroke="#e4e7ed" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="18" y1="39" x2="30" y2="39" stroke="#e4e7ed" strokeWidth="1.5" strokeLinecap="round" />
                <rect x="4" y="24" width="24" height="24" rx="5" fill="#3fbf5f" />
                <path d="M10 30l12 12M22 30L10 42" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </div>
            <div className="mo-import-upload">
              <button
                type="button"
                className="mo-btn mo-btn--primary mo-import-select-btn"
                onClick={() => inputRef.current && inputRef.current.click()}
              >
                选择Excel文件
              </button>
              <input
                ref={inputRef}
                type="file"
                accept=".xls,.xlsx"
                className="mo-hidden-file"
                onChange={(event) => {
                  const picked = event.target.files && event.target.files[0];
                  if (picked) setFile(picked);
                  event.target.value = '';
                }}
              />
            </div>
            {file ? <span className="mo-import-filename">{file.name}</span> : null}
            <a
              className="mo-btn-template"
              href={SOURCE_TEMPLATE_URL}
              download="source_import.xlsx"
            >
              下载模板
            </a>
          </div>
        </div>
        <div className="mo-dialog-foot">
          <div className="mo-dialog-actions mo-dialog-actions--right">
            <button type="button" className="mo-btn" onClick={onClose} disabled={loading}>
              取消
            </button>
            <button type="button" className="mo-btn mo-btn--primary" onClick={submit} disabled={loading}>
              {loading ? '导入中…' : '确定'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
