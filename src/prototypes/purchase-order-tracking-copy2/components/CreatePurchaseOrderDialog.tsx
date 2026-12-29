import React, { useMemo, useState } from 'react';
import { Btn, Modal } from './Dialogs';
import { Select } from './Select';
import NumberInput from './NumberInput';
import {
  PURCHASE_METHOD_LABELS,
  SYS_SUPPLIERS,
  type PurchaseGoodsItem,
  type PurchaseMethod,
  type PurchaseRecord,
} from '../data/purchaseManagement';

interface OrderPickItem {
  key: string;
  orderNo: string;
  productCode: string;
  skuSpec: string;
  title: string;
  image: string;
  availableQty: number;
}

const IMG = {
  bag: 'https://image.dhgate.com/f3/albu/bw/y/02/72e01dd2-3bf7-4eef-a81e-4421515084b4.jpg',
  shoes: 'https://image.dhgate.com/f3/albu/bw/n/15/baf4f832-9339-4d3e-9b7a-724a365354de.jpg',
  cross: 'https://image.dhgate.com/f3/albu/bw/l/22/448e4174-1166-4072-bed1-6bd87d3b41a4.png',
  tassel: 'https://image.dhgate.com/f3/albu/bw/n/16/c4721f75-75d8-4638-bebf-6d82ec6bd5db.jpg',
  turquoise: 'https://image.dhgate.com/f3/albu/bw/l/24/29e79e13-9f4a-4d2d-8e01-dc761c0a7311.jpg',
  luxury: 'https://image.dhgate.com/f3/albu/bw/g/01/4339ab29-f15e-4dcb-b55f-1d840a52963e.jpg',
  rainboot: 'https://image.dhgate.com/f3/albu/bw/m/16/736651e6-9db0-4fc6-b139-82ef48bdbf75.jpeg',
  shoulder: 'https://image.dhgate.com/f3/albu/bw/l/14/e03fda58-de8c-4c65-bcab-f5087b2bc53c.jpg',
};

const PRODUCTS = {
  miniBag: {
    productCode: '1108649788',
    skuSpec: 'SC-MINI-20',
    title: 'Hot Selling Designer Cow Leather Diamond Quilted Drawstring Bag',
    image: IMG.bag,
  },
  dadShoes: {
    productCode: '1140678887',
    skuSpec: 'DR-37-GB',
    title: 'Designer Shoes DR Parisian Home Luxury Track Dad Shoes',
    image: IMG.shoes,
  },
  crossBag: {
    productCode: '1101970196',
    skuSpec: 'o044khjfnn',
    title: "Fashion Women's Patent Leather Crossbody Bag",
    image: IMG.cross,
  },
  tasselBag: {
    productCode: '1140794932',
    skuSpec: 'f19f5b-14-893179184847',
    title: 'Designer Women Tassel Handbags Large Shoulder Crossbody Bag',
    image: IMG.tassel,
  },
  turquoiseBag: {
    productCode: '1098945523',
    skuSpec: 'vi3k7ik1jz',
    title: "2026 Women's Turquoise Crystal-Embellished Logo Bag",
    image: IMG.turquoise,
  },
  monogramBag: {
    productCode: '1123519396',
    skuSpec: '9qc1gdy736',
    title: 'Classic Designer Bag Fullnever Monogram Canvas Luxury',
    image: IMG.luxury,
  },
  rainBoots: {
    productCode: '1106527389',
    skuSpec: 'a0wy193udk',
    title: "Designer Quality Brand Women's Rubber Rain Boots",
    image: IMG.rainboot,
  },
  shoulderBag: {
    productCode: '1098327144',
    skuSpec: 'tnfqe2fxye',
    title: 'Luxury Bag Shoulder Crossbody Bag Purse Designer 2026',
    image: IMG.shoulder,
  },
};

const DEMO_ORDER_ITEMS: OrderPickItem[] = [
  { key: '1', orderNo: '324406130366', ...PRODUCTS.miniBag, availableQty: 3 },
  { key: '2', orderNo: '324406130368', ...PRODUCTS.miniBag, availableQty: 2 },
  { key: '3', orderNo: '324648168517', ...PRODUCTS.tasselBag, availableQty: 3 },
  { key: '4', orderNo: '324683001001', ...PRODUCTS.crossBag, availableQty: 2 },
  { key: '5', orderNo: '324682047990', ...PRODUCTS.dadShoes, availableQty: 2 },
  { key: '6', orderNo: '324445752751', ...PRODUCTS.monogramBag, availableQty: 1 },
  { key: '7', orderNo: '324648168515', ...PRODUCTS.rainBoots, availableQty: 2 },
  { key: '8', orderNo: '318189277037', ...PRODUCTS.shoulderBag, availableQty: 2 },
  { key: '9', orderNo: '324683001001', ...PRODUCTS.turquoiseBag, availableQty: 1 },
  { key: '10', orderNo: '324406130371', ...PRODUCTS.miniBag, availableQty: 0 },
  { key: '11', orderNo: '324648168520', ...PRODUCTS.crossBag, availableQty: 0 },
];

const pad2 = (value: number) => String(value).padStart(2, '0');

function formatNow(date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(
    date.getMinutes(),
  )}:${pad2(date.getSeconds())}`;
}

function buildOrderNo(existingOrderNos: string[]): string {
  const date = new Date();
  const prefix = `PO${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
  const maxSeq = existingOrderNos
    .filter((orderNo) => orderNo.startsWith(prefix))
    .reduce((max, orderNo) => Math.max(max, Number(orderNo.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export default function CreatePurchaseOrderDialog({
  existingOrderNos,
  onClose,
  onCreate,
}: {
  existingOrderNos: string[];
  onClose: () => void;
  onCreate: (record: PurchaseRecord) => void;
}) {
  const [method, setMethod] = useState<PurchaseMethod>('online');
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [pickScope, setPickScope] = useState<'available' | 'all'>('available');
  const [pickKeyword, setPickKeyword] = useState('');
  const [supplier, setSupplier] = useState('');
  const [remark, setRemark] = useState('');
  const [error, setError] = useState('');

  const toggleItem = (item: OrderPickItem) => {
    if (item.availableQty <= 0) return;
    setPicked((prev) => {
      const next = { ...prev };
      if (next[item.key] !== undefined) delete next[item.key];
      else next[item.key] = item.availableQty;
      return next;
    });
    setError('');
  };

  const visibleOrderItems = useMemo(() => {
    const keyword = pickKeyword.trim().toLowerCase();
    return DEMO_ORDER_ITEMS.filter((item) => {
      if (pickScope === 'available' && item.availableQty <= 0) return false;
      if (!keyword) return true;
      return [item.title, item.orderNo, item.productCode, item.skuSpec].some((value) =>
        value.toLowerCase().includes(keyword),
      );
    });
  }, [pickScope, pickKeyword]);

  const chosen = DEMO_ORDER_ITEMS.filter((item) => picked[item.key] !== undefined);
  const mergedCount = new Set(chosen.map((item) => `${item.productCode}||${item.skuSpec}`)).size;

  const submit = () => {
    if (!chosen.length) {
      setError('请至少选择一个需要采购的订单商品');
      return;
    }
    if (chosen.some((item) => !Number.isInteger(Number(picked[item.key])) || Number(picked[item.key]) <= 0)) {
      setError('计划数量须为大于 0 的正整数');
      return;
    }
    const over = chosen.find((item) => Number(picked[item.key]) > item.availableQty);
    if (over) {
      setError(`计划数量不能超过订单未采购数量（${over.skuSpec} 未采购 ${over.availableQty} 件）`);
      return;
    }
    const supplierName = supplier.trim();
    const lineMap = new Map<
      string,
      { productCode: string; skuCode: string; title: string; image: string; orderNos: string[]; planQty: number }
    >();
    chosen.forEach((item) => {
      const key = `${item.productCode}||${item.skuSpec}`;
      const qty = Number(picked[item.key]);
      const existing = lineMap.get(key);
      if (existing) {
        existing.planQty += qty;
        if (!existing.orderNos.includes(item.orderNo)) existing.orderNos.push(item.orderNo);
      } else {
        lineMap.set(key, {
          productCode: item.productCode,
          skuCode: item.skuSpec,
          title: item.title,
          image: item.image,
          orderNos: [item.orderNo],
          planQty: qty,
        });
      }
    });
    const now = formatNow();
    const orderNo = buildOrderNo(existingOrderNos);
    const goods: PurchaseGoodsItem[] = Array.from(lineMap.values()).map((line, index) => ({
      key: `${orderNo}-${index}`,
      title: line.title,
      image: line.image,
      platformOrderNo: line.orderNos.join(' / '),
      productCode: line.productCode,
      skuCode: line.skuCode,
      productSpec: '',
      planQty: line.planQty,
      actualQty: '',
      unitPrice: '',
      trackingNo: '',
    }));
    const record: PurchaseRecord = {
      id: `created-${Date.now()}`,
      orderNo,
      method,
      lifecycle: 'purchasing',
      channel: method === 'online' ? '1688' : method === 'manual' ? '线下采购' : '',
      suppliers: method === 'manual' && supplierName ? [supplierName] : [],
      purchasers: ['李灿荣'],
      planQty: goods.reduce((sum, item) => sum + item.planQty, 0),
      actualQty: 0,
      createdAt: now,
      purchaseTime: '',
      shippingFee: '',
      trackingNo: '',
      remark: remark.trim(),
      goods,
    };
    onCreate(record);
  };

  return (
    <Modal
      title="创建采购单"
      width={860}
      top="6vh"
      className="pm-create-modal"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>确定建单</Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-field">
          <label className="pm-required">采购方式</label>
          <div className="pm-field__control">
            <div className="pm-method-cards">
              {(['online', 'invite', 'manual'] as PurchaseMethod[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`pm-method-card${method === item ? ' is-active' : ''}`}
                  onClick={() => setMethod(item)}
                >
                  <div className="pm-method-card__title">
                    <span className={`pm-tag pm-tag--${item}`}>{PURCHASE_METHOD_LABELS[item]}</span>
                  </div>
                  <div className="pm-method-card__desc">
                    {item === 'online'
                      ? '去 1688 等平台下单并由接口同步进度'
                      : item === 'invite'
                        ? '发送给系统供应商，由供应商确认并发货'
                        : '导出采购表格，线下对接后维护回填'}
                  </div>
                </button>
              ))}
            </div>
            <div className="pm-field__hint">一张采购单只使用一种采购方式；线上采购可跨平台下单，邀约采购可发送给多个供应商。</div>
          </div>
        </div>

        <div className="pm-field">
          <label className="pm-required">选择订单商品</label>
          <div className="pm-field__control">
            <div className="pm-pick-toolbar">
              <Select
                value={pickScope}
                options={[
                  { label: '可采购的订单商品', value: 'available' },
                  { label: '全部订单商品', value: 'all' },
                ]}
                width={172}
                onChange={(value) => setPickScope(value as 'available' | 'all')}
              />
              <div className="pt-input-wrap pt-search-input" style={{ width: 240 }}>
                <input
                  className="pt-input"
                  placeholder="搜索商品标题/订单号/编码/SKU"
                  value={pickKeyword}
                  onChange={(event) => setPickKeyword(event.target.value)}
                />
                {pickKeyword ? (
                  <span
                    className="pt-input-clear"
                    role="button"
                    title="清空"
                    onClick={() => setPickKeyword('')}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                      <circle cx="6" cy="6" r="6" fill="#c0c4cc" />
                      <path d="M4 4l4 4M8 4l-4 4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </span>
                ) : null}
              </div>
            </div>
            <div className="pm-pick-list">
              {visibleOrderItems.map((item) => {
                const checked = picked[item.key] !== undefined;
                const unavailable = item.availableQty <= 0;
                return (
                  <div
                    className={`pm-pick-row${unavailable ? ' is-disabled' : ''}`}
                    key={item.key}
                    onClick={() => toggleItem(item)}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={unavailable}
                      onChange={() => undefined}
                      readOnly
                    />
                    <img src={item.image} alt="" referrerPolicy="no-referrer" />
                    <div className="pm-pick-row__main">
                      <div className="pm-pick-row__title">{item.title}</div>
                      <div className="pm-pick-row__meta">
                        平台订单 {item.orderNo} · 编码 {item.productCode} · SKU {item.skuSpec} ·{' '}
                        {unavailable ? '已无可采购数量' : `订单未采购 ${item.availableQty} 件`}
                      </div>
                    </div>
                    {checked ? (
                      <div className="pm-pick-row__qty" onClick={(event) => event.stopPropagation()}>
                        <NumberInput
                          compact
                          value={String(picked[item.key] ?? '')}
                          min={1}
                          max={item.availableQty}
                          ariaLabel="计划数量"
                          onChange={(value) => {
                            setPicked((prev) => ({ ...prev, [item.key]: value === '' ? 0 : Number(value) }));
                            setError('');
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {visibleOrderItems.length === 0 ? <div className="pm-pick-empty">未找到匹配的订单商品</div> : null}
            </div>
            <div className="pm-field__hint">
              已选订单商品会按「线上产品编码 + SKU 规格型号」合并为一条采购明细行；相同 SKU 的多个订单合并后共享计划数量与执行。
              {chosen.length ? ` 当前选中 ${chosen.length} 条订单商品，合并为 ${mergedCount} 条采购明细行。` : ''}
            </div>
            {error ? <div className="pm-field__error">{error}</div> : null}
          </div>
        </div>

        {method === 'manual' ? (
          <div className="pm-field">
            <label>供应商</label>
            <div className="pm-field__control">
              <input
                className="pm-input"
                placeholder="选填，可输入系统内或系统外供应商名称"
                value={supplier}
                onChange={(event) => {
                  setSupplier(event.target.value);
                  setError('');
                }}
              />
              <div className="pm-supplier-chips">
                <span className="pm-supplier-chips__label">系统供应商</span>
                {SYS_SUPPLIERS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`pm-supplier-chip${supplier === item ? ' is-active' : ''}`}
                    onClick={() => {
                      setSupplier(supplier === item ? '' : item);
                      setError('');
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="pm-field__hint">选填；可直接点击系统供应商，也可输入系统外的线下供应商，建单后仍可在导出、回填时补充或修改。</div>
            </div>
          </div>
        ) : null}

        <div className="pm-field">
          <label>备注</label>
          <div className="pm-field__control">
            <textarea
              className="pm-textarea"
              rows={2}
              placeholder="选填，例如补货批次、特殊交期要求等"
              value={remark}
              onChange={(event) => setRemark(event.target.value)}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
