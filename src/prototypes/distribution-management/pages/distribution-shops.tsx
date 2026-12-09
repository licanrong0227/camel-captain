import React, { useEffect, useMemo, useState } from 'react';
import { Info, Search } from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { StoreLinkDialog } from '../components/StoreLinkDialog';
import { Select } from '../components/Select';
import { STORES } from '../data/catalog';
import {
  AUTHORIZED_STORES,
  INITIAL_LINKED_STORES,
  type LinkedStore,
  type StoreDraft,
} from '../data/distribution';

function formatNow() {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function storeName(storeId: number) {
  return AUTHORIZED_STORES.find((store) => store.id === storeId)?.name
    ?? STORES.find((store) => store.id === storeId)?.name
    ?? `店铺 ${storeId}`;
}

function storeAlias(storeId: number) {
  return AUTHORIZED_STORES.find((store) => store.id === storeId)?.alias
    ?? STORES.find((store) => store.id === storeId)?.alias
    ?? '';
}

export function DistributionShopsPage() {
  const [linked, setLinked] = useState<LinkedStore[]>(INITIAL_LINKED_STORES);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialog, setDialog] = useState<null | { mode: 'link' } | { mode: 'edit'; storeId: number }>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const rows = useMemo(() => {
    const text = keyword.trim().toLowerCase();
    if (!text) return linked;
    return linked.filter((row) => {
      const name = storeName(row.storeId).toLowerCase();
      const alias = storeAlias(row.storeId).toLowerCase();
      return name.includes(text) || alias.includes(text);
    });
  }, [linked, keyword]);

  useEffect(() => {
    setPage(1);
  }, [keyword]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSubmit = (entries: StoreDraft[]) => {
    if (dialog?.mode === 'edit') {
      const [entry] = entries;
      if (!entry) return;
      setLinked((current) => current.map((row) => (row.storeId === entry.storeId ? { ...row, ...entry } : row)));
      setToast('店铺参数已更新');
    } else {
      const existing = new Set(linked.map((row) => row.storeId));
      const added = entries
        .filter((entry) => !existing.has(entry.storeId))
        .map((entry) => ({ ...entry, linkedAt: formatNow() }));
      setLinked((current) => [...added, ...current]);
      setToast(`已关联 ${added.length} 家铺货店铺`);
    }
    setDialog(null);
  };

  const editing = dialog?.mode === 'edit' ? linked.find((row) => row.storeId === dialog.storeId) : undefined;

  return (
    <div className="hd-l2 dm-list-page">
      <Breadcrumb items={['铺货', '铺货店铺管理']} />
      <div className="hd-l2-title-row">
        <div>
          <h1 className="hd-l2-title">铺货店铺管理</h1>
          <p className="hd-l2-subtitle">从已授权店铺中关联铺货店铺，关联后仅用于铺货</p>
        </div>
      </div>

      <div className="dm-notice">
        <Info size={16} className="dm-notice-icon" />
        <ul>
          <li>铺货店铺仅使用专用额度：店铺数、订单数、算力消耗均不占用通用额度。</li>
          <li>关联后，该店铺在常规认领、刊登中不可选择，只能用于铺货。</li>
          <li>如该店铺已有通用店铺数据，关联时会被清除。</li>
          <li>关联后不可解绑；如需改为通用店铺，请在店铺授权中取消授权后重新授权。取消授权会清空该店铺在 ERP 中的数据，平台上的店铺数据不受影响。</li>
        </ul>
      </div>

      <section className="hd-glass hd-l2-card dm-table-card dm-list-card">
        <div className="dm-toolbar">
          <div className="dm-search">
            <Search size={14} />
            <input
              className="hd-input"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索店铺名称或账号"
            />
          </div>
          <button type="button" className="hd-btn is-primary" onClick={() => setDialog({ mode: 'link' })}>
            关联铺货店铺
          </button>
        </div>

        <div className="hd-table-wrap">
          <table className="hd-table dm-table">
            <colgroup>
              <col style={{ width: 230 }} />
              <col />
              <col style={{ width: 160 }} />
              <col style={{ width: 160 }} />
              <col style={{ width: 90 }} />
              <col style={{ width: 140 }} />
              <col style={{ width: 80 }} />
            </colgroup>
            <thead>
              <tr>
                <th>店铺</th>
                <th>经营类目</th>
                <th>运费模板</th>
                <th>售后服务模板</th>
                <th className="is-num">店铺折扣</th>
                <th>关联时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row) => (
                <tr key={row.storeId}>
                  <td>
                    <span className="dm-store-cell">
                      <strong>{storeName(row.storeId)}</strong>
                      <span className="dm-store-alias">{storeAlias(row.storeId)}</span>
                    </span>
                  </td>
                  <td>
                    {row.categories.length ? (
                      <span className="dm-chips">
                        {row.categories.slice(0, 2).map((path) => (
                          <span className="dm-chip" key={path.join(' > ')} title={path.join(' > ')}>{path[path.length - 1]}</span>
                        ))}
                        {row.categories.length > 2 ? <span className="hd-tag is-muted">等 {row.categories.length} 类</span> : null}
                      </span>
                    ) : '-'}
                  </td>
                  <td>{row.shippingTemplate || '-'}</td>
                  <td>{row.afterSaleTemplate || '-'}</td>
                  <td className="is-num">{row.discount ? `${row.discount}%` : '-'}</td>
                  <td>{row.linkedAt}</td>
                  <td><button type="button" className="dm-link" onClick={() => setDialog({ mode: 'edit', storeId: row.storeId })}>编辑</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 ? (
            <div className="dm-table-empty">{linked.length === 0 ? '还没有铺货店铺，点击右上角「关联铺货店铺」开始关联' : '没有匹配的铺货店铺'}</div>
          ) : null}
        </div>

        <div className="hd-pager-bar">
          <span>共 {rows.length} 条</span>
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

      {dialog ? (
        <StoreLinkDialog
          linkedStoreIds={linked.map((row) => row.storeId)}
          editing={editing}
          onClose={() => setDialog(null)}
          onSubmit={handleSubmit}
        />
      ) : null}

      {toast ? <div className="dm-toast">{toast}</div> : null}
    </div>
  );
}
