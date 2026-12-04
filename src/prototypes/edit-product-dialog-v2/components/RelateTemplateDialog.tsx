/**
 * 插入产品模板弹窗：从已有产品模板中单选一个插入到当前商品详情。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ImageOff, RefreshCw, Search, X } from 'lucide-react';
import '../relate-template.css';
import main1 from '../assets/main-1.jpg';
import main2 from '../assets/main-2.jpg';
import main3 from '../assets/main-3.jpg';
import main4 from '../assets/main-4.jpg';
import main5 from '../assets/main-5.jpg';
import main6 from '../assets/main-6.jpg';
import main7 from '../assets/main-7.jpg';
import main8 from '../assets/main-8.jpg';

export type RelateTemplate = { id: string; name: string };

type TemplateProduct = {
  id: string;
  name: string | null;
  image: string | null;
  synced: boolean;
};

// 演示数据：每个模板最多 6 个商品；覆盖「未占满 6 个」与「只有 itemCode 未同步平台」两种场景
const TEMPLATE_PRODUCTS: Record<string, TemplateProduct[]> = {
  'tpl-i17': [
    { id: 'p1', name: 'i17Pro Max Dynamic Island 16+1TB 5G Smartphone', image: main1, synced: true },
    { id: 'p2', name: 'i17 Pro Titanium 12+512GB 5G Smartphone', image: main2, synced: true },
    { id: 'p3', name: 'i17 Standard 8+256GB 5G Smartphone', image: main3, synced: true },
    { id: 'p4', name: 'i17 Plus 6.9-inch 5G Smartphone', image: main4, synced: true },
    { id: 'p5', name: 'i17 mini 5.4-inch 5G Smartphone', image: main5, synced: true },
    { id: 'p6', name: 'i17 Pro Max Clear Shockproof Case', image: main6, synced: true },
  ],
  'tpl-earbuds': [
    { id: 'p1', name: 'Wireless Bluetooth Earbuds ANC Long Battery Life', image: main7, synced: true },
    { id: 'p2', name: '2026 New Winter White Duck Down Down Jacket', image: main8, synced: true },
  ],
  'tpl-bag': [
    { id: 'p1', name: "Men's Casual Backpack Waterproof Commuter Bag", image: main3, synced: true },
    { id: 'p2', name: 'Autumn Cross-Border Knitted Hooded Loose', image: main5, synced: true },
    { id: 'p3', name: 'Lightweight Travel Backpack 15.6-inch Laptop', image: main2, synced: true },
    { id: 'p4', name: null, image: null, synced: false },
  ],
  'tpl-shoes': [
    { id: 'p1', name: "Men's Low Top Sneakers Grey Purple Commute", image: main4, synced: true },
    { id: 'p2', name: 'Classic Star Motif Low Top Skate Sneakers Grey Purple', image: main1, synced: true },
    { id: 'p3', name: 'Breathable Mesh Running Shoes Lightweight', image: main6, synced: true },
  ],
  'tpl-women': [
    { id: 'p1', name: "Women's Chunky Sole Casual Shoes Versatile", image: main8, synced: true },
  ],
  'tpl-universal': [
    { id: 'p1', name: 'Universal Digital Accessories Storage Bag', image: main2, synced: true },
    { id: 'p2', name: 'Type-C Fast Charging Cable 1.5m', image: main3, synced: true },
    { id: 'p3', name: '65W GaN Charger Multi-Port', image: main7, synced: true },
    { id: 'p4', name: 'Foldable Aluminum Phone Stand', image: main4, synced: true },
    { id: 'p5', name: null, image: null, synced: false },
  ],
};

// 演示数据：产品模板名称来自 relModelList>modelName
const TEMPLATES: RelateTemplate[] = [
  { id: 'tpl-i17', name: '【全新未拆封】i17Pro Max 灵动岛 16+1TB 全网通5G智能手机' },
  { id: 'tpl-earbuds', name: '【跨境专供】无线蓝牙耳机 主动降噪 超长续航' },
  { id: 'tpl-bag', name: '【爆款】男士休闲双肩包 大容量防水通勤背包' },
  { id: 'tpl-shoes', name: '【热销】男士低帮运动鞋 灰紫拼色 日常通勤' },
  { id: 'tpl-women', name: '【新品】女士厚底休闲鞋 百搭款' },
  { id: 'tpl-universal', name: '通用数码配件产品模板' },
];

export default function RelateTemplateDialog({
  selectedId,
  onClose,
  onConfirm,
  onToast,
}: {
  selectedId: string | null;
  onClose: () => void;
  onConfirm: (template: RelateTemplate) => void;
  onToast: (message: string) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [picked, setPicked] = useState<string | null>(selectedId);
  const [syncing, setSyncing] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const closeRef = useRef(onClose);
  const previewRef = useRef(previewId);
  const syncTimer = useRef<number>();
  closeRef.current = onClose;
  previewRef.current = previewId;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (previewRef.current) {
        setPreviewId(null);
        return;
      }
      closeRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(syncTimer.current);
    };
  }, []);

  const list = useMemo(() => {
    const text = keyword.trim().toLowerCase();
    if (!text) return TEMPLATES;
    return TEMPLATES.filter((item) => item.name.toLowerCase().includes(text));
  }, [keyword]);

  const previewTemplate = previewId ? TEMPLATES.find((item) => item.id === previewId) : null;
  const previewProducts = previewId ? TEMPLATE_PRODUCTS[previewId] ?? [] : [];

  const sync = () => {
    if (syncing) return;
    setSyncing(true);
    syncTimer.current = window.setTimeout(() => {
      setSyncing(false);
      onToast(`产品模板已同步，共 ${TEMPLATES.length} 个`);
    }, 700);
  };

  const confirm = () => {
    const template = TEMPLATES.find((item) => item.id === picked);
    if (!template) {
      onToast('请选择产品模板');
      return;
    }
    onConfirm(template);
  };

  return (
    <div className="rtp-mask">
      <div className="rtp-dialog" role="dialog" aria-modal="true" aria-label="插入产品模板">
        <header className="rtp-head">
          <h3 className="rtp-title">插入产品模板</h3>
          <button type="button" className="rtp-close" aria-label="关闭" onClick={onClose}>
            <X size={16} />
          </button>
        </header>

        <div className="rtp-body">
          <div className="rtp-toolbar">
            <label className="rtp-search">
              <Search size={14} className="rtp-search__icon" />
              <input
                value={keyword}
                placeholder="搜索模板名称"
                onChange={(event) => setKeyword(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="rtp-sync"
              onClick={sync}
              disabled={syncing}
              aria-label="同步产品模板"
            >
              <RefreshCw size={13} className={syncing ? 'rtp-sync__icon is-spinning' : 'rtp-sync__icon'} />
              {syncing ? '同步中' : '同步'}
            </button>
          </div>

          {list.length > 0 ? (
            <div className="rtp-list" role="radiogroup" aria-label="产品模板列表">
              {list.map((item) => (
                <label key={item.id} className={item.id === picked ? 'rtp-item is-selected' : 'rtp-item'}>
                  <input
                    type="radio"
                    name="rtp-template"
                    checked={item.id === picked}
                    onChange={() => setPicked(item.id)}
                  />
                  <span className="rtp-item__dot" aria-hidden="true" />
                  <span className="rtp-item__name">{item.name}</span>
                  <button
                    type="button"
                    className="rtp-item__preview"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setPreviewId(item.id);
                    }}
                  >
                    预览
                  </button>
                </label>
              ))}
            </div>
          ) : (
            <div className="rtp-empty">没有匹配的产品模板</div>
          )}
        </div>

        <footer className="rtp-foot">
          <button type="button" className="rtp-btn" onClick={onClose}>
            取消
          </button>
          <button type="button" className="rtp-btn rtp-btn--primary" onClick={confirm}>
            确定插入
          </button>
        </footer>
      </div>

      {previewTemplate && (
        <div className="rtp-preview-mask" onClick={() => setPreviewId(null)}>
          <div
            className="rtp-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="产品模板预览"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="rtp-preview-head">
              <h3 className="rtp-preview-heading">产品模板预览</h3>
              <button
                type="button"
                className="rtp-close"
                aria-label="关闭预览"
                onClick={() => setPreviewId(null)}
              >
                <X size={16} />
              </button>
            </header>
            <div className="rtp-preview-body">
              <div className="rtp-preview-grid">
                {Array.from({ length: 6 }).map((_, index) => {
                  const product = previewProducts[index];
                  if (!product) {
                    return (
                      <div key={`empty-${index}`} className="rtp-preview-slot is-empty">
                        <span className="rtp-preview-empty-text">未设置商品</span>
                      </div>
                    );
                  }
                  return (
                    <div key={product.id} className="rtp-preview-slot">
                      <div className="rtp-preview-thumb">
                        {product.image ? (
                          <img src={product.image} alt={product.name ?? '商品'} />
                        ) : (
                          <span className="rtp-preview-thumb__empty">
                            <ImageOff size={22} />
                            暂无主图
                          </span>
                        )}
                      </div>
                      <p className={product.synced ? 'rtp-preview-title' : 'rtp-preview-title is-muted'}>
                        {product.synced ? product.name : '商品未同步或已删除'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
