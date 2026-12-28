import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Check,
  Copy,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleSlash,
  Eye,
  ExternalLink,
  FileText,
  Flag,
  Package,
  PackageOpen,
  PackageSearch,
  Pencil,
  Printer,
  RefreshCw,
  RotateCw,
  Route,
  Send,
  PackageCheck,
  Trash2,
  Truck,
  Undo2,
} from 'lucide-react';
import type { OrderBlock, OrderRowRef, Product } from '../data/orders';
import { cny, isMergedOrder, money, summarizePurchase, sumQty } from '../data/orders';
import { Copyable, copyText, Flag as CountryFlag } from './ui';

export const MARK_TAGS = ['加急', '重要', '待跟进', '已备注'];

const TAG_CLASS: Record<string, string> = {
  已支付: 'success',
  已发货: 'success',
  已签收: 'success',
  等待发货: 'warn',
  等待买家付款: 'warn',
  部分发货: 'orange',
  已退款: 'danger',
  已作废: 'gray',
  原订单: 'purple',
  加急: 'danger',
  重要: 'orange',
  待跟进: 'blue',
  已备注: 'gray',
};

interface RowProps {
  row: OrderRowRef;
  selected: boolean;
  expanded: boolean;
  showAllProducts: boolean;
  showPurchaseWarning: boolean;
  showShipWarning: boolean;
  onToggleSelect: (id: number) => void;
  onToggleExpand: (id: number) => void;
  onToggleProducts: (key: string, next: boolean) => void;
  onSplit: (row: OrderRowRef) => void;
  onCancelSplit: (row: OrderRowRef) => void;
  onViewOrder: (row: OrderRowRef) => void;
  onOpenOrigin: (row: OrderRowRef) => void;
  onOpenPackage: (packageNo: string) => void;
  onCopy: (value: string) => void;
  onVoid: (row: OrderRowRef) => void;
  onDelete: (row: OrderRowRef) => void;
  onRouteAudit: (row: OrderRowRef) => void;
  onToggleMark: (row: OrderRowRef, tag: string) => void;
  onViewPurchase: (orderId: number, productIndex: number) => void;
  onApplyWaybill: (row: OrderRowRef) => void;
  onSpecifyWaybill: (row: OrderRowRef) => void;
  onStartPurchase: (row: OrderRowRef, productIndex?: number) => void;
  onMarkCompleted: (row: OrderRowRef) => void;
  onSubmitToPlatform: (row: OrderRowRef) => void;
  onApplyMoney: (row: OrderRowRef) => void;
  onSyncMoney: (row: OrderRowRef) => void;
  onBackOrder: (row: OrderRowRef) => void;
  onPrintOrder: (row: OrderRowRef) => void;
  onReissue: (row: OrderRowRef) => void;
  onOutbound: (row: OrderRowRef) => void;
}

function SourceButton({ product }: { product: Product }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const sources = product.sources || [];

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const trigger = buttonRef.current;
    const pop = popRef.current;
    if (!trigger || !pop) return;
    const rect = trigger.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const gap = 8;
    let left = rect.left;
    if (left + popRect.width > window.innerWidth - 12) left = window.innerWidth - 12 - popRect.width;
    if (left < 12) left = 12;
    let top = rect.bottom + gap;
    if (top + popRect.height > window.innerHeight - 12) top = rect.top - gap - popRect.height;
    if (top < 12) top = 12;
    setPos({ top, left });
  }, [open]);

  const jump = (url: string) => {
    setOpen(false);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (sources.length === 0) return;
    if (sources.length === 1) {
      jump(sources[0].url);
      return;
    }
    setPos(null);
    setOpen((v) => !v);
  };

  if (sources.length === 0) {
    return (
      <span className="prod-source prod-source--empty" title="暂无货源">
        <PackageSearch size={13} />
        <span>暂无货源</span>
      </span>
    );
  }

  return (
    <>
      <button ref={buttonRef} type="button" className="prod-source" onClick={handleClick}>
        <PackageSearch size={13} />
        <span>查看货源</span>
        {sources.length > 1 ? <span className="prod-source-count">{sources.length}</span> : null}
        <ChevronRight size={12} />
      </button>
      {open
        ? createPortal(
            <div
              ref={popRef}
              className="source-pop"
              style={{ top: pos ? pos.top : -9999, left: pos ? pos.left : -9999, visibility: pos ? 'visible' : 'hidden' }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="source-pop-head">
                <span className="source-pop-title">货源列表</span>
                <span className="source-pop-count">共 {sources.length} 个货源</span>
              </div>
              <div className="source-pop-list">
                {sources.map((source, index) => (
                  <button
                    key={`${source.platform}-${source.url}-${index}`}
                    type="button"
                    className="source-pop-item"
                    title={source.url}
                    onClick={() => jump(source.url)}
                  >
                    <span className={`source-pop-platform${source.platform === '1688' ? '' : ' is-other'}`}>
                      {source.platform}
                    </span>
                    <span className="source-pop-link">{source.url}</span>
                    <span className="source-pop-go">
                      跳转
                      <ExternalLink size={12} />
                    </span>
                  </button>
                ))}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function OrderRowItem({
  row,
  selected,
  expanded,
  showAllProducts,
  showPurchaseWarning,
  showShipWarning,
  onToggleSelect,
  onToggleExpand,
  onToggleProducts,
  onSplit,
  onCancelSplit,
  onViewOrder,
  onOpenOrigin,
  onOpenPackage,
  onCopy,
  onVoid,
  onDelete,
  onRouteAudit,
  onToggleMark,
  onViewPurchase,
  onApplyWaybill,
  onSpecifyWaybill,
  onStartPurchase,
  onMarkCompleted,
  onSubmitToPlatform,
  onApplyMoney,
  onSyncMoney,
  onBackOrder,
  onPrintOrder,
  onReissue,
  onOutbound,
}: RowProps) {
  const [menu, setMenu] = useState<null | 'mark' | 'waybill' | 'back'>(null);
  const [refundTip, setRefundTip] = useState<{ top: number; left: number } | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const order = row.order;
  const isChild = row.kind === 'split-child';
  const isOrig = row.kind === 'split-original';
  const isMerged = isMergedOrder(order);
  const products = showAllProducts ? order.products : order.products.slice(0, 1);
  const hasMulti = order.products.length > 1;
  const hasOnline = order.warnings.onlineStatus === '已上网' || order.logistics.deliveryNos.length > 0;

  useEffect(() => {
    if (!menu) return undefined;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (barRef.current && !barRef.current.contains(target)) setMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menu]);

  const originOrderNo = row.parentOrder?.platOrderNo || order.platOrderNo;
  const canSplitStatus =
    order.statusKey === 'new' ||
    order.statusKey === 'picking' ||
    (order.statusKey === 'warehouse' && order.times.outbound === '-');
  const showSplit =
    row.kind === 'normal' &&
    !isMerged &&
    canSplitStatus &&
    !order.logistics.trackSubmitted &&
    sumQty(order.products) >= 2;
  const showCancelSplit = isOrig;
  const status = order.statusKey;
  const isUnpaid = order.tags.includes('等待买家付款');
  const hasDelivery = order.logistics.deliveryNos.some(Boolean);
  const showRouteAudit = !isOrig && status === 'new' && order.times.audit === '-' && !isUnpaid;
  const showApplyTrackNo = !isOrig && ['picking', 'warehouse', 'shipping'].includes(status);
  const hasUnpurchased = order.products.some((product) => summarizePurchase(product).remaining > 0);
  const showDaifaPurchase =
    !isChild && ['picking', 'warehouse', 'shipping', 'completed'].includes(status) && hasUnpurchased;
  const showMarkCompleted = status === 'shipping' && !isChild;
  const showSubmitToPlatform = !isOrig && ['picking', 'warehouse', 'shipping'].includes(status);
  const showApplyMoney = status === 'completed' && !isChild && !order.applyRequested;
  const showSyncMoney = status === 'completed' && !isChild;
  const showBackOrder =
    !isChild &&
    (status === 'warehouse' ||
      status === 'shipping' ||
      status === 'completed' ||
      (status === 'new' && isUnpaid));
  const showPrintOrder =
    !isOrig && ['picking', 'warehouse', 'shipping', 'completed'].includes(status) && hasDelivery;
  const showReissue = !isChild && ['picking', 'warehouse', 'shipping', 'completed'].includes(status);
  const showVoid = !isChild && status !== 'void';
  const showOutbound = status === 'picking' || status === 'warehouse';

  let logisticLine1 = order.logistics.provider || '-';
  let logisticLine2 = order.logistics.deliveryNos[0] || '-';
  if (isOrig) {
    logisticLine1 = '按子包裹查看物流';
    logisticLine2 = '-';
  } else if (isMerged) {
    logisticLine1 = order.logistics.provider || '-';
    logisticLine2 = order.logistics.deliveryNos[0] || '待统一申请';
  }

  const salesLabel = isOrig ? '原单销售额' : isChild ? '商品小计' : '销售额';
  const incomeLabel = isOrig ? '原单收入' : '收入';
  const salesUsd = order.salesUsd;
  const incomeUsd: number | null = isChild ? null : order.incomeUsd;

  const timeLines: { label: string; value: string }[] = [
    { label: '创建', value: order.times.create },
    { label: '付款', value: order.times.pay },
    { label: '审核', value: order.times.audit },
    { label: '采购', value: order.times.purchase },
    { label: '单号', value: order.times.tracking },
    { label: '发货', value: order.times.ship },
    { label: '出库', value: order.times.outbound },
    { label: '上网', value: order.times.online },
    { label: '截止', value: order.times.deadline },
  ];

  return (
    <>
      <div
        className={`order-row o-grid${selected ? ' is-selected' : ''}${expanded ? ' is-expanded' : ''}`}
        onClick={() => onToggleExpand(order.id)}
      >
        <div className="o-cell o-cell--check">
          <span
            className={`mo-check${selected ? ' is-checked' : ''}`}
            onClick={(event) => {
              event.stopPropagation();
              onToggleSelect(order.id);
            }}
          >
            {selected ? <Check size={12} strokeWidth={3} /> : null}
          </span>
        </div>

        <div className="o-cell o-cell--order">
          <div className="o-tags">
            {isOrig ? <span className="o-tag o-tag--purple">原订单</span> : null}
            {order.tags.map((tag) => (
              <span key={tag} className={`o-tag o-tag--${TAG_CLASS[tag] || 'gray'}`}>
                {tag}
              </span>
            ))}
          </div>
          <div className="o-order-no">
            {isChild ? (
              <Copyable className="o-pkg-id" value={order.packageNo || ''} onCopied={onCopy}>
                包裹 ID {order.packageNo}
              </Copyable>
            ) : (
              <>
                <Copyable className="o-order-plat" value={order.platOrderNo} onCopied={onCopy}>
                  {order.platOrderNo}
                </Copyable>
                <RotateCw size={13} className="o-order-refresh" />
              </>
            )}
          </div>
          <div className="o-store">
            <span className="dh-badge">DH</span>
            <span className="o-store-name">{order.storeName}</span>
          </div>
          {isMerged ? (
            <div className="o-origin-row">
              <button
                type="button"
                className="o-origin-link o-origin-link--merge"
                title="查看包裹信息"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenPackage(order.packageNo || '');
                }}
              >
                <span className="o-origin-badge o-origin-badge--merge">已合包</span>
                <span className="o-origin-text">包裹号 {order.packageNo}</span>
                <ChevronDown size={12} className="o-origin-caret" />
              </button>
              <button
                type="button"
                className="o-origin-copy"
                title="复制包裹号"
                aria-label="复制包裹号"
                onClick={(event) => {
                  event.stopPropagation();
                  void copyText(order.packageNo || '').then((ok) => {
                    if (ok) onCopy(order.packageNo || '');
                  });
                }}
              >
                <Copy size={11} />
              </button>
            </div>
          ) : null}
          {isChild ? (
            <div className="o-origin-row">
              <button
                type="button"
                className="o-origin-link"
                title="查看原订单信息"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenOrigin(row);
                }}
              >
                <span className="o-origin-badge">拆包子单</span>
                <span className="o-origin-text">原订单号 {row.parentOrder?.platOrderNo || order.platOrderNo}</span>
                <ChevronDown size={12} className="o-origin-caret" />
              </button>
              <button
                type="button"
                className="o-origin-copy"
                title="复制原订单号"
                aria-label="复制原订单号"
                onClick={(event) => {
                  event.stopPropagation();
                  void copyText(originOrderNo).then((ok) => {
                    if (ok) onCopy(originOrderNo);
                  });
                }}
              >
                <Copy size={11} />
              </button>
            </div>
          ) : (
            <>
              <div className="o-order-sub">
                <Copyable value={String(order.id)} onCopied={onCopy}>ID: {order.id}</Copyable>
              </div>
              {order.disputeRefund ? (
                <div className="o-dispute-row">
                  <span
                    className="o-tag o-tag--dispute"
                    data-annotation-id={order.id === 80112 ? 'order-dispute-refund' : undefined}
                    onMouseEnter={(event) => {
                      const rect = event.currentTarget.getBoundingClientRect();
                      setRefundTip({ top: rect.top - 8, left: rect.left + rect.width / 2 });
                    }}
                    onMouseLeave={() => setRefundTip(null)}
                  >
                    <AlertCircle size={12} strokeWidth={2.4} />
                    <span>{order.disputeRefund.mode === 'full' ? '纠纷全额退款' : '纠纷部分退款'}</span>
                  </span>
                </div>
              ) : null}
              <div className="o-mini-icons">
                <Printer size={15} />
                <FileText size={15} />
                <Truck size={15} className={hasOnline ? 'is-green' : ''} />
                <Package size={15} />
              </div>
            </>
          )}
        </div>

        <div className="o-cell o-cell--product">
          {products.map((product, index) => (
            <div className="prod-item" key={`${product.id}-${index}`}>
              <div className="prod-thumb-wrap">
                <img className="prod-thumb" src={product.img} alt="" />
              </div>
              <div className="prod-info">
                <div className="prod-title" title={product.itemName}>
                  {product.itemName}
                </div>
                <div className="prod-spec">
                  {product.attrs.map((attr) => (
                    <span className="prod-attr" key={attr.label}>
                      <em>{attr.label}：</em>
                      {attr.value}
                    </span>
                  ))}
                  <span className="prod-sep">|</span>
                  <span className="prod-price-qty">
                    USD {money(product.price)} × {product.quantity}
                  </span>
                  <span className="prod-sep">|</span>
                  <span>SkuCode: {product.skuCode}</span>
                </div>
                <div className="prod-code">
                  <span>线上产品编号： {product.itemCode}</span>
                  <span className="prod-code-gap">本地配对： {product.localPair}</span>
                </div>
                <div className="prod-remark">
                  <span className="prod-remark-title">备注</span>
                  <span>买家： {product.remarkBuyer}</span>
                  <span className="prod-remark-edit">
                    卖家： {product.remarkSeller}
                    <Pencil size={12} />
                  </span>
                  <span className="prod-remark-edit">
                    拣货： {product.pickingRemark}
                    <Pencil size={12} />
                  </span>
                </div>
                <div className="prod-actions">
                  <SourceButton product={product} />
                  {(() => {
                    const purchase = summarizePurchase(product);
                    if (purchase.state === '未采购' && !purchase.hasActivePo) {
                      return (
                        <button
                          type="button"
                          className="prod-purchase prod-purchase--none"
                          title="发起采购"
                          onClick={(event) => {
                            event.stopPropagation();
                            onStartPurchase(row, index);
                          }}
                        >
                          未采购
                          <ChevronRight size={12} />
                        </button>
                      );
                    }
                    const label = purchase.state === '未采购' ? '采购中' : purchase.state;
                    return (
                      <button
                        type="button"
                        className={`prod-purchase prod-purchase--${
                          purchase.state === '已采购' ? 'done' : 'partial'
                        }`}
                        title="查看采购信息"
                        onClick={(event) => {
                          event.stopPropagation();
                          onViewPurchase(order.id, index);
                        }}
                      >
                        {label}
                        <ChevronRight size={12} />
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          ))}
          {hasMulti ? (
            <button
              type="button"
              className="prod-expand"
              onClick={(event) => {
                event.stopPropagation();
                onToggleProducts(row.key, !showAllProducts);
              }}
            >
              <span>
                {showAllProducts ? '收起全部' : '展开全部'} {order.products.length} 个产品
              </span>
              {showAllProducts ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          ) : null}
        </div>

        <div className="o-cell o-cell--buyer">
          <div className="info-line">
            <span className="info-label">姓名：</span>
            {order.buyer.name}
          </div>
          <div className="info-line">
            <span className="info-label">国家：</span>
            <CountryFlag code={order.buyer.countryCode} />
            <span className="buyer-country">
              {order.buyer.countryName}({order.buyer.countryCode})
            </span>
          </div>
          <div className="info-line">
            <span className="info-label">省/州：</span>
            {order.buyer.state}
          </div>
          <div className="info-line">
            <span className="info-label">邮编：</span>
            {order.buyer.zip}
          </div>
        </div>

        <div className="o-cell o-cell--time">
          {timeLines.map((line) => (
            <div className="time-line" key={line.label}>
              <span className="info-label">{line.label}：</span>
              <span className="time-value">{line.value}</span>
            </div>
          ))}
        </div>

        <div className="o-cell o-cell--warn">
          <div className="warn-line">
            <span className="info-label">采购预警：</span>
            <span className={order.warnings.purchase !== '-' ? 'warn-orange' : 'warn-dash'}>
              {showPurchaseWarning ? order.warnings.purchase : '-'}
            </span>
          </div>
          <div className="warn-line">
            <span className="info-label">发货预警：</span>
            <span className={order.warnings.ship !== '-' ? 'warn-orange' : 'warn-dash'}>
              {showShipWarning ? order.warnings.ship : '-'}
            </span>
          </div>
          <div className="warn-line">
            <span className="info-label">上网状态：</span>
            <span className={order.warnings.onlineStatus === '已上网' ? 'warn-green' : 'warn-dash'}>
              {order.warnings.onlineStatus}
            </span>
          </div>
          <div className="warn-line">
            <span className="info-label">轨迹断更：</span>
            <span className="warn-dash">{order.warnings.trackUpdate}</span>
          </div>
        </div>

        <div className="o-cell o-cell--logistics">
          <div className="logi-provider">{logisticLine1}</div>
          <div className="logi-no">{logisticLine2}</div>
        </div>

        <div className="o-cell o-cell--data">
          <div className="data-label">{salesLabel}</div>
          <div className="data-usd">USD {money(salesUsd)}</div>
          <div className="data-cny">CNY {money(cny(salesUsd))}</div>
          <div className="data-label data-label--income">{incomeLabel}</div>
          <div className="data-usd data-usd--income">{incomeUsd === null ? '-' : `USD ${money(incomeUsd)}`}</div>
          <div className="data-cny">{incomeUsd === null ? '-' : `CNY ${money(cny(incomeUsd))}`}</div>
        </div>
      </div>

      {expanded ? (
        <div className="row-action-bar" ref={barRef}>
          {showRouteAudit ? (
            <button
              type="button"
              className="row-action row-action--route"
              onClick={(event) => {
                event.stopPropagation();
                onRouteAudit(row);
              }}
            >
              <Route size={14} />
              <span>线路审核</span>
            </button>
          ) : null}
          {showApplyTrackNo ? (
            <div className="o-menu-wrap o-waybill-wrap">
              <button
                type="button"
                className="row-action row-action--split-main"
                onClick={(event) => {
                  event.stopPropagation();
                  onApplyWaybill(row);
                }}
              >
                <FileText size={14} />
                <span>申请运单号</span>
              </button>
              <button
                type="button"
                className="row-action row-action--split-caret"
                aria-label="更多申请运单号操作"
                onClick={(event) => {
                  event.stopPropagation();
                  setMenu(menu === 'waybill' ? null : 'waybill');
                }}
              >
                <ChevronDown size={13} className="row-action-caret" />
              </button>
              {menu === 'waybill' ? (
                <div className="row-menu" onClick={(event) => event.stopPropagation()}>
                  <button
                    type="button"
                    className="row-menu-item"
                    onClick={() => {
                      setMenu(null);
                      onSpecifyWaybill(row);
                    }}
                  >
                    指定运单号
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
          {showDaifaPurchase ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onStartPurchase(row);
              }}
            >
              <Package size={14} />
              <span>发起采购</span>
            </button>
          ) : null}
          <button
            type="button"
            className="row-action"
            onClick={(event) => {
              event.stopPropagation();
              onViewOrder(row);
            }}
          >
            <Eye size={14} />
            <span>查看订单</span>
          </button>
          <div className="o-menu-wrap">
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                setMenu(menu === 'mark' ? null : 'mark');
              }}
            >
              <Flag size={14} />
              <span>标记</span>
            </button>
            {menu === 'mark' ? (
              <div className="row-menu" onClick={(event) => event.stopPropagation()}>
                {MARK_TAGS.map((tag) => {
                  const active = order.tags.includes(tag);
                  return (
                    <button
                      type="button"
                      key={tag}
                      className="row-menu-item row-menu-item--mark"
                      onClick={() => {
                        setMenu(null);
                        onToggleMark(row, tag);
                      }}
                    >
                      <span>{tag}</span>
                      {active ? <Check size={13} className="row-menu-check" /> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
          {showSplit ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onSplit(row);
              }}
            >
              <PackageOpen size={14} />
              <span>拆包</span>
            </button>
          ) : null}
          {showCancelSplit ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onCancelSplit(row);
              }}
            >
              <PackageOpen size={14} />
              <span>取消拆包</span>
            </button>
          ) : null}
          {showMarkCompleted ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onMarkCompleted(row);
              }}
            >
              <Check size={14} />
              <span>标记已妥投</span>
            </button>
          ) : null}
          {showSubmitToPlatform ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onSubmitToPlatform(row);
              }}
            >
              <Send size={14} />
              <span>提交到平台</span>
            </button>
          ) : null}
          {showApplyMoney ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onApplyMoney(row);
              }}
            >
              <FileText size={14} />
              <span>请款</span>
            </button>
          ) : null}
          {showSyncMoney ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onSyncMoney(row);
              }}
            >
              <RotateCw size={14} />
              <span>同步请款状态</span>
            </button>
          ) : null}
          {showBackOrder ? (
            <div className="o-menu-wrap">
              <button
                type="button"
                className="row-action"
                onClick={(event) => {
                  event.stopPropagation();
                  setMenu(menu === 'back' ? null : 'back');
                }}
              >
                <Undo2 size={14} />
                <span>退回</span>
                <ChevronDown size={13} className="row-action-caret" />
              </button>
              {menu === 'back' ? (
                <div className="row-menu" onClick={(event) => event.stopPropagation()}>
                  <button
                    type="button"
                    className="row-menu-item"
                    onClick={() => {
                      setMenu(null);
                      onBackOrder(row);
                    }}
                  >
                    退回上一级
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
          {showPrintOrder ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onPrintOrder(row);
              }}
            >
              <Printer size={14} />
              <span>打印</span>
            </button>
          ) : null}
          {showReissue ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onReissue(row);
              }}
            >
              <RefreshCw size={14} />
              <span>补发</span>
            </button>
          ) : null}
          {showVoid ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onVoid(row);
              }}
            >
              <CircleSlash size={14} />
              <span>作废</span>
            </button>
          ) : null}
          {showOutbound ? (
            <button
              type="button"
              className="row-action"
              onClick={(event) => {
                event.stopPropagation();
                onOutbound(row);
              }}
            >
              <PackageCheck size={14} />
              <span>一键出库</span>
            </button>
          ) : null}
          <button
            type="button"
            className="row-action row-action--delete"
            onClick={(event) => {
              event.stopPropagation();
              onDelete(row);
            }}
          >
            <Trash2 size={14} />
            <span>删除</span>
          </button>
        </div>
      ) : null}
      {refundTip && order.disputeRefund
        ? createPortal(
            <div className="o-refund-tip" role="tooltip" style={{ top: refundTip.top, left: refundTip.left }}>
              退款金额：USD {money(order.disputeRefund.amountUsd)}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export function OrderTable({
  blocks,
  selectedIds,
  expandedId,
  expandedProducts,
  onToggleSelect,
  onToggleAll,
  onToggleExpand,
  onToggleProducts,
  onSplit,
  onCancelSplit,
  onViewOrder,
  onOpenOrigin,
  onOpenPackage,
  onCopy,
  onVoid,
  onDelete,
  onRouteAudit,
  onToggleMark,
  onViewPurchase,
  onApplyWaybill,
  onSpecifyWaybill,
  onStartPurchase,
  onMarkCompleted,
  onSubmitToPlatform,
  onApplyMoney,
  onSyncMoney,
  onBackOrder,
  onPrintOrder,
  onReissue,
  onOutbound,
  showPurchaseWarning,
  showShipWarning,
  autoCollapseProducts,
}: {
  blocks: OrderBlock[];
  selectedIds: Set<number>;
  expandedId: number | null;
  expandedProducts: Record<string, boolean>;
  onToggleSelect: (id: number) => void;
  onToggleAll: (ids: number[]) => void;
  onToggleExpand: (id: number) => void;
  onToggleProducts: (key: string, next: boolean) => void;
  onSplit: (row: OrderRowRef) => void;
  onCancelSplit: (row: OrderRowRef) => void;
  onViewOrder: (row: OrderRowRef) => void;
  onOpenOrigin: (row: OrderRowRef) => void;
  onOpenPackage: (packageNo: string) => void;
  onCopy: (value: string) => void;
  onVoid: (row: OrderRowRef) => void;
  onDelete: (row: OrderRowRef) => void;
  onRouteAudit: (row: OrderRowRef) => void;
  onToggleMark: (row: OrderRowRef, tag: string) => void;
  onViewPurchase: (orderId: number, productIndex: number) => void;
  onApplyWaybill: (row: OrderRowRef) => void;
  onSpecifyWaybill: (row: OrderRowRef) => void;
  onStartPurchase: (row: OrderRowRef, productIndex?: number) => void;
  onMarkCompleted: (row: OrderRowRef) => void;
  onSubmitToPlatform: (row: OrderRowRef) => void;
  onApplyMoney: (row: OrderRowRef) => void;
  onSyncMoney: (row: OrderRowRef) => void;
  onBackOrder: (row: OrderRowRef) => void;
  onPrintOrder: (row: OrderRowRef) => void;
  onReissue: (row: OrderRowRef) => void;
  onOutbound: (row: OrderRowRef) => void;
  showPurchaseWarning: boolean;
  showShipWarning: boolean;
  autoCollapseProducts: boolean;
}) {
  const allRowIds = blocks.flatMap((b) => b.rows.map((r) => r.order.id));
  const selectedOnPage = allRowIds.filter((id) => selectedIds.has(id)).length;
  const allChecked = allRowIds.length > 0 && selectedOnPage === allRowIds.length;
  const someChecked = selectedOnPage > 0 && !allChecked;

  return (
    <>
      <div className="order-head o-grid">
        <div className="o-cell o-cell--check">
          <span
            className={`mo-check${allChecked ? ' is-checked' : someChecked ? ' is-indeterminate' : ''}`}
            onClick={() => onToggleAll(allRowIds)}
          >
            {allChecked ? <Check size={12} strokeWidth={3} /> : someChecked ? <i className="mo-check-dash" /> : null}
          </span>
        </div>
        <div className="head-cell">订单号/状态</div>
        <div className="head-cell">产品信息</div>
        <div className="head-cell">买家信息</div>
        <div className="head-cell">时间节点</div>
        <div className="head-cell">发货过程预警</div>
        <div className="head-cell">物流信息</div>
        <div className="head-cell head-cell--right">数据</div>
      </div>

      <div className="mo-table-scroll">
        <div className="mo-table-list">
          {blocks.length === 0 ? (
            <div className="o-empty">
              <Package size={36} color="#C9CDD4" />
              <div>暂无符合条件的订单</div>
            </div>
          ) : null}
          {blocks.map((block) => {
            const main = block.main;
            const piecesSplit = (main.childOrders || []).reduce((acc, child) => acc + sumQty(child.products), 0);
            return (
              <div className={`order-block order-block--${block.type}`} key={block.id}>
                {block.type === 'split' ? (
                  <div className="group-head">
                    <span className="group-tag group-tag--split">已拆包</span>
                    <span className="group-info">
                      原订单号 <b>{main.platOrderNo}</b>
                    </span>
                    <span className="group-divider" />
                    <span className="group-count">
                      {`1 个原订单 - ${main.childOrders?.length || 0} 个子运单 - ${piecesSplit} 件商品`}
                    </span>
                  </div>
                ) : null}
                <div className="order-block-rows">
                  {block.rows.map((row) => {
                    const key = row.key;
                    const defaultShow = !autoCollapseProducts && row.order.products.length > 1;
                    const showAll = expandedProducts[key] ?? defaultShow;
                    return (
                      <OrderRowItem
                        key={row.order.id}
                        row={row}
                        selected={selectedIds.has(row.order.id)}
                        expanded={expandedId === row.order.id}
                        showAllProducts={showAll}
                        showPurchaseWarning={showPurchaseWarning}
                        showShipWarning={showShipWarning}
                        onToggleSelect={onToggleSelect}
                        onToggleExpand={onToggleExpand}
                        onToggleProducts={onToggleProducts}
                        onSplit={onSplit}
                        onCancelSplit={onCancelSplit}
                        onViewOrder={onViewOrder}
                        onOpenOrigin={onOpenOrigin}
                        onOpenPackage={onOpenPackage}
                        onCopy={onCopy}
                        onVoid={onVoid}
                        onDelete={onDelete}
                        onRouteAudit={onRouteAudit}
                        onToggleMark={onToggleMark}
                        onViewPurchase={onViewPurchase}
                        onApplyWaybill={onApplyWaybill}
                        onSpecifyWaybill={onSpecifyWaybill}
                        onStartPurchase={onStartPurchase}
                        onMarkCompleted={onMarkCompleted}
                        onSubmitToPlatform={onSubmitToPlatform}
                        onApplyMoney={onApplyMoney}
                        onSyncMoney={onSyncMoney}
                        onBackOrder={onBackOrder}
                        onPrintOrder={onPrintOrder}
                        onReissue={onReissue}
                        onOutbound={onOutbound}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
