/**
 * @name 认领商品弹窗
 */

import React, { useRef, useState } from 'react';
import './style.css';

import productShoe from './assets/product-shoe.jpg';
import platformDhgate from './assets/platform-dhgate.png';
import { PublishSettings, Radio, type PublishSettingsHandle } from '../../common/publish-settings/PublishSettings';

/* ============ 图标 ============ */

function IconClose() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      <path d="M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.4 10.4l3.1 3.1" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.2 6.2l2.5 2.4 5.1-5" />
    </svg>
  );
}

function IconSend() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M1.4 1.5a.6.6 0 0 1 .8-.5l12 6.2a.6.6 0 0 1 0 1.1l-12 6.2a.6.6 0 0 1-.85-.72L2.2 8 1.35 2.22a.6.6 0 0 1 .05-.72ZM3.4 8.7l-.6 3.9 7.3-3.9H3.4Zm6.7-1.4L2.8 3.4l.6 3.9h6.7Z" />
    </svg>
  );
}

function IconEdit() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M2.3 11.6h2.1l6.6-6.6-2.1-2.1-6.6 6.6v2.1ZM2.3 13.4h11.4v1.4H2.3v-1.4ZM12.3 1.1a.8.8 0 0 1 1.1 0l1.5 1.5a.8.8 0 0 1 0 1.1l-1.2 1.2-2.6-2.6 1.2-1.2Z" />
    </svg>
  );
}

/* ============ 数据 ============ */

const STORES = [
  'echvolt',
  '运营测试-张诗淇专用',
  '服装测试',
  'shoes',
  'bag',
  '深圳优选服饰',
  '义乌小商品批发',
  'Outdoor Pro 户外专营',
  'Kids Joy 童装',
];

const PRODUCT = {
  image: productShoe,
  title: '韩版学生休闲小众设计感板鞋潮2026新款原宿港风平底街拍运动鞋女',
  total: 1,
};

const PLATFORM = {
  name: '敦煌网',
  icon: platformDhgate,
};

/* ============ 认领商品弹窗 ============ */

export default function ClaimProductDialog() {
  const [selectedStores, setSelectedStores] = useState<string[]>([]);
  const [storeKeyword, setStoreKeyword] = useState('');
  const [open, setOpen] = useState(true);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | undefined>(undefined);
  const publishSettingsRef = useRef<PublishSettingsHandle | null>(null);

  const [claimMode, setClaimMode] = useState<'claim' | 'publish'>('claim');

  const selectedCount = selectedStores.length;
  const storeKeywordQuery = storeKeyword.trim().toLowerCase();
  const visibleStores = storeKeywordQuery
    ? STORES.filter((store) => store.toLowerCase().includes(storeKeywordQuery))
    : STORES;
  const visibleSelectedCount = visibleStores.filter((store) => selectedStores.includes(store)).length;
  const allSelected = visibleStores.length > 0 && visibleSelectedCount === visibleStores.length;
  const hasSelection = selectedCount > 0;

  const showToast = (message: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(''), 2400);
  };

  const toggleStore = (name: string) => {
    setSelectedStores((prev) => (
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    ));
  };

  const toggleAll = () => {
    setSelectedStores((prev) => {
      const everyVisibleSelected = visibleStores.every((store) => prev.includes(store));
      if (everyVisibleSelected) return prev.filter((store) => !visibleStores.includes(store));
      return [...prev, ...visibleStores.filter((store) => !prev.includes(store))];
    });
  };

  const handleClaim = (mode: 'direct' | 'auto') => {
    if (!hasSelection) return;

    const publishActive = claimMode === 'publish';
    const summary = publishSettingsRef.current?.getSummary();

    if (publishActive && summary?.publishMode === 'scheduled' && !summary.scheduledTime) {
      showToast('请选择定时发布时间');
      return;
    }

    if (publishActive && publishSettingsRef.current?.validate()) return;

    const notes: string[] = [];
    if (publishActive && summary?.publishMode === 'scheduled' && summary.scheduledTime) {
      notes.push(`定时 ${summary.scheduledTime}`);
    }
    if (publishActive && summary?.loopOn) notes.push('循环刊登');
    const publishSuffix = `认领并发布${notes.length ? `（${notes.join('，')}）` : ''}`;
    const action = mode === 'direct'
      ? claimMode === 'publish' ? publishSuffix : '认领'
      : claimMode === 'publish' ? `自动编辑，${publishSuffix}` : '自动编辑';
    showToast(`已向 ${selectedCount} 个店铺提交${action}`);
  };

  if (!open) {
    return (
      <div className="cpd-closed">
        <p className="cpd-closed-text">认领商品弹窗已关闭</p>
        <button className="cpd-btn cpd-btn--auto" type="button" onClick={() => setOpen(true)}>
          重新打开认领商品弹窗
        </button>
      </div>
    );
  }

  return (
    <div className="cpd-layer">
      <div className="cpd-dialog" role="dialog" aria-modal="true" aria-labelledby="cpd-title">
        <div className="cpd-header">
          <h2 className="cpd-title" id="cpd-title">认领商品</h2>
          <button className="cpd-close" type="button" aria-label="关闭" onClick={() => setOpen(false)}>
            <IconClose />
          </button>
        </div>

        <div className="cpd-body">
          <div className="cpd-content">
            <div className="cpd-products">
              <div className="cpd-product-item">
                <div className="cpd-product-img">
                  <img src={PRODUCT.image} alt="" />
                </div>
                <div className="cpd-product-title" title={PRODUCT.title}>{PRODUCT.title}</div>
              </div>
              <div className="cpd-products-more">共 {PRODUCT.total} 个商品</div>
            </div>

            <div className="cpd-main">
              <div className="cpd-field">
                <div className="cpd-label">选择认领平台</div>
                <div className="cpd-platform-grid">
                  <div className="cpd-platform-card is-active" title={PLATFORM.name}>
                    <img className="cpd-platform-icon" src={PLATFORM.icon} alt="" />
                    <span className="cpd-platform-name">{PLATFORM.name}</span>
                    <span className="cpd-platform-check"><IconCheck /></span>
                  </div>
                </div>
              </div>

              <div className="cpd-field cpd-field--stores">
                <div className="cpd-label-row">
                  <div className="cpd-label">
                    选择店铺
                    <span className="cpd-label-sub">（可多选）已选择{selectedCount}个店铺</span>
                  </div>
                  <label className={`cpd-select-all${allSelected ? ' is-checked' : ''}${visibleStores.length ? '' : ' is-disabled'}`}>
                    <span className="cpd-select-all-box">{allSelected ? <IconCheck /> : null}</span>
                    <span className="cpd-select-all-text">全选</span>
                    <input
                      className="cpd-visually-hidden"
                      type="checkbox"
                      checked={allSelected}
                      disabled={!visibleStores.length}
                      onChange={toggleAll}
                    />
                  </label>
                </div>

                <div className="cpd-store-search">
                  <span className="cpd-store-search-icon" aria-hidden="true"><IconSearch /></span>
                  <input
                    className="cpd-store-search-input"
                    type="text"
                    value={storeKeyword}
                    placeholder="搜索店铺名称"
                    aria-label="搜索店铺名称"
                    onChange={(e) => setStoreKeyword(e.target.value)}
                  />
                  {storeKeyword ? (
                    <button
                      className="cpd-store-search-clear"
                      type="button"
                      aria-label="清空搜索"
                      onClick={() => setStoreKeyword('')}
                    >
                      <IconClose />
                    </button>
                  ) : null}
                </div>

                <div className="cpd-store-list">
                  {visibleStores.length === 0 ? (
                    <div className="cpd-store-empty">没有匹配的店铺</div>
                  ) : null}
                  {visibleStores.map((store) => {
                    const checked = selectedStores.includes(store);
                    return (
                      <button
                        className={`cpd-store-card${checked ? ' is-selected' : ''}`}
                        type="button"
                        key={store}
                        aria-pressed={checked}
                        onClick={() => toggleStore(store)}
                      >
                        <span className="cpd-store-checkbox">{checked ? <IconCheck /> : null}</span>
                        <span className="cpd-store-name" title={store}>{store}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="cpd-method">
            <div className="cpd-label">认领方式</div>
            <div className="cpd-method-options">
              <div className="cpd-method-option">
                <Radio
                  checked={claimMode === 'claim'}
                  label="仅认领"
                  onChange={() => { setClaimMode('claim'); publishSettingsRef.current?.resetError(); }}
                />
                <span className="cpd-method-desc">认领到商品列表</span>
              </div>
              <div className="cpd-method-option">
                <Radio
                  checked={claimMode === 'publish'}
                  label="认领并发布"
                  onChange={() => setClaimMode('publish')}
                />
                <span className="cpd-method-desc">认领完成后同时发布</span>
              </div>
            </div>

            <div className={claimMode === 'publish' ? 'cpd-publish-settings' : 'cpd-publish-settings is-hidden'}>
              <PublishSettings ref={publishSettingsRef} />
            </div>
          </div>
        </div>

        <div className={`cpd-footer${claimMode === 'publish' ? ' cpd-footer--publish' : ''}`}>
          <div className="cpd-footer-status">平台 {PLATFORM.name} 已选{selectedCount}个店铺</div>
          <div className="cpd-footer-actions">
            <span className={`cpd-footer-hint${hasSelection ? '' : ' is-warn'}`}>
              {hasSelection ? '请选择操作方式' : '请至少选择 1 个店铺'}
            </span>
            {claimMode === 'publish' ? null : (
              <button
                className="cpd-btn cpd-btn--direct"
                type="button"
                disabled={!hasSelection}
                onClick={() => handleClaim('direct')}
              >
                <IconSend />
                <span>直接认领</span>
              </button>
            )}
            <span className="cpd-auto-wrap">
              {claimMode === 'publish' ? (
                <span className="cpd-publish-tip" role="note">
                  请先通过批量编辑完善商品信息，否则可能发布失败
                </span>
              ) : null}
              <button
                className="cpd-btn cpd-btn--auto"
                type="button"
                disabled={!hasSelection}
                onClick={() => handleClaim('auto')}
              >
                <IconEdit />
                <span>自动编辑</span>
              </button>
            </span>
          </div>
        </div>
      </div>

      {toast ? <div className="cpd-toast" role="status">{toast}</div> : null}
    </div>
  );
}
