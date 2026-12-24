import React, { useEffect, useRef, useState } from 'react';
import { Link2, MapPin, PackageOpen, Truck, X } from 'lucide-react';
import type { Order, OrderRowRef, Product, PurchaseRecord } from '../data/orders';
import { cny, money, DEFAULT_PROVIDER, createPurchaseRecord, isCountedPurchase, summarizePurchase } from '../data/orders';
import { Copyable } from './ui';
import { SelectBox } from './SelectBox';

export const CHANNEL_OPTIONS = [
  DEFAULT_PROVIDER,
  'Seller-Defined Expedited Shipping',
  'DHL eCommerce Packet Plus',
];

export function ChannelDialog({
  open,
  current,
  onClose,
  onApply,
}: {
  open: boolean;
  current: string;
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
          <div className="small-dialog-tip">请选择该订单使用的物流渠道：</div>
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
                          <th>采购平台</th>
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
