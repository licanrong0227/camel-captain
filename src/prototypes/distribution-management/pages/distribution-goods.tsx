import React, { useEffect, useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { Select } from '../components/Select';
import { StoreCascader } from '../components/StoreCascader';
import { STORES as CATALOG_STORES } from '../data/catalog';
import { GoodsDetailDialog } from '../components/GoodsDetailDialog';
import { PublishGoodsDialog } from '../components/PublishGoodsDialog';
import { ClaimFromPoolDialog } from '../components/ClaimFromPoolDialog';
import { BatchPublishDialog } from '../components/BatchPublishDialog';
import { AUTHORIZED_STORES, INITIAL_LINKED_STORES, type DistributionStore } from '../data/distribution';
import { POOL_GOODS, type PoolGoods } from '../data/pool';
import {
  CLAIMED_GOODS,
  PUBLISH_STATUS_LABEL,
  goodsStatus,
  type ClaimedGoods,
  type PublishStatus,
} from '../data/goods';

const STORES: DistributionStore[] = INITIAL_LINKED_STORES.map((row) => {
  const store = AUTHORIZED_STORES.find((item) => item.id === row.storeId);
  return {
    storeId: row.storeId,
    name: store?.name ?? `店铺 ${row.storeId}`,
    alias: store?.alias ?? '',
    categories: row.categories,
  };
});

const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  ...(Object.keys(PUBLISH_STATUS_LABEL) as PublishStatus[]).map((key) => ({ value: key, label: PUBLISH_STATUS_LABEL[key] })),
];

function formatNow() {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function DistributionGoodsPage() {
  const [rows, setRows] = useState<ClaimedGoods[]>(CLAIMED_GOODS);
  const [storeIds, setStoreIds] = useState<number[]>([]);
  const [status, setStatus] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [publishId, setPublishId] = useState<string | null>(null);
  const [pool, setPool] = useState<PoolGoods[]>(POOL_GOODS);
  const [poolOpen, setPoolOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchPublishOpen, setBatchPublishOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filtered = useMemo(() => {
    const text = keyword.trim().toLowerCase();
    return rows.filter((row) => {
      if (storeIds.length && !row.records.some((record) => storeIds.includes(record.storeId))) return false;
      if (status !== 'all' && goodsStatus(row.records) !== status) return false;
      if (text && !row.title.toLowerCase().includes(text) && !row.id.includes(text)) return false;
      return true;
    });
  }, [rows, storeIds, status, keyword]);

  useEffect(() => {
    setPage(1);
  }, [storeIds, status, keyword]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageIds = pageRows.map((row) => row.id);
  const pageAllSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
  const pageSomeSelected = pageIds.some((id) => selectedIds.includes(id)) && !pageAllSelected;
  const togglePageAll = () => {
    setSelectedIds(pageAllSelected
      ? selectedIds.filter((id) => !pageIds.includes(id))
      : Array.from(new Set([...selectedIds, ...pageIds])));
  };

  const GROUP_LABELS: Record<number, string> = { 22: '分组1', 23: '分组2', 24: '测试分组', 25: '新店分组', 0: '未分组' };
  const storeGroups = (() => {
    const map = new Map<number, { id: string; label: string; stores: Array<{ id: number; label: string }> }>();
    STORES.forEach((store) => {
      const groupId = CATALOG_STORES.find((item) => item.id === store.storeId)?.groupId ?? 0;
      if (!map.has(groupId)) map.set(groupId, { id: String(groupId), label: GROUP_LABELS[groupId] ?? '未分组', stores: [] });
      map.get(groupId)!.stores.push({ id: store.storeId, label: store.name });
    });
    return Array.from(map.values());
  })();

  const resetFilters = () => {
    setStoreIds([]);
    setStatus('all');
    setKeyword('');
  };

  const detailGoods = detailId ? rows.find((row) => row.id === detailId) : undefined;
  const publishGoods = publishId ? rows.find((row) => row.id === publishId) : undefined;

  const handlePublish = (storeIds: number[]) => {
    if (!publishGoods) return;
    const target = publishGoods;
    const appended: ClaimedGoods['records'] = [];
    let seq = target.records.length;
    storeIds.forEach((id) => {
      if (target.records.some((record) => record.storeId === id)) return;
      seq += 1;
      const code = `P${target.id}-${seq}`;
      appended.push({
        storeId: id,
        image: target.image,
        productTitle: `${target.title} · 刊登款 ${seq}`,
        productCode: code,
        status: 'published',
        claimedAt: formatNow(),
        publishedAt: formatNow(),
        onlineUrl: `https://example.com/products/${code}`,
      });
    });
    setPublishId(null);
    if (!appended.length) {
      setToast('所选店铺都已认领该商品');
      return;
    }
    setRows((current) => current.map((row) => (row.id === target.id
      ? { ...row, records: [...row.records, ...appended], updatedAt: formatNow() }
      : row)));
    setToast(`已认领并刊登 ${appended.length} 个店铺商品`);
  };

  const handleClaim = (goodsList: PoolGoods[], { storeIds }: { storeIds: number[] }) => {
    let shortfall = false;
    const additions = goodsList.map((goods) => {
      const existing = rows.find((row) => row.id === goods.id);
      const existingIds = new Set(existing ? existing.records.map((record) => record.storeId) : []);
      const newStoreIds = storeIds.filter((id) => !existingIds.has(id));
      const effectiveStoreIds = newStoreIds.slice(0, goods.available);
      if (effectiveStoreIds.length < newStoreIds.length) shortfall = true;
      const baseSeq = existing ? existing.records.length : 0;
      const records = effectiveStoreIds.map((id, index) => ({
        storeId: id,
        image: goods.image,
        productTitle: `${goods.title} · 刊登款 ${baseSeq + index + 1}`,
        productCode: `P${goods.id}-${baseSeq + index + 1}`,
        status: 'published' as const,
        claimedAt: formatNow(),
        publishedAt: formatNow(),
        onlineUrl: `https://example.com/products/P${goods.id}-${baseSeq + index + 1}`,
      }));
      return { goods, records, storeCount: effectiveStoreIds.length };
    }).filter((item) => item.storeCount > 0);

    setPoolOpen(false);
    if (!additions.length) {
      setToast('所选店铺都已认领该商品');
      return;
    }
    setPool((current) => current.map((item) => {
      const hit = additions.find((entry) => entry.goods.id === item.id);
      return hit ? { ...item, available: Math.max(0, item.available - hit.storeCount) } : item;
    }));
    setRows((current) => {
      const next = [...current];
      additions.forEach(({ goods, records }) => {
        const index = next.findIndex((row) => row.id === goods.id);
        if (index >= 0) {
          next[index] = {
            ...next[index],
            records: [...next[index].records, ...records],
            updatedAt: formatNow(),
          };
        } else {
          next.unshift({
            id: goods.id,
            title: goods.title,
            image: goods.image,
            category: goods.category,
            categoryPath: goods.categoryPath,
            records,
            updatedAt: formatNow(),
          });
        }
      });
      return next;
    });
    const total = additions.reduce((sum, item) => sum + item.storeCount, 0);
    setToast(shortfall ? `已认领并刊登 ${total} 个店铺商品，部分店铺因数量不足未认领` : `已认领并刊登 ${total} 个店铺商品`);
  };

  const handleBatchPublish = (targetStoreIds: number[]) => {
    const selectedGoods = rows.filter((row) => selectedIds.includes(row.id));
    const plans = selectedGoods.map((goods) => {
      const missing = targetStoreIds.filter((id) => !goods.records.some((record) => record.storeId === id));
      const baseSeq = goods.records.length;
      const records = missing.map((id, index) => ({
        storeId: id,
        image: goods.image,
        productTitle: `${goods.title} · 刊登款 ${baseSeq + index + 1}`,
        productCode: `P${goods.id}-${baseSeq + index + 1}`,
        status: 'published' as const,
        claimedAt: formatNow(),
        publishedAt: formatNow(),
        onlineUrl: `https://example.com/products/P${goods.id}-${baseSeq + index + 1}`,
      }));
      return { id: goods.id, records };
    }).filter((plan) => plan.records.length > 0);
    setBatchPublishOpen(false);
    if (!plans.length) {
      setToast('所选店铺都已认领这些商品');
      return;
    }
    setRows((current) => {
      const next = [...current];
      plans.forEach((plan) => {
        const index = next.findIndex((row) => row.id === plan.id);
        if (index >= 0) {
          next[index] = { ...next[index], records: [...next[index].records, ...plan.records], updatedAt: formatNow() };
        }
      });
      return next;
    });
    const total = plans.reduce((sum, plan) => sum + plan.records.length, 0);
    setToast(`已认领并刊登 ${total} 个店铺商品`);
    setSelectedIds([]);
  };

  return (
    <div className="hd-l2 dm-list-page">
      <Breadcrumb items={['铺货', '铺货商品管理']} />
      <div className="hd-l2-title-row">
        <div>
          <h1 className="hd-l2-title">铺货商品管理</h1>
          <p className="hd-l2-subtitle">已认领的商品都在这；点击行查看各店铺刊登情况，操作可继续刊登到更多店铺</p>
        </div>
      </div>

      <section className="hd-glass hd-l2-card dm-table-card dm-list-card">
        <div className="dm-filter-row">
          <div className="dm-filter-item">
            <span className="dm-filter-label">店铺</span>
            <StoreCascader groups={storeGroups} value={storeIds} onChange={setStoreIds} allLabel="全部店铺" width={190} />
          </div>
          <div className="dm-filter-item">
            <span className="dm-filter-label">商品</span>
            <div className="dm-search is-compact">
              <Search size={14} />
              <input
                className="hd-input"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="搜索商品名称或编码"
              />
            </div>
          </div>
          <div className="dm-filter-item">
            <span className="dm-filter-label">状态</span>
            <Select value={status} options={STATUS_OPTIONS} onChange={setStatus} width={130} />
          </div>
          <button type="button" className="dm-filter-reset" onClick={resetFilters}>重置</button>
          <div className="dm-toolbar-actions">
            <button
              type="button"
              className="hd-btn is-default"
              disabled={selectedIds.length === 0}
              onClick={() => setBatchPublishOpen(true)}
            >
              认领到新店铺{selectedIds.length > 0 ? `（${selectedIds.length}）` : ''}
            </button>
            <button type="button" className="hd-btn is-primary" onClick={() => setPoolOpen(true)}>认领新商品</button>
          </div>
        </div>

        <div className="hd-table-wrap">
          <table className="hd-table dm-table dm-goods-table">
            <colgroup>
              <col style={{ width: 44 }} />
              <col />
              <col style={{ width: 150 }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 100 }} />
              <col style={{ width: 110 }} />
            </colgroup>
            <thead>
              <tr>
                <th className="dm-check-cell">
                  <button type="button" className="dm-row-check" aria-label="全选当前页" onClick={togglePageAll}>
                    <span className={`dm-check${pageAllSelected ? ' is-checked' : ''}${pageSomeSelected ? ' is-indeterminate' : ''}`}>
                      {pageAllSelected ? <Check size={11} strokeWidth={3} /> : null}
                    </span>
                  </button>
                </th>
                <th>商品</th>
                <th>类目</th>
                <th>已认领</th>
                <th>已刊登</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row) => {
                const checked = selectedIds.includes(row.id);
                return (
                  <tr className={`is-clickable${checked ? ' is-selected' : ''}`} key={row.id} onClick={() => setDetailId(row.id)}>
                    <td className="dm-check-cell">
                      <button
                        type="button"
                        className="dm-row-check"
                        aria-label="选择商品"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedIds((current) => (current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id]));
                        }}
                      >
                        <span className={`dm-check${checked ? ' is-checked' : ''}`}>{checked ? <Check size={11} strokeWidth={3} /> : null}</span>
                      </button>
                    </td>
                    <td>
                      <span className="dm-goods-cell">
                        <img className="dm-goods-thumb is-small" src={row.image} alt={row.title} />
                        <span className="dm-goods-cell-main">
                          <span className="dm-goods-cell-title" title={row.title}>{row.title}</span>
                          <span className="dm-goods-cell-code">{row.id}</span>
                        </span>
                      </span>
                    </td>
                    <td><span className="dm-ref-cat" title={row.categoryPath}>{row.category}</span></td>
                    <td>
                      <button
                        type="button"
                        className="dm-link"
                        onClick={(event) => {
                          event.stopPropagation();
                          setDetailId(row.id);
                        }}
                      >
                        {row.records.length} 个店
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dm-link"
                        onClick={(event) => {
                          event.stopPropagation();
                          setDetailId(row.id);
                        }}
                      >
                        {row.records.filter((record) => record.status === 'published').length} 个店
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="dm-link"
                        onClick={(event) => {
                          event.stopPropagation();
                          setPublishId(row.id);
                        }}
                      >
                        认领到新店铺
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 ? <div className="dm-table-empty">没有匹配的商品</div> : null}
        </div>

        <div className="hd-pager-bar">
          <span>共 {filtered.length} 条</span>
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
      </section>

      {detailGoods ? (
        <GoodsDetailDialog goods={detailGoods} stores={STORES} onClose={() => setDetailId(null)} />
      ) : null}

      {publishGoods ? (
        <PublishGoodsDialog goods={publishGoods} stores={STORES} onClose={() => setPublishId(null)} onConfirm={handlePublish} />
      ) : null}

      {poolOpen ? (
        <ClaimFromPoolDialog pool={pool} stores={STORES} onClose={() => setPoolOpen(false)} onClaim={handleClaim} />
      ) : null}

      {batchPublishOpen ? (
        <BatchPublishDialog
          goodsList={rows.filter((row) => selectedIds.includes(row.id))}
          stores={STORES}
          onClose={() => setBatchPublishOpen(false)}
          onConfirm={handleBatchPublish}
        />
      ) : null}

      {toast ? <div className="dm-toast">{toast}</div> : null}
    </div>
  );
}
