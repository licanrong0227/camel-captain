import React, { useEffect, useState } from 'react';
import { Check, Info, X } from 'lucide-react';
import { categoryLeaf } from '../data/categories';
import type { DistributionStore } from '../data/distribution';
import { groupDistributionStores } from '../data/distribution';
import type { ClaimedGoods } from '../data/goods';

export function PublishGoodsDialog({
  goods,
  stores,
  onClose,
  onConfirm,
}: {
  goods: ClaimedGoods;
  stores: DistributionStore[];
  onClose: () => void;
  onConfirm: (storeIds: number[]) => void;
}) {
  const [storeIds, setStoreIds] = useState<number[]>([]);
  const claimedStoreIds = goods.records.map((record) => record.storeId);
  const available = stores.filter((store) => !claimedStoreIds.includes(store.storeId));
  const availableGroups = groupDistributionStores(available);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const allStoresSelected = available.length > 0 && storeIds.length === available.length;
  const someStoresSelected = storeIds.length > 0 && !allStoresSelected;
  const ready = storeIds.length > 0;
  const reason = '请选择要刊登的店铺';

  return (
    <div className="hd-modal-mask" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="hd-modal dm-dialog dm-publish-dialog" role="dialog" aria-modal="true" aria-label="认领到新店铺">
        <div className="dm-dialog-head">
          <div>
            <div className="dm-dialog-title">认领到新店铺</div>
            <div className="dm-dialog-subtitle">从裂变池取出 1 个商品，按店铺经营类目派发并刊登</div>
          </div>
          <button type="button" className="dm-dialog-close" aria-label="关闭" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="dm-dialog-body">
          <div className="dm-goods-brief">
            <img className="dm-goods-thumb" src={goods.image} alt={goods.title} />
            <div className="dm-goods-info">
              <div className="dm-goods-title" title={goods.title}>{goods.title}</div>
              <div className="dm-goods-meta">{goods.id} · {goods.categoryPath}</div>
            </div>
            <span className="dm-goods-available">已认领 {goods.records.length} 个店铺</span>
          </div>

          <section className="dm-section">
            <div className="dm-section-head">
              <span className="dm-section-title">选择刊登店铺</span>
              <span className="dm-hint-highlight"><Info size={12} />已认领的店铺不显示</span>
            </div>
            {available.length === 0 ? (
              <div className="dm-picked-empty">所有铺货店铺都已认领该商品</div>
            ) : (
              <>
              <div className="dm-pool-selectbar">
                <button
                  type="button"
                  className="dm-selectall"
                  onClick={() => setStoreIds(allStoresSelected ? [] : available.map((store) => store.storeId))}
                >
                  <span className={`dm-check${allStoresSelected ? ' is-checked' : ''}${someStoresSelected ? ' is-indeterminate' : ''}`}>
                    {allStoresSelected ? <Check size={11} strokeWidth={3} /> : null}
                  </span>
                  <span>全选</span>
                </button>
                <span className="dm-pool-selected">已选 {storeIds.length} 家</span>
              </div>
              <div className="dm-store-picker">
                {availableGroups.map((group) => {
                  const ids = group.stores.map((store) => store.storeId);
                  const hit = ids.filter((id) => storeIds.includes(id)).length;
                  const groupOn = ids.length > 0 && hit === ids.length;
                  return (
                    <div className="dm-store-group" key={group.id}>
                      <button
                        type="button"
                        className="dm-store-group-head"
                        onClick={() => {
                          setStoreIds(groupOn
                            ? storeIds.filter((id) => !ids.includes(id))
                            : Array.from(new Set([...storeIds, ...ids])));
                        }}
                      >
                        <span className={`dm-check${groupOn ? ' is-checked' : ''}${hit > 0 && !groupOn ? ' is-indeterminate' : ''}`}>
                          {groupOn ? <Check size={11} strokeWidth={3} /> : null}
                        </span>
                        <span className="dm-store-group-name">{group.label}</span>
                        <span className="dm-store-group-count">{group.stores.length} 家</span>
                      </button>
                      {group.stores.map((store) => {
                        const on = storeIds.includes(store.storeId);
                        return (
                          <button
                            type="button"
                            key={store.storeId}
                            className={`dm-store-item is-grouped${on ? ' is-selected' : ''}`}
                            onClick={() => setStoreIds((current) => (current.includes(store.storeId) ? current.filter((id) => id !== store.storeId) : [...current, store.storeId]))}
                          >
                            <span className={`dm-check${on ? ' is-checked' : ''}`}>{on ? <Check size={11} strokeWidth={3} /> : null}</span>
                            <span className="dm-store-main">
                              <span className="dm-store-name">{store.name}</span>
                              <span className="dm-store-alias">{store.alias}</span>
                            </span>
                            <span className="dm-claim-store-cats">
                              {store.categories.slice(0, 1).map((path) => (
                                <span className="dm-chip" key={path.join(' > ')} title={path.join(' > ')}>{categoryLeaf(path)}</span>
                              ))}
                              {store.categories.length > 1 ? <span className="dm-chip">+{store.categories.length - 1}</span> : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
              </>
            )}
          </section>

        </div>

          <div className="dm-dialog-foot">
          <div className="dm-foot-actions">
            {!ready ? <span className="dm-disabled-reason">{reason}</span> : null}
            <button type="button" className="hd-btn is-default" onClick={onClose}>取消</button>
            <button type="button" className="hd-btn is-primary" disabled={!ready} onClick={() => onConfirm(storeIds)}>
              确认刊登{storeIds.length > 0 ? `（${storeIds.length} 个店铺）` : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
