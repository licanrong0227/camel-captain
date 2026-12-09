import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Info, X } from 'lucide-react';
import { categoryKey, categoryLeaf } from '../data/categories';
import type { DistributionStore } from '../data/distribution';
import { groupDistributionStores } from '../data/distribution';
import type { PoolGoods } from '../data/pool';
import { CategoryCascader } from './CategoryCascader';
import { PoolGoodsDetailDialog } from './PoolGoodsDetailDialog';
import { Select } from './Select';

function ClaimBatchDialog({
  goodsList,
  stores,
  onClose,
  onSubmit,
}: {
  goodsList: PoolGoods[];
  stores: DistributionStore[];
  onClose: () => void;
  onSubmit: (goodsList: PoolGoods[], payload: { storeIds: number[] }) => void;
}) {
  const [storeIds, setStoreIds] = useState<number[]>([]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const storeGroups = useMemo(() => groupDistributionStores(stores), [stores]);
  const allStoresSelected = stores.length > 0 && storeIds.length === stores.length;
  const toggleAllStores = () => setStoreIds(allStoresSelected ? [] : stores.map((store) => store.storeId));
  const ready = goodsList.length > 0 && storeIds.length > 0;
  const reason = '请选择认领店铺';

  return createPortal(
    <div className="hd-modal-mask dm-nested-mask" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="hd-modal dm-dialog dm-claim-batch-dialog" role="dialog" aria-modal="true" aria-label="认领设置">
        <div className="dm-dialog-head">
          <div>
            <div className="dm-dialog-title">认领设置</div>
            <div className="dm-dialog-subtitle">已选 {goodsList.length} 个商品，每个店铺每个商品只认领 1 件</div>
          </div>
          <button type="button" className="dm-dialog-close" aria-label="关闭" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="dm-dialog-body">
          <section className="dm-section">
            <div className="dm-section-head">
              <span className="dm-section-title">认领商品</span>
            </div>
            <div className="dm-claim-goods-list">
              {goodsList.map((goods) => (
                <div className="dm-claim-goods" key={goods.id}>
                  <img className="dm-goods-thumb is-small" src={goods.image} alt={goods.title} />
                  <div className="dm-claim-goods-main">
                    <div className="dm-goods-cell-title" title={goods.title}>{goods.title}</div>
                    <div className="dm-goods-cell-code">{goods.id} · {goods.categoryPath}</div>
                  </div>
                  <span className="dm-claim-goods-available">可认领 {goods.available} 件</span>
                  {storeIds.length > goods.available ? <span className="hd-tag is-warn">数量不足</span> : null}
                </div>
              ))}
            </div>
          </section>

          <section className="dm-section">
            <div className="dm-section-head">
              <span className="dm-section-title">认领店铺</span>
              <span className="dm-hint-highlight"><Info size={12} />已认领过的店铺不会重复认领</span>
            </div>
            <div className="dm-pool-selectbar">
              <button type="button" className="dm-selectall" onClick={toggleAllStores}>
                <span className={`dm-check${allStoresSelected ? ' is-checked' : ''}${storeIds.length > 0 && !allStoresSelected ? ' is-indeterminate' : ''}`}>
                  {allStoresSelected ? <Check size={11} strokeWidth={3} /> : null}
                </span>
                <span>全选</span>
              </button>
              <span className="dm-pool-selected">已选 {storeIds.length} 家</span>
            </div>
            <div className="dm-store-picker">
              {storeGroups.map((group) => {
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
            <div className="dm-store-tip"><Info size={13} />如果可认领数量不足，部分店铺将无法成功认领</div>
          </section>
        </div>

        <div className="dm-dialog-foot">
          <div className="dm-foot-actions">
            {!ready ? <span className="dm-disabled-reason">{reason}</span> : null}
            <button type="button" className="hd-btn is-default" onClick={onClose}>取消</button>
            <button
              type="button"
              className="hd-btn is-primary"
              disabled={!ready}
              onClick={() => onSubmit(goodsList, { storeIds })}
            >
              确认认领并刊登
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function ClaimFromPoolDialog({
  pool,
  stores,
  onClose,
  onClaim,
}: {
  pool: PoolGoods[];
  stores: DistributionStore[];
  onClose: () => void;
  onClaim: (goodsList: PoolGoods[], payload: { storeIds: number[] }) => void;
}) {
  const [categories, setCategories] = useState<string[][]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [viewGoods, setViewGoods] = useState<PoolGoods | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (settingsOpen || viewGoods) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, settingsOpen, viewGoods]);

  const list = useMemo(() => {
    if (!categories.length) return pool;
    return pool.filter((item) => categories.some((path) => categoryKey(path) === item.categoryPath));
  }, [pool, categories]);

  useEffect(() => { setPage(1); }, [categories]);
  const pageCount = Math.max(1, Math.ceil(list.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = list.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pickedGoods = pool.filter((item) => picked.includes(item.id));
  const selectableIds = pageRows.filter((item) => item.available > 0).map((item) => item.id);
  const selectedInList = selectableIds.filter((id) => picked.includes(id)).length;
  const allSelected = selectableIds.length > 0 && selectedInList === selectableIds.length;
  const someSelected = selectedInList > 0 && !allSelected;
  const toggleAll = () => {
    if (allSelected) {
      setPicked((current) => current.filter((id) => !selectableIds.includes(id)));
    } else {
      setPicked((current) => Array.from(new Set([...current, ...selectableIds])));
    }
  };
  const togglePicked = (id: string) => {
    if (pool.find((item) => item.id === id)?.available === 0) return;
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  return (
    <div className="hd-modal-mask" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="hd-modal dm-dialog dm-pool-dialog" role="dialog" aria-modal="true" aria-label="从采集池认领">
        <div className="dm-dialog-head">
          <div>
            <div className="dm-dialog-title">认领商品</div>
            <div className="dm-dialog-subtitle">选择系统采集池中的商品，可批量认领到当前账户</div>
          </div>
          <button type="button" className="dm-dialog-close" aria-label="关闭" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="dm-dialog-body">
          <div className="dm-pool-filters">
            <CategoryCascader
              value={categories}
              onChange={setCategories}
              width={240}
              placeholder="全部类目"
            />
          </div>
          <div className="dm-pool-selectbar">
            <button type="button" className="dm-selectall" onClick={toggleAll}>
              <span className={`dm-check${allSelected ? ' is-checked' : ''}${someSelected ? ' is-indeterminate' : ''}`}>{allSelected ? <Check size={11} strokeWidth={3} /> : null}</span>
              <span>全选</span>
            </button>
            <span className="dm-pool-selected">已选 {picked.length} 个</span>
          </div>
          <div className="dm-pool-list">
            {pageRows.map((item) => {
              const soldOut = item.available === 0;
              const on = picked.includes(item.id);
              return (
                <div
                  className={`dm-pool-item${on ? ' is-selected' : ''}${soldOut ? ' is-disabled' : ''}`}
                  key={item.id}
                  onClick={() => togglePicked(item.id)}
                >
                  <span className={`dm-check${on ? ' is-checked' : ''}`}>{on ? <Check size={11} strokeWidth={3} /> : null}</span>
                  <img className="dm-goods-thumb is-small" src={item.image} alt={item.title} />
                  <div className="dm-pool-main">
                    <div className="dm-goods-cell-title" title={item.title}>{item.title}</div>
                    <div className="dm-goods-cell-code">{item.id} · {item.categoryPath}</div>
                  </div>
                  <span className="dm-pool-available">{soldOut ? '已认领完' : `可认领 ${item.available} 件`}</span>
                  <button
                    type="button"
                    className="dm-link dm-pool-view"
                    onClick={(event) => {
                      event.stopPropagation();
                      setViewGoods(item);
                    }}
                  >
                    查看
                  </button>
                </div>
              );
            })}
            {list.length === 0 ? <div className="dm-table-empty">没有匹配的商品</div> : null}
          </div>
          <div className="hd-pager-bar dm-pool-pager">
            <span>共 {list.length} 条</span>
            <Select
              value={String(pageSize)}
              onChange={(value) => {
                setPageSize(Number(value));
                setPage(1);
              }}
              options={[10, 20, 50].map((size) => ({ value: String(size), label: `${size} 条/页` }))}
              width={104}
            />
            <div className="hd-pager">
              <button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>‹</button>
              {Array.from({ length: pageCount }, (_, index) => index + 1).map((item) => (
                <button
                  type="button"
                  key={item}
                  className={item === currentPage ? 'is-active' : ''}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              ))}
              <button type="button" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>›</button>
            </div>
          </div>
        </div>

        <div className="dm-dialog-foot">
          <div className="dm-foot-actions">
            {picked.length === 0 ? <span className="dm-disabled-reason">请选择要认领的商品</span> : null}
            <button type="button" className="hd-btn is-default" onClick={onClose}>关闭</button>
            <button
              type="button"
              className="hd-btn is-primary"
              disabled={picked.length === 0}
              onClick={() => setSettingsOpen(true)}
            >
              认领{picked.length > 0 ? `（${picked.length}）` : ''}
            </button>
          </div>
        </div>
      </div>

      {settingsOpen && pickedGoods.length > 0 ? (
        <ClaimBatchDialog
          goodsList={pickedGoods}
          stores={stores}
          onClose={() => setSettingsOpen(false)}
          onSubmit={(goodsList, payload) => {
            onClaim(goodsList, payload);
            setSettingsOpen(false);
          }}
        />
      ) : null}

      {viewGoods ? <PoolGoodsDetailDialog goods={viewGoods} onClose={() => setViewGoods(null)} /> : null}
    </div>
  );
}
