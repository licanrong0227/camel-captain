import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, RefreshCw } from 'lucide-react';
import type { PunishmentRecord, PunishmentSource } from '../data/types';
import { STORES } from '../data/catalog';
import { Sheet } from './Sheet';
import { StoreFilterSheet } from './StoreFilterSheet';

type StatusFilter = 'all' | 'active' | 'released';
type SourceFilter = 'all' | PunishmentSource;

const SOURCE_OPTIONS: Array<{ key: SourceFilter; label: string }> = [
  { key: 'all', label: '全部' },
  { key: '平台处罚', label: '平台处罚' },
  { key: '品牌投诉', label: '品牌投诉' },
  { key: '其他第三方投诉', label: '其他第三方投诉' },
];

const STATUS_OPTIONS: Array<{ key: StatusFilter; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '处罚中' },
  { key: 'released', label: '已解除' },
];

export function PunishmentSheet({
  open,
  records,
  date,
  onClose,
}: {
  open: boolean;
  records: PunishmentRecord[];
  date: string;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<StatusFilter>('all');
  const [source, setSource] = useState<SourceFilter>('all');
  const [storeIds, setStoreIds] = useState<number[]>([]);
  const [storeOpen, setStoreOpen] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const syncTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    setStatus('all');
    setSource('all');
    setStoreIds([]);
  }, [open]);

  const handleSync = () => {
    if (syncing) return;
    setSyncing(true);
    syncTimer.current = window.setTimeout(() => setSyncing(false), 900);
  };

  const storeScoped = useMemo(
    () => (storeIds.length === 0 ? records : records.filter((item) => storeIds.includes(item.storeId))),
    [records, storeIds],
  );

  const list = storeScoped.filter((item) => {
    if (status === 'active' && item.punishStatus !== 1) return false;
    if (status === 'released' && item.punishStatus !== 2) return false;
    if (source !== 'all' && item.source !== source) return false;
    return true;
  });

  const storeLabel = useMemo(() => {
    if (storeIds.length === 0 || storeIds.length === STORES.length) return '全部店铺';
    const names = storeIds
      .map((id) => STORES.find((store) => store.id === id)?.name)
      .filter((name): name is string => Boolean(name));
    if (names.length <= 1) return names[0] ?? '全部店铺';
    return `${names[0]} 等 ${names.length} 家`;
  }, [storeIds]);

  const reset = () => {
    setStoreIds([]);
    setSource('all');
    setStatus('all');
  };

  return (
    <>
      <Sheet
        open={open}
        title="平台处罚"
        height={700}
        onClose={onClose}
        subhead={
          <div className="cc-punish-subhead">
            <span>同步时间 {date} · 共 {records.length} 条</span>
            <button type="button" className="cc-punish-sync" onClick={handleSync} disabled={syncing}>
              <RefreshCw size={12} className={syncing ? 'is-spinning' : undefined} />
              {syncing ? '同步中' : '同步'}
            </button>
          </div>
        }
      >
        <div className="cc-punish-toolbar">
          <div className="cc-chip-row cc-punish-chips">
            <button
              type="button"
              className={`cc-filter-chip${storeIds.length > 0 ? ' is-active' : ''}`}
              onClick={() => setStoreOpen(true)}
            >
              店铺 <strong>{storeLabel}</strong>
              <ChevronDown size={12} />
            </button>
            <button
              type="button"
              className={`cc-filter-chip${source !== 'all' ? ' is-active' : ''}`}
              onClick={() => setSourceOpen(true)}
            >
              来源 <strong>{SOURCE_OPTIONS.find((option) => option.key === source)?.label}</strong>
              <ChevronDown size={12} />
            </button>
            <button
              type="button"
              className={`cc-filter-chip${status !== 'all' ? ' is-active' : ''}`}
              onClick={() => setStatusOpen(true)}
            >
              状态 <strong>{STATUS_OPTIONS.find((option) => option.key === status)?.label}</strong>
              <ChevronDown size={12} />
            </button>
          </div>
          <button type="button" className="cc-text-btn" onClick={reset}>重置</button>
        </div>

        <div className="cc-punish-list">
          {list.length === 0 ? (
            <div className="cc-select-empty">暂无匹配的处罚记录</div>
          ) : list.map((row) => (
            <div className="cc-punish-card" key={row.punishId}>
              <div className="cc-punish-top">
                <span className="cc-punish-id">{row.punishId}</span>
                <span className={`cc-punish-status ${row.punishStatus === 1 ? 'is-active' : 'is-released'}`}>
                  {row.punishStatusName}
                </span>
              </div>
              <div className="cc-punish-store">{row.storeName}</div>
              <div className="cc-punish-tags">
                <span className="cc-tag">{row.source}</span>
                <span className="cc-tag">{row.punishTypeName}</span>
              </div>
              <div className="cc-punish-reason">{row.punishReason}</div>
              <div className="cc-punish-dates">
                <span>处罚日期 {row.createDateStr}</span>
                <span>到期日 {row.punishEndTimeStr || '-'}</span>
              </div>
            </div>
          ))}
          {list.length > 0 ? <div className="cc-list-end">已经到底了</div> : null}
        </div>
      </Sheet>

      <Sheet open={sourceOpen} title="选择来源" height={380} onClose={() => setSourceOpen(false)}>
        <div className="cc-select-list">
          {SOURCE_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              className={`cc-select-option${source === option.key ? ' is-active' : ''}`}
              onClick={() => {
                setSource(option.key);
                setSourceOpen(false);
              }}
            >
              <span className="cc-select-option-name"><strong>{option.label}</strong></span>
              {source === option.key ? <Check size={16} /> : null}
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={statusOpen} title="选择状态" height={320} onClose={() => setStatusOpen(false)}>
        <div className="cc-select-list">
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              className={`cc-select-option${status === option.key ? ' is-active' : ''}`}
              onClick={() => {
                setStatus(option.key);
                setStatusOpen(false);
              }}
            >
              <span className="cc-select-option-name"><strong>{option.label}</strong></span>
              {status === option.key ? <Check size={16} /> : null}
            </button>
          ))}
        </div>
      </Sheet>

      <StoreFilterSheet
        open={storeOpen}
        selected={storeIds}
        onChange={setStoreIds}
        onClose={() => setStoreOpen(false)}
      />
    </>
  );
}
