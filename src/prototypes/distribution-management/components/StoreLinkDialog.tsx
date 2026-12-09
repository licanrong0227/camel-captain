import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, Plus, RefreshCw, Search, X } from 'lucide-react';
import { Select } from './Select';
import { CategoryCascader } from './CategoryCascader';
import {
  AUTHORIZED_STORES,
  dHgateTemplates,
  type LinkedStore,
  type StoreDraft,
} from '../data/distribution';

type Draft = StoreDraft & {
  synced: boolean;
  shippingOptions: string[];
  afterSaleOptions: string[];
};

function storeOf(storeId: number) {
  return AUTHORIZED_STORES.find((store) => store.id === storeId);
}

function draftFromEditing(editing: LinkedStore): Draft {
  const templates = dHgateTemplates(editing.storeId);
  return {
    storeId: editing.storeId,
    shippingTemplate: editing.shippingTemplate,
    afterSaleTemplate: editing.afterSaleTemplate,
    discount: editing.discount,
    categories: editing.categories,
    synced: true,
    shippingOptions: templates.shipping.includes(editing.shippingTemplate) ? templates.shipping : [editing.shippingTemplate, ...templates.shipping],
    afterSaleOptions: templates.afterSale.includes(editing.afterSaleTemplate) ? templates.afterSale : [editing.afterSaleTemplate, ...templates.afterSale],
  };
}

function emptyDraft(storeId: number): Draft {
  return {
    storeId,
    shippingTemplate: '',
    afterSaleTemplate: '',
    discount: '',
    categories: [],
    synced: false,
    shippingOptions: [],
    afterSaleOptions: [],
  };
}

function StorePickerDialog({
  existingIds,
  linkedStoreIds,
  onClose,
  onConfirm,
}: {
  existingIds: number[];
  linkedStoreIds: number[];
  onClose: () => void;
  onConfirm: (ids: number[]) => void;
}) {
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<number[]>([]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const stores = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return AUTHORIZED_STORES;
    return AUTHORIZED_STORES.filter((store) => store.name.toLowerCase().includes(text) || store.alias.toLowerCase().includes(text));
  }, [query]);

  return createPortal(
    <div className="hd-modal-mask dm-nested-mask" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="hd-modal dm-picker-dialog" role="dialog" aria-modal="true" aria-label="添加店铺">
        <div className="dm-dialog-head">
          <div>
            <div className="dm-dialog-title">添加店铺</div>
            <div className="dm-dialog-subtitle">从已授权店铺中选择，已关联的店铺不可重复选择</div>
          </div>
          <button type="button" className="dm-dialog-close" aria-label="关闭" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="dm-dialog-body">
          <div className="dm-store-search">
            <Search size={14} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索店铺名称或账号" />
          </div>
          <div className="dm-store-picker">
            {stores.map((store) => {
              const linked = linkedStoreIds.includes(store.id);
              const existing = existingIds.includes(store.id);
              const on = picked.includes(store.id);
              return (
                <button
                  type="button"
                  key={store.id}
                  className={`dm-store-item${on || existing ? ' is-selected' : ''}${linked || existing ? ' is-linked' : ''}`}
                  onClick={() => {
                    if (linked || existing) return;
                    setPicked((current) => (current.includes(store.id) ? current.filter((id) => id !== store.id) : [...current, store.id]));
                  }}
                >
                  <span className={`dm-check${on || existing ? ' is-checked' : ''}`}>{on || existing ? <Check size={11} strokeWidth={3} /> : null}</span>
                  <span className="dm-store-main">
                    <span className="dm-store-name">{store.name}</span>
                    <span className="dm-store-alias">{store.alias}</span>
                  </span>
                  {linked ? <span className="hd-tag is-muted">已关联</span> : existing ? <span className="hd-tag is-muted">已添加</span> : <span className="dm-platform">敦煌网</span>}
                </button>
              );
            })}
            {stores.length === 0 ? <div className="dm-store-empty">没有匹配的已授权店铺</div> : null}
          </div>
        </div>
        <div className="dm-dialog-foot">
          <div className="dm-foot-actions">
            {picked.length === 0 ? <span className="dm-disabled-reason">请选择要添加的店铺</span> : null}
            <button type="button" className="hd-btn is-default" onClick={onClose}>取消</button>
            <button type="button" className="hd-btn is-primary" disabled={picked.length === 0} onClick={() => onConfirm(picked)}>
              添加{picked.length > 0 ? `（${picked.length}）` : ''}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function StoreLinkDialog({
  linkedStoreIds,
  editing,
  onClose,
  onSubmit,
}: {
  linkedStoreIds: number[];
  editing?: LinkedStore;
  onClose: () => void;
  onSubmit: (entries: StoreDraft[]) => void;
}) {
  const isEdit = Boolean(editing);
  const [selectedIds, setSelectedIds] = useState<number[]>(editing ? [editing.storeId] : []);
  const [drafts, setDrafts] = useState<Draft[]>(editing ? [draftFromEditing(editing)] : []);
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (pickerOpen || confirmOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, pickerOpen, confirmOpen]);

  const patchDraft = (storeId: number, patch: Partial<Draft>) => {
    setDrafts((current) => current.map((draft) => (draft.storeId === storeId ? { ...draft, ...patch } : draft)));
  };

  const addStores = (ids: number[]) => {
    const fresh = ids.filter((id) => !selectedIds.includes(id));
    if (fresh.length) {
      setSelectedIds((current) => [...current, ...fresh]);
      setDrafts((current) => [...current, ...fresh.map(emptyDraft)]);
    }
    setPickerOpen(false);
  };

  const removeStore = (storeId: number) => {
    setSelectedIds((current) => current.filter((id) => id !== storeId));
    setDrafts((current) => current.filter((draft) => draft.storeId !== storeId));
  };

  const syncTemplates = (storeId: number) => {
    if (syncingId !== null) return;
    setSyncingId(storeId);
    window.setTimeout(() => {
      const templates = dHgateTemplates(storeId);
      setDrafts((current) => current.map((draft) => {
        if (draft.storeId !== storeId) return draft;
        return {
          ...draft,
          synced: true,
          shippingOptions: templates.shipping,
          afterSaleOptions: templates.afterSale,
          shippingTemplate: templates.shipping.includes(draft.shippingTemplate) ? draft.shippingTemplate : templates.shipping[0] ?? '',
          afterSaleTemplate: templates.afterSale.includes(draft.afterSaleTemplate) ? draft.afterSaleTemplate : templates.afterSale[0] ?? '',
        };
      }));
      setSyncingId(null);
    }, 600);
  };

  const discountOk = (discount: string) => /^\d{1,3}$/.test(discount) && Number(discount) >= 1 && Number(discount) <= 100;
  const hasStores = isEdit || selectedIds.length > 0;
  const discountInvalid = drafts.some((draft) => draft.discount !== '' && !discountOk(draft.discount));
  const ready = hasStores && !discountInvalid;

  const submit = () => {
    if (!ready) return;
    setConfirmOpen(false);
    onSubmit(drafts.map(({ storeId, shippingTemplate, afterSaleTemplate, discount, categories }) => ({
      storeId,
      shippingTemplate,
      afterSaleTemplate,
      discount,
      categories,
    })));
  };

  return (
    <div className="hd-modal-mask" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="hd-modal dm-dialog" role="dialog" aria-modal="true" aria-label={isEdit ? '编辑店铺参数' : '关联铺货店铺'}>
        <div className="dm-dialog-head">
          <div>
            <div className="dm-dialog-title">{isEdit && editing ? `编辑店铺参数 · ${storeOf(editing.storeId)?.name ?? ''}` : '关联铺货店铺'}</div>
            <div className="dm-dialog-subtitle">
              {isEdit ? '参数按店铺保存，保存后立即生效，关联关系不可解除' : '添加已授权店铺后按店铺配置默认值，确认关联前需查看注意事项'}
            </div>
          </div>
          <button type="button" className="dm-dialog-close" aria-label="关闭" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="dm-dialog-body">
          <section className="dm-section">
            <div className="dm-section-head">
              <span className="dm-section-title">店铺参数</span>
              <span className="dm-section-hint">{isEdit ? '按店铺配置默认值，均为选填' : `已选 ${selectedIds.length} 家店铺，按店铺配置默认值，均为选填`}</span>
              {!isEdit ? (
                <button type="button" className="dm-add-btn" onClick={() => setPickerOpen(true)}>
                  <Plus size={12} strokeWidth={2.4} />添加店铺
                </button>
              ) : null}
            </div>
            {!isEdit && drafts.length === 0 ? (
              <div className="dm-picked-empty">还没有选择店铺，点击右上角「添加店铺」从已授权店铺中选择</div>
            ) : null}
            <div className="dm-warn">
              <AlertTriangle size={14} />
              <span>经营类目须按敦煌店铺后台准入的类目设置，否则认领的商品可能无法刊登上架。</span>
            </div>
            {drafts.map((draft) => {
              const store = storeOf(draft.storeId);
              const syncing = syncingId === draft.storeId;
              return (
                <div className="dm-store-config" key={draft.storeId}>
                  <div className="dm-store-config-head">
                    <span className="dm-store-config-name">
                      {store?.name ?? `店铺 ${draft.storeId}`}
                      <span className="dm-store-alias">{store?.alias ?? ''}</span>
                    </span>
                    <span className="dm-store-config-actions">
                      <button
                        type="button"
                        className="dm-sync-btn"
                        disabled={syncing}
                        onClick={() => syncTemplates(draft.storeId)}
                      >
                        <RefreshCw size={12} className={syncing ? 'is-spinning' : ''} />
                        {syncing ? '同步中…' : draft.synced ? '重新同步' : '同步敦煌模板'}
                      </button>
                      {!isEdit ? (
                        <button type="button" className="dm-card-remove" onClick={() => removeStore(draft.storeId)}>移除</button>
                      ) : null}
                    </span>
                  </div>
                  <div className="dm-form-grid">
                    <div className="dm-field">
                      <span className="dm-label">运费模板</span>
                      <Select
                        value={draft.shippingTemplate}
                        onChange={(value) => patchDraft(draft.storeId, { shippingTemplate: value })}
                        options={draft.shippingOptions.map((item) => ({ value: item, label: item }))}
                        placeholder={draft.synced ? '请选择运费模板' : '请先同步敦煌模板'}
                        disabled={!draft.synced}
                        width={284}
                      />
                    </div>
                    <div className="dm-field">
                      <span className="dm-label">售后服务模板</span>
                      <Select
                        value={draft.afterSaleTemplate}
                        onChange={(value) => patchDraft(draft.storeId, { afterSaleTemplate: value })}
                        options={draft.afterSaleOptions.map((item) => ({ value: item, label: item }))}
                        placeholder={draft.synced ? '请选择售后服务模板' : '请先同步敦煌模板'}
                        disabled={!draft.synced}
                        width={284}
                      />
                    </div>
                    <div className="dm-field">
                      <span className="dm-label">店铺折扣</span>
                      <span className={`dm-suffix-input${draft.discount && !discountOk(draft.discount) ? ' is-error' : ''}`}>
                        <input
                          value={draft.discount}
                          inputMode="numeric"
                          placeholder="如 90"
                          onChange={(event) => patchDraft(draft.storeId, { discount: event.target.value.replace(/[^\d]/g, '').slice(0, 3) })}
                        />
                        <span className="dm-suffix">%</span>
                      </span>
                      <span className="dm-field-hint">与敦煌店铺后台设置的折扣一致</span>
                      <span className="dm-field-hint">刊登价格 = 认领价格 ÷ 折扣率</span>
                    </div>
                    <div className="dm-field">
                      <span className="dm-label">经营类目</span>
                      <CategoryCascader
                        value={draft.categories}
                        onChange={(next) => patchDraft(draft.storeId, { categories: next })}
                        width={284}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </div>

        <div className="dm-dialog-foot">
          <div className="dm-foot-note">
            关联后不可解绑；如需改为通用店铺，请在店铺授权中取消授权后重新授权。取消授权会清空该店铺在 ERP 中的数据，平台上的店铺数据不受影响。
          </div>
          <div className="dm-foot-actions">
            {(!hasStores || discountInvalid) ? (
              <span className="dm-disabled-reason">{!hasStores ? '请先添加要关联的店铺' : '店铺折扣需填写 1–100 的整数'}</span>
            ) : null}
            <button type="button" className="hd-btn is-default" onClick={onClose}>取消</button>
            <button
              type="button"
              className="hd-btn is-primary"
              disabled={!ready}
              onClick={() => {
                if (isEdit) submit();
                else setConfirmOpen(true);
              }}
            >
              {isEdit ? '保存' : `确认关联${selectedIds.length > 0 ? `（${selectedIds.length}）` : ''}`}
            </button>
          </div>
        </div>
      </div>

      {pickerOpen ? (
        <StorePickerDialog
          existingIds={selectedIds}
          linkedStoreIds={linkedStoreIds}
          onClose={() => setPickerOpen(false)}
          onConfirm={addStores}
        />
      ) : null}

      {confirmOpen ? createPortal(
        <div className="hd-modal-mask dm-nested-mask" onMouseDown={(event) => event.target === event.currentTarget && setConfirmOpen(false)}>
          <div className="hd-modal dm-confirm-dialog" role="dialog" aria-modal="true" aria-label="关联前确认">
            <div className="dm-dialog-head">
              <div>
                <div className="dm-dialog-title">关联前请确认</div>
                <div className="dm-dialog-subtitle">本次将关联 {selectedIds.length} 家铺货店铺</div>
              </div>
              <button type="button" className="dm-dialog-close" aria-label="关闭" onClick={() => setConfirmOpen(false)}><X size={18} /></button>
            </div>
            <div className="dm-dialog-body">
              <ul className="dm-confirm-list">
                <li>关联后，该店铺在常规认领、刊登中不可选择，只能用于铺货。</li>
                <li>如该店铺已有通用店铺数据，关联时会被清除。</li>
                <li>铺货店铺仅使用专用额度：店铺数、订单数、算力消耗均不占用通用额度。</li>
                <li>关联后不可解绑；如需改为通用店铺，请在店铺授权中取消授权后重新授权。取消授权会清空该店铺在 ERP 中的数据，平台上的店铺数据不受影响。</li>
                <li>默认参数均为选填，关联后仍可在列表中编辑。</li>
              </ul>
            </div>
            <div className="dm-dialog-foot">
              <div className="dm-foot-actions">
                <button type="button" className="hd-btn is-default" onClick={() => setConfirmOpen(false)}>取消</button>
                <button type="button" className="hd-btn is-primary" onClick={submit}>确认关联（{selectedIds.length}）</button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
