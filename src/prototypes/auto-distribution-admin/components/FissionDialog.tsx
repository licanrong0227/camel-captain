import React, { useEffect, useState } from 'react';
import { useDist } from '../store/store';
import { Dialog, Field, Switch } from './ui';
import { CategoryCascader } from './CategoryCascader';
import { categoryOptions } from '../store/detailUtils';
import type { CollectionItem, FissionConfig } from '../store/types';

const imageFeatures = ['转白底', '去水印', '换背景'];

type RuleMode = 'default' | 'custom';

function cloneConfig(config: FissionConfig): FissionConfig {
    return JSON.parse(JSON.stringify(config)) as FissionConfig;
}

function featuresText(features: string[]) {
    return features.length > 0 ? features.join('、') : '未选择处理项';
}

function FeatureChecks({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
    return (
        <div className="ada-check-options">
            {imageFeatures.map((option) => {
                const checked = value.includes(option);
                return (
                    <label key={option} className={`ada-check-option ${checked ? 'is-checked' : ''}`}>
                        <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) => {
                                const next = event.target.checked
                                    ? [...value, option]
                                    : value.filter((item) => item !== option);
                                next.sort(
                                    (a, b) => imageFeatures.indexOf(a) - imageFeatures.indexOf(b),
                                );
                                onChange(next);
                            }}
                        />
                        <span>{option}</span>
                    </label>
                );
            })}
        </div>
    );
}

function RuleSummary({ config }: { config: FissionConfig }) {
    const rows: { label: string; value: React.ReactNode }[] = [
        { label: '标题裂变', value: config.autoTitle ? 'AI 自动生成标题' : '未开启' },
        {
            label: '关键词裂变',
            value: config.keyword.enabled
                ? `AI 自动生成关键词 · ${config.keyword.count} 个`
                : '未开启',
        },
        {
            label: '短描裂变',
            value: config.shortDesc.enabled
                ? `${config.shortDesc.source === 'ai' ? 'AI生成短描' : '生成通用短描'} · ${config.shortDesc.count} 个 · ${config.shortDesc.mode === 'replace' ? '替换原短描' : '追加短描'}`
                : '未开启',
        },
        { label: '价格裂变', value: config.price.enabled ? '按公式生成裂变价格' : '未开启' },
        {
            label: '详情描述裂变',
            value: (
                <div className="ada-fission-rule-lines">
                    <span>自动删除产品模板：{config.detailDesc.autoDeleteTemplate ? '开启' : '关闭'}</span>
                    <span>自动删除详情图片：{config.detailDesc.autoDeleteImages ? '开启' : '关闭'}</span>
                    {!config.detailDesc.autoDeleteImages && (
                        <span>
                            自动删除尺码图片：
                            {config.detailDesc.autoDeleteSizeImages ? '开启' : '关闭'}
                        </span>
                    )}
                </div>
            ),
        },
        {
            label: '图片裂变',
            value: (
                <div className="ada-fission-rule-lines">
                    <span>推广图：{config.image.promo.mode === 'random' ? '随机选图' : '自动生成'}</span>
                    <span>
                        主图：{config.image.main.scope === 'all' ? '全部主图' : '仅首图'}（
                        {featuresText(config.image.main.features)}）
                    </span>
                    {config.image.main.scope === 'first' && (
                        <span>
                            规格图随机拼图：
                            {config.image.main.skuCollage ?? false ? '开启' : '关闭'}
                            {config.image.main.skuCollage ?? false
                                ? `（${(() => {
                                      const selected = config.image.main.skuCollageCategory ?? [];
                                      if (selected.length === 0) return '全部类目';
                                      return selected.length === 1
                                          ? selected[0].join(' > ')
                                          : `${selected[0].join(' > ')} 等 ${selected.length} 项`;
                                  })()}）`
                                : ''}
                        </span>
                    )}
                    {config.image.main.scope === 'all' && (
                        <span>
                            随机打乱主图顺序：
                            {config.image.main.shuffleOrder ?? false ? '开启' : '关闭'}
                        </span>
                    )}
                    <span>
                        SKU图：
                        {config.image.sku.enabled ? featuresText(config.image.sku.features) : '未开启'}
                    </span>
                    <span>
                        详情图：
                        {config.image.detail.enabled
                            ? featuresText(config.image.detail.features)
                            : '未开启'}
                    </span>
                </div>
            ),
        },
        { label: '视频裂变', value: config.video.enabled ? '删除视频' : '未开启' },
    ];

    return (
        <div className="ada-fission-rule-list">
            {rows.map((row) => (
                <div key={row.label} className="ada-fission-rule-row">
                    <span className="ada-fission-rule-name">{row.label}</span>
                    <span className="ada-fission-rule-value">{row.value}</span>
                </div>
            ))}
        </div>
    );
}

function RuleEditor({
    config,
    onChange,
}: {
    config: FissionConfig;
    onChange: (next: FissionConfig) => void;
}) {
    const update = (patch: Partial<FissionConfig>) => onChange({ ...config, ...patch });

    return (
        <div className="ada-fission-rule-list is-edit">
            <div className="ada-fission-rule-row is-edit">
                <span className="ada-fission-rule-name">标题裂变</span>
                <div className="ada-fission-rule-control">
                    <Switch checked onChange={() => {}} disabled />
                    <span className="ada-fission-rule-hint">AI 自动生成标题</span>
                </div>
            </div>

            <div className="ada-fission-rule-row is-edit">
                <span className="ada-fission-rule-name">关键词裂变</span>
                <div className="ada-fission-rule-control">
                    <Switch
                        checked={config.keyword.enabled}
                        onChange={(value) =>
                            update({ keyword: { ...config.keyword, enabled: value } })
                        }
                    />
                    {config.keyword.enabled ? (
                        <select
                            className="ada-select"
                            value={config.keyword.count}
                            onChange={(event) =>
                                update({
                                    keyword: { ...config.keyword, count: Number(event.target.value) },
                                })
                            }
                        >
                            {[1, 2, 3].map((count) => (
                                <option key={count} value={count}>
                                    {count} 个
                                </option>
                            ))}
                        </select>
                    ) : (
                        <span className="ada-fission-rule-hint">未开启</span>
                    )}
                </div>
            </div>

            <div className="ada-fission-rule-row is-edit">
                <span className="ada-fission-rule-name">短描裂变</span>
                <div className="ada-fission-rule-control is-wrap">
                    <Switch
                        checked={config.shortDesc.enabled}
                        onChange={(value) =>
                            update({ shortDesc: { ...config.shortDesc, enabled: value } })
                        }
                    />
                    {config.shortDesc.enabled ? (
                        <>
                            <select
                                className="ada-select"
                                value={config.shortDesc.source}
                                onChange={(event) =>
                                    update({
                                        shortDesc: {
                                            ...config.shortDesc,
                                            source: event.target.value as 'ai' | 'generic',
                                        },
                                    })
                                }
                            >
                                <option value="ai">AI生成短描</option>
                                <option value="generic">生成通用短描</option>
                            </select>
                            <select
                                className="ada-select"
                                value={config.shortDesc.count}
                                onChange={(event) =>
                                    update({
                                        shortDesc: {
                                            ...config.shortDesc,
                                            count: Number(event.target.value),
                                        },
                                    })
                                }
                            >
                                {[1, 2, 3, 4, 5].map((count) => (
                                    <option key={count} value={count}>
                                        {count} 个
                                    </option>
                                ))}
                            </select>
                            <select
                                className="ada-select"
                                value={config.shortDesc.mode}
                                onChange={(event) =>
                                    update({
                                        shortDesc: {
                                            ...config.shortDesc,
                                            mode: event.target.value as 'replace' | 'append',
                                        },
                                    })
                                }
                            >
                                <option value="replace">替换原短描</option>
                                <option value="append">追加短描</option>
                            </select>
                        </>
                    ) : (
                        <span className="ada-fission-rule-hint">未开启</span>
                    )}
                </div>
            </div>

            <div className="ada-fission-rule-row is-edit">
                <span className="ada-fission-rule-name">价格裂变</span>
                <div className="ada-fission-rule-control">
                    <Switch checked onChange={() => {}} disabled />
                    <span className="ada-fission-rule-hint">按公式生成裂变价格</span>
                </div>
            </div>

            <div className="ada-fission-rule-block">
                <div className="ada-fission-rule-block-title">详情描述裂变</div>
                <div className="ada-fission-toggle-line">
                    <span>自动删除产品模板</span>
                    <Switch checked onChange={() => {}} disabled />
                </div>
                <div className="ada-fission-toggle-line">
                    <span>自动删除详情图片</span>
                    <Switch
                        checked={config.detailDesc.autoDeleteImages}
                        onChange={(value) =>
                            update({
                                detailDesc: {
                                    ...config.detailDesc,
                                    autoDeleteImages: value,
                                    autoDeleteSizeImages: value
                                        ? false
                                        : config.detailDesc.autoDeleteSizeImages,
                                },
                            })
                        }
                    />
                </div>
                {!config.detailDesc.autoDeleteImages && (
                    <div className="ada-fission-toggle-line">
                        <span>自动删除尺码图片</span>
                        <Switch
                            checked={config.detailDesc.autoDeleteSizeImages}
                            onChange={(value) =>
                                update({
                                    detailDesc: {
                                        ...config.detailDesc,
                                        autoDeleteSizeImages: value,
                                    },
                                })
                            }
                        />
                    </div>
                )}
            </div>

            <div className="ada-fission-rule-block">
                <div className="ada-fission-rule-block-title">图片裂变</div>

                <div className="ada-fission-image-row">
                    <div className="ada-fission-image-head">
                        <span>推广图</span>
                        <Switch checked onChange={() => {}} disabled />
                    </div>
                    <div className="ada-check-options">
                        <label
                            className={`ada-check-option ${config.image.promo.mode === 'random' ? 'is-checked' : ''}`}
                        >
                            <input
                                type="radio"
                                name="fission-dialog-promo"
                                checked={config.image.promo.mode === 'random'}
                                onChange={() =>
                                    update({
                                        image: {
                                            ...config.image,
                                            promo: { ...config.image.promo, mode: 'random' },
                                        },
                                    })
                                }
                            />
                            <span>随机选图</span>
                        </label>
                        <label
                            className={`ada-check-option ${config.image.promo.mode === 'auto' ? 'is-checked' : ''}`}
                        >
                            <input
                                type="radio"
                                name="fission-dialog-promo"
                                checked={config.image.promo.mode === 'auto'}
                                onChange={() =>
                                    update({
                                        image: {
                                            ...config.image,
                                            promo: { ...config.image.promo, mode: 'auto' },
                                        },
                                    })
                                }
                            />
                            <span>自动生成</span>
                        </label>
                    </div>
                </div>

                <div className="ada-fission-image-row">
                    <div className="ada-fission-image-head">
                        <span>主图</span>
                        <Switch checked onChange={() => {}} disabled />
                    </div>
                    <div className="ada-check-options">
                        <label
                            className={`ada-check-option ${config.image.main.scope === 'all' ? 'is-checked' : ''}`}
                        >
                            <input
                                type="radio"
                                name="fission-dialog-main-scope"
                                checked={config.image.main.scope === 'all'}
                                onChange={() =>
                                    update({
                                        image: {
                                            ...config.image,
                                            main: { ...config.image.main, scope: 'all' },
                                        },
                                    })
                                }
                            />
                            <span>全部主图</span>
                        </label>
                        <label
                            className={`ada-check-option ${config.image.main.scope === 'first' ? 'is-checked' : ''}`}
                        >
                            <input
                                type="radio"
                                name="fission-dialog-main-scope"
                                checked={config.image.main.scope === 'first'}
                                onChange={() =>
                                    update({
                                        image: {
                                            ...config.image,
                                            main: { ...config.image.main, scope: 'first' },
                                        },
                                    })
                                }
                            />
                            <span>仅首图</span>
                        </label>
                    </div>
                    <FeatureChecks
                        value={config.image.main.features}
                        onChange={(features) =>
                            update({
                                image: {
                                    ...config.image,
                                    main: { ...config.image.main, features },
                                },
                            })
                        }
                    />
                    {config.image.main.scope === 'first' && (
                        <div className="ada-toggle-rows is-joined">
                            <div className="ada-toggle-row">
                                <div className="ada-toggle-row-main">
                                    <div className="ada-toggle-row-title">规格图随机拼图</div>
                                    <div className="ada-toggle-row-desc">
                                        根据规格数量从拼图模板中选择一个合适的模板。
                                    </div>
                                </div>
                                <div className="ada-config-switch-row">
                                    <Switch
                                        checked={config.image.main.skuCollage ?? false}
                                        onChange={(value) =>
                                            update({
                                                image: {
                                                    ...config.image,
                                                    main: { ...config.image.main, skuCollage: value },
                                                },
                                            })
                                        }
                                    />
                                </div>
                            </div>
                            {(config.image.main.skuCollage ?? false) && (
                                <div className="ada-toggle-row">
                                    <div className="ada-toggle-row-main">
                                        <div className="ada-toggle-row-title">生效类目</div>
                                        <div className="ada-toggle-row-desc">不选时全部类目生效；选择后只对该类目及其全部下级生效。</div>
                                    </div>
                                    <div className="ada-config-switch-row">
                                        <CategoryCascader
                                            options={categoryOptions}
                                            value={config.image.main.skuCollageCategory ?? []}
                                            onChange={(next) =>
                                                update({
                                                    image: {
                                                        ...config.image,
                                                        main: {
                                                            ...config.image.main,
                                                            skuCollageCategory: next,
                                                        },
                                                    },
                                                })
                                            }
                                            width={180}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                    {config.image.main.scope === 'all' && (
                        <div className="ada-toggle-row">
                            <div className="ada-toggle-row-main">
                                <div className="ada-toggle-row-title">随机打乱主图顺序</div>
                                <div className="ada-toggle-row-desc">
                                    裂变后随机打乱主图的排列顺序。
                                </div>
                            </div>
                            <div className="ada-config-switch-row">
                                <Switch
                                    checked={config.image.main.shuffleOrder ?? false}
                                    onChange={(value) =>
                                        update({
                                            image: {
                                                ...config.image,
                                                main: { ...config.image.main, shuffleOrder: value },
                                            },
                                        })
                                    }
                                />
                            </div>
                        </div>
                    )}
                </div>

                <div className="ada-fission-image-row">
                    <div className="ada-fission-image-head">
                        <span>SKU图</span>
                        <Switch
                            checked={config.image.sku.enabled}
                            onChange={(value) =>
                                update({ image: { ...config.image, sku: { ...config.image.sku, enabled: value } } })
                            }
                        />
                    </div>
                    {config.image.sku.enabled && (
                        <FeatureChecks
                            value={config.image.sku.features}
                            onChange={(features) =>
                                update({
                                    image: {
                                        ...config.image,
                                        sku: { ...config.image.sku, features },
                                    },
                                })
                            }
                        />
                    )}
                </div>

                <div className="ada-fission-image-row">
                    <div className="ada-fission-image-head">
                        <span>详情图</span>
                        <Switch
                            checked={config.image.detail.enabled}
                            onChange={(value) =>
                                update({
                                    image: {
                                        ...config.image,
                                        detail: { ...config.image.detail, enabled: value },
                                    },
                                })
                            }
                        />
                    </div>
                    {config.image.detail.enabled && (
                        <FeatureChecks
                            value={config.image.detail.features}
                            onChange={(features) =>
                                update({
                                    image: {
                                        ...config.image,
                                        detail: { ...config.image.detail, features },
                                    },
                                })
                            }
                        />
                    )}
                </div>
            </div>

            <div className="ada-fission-rule-row is-edit">
                <span className="ada-fission-rule-name">视频裂变</span>
                <div className="ada-fission-rule-control">
                    <Switch
                        checked={config.video.enabled}
                        onChange={(value) => update({ video: { enabled: value } })}
                    />
                    <span className="ada-fission-rule-hint">删除视频</span>
                </div>
            </div>
        </div>
    );
}

export function FissionDialog({
    open,
    targets,
    onClose,
    onConfirm,
}: {
    open: boolean;
    targets: CollectionItem[];
    onClose: () => void;
    onConfirm: (count: number) => void;
}) {
    const { state } = useDist();
    const [countDraft, setCountDraft] = useState('10');
    const [ruleMode, setRuleMode] = useState<RuleMode>('default');
    const [draft, setDraft] = useState<FissionConfig>(() => cloneConfig(state.fissionConfig));
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) return;
        setCountDraft(String(state.waterline ?? 20));
        setRuleMode('default');
        setDraft(cloneConfig(state.fissionConfig));
        setError('');
    }, [open]);

    const submit = () => {
        const count = Number(countDraft);
        if (!Number.isInteger(count) || count < 1) {
            setError('请输入大于等于 1 的整数');
            return;
        }
        onConfirm(count);
    };

    return (
        <Dialog
            open={open}
            title={targets.length > 1 ? '批量裂变' : '裂变'}
            width={720}
            onClose={onClose}
            footer={
                <>
                    <button type="button" className="ada-btn" onClick={onClose}>
                        取消
                    </button>
                    <button type="button" className="ada-btn ada-btn-primary" onClick={submit}>
                        开始裂变
                    </button>
                </>
            }
        >
            <div className="ada-fission-dialog">
                <Field label="裂变数量" required error={error} hint="已默认填入水位线数量">
                    <input
                        className="ada-input"
                        type="number"
                        min={1}
                        step={1}
                        value={countDraft}
                        onChange={(event) => {
                            setCountDraft(event.target.value);
                            if (error) setError('');
                        }}
                    />
                </Field>

                <div className="ada-config-group">
                    <div className="ada-config-group-label">裂变规则</div>
                    <div className="ada-check-options">
                        <label
                            className={`ada-check-card ada-fission-mode-card ${ruleMode === 'default' ? 'is-checked' : ''}`}
                        >
                            <input
                                type="radio"
                                name="fission-rule-mode"
                                checked={ruleMode === 'default'}
                                onChange={() => setRuleMode('default')}
                            />
                            <span>
                                <strong>默认规则</strong>
                                <em>按照「配置 - 裂变配置」执行，不可修改。</em>
                            </span>
                        </label>
                        <label
                            className={`ada-check-card ada-fission-mode-card ${ruleMode === 'custom' ? 'is-checked' : ''}`}
                        >
                            <input
                                type="radio"
                                name="fission-rule-mode"
                                checked={ruleMode === 'custom'}
                                onChange={() => setRuleMode('custom')}
                            />
                            <span>
                                <strong>自定义规则</strong>
                                <em>可单独调整本次裂变的配置，不影响全局配置。</em>
                            </span>
                        </label>
                    </div>
                </div>

                {ruleMode === 'default' ? (
                    <RuleSummary config={state.fissionConfig} />
                ) : (
                    <RuleEditor config={draft} onChange={setDraft} />
                )}
            </div>
        </Dialog>
    );
}
