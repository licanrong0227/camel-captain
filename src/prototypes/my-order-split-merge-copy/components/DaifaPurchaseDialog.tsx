import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link2, Loader2, Minus, Plus, X, ZoomIn } from 'lucide-react';
import type { Order, Product, PurchaseRecord, PurchaseStatus } from '../data/orders';
import { createPurchaseRecord, isCountedPurchase, summarizePurchase } from '../data/orders';
import { SelectBox } from './SelectBox';

type DaifaPlatform = '1688' | '线下采购' | '其他平台';
const DAIFA_PLATFORMS: DaifaPlatform[] = ['1688', '线下采购', '其他平台'];
const DAIFA_ACCOUNTS = ['18575595171'];
const DAIFA_ADDRESSES = [
  '陕西省 / 咸阳市 / 渭城区 / 新兴街道 东风路名仕雅居东区 / 赵梦佳 / 17200919884-2346 / 712000',
  '重庆 / 重庆市 / 渝中区 / 经纬大道789号虎头岩总部城美源·美源大厦15F / 李灿荣 / 18575595171 / 400012',
  '山东省 / 临沂市 / 郯城县 / 东城新区未来城20号楼2单元 / 李涛 / 17895493642-8143 / 276100',
];
const DEFAULT_ADDRESS = DAIFA_ADDRESSES[1];
const DAIFA_SUPPLIERS = ['东莞市长安迈泽服装厂', '义乌市晨光服饰有限公司', '广州白云区皮具厂', '温州市瓯海区鞋业有限公司', '测试供应商'];

interface SourceMock {
  price: number;
  stock: number;
  supplier: string;
  itemId: string;
}

const SOURCE_MOCKS: Record<string, SourceMock> = {
  'p-tote': { price: 5.4, stock: 43835, supplier: '东莞市长安迈泽服装厂', itemId: '991661479247' },
  'p-brush': { price: 3.8, stock: 25680, supplier: '义乌市晨光服饰有限公司', itemId: '838582300239' },
  'p-chain': { price: 8.6, stock: 12350, supplier: '广州白云区皮具厂', itemId: '679012345678' },
  'p-clogs': { price: 6.9, stock: 18640, supplier: '温州市瓯海区鞋业有限公司', itemId: '821556703341' },
  'p-burgundy': { price: 7.2, stock: 9640, supplier: '杭州市临平区服饰厂', itemId: '831204567890' },
};
const FALLBACK_SOURCE_MOCK: SourceMock = {
  price: 5.4,
  stock: 43835,
  supplier: '东莞市长安迈泽服装厂',
  itemId: '991661479247',
};

function sourceMock(product: Product): SourceMock {
  return SOURCE_MOCKS[product.id] || FALLBACK_SOURCE_MOCK;
}

const HISTORY_STATUS_TEXT: Record<PurchaseStatus, string> = {
  待采购: '待采购',
  待确认: '待确认',
  待发货: '已确认',
  运输中: '已发货',
  已签收待入库: '已发货',
  已入库: '已发货',
  已出库: '已发货',
  已拒绝: '已拒绝',
  已作废: '已作废',
};

interface RowStatus {
  key: 'unpurchased' | 'partial' | 'purchased';
  text: string;
  rejectedCount: number;
  pendingQty: number;
  confirmedQty: number;
  missingQty: number;
  pendingPartial: boolean;
}

function getRowStatus(product: Product): RowStatus {
  const summary = summarizePurchase(product);
  const records = summary.records;
  const counted = records.filter(isCountedPurchase);
  const countedQty = counted.reduce((sum, record) => sum + record.quantity, 0);
  const pendingQty = counted.filter((record) => record.status === '待确认').reduce((sum, record) => sum + record.quantity, 0);
  const rejectedCount = records.filter((record) => record.status === '已拒绝').length;
  if (countedQty <= 0) {
    return {
      key: 'unpurchased',
      text: '未采购',
      rejectedCount,
      pendingQty: 0,
      confirmedQty: 0,
      missingQty: product.quantity,
      pendingPartial: false,
    };
  }
  if (summary.state === '已采购') {
    return {
      key: 'purchased',
      text: '已采购',
      rejectedCount: 0,
      pendingQty,
      confirmedQty: countedQty,
      missingQty: 0,
      pendingPartial: false,
    };
  }
  return {
    key: 'partial',
    text: '采购中',
    rejectedCount: 0,
    pendingQty,
    confirmedQty: Math.max(0, countedQty - pendingQty),
    missingQty: summary.remaining,
    pendingPartial: pendingQty > 0,
  };
}

function canEditRow(status: RowStatus): boolean {
  if (status.key === 'purchased') return false;
  if (status.key === 'partial' && status.pendingPartial) return false;
  return true;
}

interface DaifaRowState {
  productIndex: number;
  purchaseLink: string;
  platform: DaifaPlatform;
  platformOrderNo: string;
  purchaseAccount: string;
  purchaseAccountLocked: boolean;
  confirmQty: number;
  supplier: string;
  receiptAddress: string;
}

interface EditTarget {
  productIndex: number;
  initialQty: number;
}

let platformOrderSeq = 0;

function genPlatformOrderNo(): string {
  platformOrderSeq += 1;
  return String(324782928306 + platformOrderSeq);
}

type TabKey = 'all' | 'unpurchased' | 'purchased' | 'partial';

const DAIFA_TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'unpurchased', label: '未采购' },
  { key: 'purchased', label: '已采购' },
  { key: 'partial', label: '采购中' },
];

export function DaifaPurchaseDialog({
  order,
  onClose,
  onConfirm,
  notify,
  initialDialog,
  dialogToken,
}: {
  order: Order | null;
  onClose: () => void;
  onConfirm: (orderId: number, items: { productIndex: number; record: PurchaseRecord }[]) => void;
  notify: (type: 'warning' | 'error' | 'success', text: string) => void;
  initialDialog?: 'edit';
  dialogToken?: number;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [rows, setRows] = useState<DaifaRowState[]>([]);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const orderId = order?.id;

  useEffect(() => {
    if (!order) return;
    const nextRows: DaifaRowState[] = order.products.map((product, index) => {
      const summary = summarizePurchase(product);
      const initQty = summary.remaining > 0 ? summary.remaining : product.quantity;
      return {
        productIndex: index,
        purchaseLink: '',
        platform: '1688',
        platformOrderNo: '',
        purchaseAccount: '',
        purchaseAccountLocked: false,
        confirmQty: Math.max(1, initQty),
        supplier: '',
        receiptAddress: '',
      };
    });
    setRows(nextRows);
    const statuses = order.products.map(getRowStatus);
    if (statuses.some((status) => status.key === 'unpurchased')) setActiveTab('unpurchased');
    else if (statuses.some((status) => status.key === 'partial')) setActiveTab('partial');
    else setActiveTab('all');
    setEditTarget(
      initialDialog === 'edit' && nextRows.length > 0
        ? { productIndex: 0, initialQty: Math.max(1, nextRows[0].confirmQty) }
        : null,
    );
  }, [orderId, initialDialog, dialogToken]);

  const statusMap = useMemo(() => {
    const map: Record<number, RowStatus> = {};
    order?.products.forEach((product, index) => {
      map[index] = getRowStatus(product);
    });
    return map;
  }, [order]);

  if (!order) return null;

  const counts: Record<TabKey, number> = {
    all: order.products.length,
    unpurchased: 0,
    purchased: 0,
    partial: 0,
  };
  order.products.forEach((_, index) => {
    const status = statusMap[index];
    if (status) counts[status.key] += 1;
  });

  const patchRow = (productIndex: number, patch: Partial<DaifaRowState>) => {
    setRows((prev) => prev.map((row) => (row.productIndex === productIndex ? { ...row, ...patch } : row)));
  };

  const displayedRows = rows.filter((row) => activeTab === 'all' || statusMap[row.productIndex]?.key === activeTab);

  const submit = () => {
    const editable = displayedRows.filter((row) => {
      const status = statusMap[row.productIndex];
      if (!status || !canEditRow(status)) return false;
      return row.platform === '线下采购' || row.platformOrderNo.trim().length > 0;
    });
    if (editable.length === 0) {
      notify('warning', '请至少为一行商品填写采购平台订单号，或选择线下采购');
      return;
    }
    const items: { productIndex: number; record: PurchaseRecord }[] = [];
    for (let i = 0; i < editable.length; i += 1) {
      const row = editable[i];
      const qty = Math.floor(Number(row.confirmQty) || 0);
      if (qty < 1) {
        notify('warning', `请填写第 ${i + 1} 个商品的采购数量（正整数）`);
        return;
      }
      if (row.platform === '线下采购') {
        if (!row.supplier) {
          notify('warning', `请选择第 ${i + 1} 个线下采购商品的供应商`);
          return;
        }
        if (!row.receiptAddress) {
          notify('warning', `请选择第 ${i + 1} 个线下采购商品的收货地址`);
          return;
        }
      }
      const record =
        row.platform === '线下采购'
          ? createPurchaseRecord({ platform: '线下采购', quantity: qty, supplier: row.supplier })
          : createPurchaseRecord({
              platform: row.platform,
              quantity: qty,
              platformOrderNo: row.platformOrderNo.trim(),
            });
      items.push({ productIndex: row.productIndex, record });
    }
    onConfirm(order.id, items);
    notify('success', '操作成功');
    onClose();
  };

  return (
    <>
      <div className="mo-overlay" onMouseDown={onClose}>
        <div
          className="mo-dialog mo-daifa-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="代发采购"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="mo-dialog-head">
            <span className="mo-dialog-title">代发采购</span>
            <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
          <div className="mo-dialog-body daifa-body">
            <div className="daifa-tabs">
              {DAIFA_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`daifa-tab${activeTab === tab.key ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}（{counts[tab.key]}）
                </button>
              ))}
            </div>
            {displayedRows.length === 0 ? (
              <div className="daifa-empty">当前筛选下暂无数据</div>
            ) : (
              displayedRows.map((rowState) => {
                const product = order.products[rowState.productIndex];
                const status = statusMap[rowState.productIndex];
                if (!product || !status) return null;
                const showEditor = canEditRow(status);
                const offline = rowState.platform === '线下采购';
                const linkOptions = product.sources.map((source) => source.url);
                const specText = product.attrs.map((attr) => `${attr.label}: ${attr.value}`).join(' ') || '-';
                const history = product.purchases || [];
                return (
                  <div className="daifa-item" key={`${product.id}-${rowState.productIndex}`}>
                    <div className="daifa-item-main">
                      <div className="daifa-item-thumb">
                        <img src={product.img} alt="" />
                      </div>
                      <div className="daifa-item-info">
                        <div className="daifa-info-row">
                          <div className="daifa-info-label">平台SKU编码</div>
                          <div className="daifa-info-value">{product.skuCode || '-'}</div>
                        </div>
                        <div className="daifa-info-row">
                          <div className="daifa-info-label">平台订单号</div>
                          <div className="daifa-info-value">{order.platOrderNo || '-'}</div>
                        </div>
                        <div className="daifa-info-row">
                          <div className="daifa-info-label">下单数量</div>
                          <div className="daifa-info-value">{product.quantity}件</div>
                        </div>
                        <div className="daifa-info-row">
                          <div className="daifa-info-label">平台SKU标题</div>
                          <div className="daifa-info-value">{product.itemName || '-'}</div>
                        </div>
                        <div className="daifa-info-row">
                          <div className="daifa-info-label">平台SKU规格</div>
                          <div className="daifa-info-value">{specText}</div>
                        </div>
                        <div className="daifa-info-row">
                          <div className="daifa-info-label">状态</div>
                          <div className="daifa-info-value">
                            {status.text}
                            {status.key === 'unpurchased' && status.rejectedCount > 0 ? (
                              <span className="daifa-reject-tip">| 已被拒绝/超时未响应 {status.rejectedCount}次</span>
                            ) : null}
                            {status.key === 'partial' && status.pendingPartial ? (
                              <span className="daifa-partial-tip is-pending"> 待确认 {status.pendingQty} 件 </span>
                            ) : null}
                            {status.key === 'partial' && !status.pendingPartial ? (
                              <span className="daifa-partial-tip">
                                {' '}
                                已确认 {status.confirmedQty} 件 | 缺 {status.missingQty} 件{' '}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        {history.length > 0 ? (
                          <div className="daifa-info-row daifa-history-row">
                            <div className="daifa-info-label">采购历史</div>
                            <div className="daifa-info-value">
                              <div className="daifa-history-list">
                                {history.map((record, index) => {
                                  const statusText = HISTORY_STATUS_TEXT[record.status] || '-';
                                  const priceText = record.totalAmount != null ? `¥${record.totalAmount}` : '-';
                                  return (
                                    <div className="daifa-history-item" key={`${record.purchaseNo}-${index}`}>
                                      <span className="daifa-history-order">{record.purchaseNo || '-'}</span>
                                      <span className="daifa-history-supplier">{record.supplier || '-'}</span>
                                      <span className="daifa-history-qty">{record.quantity}件</span>
                                      <span className="daifa-history-price">{priceText}</span>
                                      <span
                                        className={`daifa-history-status${
                                          record.status === '待确认' ? ' is-pending' : ''
                                        }`}
                                      >
                                        {statusText}
                                      </span>
                                      {record.platform === '线下采购' ? (
                                        <a
                                          className="daifa-history-link"
                                          href={`/prototypes/purchase-order-tracking/?searchType=platformOrderNo&searchValue=${encodeURIComponent(
                                            record.purchaseNo,
                                          )}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                        >
                                          查看
                                        </a>
                                      ) : null}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        ) : null}
                        {showEditor ? (
                          <>
                            {offline ? (
                              <div className="daifa-form-row">
                                <div className="daifa-info-label">供应商名称</div>
                                <SelectBox
                                  width={300}
                                  value={rowState.supplier}
                                  options={DAIFA_SUPPLIERS}
                                  placeholder="请选择供应商"
                                  allowClear
                                  onChange={(value) => patchRow(rowState.productIndex, { supplier: value })}
                                />
                              </div>
                            ) : null}
                            <div className="daifa-form-row">
                              <div className="daifa-info-label">采购链接</div>
                              {offline ? (
                                <input
                                  className="mo-input daifa-input"
                                  value="线下采购无需链接"
                                  disabled
                                  readOnly
                                />
                              ) : (
                                <>
                                  <SelectBox
                                    width={300}
                                    value={rowState.purchaseLink}
                                    options={linkOptions}
                                    placeholder="请选择采购链接"
                                    onChange={(value) => patchRow(rowState.productIndex, { purchaseLink: value })}
                                  />
                                  <button
                                    type="button"
                                    className="mo-btn mo-btn--primary daifa-mini-btn daifa-link-btn"
                                    aria-label="打开采购链接"
                                    disabled={!rowState.purchaseLink}
                                    onClick={() => {
                                      const url = rowState.purchaseLink.trim();
                                      if (/^https?:\/\//i.test(url)) {
                                        window.open(url, '_blank', 'noopener,noreferrer');
                                      } else {
                                        notify('warning', '请先选择有效的采购链接');
                                      }
                                    }}
                                  >
                                    <Link2 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="mo-btn mo-btn--primary daifa-mini-btn"
                                    onClick={() => {
                                      if (!rowState.purchaseLink) {
                                        notify('warning', '请选择采购链接');
                                        return;
                                      }
                                      setEditTarget({
                                        productIndex: rowState.productIndex,
                                        initialQty: rowState.confirmQty,
                                      });
                                    }}
                                  >
                                    采购
                                  </button>
                                </>
                              )}
                            </div>
                            <div className="daifa-form-row">
                              <div className="daifa-info-label">采购平台订单号</div>
                              <SelectBox
                                width={120}
                                value={rowState.platform}
                                options={DAIFA_PLATFORMS}
                                onChange={(value) => {
                                  const next = value as DaifaPlatform;
                                  if (next === '线下采购') {
                                    patchRow(rowState.productIndex, {
                                      platform: next,
                                      platformOrderNo: '',
                                      purchaseAccount: '',
                                      purchaseAccountLocked: false,
                                    });
                                  } else {
                                    patchRow(rowState.productIndex, { platform: next });
                                  }
                                }}
                              />
                              {offline ? (
                                <input
                                  className="mo-input daifa-input daifa-order-input"
                                  placeholder="自动生成采购单号"
                                  value=""
                                  disabled
                                  readOnly
                                />
                              ) : (
                                <input
                                  className="mo-input daifa-input daifa-order-input"
                                  value={rowState.platformOrderNo}
                                  placeholder="请输入采购平台订单号"
                                  disabled={rowState.purchaseAccountLocked}
                                  onChange={(event) =>
                                    patchRow(rowState.productIndex, { platformOrderNo: event.target.value })
                                  }
                                />
                              )}
                              <span className="daifa-qty-tip">
                                {status.key === 'partial' ? '补采数量：' : '采购数量：'}
                                <input
                                  className="mo-input daifa-input daifa-qty-input"
                                  type="number"
                                  min={1}
                                  step={1}
                                  disabled={!offline}
                                  value={rowState.confirmQty}
                                  onChange={(event) => {
                                    const next = Math.max(0, Math.floor(Number(event.target.value) || 0));
                                    patchRow(rowState.productIndex, { confirmQty: next });
                                  }}
                                />
                              </span>
                            </div>
                            {!offline ? (
                              <div className="daifa-form-row">
                                <div className="daifa-info-label">采购账号</div>
                                <SelectBox
                                  width={300}
                                  value={rowState.purchaseAccount}
                                  options={DAIFA_ACCOUNTS}
                                  placeholder="请选择采购账号"
                                  allowClear
                                  disabled={rowState.purchaseAccountLocked}
                                  onChange={(value) => patchRow(rowState.productIndex, { purchaseAccount: value })}
                                />
                              </div>
                            ) : null}
                            {offline ? (
                              <div className="daifa-form-row">
                                <div className="daifa-info-label">收货地址</div>
                                <SelectBox
                                  width={420}
                                  value={rowState.receiptAddress}
                                  options={DAIFA_ADDRESSES}
                                  placeholder="请选择收货地址"
                                  allowClear
                                  onChange={(value) => patchRow(rowState.productIndex, { receiptAddress: value })}
                                />
                              </div>
                            ) : null}
                          </>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="mo-dialog-foot daifa-foot">
            <div className="mo-dialog-actions">
              <button type="button" className="mo-btn" onClick={onClose}>
                取消
              </button>
              {activeTab === 'unpurchased' || activeTab === 'partial' ? (
                <button type="button" className="mo-btn mo-btn--primary" onClick={submit}>
                  确定
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      {editTarget ? (
        <EditPurchaseDialog
          product={order.products[editTarget.productIndex]}
          initialQty={editTarget.initialQty}
          onClose={() => setEditTarget(null)}
          onOrdered={(payload) => {
            patchRow(editTarget.productIndex, {
              platformOrderNo: payload.platformOrderNo,
              purchaseAccount: payload.account,
              purchaseAccountLocked: true,
              confirmQty: payload.qty,
            });
            setEditTarget(null);
          }}
          notify={notify}
        />
      ) : null}
    </>
  );
}

function EditPurchaseDialog({
  product,
  initialQty,
  onClose,
  onOrdered,
  notify,
}: {
  product: Product;
  initialQty: number;
  onClose: () => void;
  onOrdered: (payload: { qty: number; account: string; platformOrderNo: string }) => void;
  notify: (type: 'warning' | 'error' | 'success', text: string) => void;
}) {
  const mock = sourceMock(product);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(() => Math.max(0, Math.min(mock.stock, Math.floor(initialQty) || 0)));
  const [account, setAccount] = useState(DAIFA_ACCOUNTS[0]);
  const [quoteMode, setQuoteMode] = useState<'fenxiao' | 'general'>('general');
  const [address, setAddress] = useState(DEFAULT_ADDRESS);
  const [autoPay, setAutoPay] = useState(true);
  const [selectedColor, setSelectedColor] = useState('multi');
  const [previewOpen, setPreviewOpen] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setLoading(true);
    timerRef.current = window.setTimeout(() => setLoading(false), 280);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [product.id]);

  const price = mock.price;
  const total = Math.round(price * qty * 100) / 100;
  const platformSpec = product.attrs.map((attr) => `${attr.label}: ${attr.value}`).join(' ') || '-';

  const setQtySafe = (next: number) => {
    setQty(Math.max(0, Math.min(mock.stock, Math.floor(next) || 0)));
  };

  const submitOrder = () => {
    if (qty <= 0) {
      notify('warning', '请填写采购数量');
      return;
    }
    if (!account) {
      notify('warning', '请选择采购账号');
      return;
    }
    if (!address) {
      notify('warning', '请选择收货地址');
      return;
    }
    const platformOrderNo = genPlatformOrderNo();
    notify('success', '下单请求已提交');
    onOrdered({ qty, account, platformOrderNo });
  };

  return (
    <div className="mo-overlay mo-overlay--compare" onMouseDown={onClose}>
      <div
        className="mo-dialog mo-compare-dialog daifa-edit-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="编辑采购信息"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-dialog-head">
          <span className="mo-dialog-title">编辑采购信息</span>
          <button type="button" className="mo-dialog-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {loading ? (
          <div className="mo-dialog-body daifa-edit-loading">
            <Loader2 size={18} className="mo-spin" />
            <span>加载采购商品信息…</span>
          </div>
        ) : (
          <>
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
                      <span className="v">{mock.itemId}</span>
                    </div>
                    <div className="purchase-compare-row">
                      <span className="k">SKUID</span>
                      <span className="v">-</span>
                    </div>
                    <div className="purchase-compare-row">
                      <span className="k">规格型号</span>
                      <span className="v">-</span>
                    </div>
                    <div className="purchase-compare-row">
                      <span className="k">供应商名称</span>
                      <span className="v">{mock.supplier}</span>
                    </div>
                  </div>
                </div>
                <div className="purchase-compare-col">
                  <img className="purchase-compare-thumb" src={product.img} alt="" />
                  <div className="purchase-compare-info">
                    <div className="purchase-compare-title">{product.itemName}</div>
                    <div className="purchase-compare-row">
                      <span className="k">下单数量</span>
                      <span className="v">{initialQty}件</span>
                    </div>
                    <div className="purchase-compare-row">
                      <span className="k">规格型号</span>
                      <span className="v">{platformSpec}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="purchase-section-label">颜色</div>
              <div className="purchase-color-grid">
                <div
                  className={`purchase-color-item${selectedColor === 'multi' ? ' selected' : ''}`}
                  onClick={() => setSelectedColor('multi')}
                >
                  <div className="purchase-color-thumb-wrap">
                    {qty > 0 ? (
                      <span className={`purchase-color-qty-badge${qty > 99 ? ' is-wide' : ''}`}>{qty}</span>
                    ) : null}
                    <img
                      className="purchase-color-thumb"
                      src={product.img}
                      alt=""
                      onDoubleClick={(event) => {
                        event.stopPropagation();
                        setPreviewOpen(true);
                      }}
                    />
                    <button
                      type="button"
                      className="purchase-color-zoom"
                      title="查看大图"
                      aria-label="查看大图"
                      onClick={(event) => {
                        event.stopPropagation();
                        setPreviewOpen(true);
                      }}
                    >
                      <ZoomIn size={14} />
                    </button>
                  </div>
                  <div className="purchase-color-caption" title="多款多色">
                    多款多色
                  </div>
                </div>
              </div>
              <div className="purchase-section-label">规格</div>
              <div className="purchase-spec-row">
                <span className="col-spec">均码</span>
                <span className="col-price">¥{price.toFixed(2)}</span>
                <span className="col-stock">{mock.stock} 件</span>
                <span className="col-qty">
                  <div className="daifa-stepper">
                    <button
                      type="button"
                      className="daifa-step-btn"
                      aria-label="减少数量"
                      onClick={() => setQtySafe(qty - 1)}
                    >
                      <Minus size={12} />
                    </button>
                    <input
                      className="daifa-step-input"
                      value={qty}
                      inputMode="numeric"
                      onChange={(event) => setQtySafe(Number(event.target.value))}
                    />
                    <button
                      type="button"
                      className="daifa-step-btn"
                      aria-label="增加数量"
                      onClick={() => setQtySafe(qty + 1)}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </span>
              </div>
              <div className="purchase-spec-footer">
                <div className="purchase-total">
                  总金额： <em>¥ {total.toFixed(2)}</em>
                </div>
              </div>
              <div className="purchase-compare-form">
                <div className="purchase-form-row">
                  <label className="purchase-form-label">采购账号</label>
                  <div className="purchase-form-control">
                    <div className="daifa-account-select">
                      <SelectBox
                        value={account}
                        options={DAIFA_ACCOUNTS}
                        placeholder="请选择"
                        onChange={setAccount}
                      />
                    </div>
                  </div>
                </div>
                <div className="purchase-form-row">
                  <label className="purchase-form-label">报价方式</label>
                  <div className="purchase-form-control">
                    <div className="purchase-radio-row">
                      <button
                        type="button"
                        className={`channel-option${quoteMode === 'fenxiao' ? ' is-checked' : ''}`}
                        onClick={() => setQuoteMode('fenxiao')}
                      >
                        <span className="merge-radio-dot" />
                        <span>分销价</span>
                      </button>
                      <button
                        type="button"
                        className={`channel-option${quoteMode === 'general' ? ' is-checked' : ''}`}
                        onClick={() => setQuoteMode('general')}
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
                      width={430}
                      value={address}
                      options={DAIFA_ADDRESSES}
                      placeholder="请选择收货地址"
                      allowClear
                      onChange={setAddress}
                    />
                    <button
                      type="button"
                      className="mo-btn mo-btn--primary daifa-sync-btn"
                      onClick={() => {
                        if (!account) {
                          notify('warning', '请先选择采购账号');
                          return;
                        }
                        setAddress(DEFAULT_ADDRESS);
                        notify('success', '同步收货地址成功');
                      }}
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
                  aria-checked={autoPay}
                  aria-label="自动付款"
                  className={`purchase-switch${autoPay ? ' is-on' : ''}`}
                  onClick={() => setAutoPay(!autoPay)}
                >
                  <span className="purchase-switch-dot" />
                </button>
              </span>
              <div className="mo-dialog-actions mo-dialog-actions--right">
                <button type="button" className="mo-btn" onClick={onClose}>
                  取消
                </button>
                <button type="button" className="mo-btn mo-btn--primary" onClick={submitOrder}>
                  下单
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {previewOpen ? (
        <div
          className="daifa-img-preview"
          onMouseDown={(event) => {
            event.stopPropagation();
            setPreviewOpen(false);
          }}
        >
          <img src={product.img} alt="" />
        </div>
      ) : null}
    </div>
  );
}
