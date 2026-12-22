import React, { useEffect, useState } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import { AD_STORES } from '../data/catalog';
import { fmtMoney } from '../data/format';
import { DATA_FROM, REPORT_TO } from '../data/generate';
import { ORDER_LABELS, type ExclusionConfig, type ManualDeduction } from '../data/types';
import { MultiSelect } from './MultiSelect';

const totalOf = (deductions: ManualDeduction[]) => deductions.reduce((sum, item) => sum + (item.amount > 0 ? item.amount : 0), 0);

function DeductionEditor({
  storeName,
  value,
  onCancel,
  onConfirm,
}: {
  storeName: string;
  value: ManualDeduction[];
  onCancel: () => void;
  onConfirm: (next: ManualDeduction[]) => void;
}) {
  const [rows, setRows] = useState<ManualDeduction[]>(value.length ? value : [{ date: '', amount: 0 }]);

  const patchRow = (index: number, next: Partial<ManualDeduction>) => {
    setRows((prev) => prev.map((item, rowIndex) => (rowIndex === index ? { ...item, ...next } : item)));
  };

  const total = totalOf(rows);
  const invalid = rows.some((row) => (row.date !== '' && row.amount <= 0) || (row.date === '' && row.amount > 0));

  return (
    <div className="hd-modal-mask" style={{ zIndex: 2600 }} onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <div className="hd-modal hd-excl-amount-dialog" role="dialog" aria-modal="true" aria-label="设置手动扣减金额">
        <div className="hd-excl-header">
          <span className="hd-excl-title">手动扣减金额 · {storeName}</span>
          <button type="button" className="hd-excl-close" onClick={onCancel} aria-label="关闭"><X size={18} /></button>
        </div>
        <div className="hd-excl-body">
          <p className="hd-excl-desc">按日期添加扣减金额，保存后从对应日期的 GMV 中扣除；日期与金额需成对填写，整行留空不生效。</p>
          <div className="hd-excl-amount-list">
            {rows.map((row, index) => (
              <div className="hd-excl-amount-row" key={index}>
                <input
                  className="hd-input"
                  type="date"
                  value={row.date}
                  min={DATA_FROM}
                  max={REPORT_TO}
                  onChange={(event) => patchRow(index, { date: event.target.value })}
                />
                <input
                  className="hd-input"
                  type="number"
                  min={0}
                  step={10}
                  placeholder="扣减金额"
                  value={row.amount || ''}
                  onChange={(event) => patchRow(index, { amount: Math.max(0, Number(event.target.value) || 0) })}
                />
                <button
                  type="button"
                  className="hd-excl-amount-remove"
                  aria-label="删除该日期"
                  onClick={() => setRows((prev) => prev.filter((_, rowIndex) => rowIndex !== index))}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="hd-excl-amount-add"
            onClick={() => setRows((prev) => [...prev, { date: '', amount: 0 }])}
          >
            <Plus size={14} />
            添加日期
          </button>
          <div className="hd-excl-amount-sum">合计扣减：{total > 0 ? fmtMoney(total) : '-'}</div>
          {invalid ? <div className="hd-excl-amount-error">日期和金额需同时填写，或整行留空</div> : null}
        </div>
        <div className="hd-excl-footer">
          <button type="button" className="hd-btn is-default" onClick={onCancel}>取消</button>
          <button
            type="button"
            className="hd-btn is-primary"
            disabled={invalid}
            onClick={() => onConfirm(rows.filter((row) => row.date && row.amount > 0))}
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}

function BatchTagDialog({
  onCancel,
  onFill,
  onClear,
}: {
  onCancel: () => void;
  onFill: (tagIds: string[]) => void;
  onClear: () => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <div className="hd-modal-mask" style={{ zIndex: 2600 }} onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <div className="hd-modal hd-excl-batch-dialog" role="dialog" aria-modal="true" aria-label="批量设置剔除标签">
        <div className="hd-excl-header">
          <span className="hd-excl-title">批量设置剔除标签</span>
          <button type="button" className="hd-excl-close" onClick={onCancel} aria-label="关闭"><X size={18} /></button>
        </div>
        <div className="hd-excl-body">
          <MultiSelect
            value={selected}
            options={ORDER_LABELS.map((label) => ({ value: label.id, label: label.name, description: label.description }))}
            placeholder="选择要剔除的标签"
            searchPlaceholder="搜索标签"
            emptyText="没有匹配的标签"
            width="100%"
            onChange={setSelected}
          />
        </div>
        <div className="hd-excl-footer">
          <button type="button" className="hd-excl-batch-clear" onClick={onClear}>清空全部店铺标签</button>
          <button type="button" className="hd-btn is-default" onClick={onCancel}>取消</button>
          <button
            type="button"
            className="hd-btn is-primary"
            disabled={selected.length === 0}
            onClick={() => onFill(selected)}
          >
            填充到全部店铺
          </button>
        </div>
      </div>
    </div>
  );
}

export function ExclusionDialog({
  configs,
  onSave,
  onClose,
}: {
  configs: ExclusionConfig[];
  onSave: (next: ExclusionConfig[]) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<ExclusionConfig[]>(configs);
  const [amountStoreId, setAmountStoreId] = useState<number | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (amountStoreId !== null) setAmountStoreId(null);
        else if (batchOpen) setBatchOpen(false);
        else onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, amountStoreId, batchOpen]);

  const patch = (storeId: number, next: Partial<ExclusionConfig>) => {
    setDraft((prev) => prev.map((item) => (item.storeId === storeId ? { ...item, ...next } : item)));
  };

  const fillAllTags = (tagIds: string[]) => {
    setDraft((prev) =>
      AD_STORES.map((store) => {
        const current = prev.find((item) => item.storeId === store.id) ?? {
          storeId: store.id,
          excludeLabelIds: [],
          manualOrderNos: [],
          manualDeductions: [],
        };
        return { ...current, excludeLabelIds: [...tagIds] };
      }),
    );
    setBatchOpen(false);
  };

  const clearAllTags = () => {
    setDraft((prev) =>
      AD_STORES.map((store) => {
        const current = prev.find((item) => item.storeId === store.id) ?? {
          storeId: store.id,
          excludeLabelIds: [],
          manualOrderNos: [],
          manualDeductions: [],
        };
        return { ...current, excludeLabelIds: [] };
      }),
    );
    setBatchOpen(false);
  };

  const amountStore = amountStoreId === null ? null : AD_STORES.find((store) => store.id === amountStoreId) ?? null;
  const amountConfig = amountStoreId === null ? null : draft.find((item) => item.storeId === amountStoreId) ?? null;

  return (
    <>
      <div className="hd-modal-mask" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
        <div className="hd-modal hd-excl-dialog" role="dialog" aria-modal="true" aria-label="剔除数据 GMV" data-annotation-id="hd-excl-dialog">
          <div className="hd-excl-header">
            <span className="hd-excl-title">剔除数据 GMV</span>
            <button type="button" className="hd-excl-close" onClick={onClose} aria-label="关闭"><X size={18} /></button>
          </div>
          <div className="hd-excl-body">
            <div className="hd-excl-notice">
              <span className="hd-excl-notice-tag">影响范围</span>
              <span className="hd-excl-notice-text">
                保存后，命中订单按订单支付日期从对应日期的 GMV 中剔除；影响店铺销售额、首页总销售额与 GMV 趋势曲线；订单量、商品销量等计数不变；广告消耗、广告 GMV、投产比不变。
              </span>
            </div>
            <table className="hd-excl-table">
              <thead>
                <tr>
                  <th style={{ width: 150 }}>店铺</th>
                  <th style={{ width: 240 }}>
                    <button
                      type="button"
                      className="hd-excl-batch-link"
                      title="批量设置剔除标签"
                      onClick={() => setBatchOpen(true)}
                    >
                      按订单标签剔除（可多选）
                      <Pencil size={12} />
                    </button>
                  </th>
                  <th style={{ width: 180 }}>手动指定订单号（逗号分隔）</th>
                  <th style={{ width: 180 }}>手动扣减金额</th>
                  <th className="hd-excl-op" style={{ width: 74 }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {AD_STORES.map((store) => {
                  const config = draft.find((item) => item.storeId === store.id) || {
                    storeId: store.id,
                    excludeLabelIds: [],
                    manualOrderNos: [],
                    manualDeductions: [],
                  };
                  const total = totalOf(config.manualDeductions);
                  return (
                    <tr key={store.id}>
                      <td>
                        <span className="hd-excl-store">{store.name}</span>
                        <span className="hd-excl-alias">{store.alias}</span>
                      </td>
                      <td>
                        <MultiSelect
                          value={config.excludeLabelIds}
                          options={ORDER_LABELS.map((label) => ({ value: label.id, label: label.name, description: label.description }))}
                          placeholder="选择要剔除的标签"
                          searchPlaceholder="搜索标签"
                          emptyText="没有匹配的标签"
                          width={210}
                          onChange={(next) => patch(store.id, { excludeLabelIds: next })}
                        />
                      </td>
                      <td>
                        <input
                          className="hd-input hd-excl-order-input"
                          placeholder="如 DH202610280012"
                          value={config.manualOrderNos.join(',')}
                          onChange={(event) =>
                            patch(store.id, {
                              manualOrderNos: event.target.value.split(',').map((item) => item.trim()).filter(Boolean),
                            })
                          }
                        />
                      </td>
                      <td>
                        <div className="hd-excl-amount-cell">
                          <span className="hd-excl-amount-total">{total > 0 ? fmtMoney(total) : '-'}</span>
                          <div className="hd-excl-amount-actions">
                            {total > 0 ? (
                              <button
                                type="button"
                                className="hd-excl-set-btn is-muted"
                                onClick={() => patch(store.id, { manualDeductions: [] })}
                              >
                                清空
                              </button>
                            ) : null}
                            <button type="button" className="hd-excl-set-btn" onClick={() => setAmountStoreId(store.id)}>设置</button>
                          </div>
                        </div>
                      </td>
                      <td className="hd-excl-op">
                        <button
                          type="button"
                          className="hd-excl-row-clear"
                          onClick={() => patch(store.id, { excludeLabelIds: [], manualOrderNos: [], manualDeductions: [] })}
                        >
                          清空配置
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="hd-excl-footer">
            <button type="button" className="hd-btn is-default" onClick={onClose}>取消</button>
            <button type="button" className="hd-btn is-primary" onClick={() => onSave(draft)}>保存并重算</button>
          </div>
        </div>
      </div>

      {amountStore ? (
        <DeductionEditor
          storeName={amountStore.name}
          value={amountConfig?.manualDeductions ?? []}
          onCancel={() => setAmountStoreId(null)}
          onConfirm={(next) => {
            patch(amountStore.id, { manualDeductions: next });
            setAmountStoreId(null);
          }}
        />
      ) : null}

      {batchOpen ? (
        <BatchTagDialog
          onCancel={() => setBatchOpen(false)}
          onFill={fillAllTags}
          onClear={clearAllTags}
        />
      ) : null}
    </>
  );
}
