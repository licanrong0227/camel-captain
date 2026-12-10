import React, { useState } from 'react';
import { Info, RefreshCw, X } from 'lucide-react';
import { Field, Modal, SimpleSelect, StoreMultiSelect } from './controls';
import { CategorySelect } from './CategorySelect';
import type { SelectedCategory } from './CategorySelect';
import { AFTER_SALE_TEMPLATES, SHIPPING_TEMPLATES, storeRemaining } from '../store/data';
import type { DistTask, Store } from '../store/data';

export interface StoreTaskConfig {
    storeId: string;
    planCount: number;
    shippingTemplate: string;
    afterSaleTemplate: string;
    discount: number;
    sizeTemplate: string;
}

export interface CreateTaskInput {
    categories: string[];
    stores: StoreTaskConfig[];
}

interface StoreForm {
    shipping: string;
    afterSale: string;
    discount: string;
    quantity: string;
}

const SIZE_TEMPLATE_TEXT = '根据铺货商品尺码表自动创建尺码模板';

function initialForm(store?: Store): StoreForm {
    return {
        shipping: store?.shippingTemplate || '',
        afterSale: store?.afterSaleTemplate || '',
        discount: store?.lastDiscount ? String(store.lastDiscount) : '',
        quantity: '',
    };
}

export function StartDialog({
    stores,
    tasks,
    onClose,
    onCreate,
}: {
    stores: Store[];
    tasks: DistTask[];
    onClose: () => void;
    onCreate: (input: CreateTaskInput) => void;
}) {
    const [storeIds, setStoreIds] = useState<string[]>([]);
    const [forms, setForms] = useState<Record<string, StoreForm>>({});
    const [categories, setCategories] = useState<SelectedCategory[]>([]);
    const [syncing, setSyncing] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});

    const storeOf = (id: string) => stores.find((item) => item.id === id);
    const remainingOf = (id: string) => {
        const store = storeOf(id);
        return store ? storeRemaining(store, tasks) : 0;
    };

    const changeStores = (ids: string[]) => {
        setStoreIds(ids);
        setForms((prev) => {
            const next: Record<string, StoreForm> = {};
            ids.forEach((id) => {
                next[id] = prev[id] || initialForm(storeOf(id));
            });
            return next;
        });
        setErrors((prev) => {
            const next: Record<string, string> = {};
            Object.keys(prev).forEach((key) => {
                const sep = key.indexOf(':');
                if (sep < 0 || ids.includes(key.slice(0, sep))) next[key] = prev[key];
            });
            return next;
        });
    };

    const patchForm = (id: string, patch: Partial<StoreForm>) => {
        setForms((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
    };

    const clearError = (key: string) => {
        setErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev));
    };

    const runSync = (key: string, done?: () => void) => {
        if (syncing) return;
        setSyncing(key);
        window.setTimeout(() => {
            setSyncing('');
            done?.();
        }, 700);
    };

    const submit = () => {
        const nextErrors: Record<string, string> = {};
        if (storeIds.length === 0) nextErrors.store = '请至少选择 1 个店铺';
        storeIds.forEach((id) => {
            const form = forms[id];
            if (!form) return;
            const remaining = remainingOf(id);
            if (!form.shipping) nextErrors[`${id}:shipping`] = '请选择运费模板';
            if (!form.afterSale) nextErrors[`${id}:afterSale`] = '请选择售后服务模板';
            const discountNumber = Number(form.discount);
            if (!form.discount.trim()) nextErrors[`${id}:discount`] = '请填写店铺折扣率';
            else if (!/^\d+$/.test(form.discount.trim()) || discountNumber < 1 || discountNumber > 100) {
                nextErrors[`${id}:discount`] = '需为 1–100 的整数';
            }
            if (!form.quantity.trim()) nextErrors[`${id}:quantity`] = '请填写计划数量';
            else if (!/^\d+$/.test(form.quantity.trim()) || Number(form.quantity) < 1) {
                nextErrors[`${id}:quantity`] = '需为正整数';
            } else if (Number(form.quantity) > remaining) {
                nextErrors[`${id}:quantity`] = `最多还可铺 ${remaining} 个`;
            }
        });
        if (categories.length === 0) nextErrors.categories = '请至少选择 1 个类目';
        setErrors(nextErrors);
        if (Object.keys(nextErrors).some((key) => nextErrors[key])) return;
        onCreate({
            categories: categories.map((item) => item.labels.join(' / ')),
            stores: storeIds.map((id) => ({
                storeId: id,
                planCount: Number(forms[id].quantity),
                shippingTemplate: forms[id].shipping,
                afterSaleTemplate: forms[id].afterSale,
                discount: Number(forms[id].discount),
                sizeTemplate: SIZE_TEMPLATE_TEXT,
            })),
        });
    };

    const renderRow = (id: string) => {
        const store = storeOf(id);
        const form = forms[id];
        if (!store || !form) return null;
        const remaining = remainingOf(id);
        return (
            <tr key={id}>
                <td>
                    <div className="ad-strong">{store.name}</div>
                    <div className="ad-muted">{store.id}</div>
                </td>
                <td>
                    <div className="ad-cell-sync">
                        <SimpleSelect
                            value={form.shipping}
                            placeholder="请选择运费模板"
                            options={SHIPPING_TEMPLATES}
                            onChange={(value) => {
                                patchForm(id, { shipping: value });
                                clearError(`${id}:shipping`);
                            }}
                        />
                        <button
                            type="button"
                            className="ad-sync-btn"
                            disabled={syncing === `${id}:shipping`}
                            onClick={() => runSync(`${id}:shipping`)}
                        >
                            <RefreshCw size={12} className={syncing === `${id}:shipping` ? 'ad-spin' : ''} />
                            {syncing === `${id}:shipping` ? '同步中' : '同步'}
                        </button>
                    </div>
                    {errors[`${id}:shipping`] ? <div className="ad-field-error">{errors[`${id}:shipping`]}</div> : null}
                </td>
                <td>
                    <div className="ad-cell-sync">
                        <SimpleSelect
                            value={form.afterSale}
                            placeholder="请选择售后模板"
                            options={AFTER_SALE_TEMPLATES}
                            onChange={(value) => {
                                patchForm(id, { afterSale: value });
                                clearError(`${id}:afterSale`);
                            }}
                        />
                        <button
                            type="button"
                            className="ad-sync-btn"
                            disabled={syncing === `${id}:afterSale`}
                            onClick={() => runSync(`${id}:afterSale`)}
                        >
                            <RefreshCw size={12} className={syncing === `${id}:afterSale` ? 'ad-spin' : ''} />
                            {syncing === `${id}:afterSale` ? '同步中' : '同步'}
                        </button>
                    </div>
                    {errors[`${id}:afterSale`] ? <div className="ad-field-error">{errors[`${id}:afterSale`]}</div> : null}
                </td>
                <td>
                    <div className="ad-input-suffix">
                        <input
                            className="ad-input"
                            inputMode="numeric"
                            placeholder="如 85"
                            value={form.discount}
                            onChange={(event) => {
                                patchForm(id, { discount: event.target.value.replace(/[^\d]/g, '') });
                                clearError(`${id}:discount`);
                            }}
                        />
                        <span className="ad-input-suffix-text">%</span>
                    </div>
                    {errors[`${id}:discount`] ? <div className="ad-field-error">{errors[`${id}:discount`]}</div> : null}
                </td>
                <td>
                    <div className="ad-input-suffix">
                        <input
                            className="ad-input"
                            inputMode="numeric"
                            placeholder={`最多 ${remaining} 个`}
                            value={form.quantity}
                            onChange={(event) => {
                                patchForm(id, { quantity: event.target.value.replace(/[^\d]/g, '') });
                                clearError(`${id}:quantity`);
                            }}
                        />
                        <span className="ad-input-suffix-text">个</span>
                    </div>
                    {errors[`${id}:quantity`] ? <div className="ad-field-error">{errors[`${id}:quantity`]}</div> : null}
                </td>
                <td>
                    <div className="ad-size-fixed">{SIZE_TEMPLATE_TEXT}</div>
                </td>
                <td className="ad-config-remove">
                    <button
                        type="button"
                        className="ad-config-remove-btn"
                        aria-label={`移除 ${store.name}`}
                        onClick={() => changeStores(storeIds.filter((item) => item !== id))}
                    >
                        <X size={13} />
                    </button>
                </td>
            </tr>
        );
    };

    return (
        <Modal
            title="铺货"
            width={1140}
            onClose={onClose}
            footer={
                <>
                    <button type="button" className="ad-btn" onClick={onClose}>
                        取消
                    </button>
                    <button type="button" className="ad-btn is-primary" onClick={submit}>
                        确认铺货
                    </button>
                </>
            }
        >
            <div className="ad-form-grid">
                <Field label="店铺" required error={errors.store} className="is-full">
                    <StoreMultiSelect stores={stores} tasks={tasks} value={storeIds} onChange={changeStores} />
                </Field>

                {storeIds.length === 0 ? (
                    <div className="ad-form-placeholder">选择铺货店铺后，填写共用类目，并在下方表格中逐店填写模板、折扣率和计划数量</div>
                ) : (
                    <>
                        <Field
                            label="类目"
                            required
                            error={errors.categories}
                            className="is-full"
                        >
                            <CategorySelect
                                value={categories}
                                error={Boolean(errors.categories)}
                                onChange={(value) => {
                                    setCategories(value);
                                    clearError('categories');
                                }}
                            />
                            <div className="ad-cat-tip">
                                <Info size={13} />
                                <div className="ad-cat-tip-lines">
                                    <div>1. 选择后，系统会从对应类目取货刊登，实际刊登类目以铺货商品为准</div>
                                    <div>2. 所选类目尽可能与商户后台经营类目相同，否则商品可能无法正常上架</div>
                                </div>
                            </div>
                        </Field>

                        <div className="ad-store-table-wrap">
                            <table className="ad-table ad-config-table">
                                <colgroup>
                                    <col style={{ width: 170 }} />
                                    <col style={{ width: 220 }} />
                                    <col style={{ width: 200 }} />
                                    <col style={{ width: 84 }} />
                                    <col style={{ width: 130 }} />
                                    <col style={{ width: 250 }} />
                                    <col style={{ width: 40 }} />
                                </colgroup>
                                <thead>
                                    <tr>
                                        <th>店铺</th>
                                        <th>
                                            <span className="ad-required">*</span>运费模板
                                        </th>
                                        <th>
                                            <span className="ad-required">*</span>售后服务模板
                                        </th>
                                        <th>
                                            <span className="ad-required">*</span>店铺折扣率
                                        </th>
                                        <th>
                                            <span className="ad-required">*</span>计划数量
                                        </th>
                                        <th>尺码模板</th>
                                        <th />
                                    </tr>
                                </thead>
                                <tbody>{storeIds.map(renderRow)}</tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        </Modal>
    );
}
