import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import type { PunishmentRecord, PunishmentSource } from '../data/types';
import { STORES, STORE_GROUPS } from '../data/catalog';
import { MetricHelp } from './MetricHelp';
import { Select } from './Select';
import { StoreCascader } from './StoreCascader';

type StatusFilter = 'all' | 'active' | 'released';
type SourceFilter = 'all' | PunishmentSource;

const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  { value: 'active', label: '处罚中' },
  { value: 'released', label: '已解除' },
];

const SOURCE_OPTIONS = [
  { value: 'all', label: '全部来源' },
  { value: '平台处罚', label: '平台处罚' },
  { value: '品牌投诉', label: '品牌投诉' },
  { value: '其他第三方投诉', label: '其他第三方投诉' },
];

const FILTER_TIP = '按处罚日期按天统计，包含处罚中与已解除记录；来源分为平台处罚、品牌投诉和其他第三方投诉。';

export function PunishmentDialog({
  records,
  date,
  onClose,
}: {
  records: PunishmentRecord[];
  date: string;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<StatusFilter>('all');
  const [source, setSource] = useState<SourceFilter>('all');
  const [storeIds, setStoreIds] = useState<number[]>([]);
  const [syncing, setSyncing] = useState(false);
  const syncTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
  }, []);

  const handleSync = () => {
    if (syncing) return;
    setSyncing(true);
    syncTimer.current = window.setTimeout(() => setSyncing(false), 900);
  };

  const storeGroups = useMemo(
    () => STORE_GROUPS
      .map((group) => ({
        id: String(group.id),
        label: group.name,
        stores: STORES.filter((store) => group.storeIds.includes(store.id)).map((store) => ({ id: store.id, label: store.name })),
      }))
      .filter((group) => group.stores.length > 0),
    [],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('.hd-cascader-portal')) return;
      onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const storeScoped = useMemo(
    () => (storeIds.length === 0 ? records : records.filter((item) => storeIds.includes(item.storeId))),
    [records, storeIds],
  );

  const list = useMemo(
    () => storeScoped.filter((item) => {
      if (status === 'active' && item.punishStatus !== 1) return false;
      if (status === 'released' && item.punishStatus !== 2) return false;
      if (source !== 'all' && item.source !== source) return false;
      return true;
    }),
    [storeScoped, status, source],
  );


  return (
    <div className="hd-modal-mask" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="hd-modal hd-punish-dialog" role="dialog" aria-modal="true" aria-label="平台处罚明细">
        <div className="hd-rank-dialog-header">
          <div className="hd-rank-dialog-title-wrap">
            <span className="hd-rank-dialog-title">
              平台处罚
              <MetricHelp tip={FILTER_TIP} />
            </span>
            <span className="hd-rank-dialog-count">同步时间 {date} · 共 {records.length} 条</span>
          </div>
          <div className="hd-rank-dialog-tools">
            <button type="button" className="hd-excl-close" onClick={onClose} aria-label="关闭"><X size={18} /></button>
          </div>
        </div>

        <div className="hd-rank-dialog-tabs hd-punish-filters">
          <StoreCascader
            groups={storeGroups}
            value={storeIds}
            allLabel="全部店铺（店群）"
            width={226}
            onChange={setStoreIds}
          />
          <Select
            value={source}
            options={SOURCE_OPTIONS}
            width={150}
            placeholder="全部来源"
            onChange={(next) => setSource(next as SourceFilter)}
          />
          <Select
            value={status}
            options={STATUS_OPTIONS}
            width={112}
            placeholder="全部状态"
            onChange={(next) => setStatus(next as StatusFilter)}
          />
          <button
            type="button"
            className="hd-btn is-default"
            onClick={() => {
              setStoreIds([]);
              setSource('all');
              setStatus('all');
            }}
          >
            重置
          </button>
          <button type="button" className="hd-punish-sync" onClick={handleSync} disabled={syncing}>
            <RefreshCw size={13} className={syncing ? 'is-spinning' : undefined} />
            {syncing ? '同步中' : '同步'}
          </button>
        </div>

        <div className="hd-punish-table">
          <div className="hd-punish-head">
            <span className="hd-punish-col-id">处罚编号</span>
            <span className="hd-punish-col-store">店铺</span>
            <span className="hd-punish-col-source">来源</span>
            <span className="hd-punish-col-type">处罚类型</span>
            <span className="hd-punish-col-reason">处罚原因</span>
            <span className="hd-punish-col-date">处罚日期</span>
            <span className="hd-punish-col-date">到期日</span>
            <span className="hd-punish-col-status">状态</span>
          </div>
          {list.length === 0 ? (
            <div className="hd-punish-empty">暂无匹配的处罚记录</div>
          ) : list.map((row) => (
            <div className="hd-punish-row" key={row.punishId}>
              <span className="hd-punish-col-id">{row.punishId}</span>
              <span className="hd-punish-col-store" title={row.storeName}>{row.storeName}</span>
              <span className="hd-punish-col-source">{row.source}</span>
              <span className="hd-punish-col-type">{row.punishTypeName}</span>
              <span className="hd-punish-col-reason" title={row.punishReason}>{row.punishReason}</span>
              <span className="hd-punish-col-date">{row.createDateStr}</span>
              <span className="hd-punish-col-date">{row.punishEndTimeStr || '-'}</span>
              <span className="hd-punish-col-status">
                <span className={`hd-punish-status ${row.punishStatus === 1 ? 'is-active' : 'is-released'}`}>{row.punishStatusName}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
