import React, { useEffect, useState } from 'react';
import { useDist, useToast } from '../store/store';
import { Dialog, Field, HelpTip, Switch } from '../components/ui';
import { CategoryCascader } from '../components/CategoryCascader';
import { categoryOptions } from '../store/detailUtils';

const imageFissionFeatures = ['转白底', '去水印', '换背景'];
const fissionConfigSections = [
    { key: 'waterline', label: '水位配置' },
    { key: 'auto', label: '自动裂变' },
    { key: 'title', label: '标题裂变' },
    { key: 'keyword', label: '关键词裂变' },
    { key: 'shortDesc', label: '短描裂变' },
    { key: 'price', label: '价格裂变' },
    { key: 'detailDesc', label: '详情描述裂变' },
    { key: 'image', label: '图片裂变' },
    { key: 'video', label: '视频裂变' },
];

export function FissionConfigDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { state, dispatch } = useDist();
    const toast = useToast();
    const effectiveWaterline = state.waterline ?? 20;

    const [waterlineDraft, setWaterlineDraft] = useState('20');
    const [waterlineError, setWaterlineError] = useState('');
    const [configTab, setConfigTab] = useState<'collection' | 'fission' | 'listing' | 'cyclic'>('collection');
    const [listingDraft, setListingDraft] = useState('100');
    const [listingError, setListingError] = useState('');
    const [cyclicTitleEnabled, setCyclicTitleEnabled] = useState(true);
    const [cyclicImageEnabled, setCyclicImageEnabled] = useState(true);
    const [cyclicImageScope, setCyclicImageScope] = useState<'all' | 'first'>('first');
    const [cyclicImageFeatures, setCyclicImageFeatures] = useState<string[]>(['换背景']);
    const [cyclicShuffleOrder, setCyclicShuffleOrder] = useState(false);
    const [cyclicSkuCollage, setCyclicSkuCollage] = useState(false);
    const [cyclicSkuCollageCategory, setCyclicSkuCollageCategory] = useState<string[][]>([]);
    const [autoCollect, setAutoCollect] = useState(true);
    const [fissionAnchor, setFissionAnchor] = useState('auto');
    const [fissionDraft, setFissionDraft] = useState('10');
    const [fissionAutoOnComplete, setFissionAutoOnComplete] = useState(true);
    const [fissionAutoOnLowWaterline, setFissionAutoOnLowWaterline] = useState(true);
    const [keywordFissionEnabled, setKeywordFissionEnabled] = useState(false);
    const [keywordCount, setKeywordCount] = useState(3);
    const [shortDescFissionEnabled, setShortDescFissionEnabled] = useState(false);
    const [shortDescSource, setShortDescSource] = useState<'ai' | 'generic'>('ai');
    const [shortDescCount, setShortDescCount] = useState(5);
    const [shortDescExistingMode, setShortDescExistingMode] = useState<'replace' | 'append'>('replace');
    const [deleteDetailImages, setDeleteDetailImages] = useState(false);
    const [deleteSizeImages, setDeleteSizeImages] = useState(false);
    const [imageSkuEnabled, setImageSkuEnabled] = useState(false);
    const [imageDetailEnabled, setImageDetailEnabled] = useState(false);
    const [mainImageScope, setMainImageScope] = useState<'all' | 'first'>('all');
    const [mainShuffleOrder, setMainShuffleOrder] = useState(false);
    const [mainSkuCollage, setMainSkuCollage] = useState(false);
    const [skuCollageCategory, setSkuCollageCategory] = useState<string[][]>([]);
    const [promoMode, setPromoMode] = useState<'random' | 'auto'>('random');
    const [imageOps, setImageOps] = useState<Record<string, string[]>>({
        主图: ['转白底', '去水印'],
        SKU图: ['转白底', '去水印'],
        详情图: ['转白底'],
    });
    const [videoEnabled, setVideoEnabled] = useState(false);
    const [fissionError, setFissionError] = useState('');

    useEffect(() => {
        if (!open) return;
setWaterlineDraft(String(effectiveWaterline));
                                setWaterlineError('');
                                setConfigTab('collection');
                                setListingDraft(String(state.listingLimit ?? 100));
                                setListingError('');
                                setCyclicTitleEnabled(state.cyclicListing?.titleEnabled ?? true);
                                setCyclicImageEnabled(state.cyclicListing?.imageEnabled ?? true);
                                setCyclicImageScope(state.cyclicListing?.imageScope ?? 'first');
                                setCyclicImageFeatures(state.cyclicListing?.imageFeatures ?? ['换背景']);
                                setCyclicSkuCollage(state.cyclicListing?.skuCollage ?? false);
                                setCyclicSkuCollageCategory(state.cyclicListing?.skuCollageCategory ?? []);
                                setCyclicShuffleOrder(state.cyclicListing?.shuffleOrder ?? false);
                                setFissionAnchor('waterline');
                                setAutoCollect(state.autoCollect ?? true);
                                setFissionDraft(String(state.fissionConfig?.count ?? 10));
                                setFissionAutoOnComplete(state.fissionConfig?.autoOnComplete ?? true);
                                setFissionAutoOnLowWaterline(state.fissionConfig?.autoOnLowWaterline ?? true);
                                setKeywordFissionEnabled(state.fissionConfig?.keyword?.enabled ?? false);
                                setKeywordCount(state.fissionConfig?.keyword?.count ?? 3);
                                setShortDescFissionEnabled(state.fissionConfig?.shortDesc?.enabled ?? false);
                                setShortDescSource(state.fissionConfig?.shortDesc?.source ?? 'ai');
                                setShortDescCount(state.fissionConfig?.shortDesc?.count ?? 5);
                                setShortDescExistingMode(state.fissionConfig?.shortDesc?.mode ?? 'replace');
                                setDeleteDetailImages(state.fissionConfig?.detailDesc?.autoDeleteImages ?? false);
                                setDeleteSizeImages(state.fissionConfig?.detailDesc?.autoDeleteSizeImages ?? false);
                                setImageSkuEnabled(state.fissionConfig?.image?.sku?.enabled ?? false);
                                setImageDetailEnabled(state.fissionConfig?.image?.detail?.enabled ?? false);
                                setMainImageScope(state.fissionConfig?.image?.main?.scope ?? 'all');
                                setMainShuffleOrder(state.fissionConfig?.image?.main?.shuffleOrder ?? false);
                                setMainSkuCollage(state.fissionConfig?.image?.main?.skuCollage ?? false);
                                setSkuCollageCategory(state.fissionConfig?.image?.main?.skuCollageCategory ?? []);
                                setImageOps({
                                    主图: state.fissionConfig?.image?.main?.features ?? ['转白底', '去水印'],
                                    SKU图: state.fissionConfig?.image?.sku?.features ?? ['转白底', '去水印'],
                                    详情图: state.fissionConfig?.image?.detail?.features ?? ['转白底'],
                                });
                                setPromoMode(state.fissionConfig?.image?.promo?.mode ?? 'random');
                                setVideoEnabled(state.fissionConfig?.video?.enabled ?? false);
                                setFissionError('');
                                    }, [open]);

    useEffect(() => {
        if (!open || configTab !== 'fission') return undefined;
        const scroller = document.querySelector('.ada-fission-cards') as HTMLElement | null;
        if (!scroller) return undefined;
        const onScroll = () => {
            const scrollerTop = scroller.getBoundingClientRect().top;
            let active = fissionConfigSections[0].key;
            for (const section of fissionConfigSections) {
                const target = scroller.querySelector(
                    `[data-config-section="${section.key}"]`,
                ) as HTMLElement | null;
                if (!target) continue;
                if (target.getBoundingClientRect().top - scrollerTop <= 32) {
                    active = section.key;
                } else {
                    break;
                }
            }
            const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
            if (atBottom && scroller.scrollHeight > scroller.clientHeight + 4) {
                active = fissionConfigSections[fissionConfigSections.length - 1].key;
            }
            setFissionAnchor(active);
        };
        scroller.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => scroller.removeEventListener('scroll', onScroll);
    }, [open, configTab]);

    const scrollToConfigSection = (key: string) => {
        setFissionAnchor(key);
        const target = document.querySelector(
            `.ada-fission-cards [data-config-section="${key}"]`,
        ) as HTMLElement | null;
        if (!target) return;
        const scroller = target.closest('.ada-fission-cards') as HTMLElement | null;
        if (scroller) {
            const offset = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
            scroller.scrollTo({ top: Math.max(0, offset), behavior: 'auto' });
        }
    };

    const saveConfig = () => {
        const waterlineValue = Number(waterlineDraft);
        if (!Number.isInteger(waterlineValue) || waterlineValue < 0) {
            setConfigTab('fission');
            setWaterlineError('请输入大于等于 0 的整数');
            setTimeout(() => scrollToConfigSection('waterline'), 50);
            return;
        }
        const fissionValue = Number(fissionDraft);
        if (!Number.isInteger(fissionValue) || fissionValue < 1) {
            setConfigTab('fission');
            setFissionError('请输入大于等于 1 的整数');
            setTimeout(() => scrollToConfigSection('auto'), 50);
            return;
        }
        const listingValue = Number(listingDraft);
        if (!Number.isInteger(listingValue) || listingValue < 1) {
            setConfigTab('listing');
            setListingError('请输入大于等于 1 的整数');
            return;
        }
        dispatch({ type: 'SET_AUTO_COLLECT', value: autoCollect });
        dispatch({ type: 'SET_WATERLINE', value: waterlineValue });
        dispatch({ type: 'SET_LISTING_LIMIT', value: listingValue });
        dispatch({
            type: 'SET_CYCLIC_LISTING',
            config: {
                titleEnabled: cyclicTitleEnabled,
                imageEnabled: cyclicImageEnabled,
                imageScope: cyclicImageScope,
                imageFeatures: cyclicImageFeatures,
                shuffleOrder: cyclicShuffleOrder,
                skuCollage: cyclicSkuCollage,
                skuCollageCategory: cyclicSkuCollageCategory,
            },
        });
        dispatch({
            type: 'SET_FISSION_CONFIG',
            config: {
                count: fissionValue,
                autoOnComplete: fissionAutoOnComplete,
                autoOnLowWaterline: fissionAutoOnLowWaterline,
                autoTitle: true,
                keyword: {
                    enabled: keywordFissionEnabled,
                    count: keywordCount,
                },
                shortDesc: {
                    enabled: shortDescFissionEnabled,
                    source: shortDescSource,
                    count: shortDescCount,
                    mode: shortDescExistingMode,
                },
                detailDesc: {
                    autoDeleteTemplate: true,
                    autoDeleteImages: deleteDetailImages,
                    autoDeleteSizeImages: deleteSizeImages,
                },
                price: {
                    enabled: true,
                },
                image: {
                    promo: {
                        enabled: true,
                        mode: promoMode,
                    },
                    main: {
                        enabled: true,
                        scope: mainImageScope,
                        features: imageOps['主图'] || [],
                        shuffleOrder: mainShuffleOrder,
                        skuCollage: mainSkuCollage,
                        skuCollageCategory,
                    },
                    sku: {
                        enabled: imageSkuEnabled,
                        features: imageOps['SKU图'] || [],
                    },
                    detail: {
                        enabled: imageDetailEnabled,
                        features: imageOps['详情图'] || [],
                    },
                },
                video: {
                    enabled: videoEnabled,
                },
            },
        });
        toast('配置已保存');
        onClose();
    };

    const renderImageSubcard = (
        target: string,
        title: string,
        desc: string,
        enabled: boolean,
        setEnabled: (value: boolean) => void,
        scope?: React.ReactNode,
        locked = false,
        extra?: React.ReactNode,
    ) => (
        <div className="ada-image-subcard">
            <div className="ada-config-card-head-row">
                <div className="ada-config-card-main">
                    <div className="ada-config-subcard-title">{title}</div>
                    {desc && <div className="ada-config-card-desc">{desc}</div>}
                </div>
                <div className="ada-config-switch-row">
                    {locked ? (
                        <Switch checked onChange={() => {}} disabled />
                    ) : (
                        <Switch checked={enabled} onChange={setEnabled} />
                    )}
                </div>
            </div>
            {(locked || enabled) && (
                <>
                    {scope}
                    <div className="ada-check-options">
                        {imageFissionFeatures.map((option) => {
                            const checked = (imageOps[target] || []).includes(option);
                            return (
                                <label key={option} className={`ada-check-option ${checked ? 'is-checked' : ''}`}>
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={(event) =>
                                            setImageOps((prev) => {
                                                const current = prev[target] || [];
                                                const next = event.target.checked
                                                    ? [...current, option]
                                                    : current.filter((item) => item !== option);
                                                next.sort(
                                                    (a, b) =>
                                                        imageFissionFeatures.indexOf(a) -
                                                        imageFissionFeatures.indexOf(b),
                                                );
                                                return { ...prev, [target]: next };
                                            })
                                        }
                                    />
                                    <span>{option}</span>
                                </label>
                            );
                        })}
                    </div>
                    {extra}
                </>
            )}
        </div>
    );

    return (
            <Dialog
                open={open}
                title="配置"
                width={780}
                onClose={() => onClose()}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => onClose()}>
                            取消
                        </button>
                        <button type="button" className="ada-btn ada-btn-primary" onClick={saveConfig}>
                            保存
                        </button>
                    </>
                }
            >
                <div className="ada-config-layout is-horizontal">
                    <div className="ada-tabs ada-config-tabs">
                        <button
                            type="button"
                            className={`ada-tab ${configTab === 'collection' ? 'is-active' : ''}`}
                            onClick={() => setConfigTab('collection')}
                        >
                            采集配置
                        </button>
                        <button
                            type="button"
                            className={`ada-tab ${configTab === 'fission' ? 'is-active' : ''}`}
                            onClick={() => setConfigTab('fission')}
                        >
                            裂变配置
                        </button>
                        <button
                            type="button"
                            className={`ada-tab ${configTab === 'listing' ? 'is-active' : ''}`}
                            onClick={() => setConfigTab('listing')}
                        >
                            铺货设置
                        </button>
                        <button
                            type="button"
                            className={`ada-tab ${configTab === 'cyclic' ? 'is-active' : ''}`}
                            onClick={() => setConfigTab('cyclic')}
                        >
                            循环裂变配置
                        </button>
                    </div>
                    <div className="ada-config-pane">
                        {configTab === 'collection' ? (
                            <div className="ada-config-cards">
                                <div className="ada-config-card is-stacked">
                                    <div className="ada-toggle-rows">
                                        <div className="ada-toggle-row" data-annotation-id="adc-auto-collect">
                                            <div className="ada-toggle-row-main">
                                                <div className="ada-toggle-row-title">自动采集</div>
                                                <div className="ada-toggle-row-desc">
                                                    链接导入成功后自动采集商品。
                                                </div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch checked={autoCollect} onChange={setAutoCollect} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : configTab === 'fission' ? (
                            <div className="ada-fission-config" data-annotation-id="adc-locked">
                                <div className="ada-fission-anchors">
                                    {fissionConfigSections.map((section) => (
                                        <button
                                            key={section.key}
                                            type="button"
                                            className={fissionAnchor === section.key ? 'is-active' : ''}
                                            onClick={() => scrollToConfigSection(section.key)}
                                        >
                                            {section.label}
                                        </button>
                                    ))}
                                </div>
                                <div className="ada-config-cards ada-fission-cards">
                                <div className="ada-config-card is-waterline" data-config-section="waterline" data-annotation-id="adc-waterline">
                                    <span className="ada-config-current">当前水位线：{effectiveWaterline}</span>
                                    <Field
                                        label="裂变水位线"
                                        required
                                        error={waterlineError}
                                        hint="未刊登（还可用于刊登）的裂变商品数低于该值时，列表标红提醒增加裂变。"
                                    >
                                        <input
                                            className="ada-input"
                                            type="number"
                                            min={0}
                                            step={1}
                                            value={waterlineDraft}
                                            onChange={(event) => {
                                                setWaterlineDraft(event.target.value);
                                                if (waterlineError) setWaterlineError('');
                                            }}
                                        />
                                    </Field>
                                </div>
                                <div className="ada-config-card is-group" data-config-section="auto" data-annotation-id="adc-auto-fission">
                                    <div className="ada-config-card-main">
                                        <div className="ada-config-card-title">自动裂变</div>
                                        <div className="ada-config-card-desc">
                                            同一功能的不同触发场景，可分别控制开关；并配置单个商品裂变数量。
                                        </div>
                                    </div>
                                    <div className="ada-config-scenario">
                                        <div className="ada-config-card-main">
                                            <div className="ada-config-scenario-title">每次采集完成时</div>
                                            <div className="ada-config-card-desc">采集成功后自动进入裂变排队。</div>
                                        </div>
                                        <div className="ada-config-switch-row">
                                            <Switch
                                                checked={fissionAutoOnComplete}
                                                onChange={setFissionAutoOnComplete}
                                            />
                                        </div>
                                    </div>
                                    <div className="ada-config-scenario">
                                        <div className="ada-config-card-main">
                                            <div className="ada-config-scenario-title">低于水位线时</div>
                                            <div className="ada-config-card-desc">
                                                可用裂变余量低于水位线时，自动补充裂变。
                                            </div>
                                        </div>
                                        <div className="ada-config-switch-row">
                                            <Switch
                                                checked={fissionAutoOnLowWaterline}
                                                onChange={setFissionAutoOnLowWaterline}
                                            />
                                        </div>
                                    </div>
                                    <div className="ada-config-scenario">
                                        <Field
                                            label="单个商品裂变数量"
                                            required
                                            error={fissionError}
                                            hint="每个采集成功的商品裂变生成的数量。"
                                        >
                                            <input
                                                className="ada-input"
                                                type="number"
                                                min={1}
                                                step={1}
                                                value={fissionDraft}
                                                onChange={(event) => {
                                                    setFissionDraft(event.target.value);
                                                    if (fissionError) setFissionError('');
                                                }}
                                            />
                                        </Field>
                                    </div>
                                </div>
                                <div className="ada-config-card is-stacked" data-config-section="title">
                                    <div className="ada-config-card-main">
                                        <div className="ada-config-card-title">标题裂变</div>
                                        <div className="ada-config-card-desc">为裂变商品生成标题。</div>
                                    </div>
                                    <div className="ada-toggle-rows">
                                        <div className="ada-toggle-row">
                                            <div className="ada-toggle-row-main">
                                                <div className="ada-toggle-row-title">AI 自动生成标题</div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch checked onChange={() => {}} disabled />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="ada-config-card is-stacked" data-config-section="keyword">
                                    <div className="ada-config-card-main">
                                        <div className="ada-config-card-title">关键词裂变</div>
                                        <div className="ada-config-card-desc">
                                            为裂变商品自动生成关键词。
                                        </div>
                                    </div>
                                    <div className="ada-config-subcard">
                                        <div className="ada-config-card-head-row">
                                            <div className="ada-config-card-main">
                                                <div className="ada-config-card-title">AI 自动生成关键词</div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch
                                                    checked={keywordFissionEnabled}
                                                    onChange={setKeywordFissionEnabled}
                                                />
                                            </div>
                                        </div>
                                        {keywordFissionEnabled && (
                                            <div className="ada-config-group">
                                                <div className="ada-config-group-label">生成数量</div>
                                                <div className="ada-check-options">
                                                    {[1, 2, 3].map((count) => (
                                                        <label
                                                            key={count}
                                                            className={`ada-check-option ${keywordCount === count ? 'is-checked' : ''}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="fission-keyword-count"
                                                                checked={keywordCount === count}
                                                                onChange={() => setKeywordCount(count)}
                                                            />
                                                            <span>{count} 个</span>
                                                        </label>
                                                    ))}
                                                </div>
                                                <div className="ada-config-card-desc">
                                                    最少 1 个，最多 3 个。
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="ada-config-card is-stacked" data-config-section="shortDesc">
                                    <div className="ada-config-card-main">
                                        <div className="ada-config-card-title">短描裂变</div>
                                        <div className="ada-config-card-desc">
                                            为裂变商品自动生成短描述。
                                        </div>
                                    </div>
                                    <div className="ada-config-subcard">
                                        <div className="ada-config-card-head-row">
                                            <div className="ada-config-card-main">
                                                <div className="ada-config-card-title">自动生成短描</div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch
                                                    checked={shortDescFissionEnabled}
                                                    onChange={setShortDescFissionEnabled}
                                                />
                                            </div>
                                        </div>
                                        {shortDescFissionEnabled && (
                                            <>
                                                <div className="ada-config-group">
                                                    <div className="ada-config-group-label">生成方式</div>
                                                    <div className="ada-check-options">
                                                        <label
                                                            className={`ada-check-option ${shortDescSource === 'ai' ? 'is-checked' : ''}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="fission-shortdesc-source"
                                                                checked={shortDescSource === 'ai'}
                                                                onChange={() => setShortDescSource('ai')}
                                                            />
                                                            <span>AI生成短描</span>
                                                        </label>
                                                        <label
                                                            className={`ada-check-option ${shortDescSource === 'generic' ? 'is-checked' : ''}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="fission-shortdesc-source"
                                                                checked={shortDescSource === 'generic'}
                                                                onChange={() => setShortDescSource('generic')}
                                                            />
                                                            <span>生成通用短描</span>
                                                        </label>
                                                    </div>
                                                </div>
                                                <div className="ada-config-group">
                                                    <div className="ada-config-group-label">生成数量</div>
                                                    <div className="ada-check-options">
                                                        {[1, 2, 3, 4, 5].map((count) => (
                                                            <label
                                                                key={count}
                                                                className={`ada-check-option ${shortDescCount === count ? 'is-checked' : ''}`}
                                                            >
                                                                <input
                                                                    type="radio"
                                                                    name="fission-shortdesc-count"
                                                                    checked={shortDescCount === count}
                                                                    onChange={() => setShortDescCount(count)}
                                                                />
                                                                <span>{count} 个</span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                    <div className="ada-config-card-desc">最少 1 个，最多 5 个。</div>
                                                </div>
                                                <div className="ada-config-group">
                                                    <div className="ada-config-group-label">原短描处理</div>
                                                    <div className="ada-check-options">
                                                        <label
                                                            className={`ada-check-option ${shortDescExistingMode === 'replace' ? 'is-checked' : ''}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="fission-shortdesc-existing"
                                                                checked={shortDescExistingMode === 'replace'}
                                                                onChange={() => setShortDescExistingMode('replace')}
                                                            />
                                                            <span>替换原短描</span>
                                                        </label>
                                                        <label
                                                            className={`ada-check-option ${shortDescExistingMode === 'append' ? 'is-checked' : ''}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="fission-shortdesc-existing"
                                                                checked={shortDescExistingMode === 'append'}
                                                                onChange={() => setShortDescExistingMode('append')}
                                                            />
                                                            <span>追加短描</span>
                                                        </label>
                                                    </div>
                                                    {shortDescExistingMode === 'append' && (
                                                        <div className="ada-config-card-desc">
                                                            在原短描基础上追加；追加后超过 5 条时，多余的短描将被舍弃。
                                                        </div>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <div className="ada-config-card is-stacked" data-config-section="price">
                                    <div className="ada-config-card-main">
                                        <div className="ada-config-card-title">价格裂变</div>
                                        <div className="ada-config-card-desc">
                                            系统采集到的是买家展示价格，按公式生成裂变价格与刊登价格。
                                        </div>
                                    </div>
                                    <div className="ada-config-subcard">
                                        <div className="ada-config-card-head-row">
                                            <div className="ada-config-card-main">
                                                <div className="ada-config-card-title">
                                                    按公式生成裂变价格
                                                </div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch checked onChange={() => {}} disabled />
                                            </div>
                                        </div>
                                        <div className="ada-price-formula is-plain">
                                            <div className="ada-price-formula-label">公式 1 · 裂变价格（系统进行商品裂变时生成）</div>
                                            <div className="ada-price-formula-line">
                                                裂变价格 = 买家展示价格（采集价格）×（1 − 佣金率）
                                            </div>
                                            <div className="ada-price-formula-label is-second">
                                                公式 2 · 刊登价格（买家刊登到店铺时生成）
                                            </div>
                                            <div className="ada-price-formula-line">
                                                刊登价格 = 裂变价格 ÷ 折扣率
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="ada-config-card is-stacked" data-config-section="detailDesc">
                                    <div className="ada-config-card-main">
                                        <div className="ada-config-card-title">详情描述裂变</div>
                                        <div className="ada-config-card-desc">
                                            自动删除图文详情中的产品模板与图片。
                                        </div>
                                    </div>
                                    <div className="ada-toggle-rows">
                                        <div className="ada-toggle-row">
                                            <div className="ada-toggle-row-main">
                                                <div className="ada-toggle-row-title">自动删除产品模板</div>
                                                <div className="ada-toggle-row-desc">
                                                    删除图文详情中的产品模板。
                                                </div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch checked onChange={() => {}} disabled />
                                            </div>
                                        </div>
                                        <div className="ada-toggle-row">
                                            <div className="ada-toggle-row-main">
                                                <div className="ada-toggle-row-title">自动删除详情图片</div>
                                                <div className="ada-toggle-row-desc">
                                                    删除图文详情中的图片。
                                                </div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch
                                                    checked={deleteDetailImages}
                                                    onChange={(value) => {
                                                        setDeleteDetailImages(value);
                                                        if (value) setDeleteSizeImages(false);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                        {!deleteDetailImages && (
                                            <div className="ada-toggle-row">
                                                <div className="ada-toggle-row-main">
                                                    <div className="ada-toggle-row-title">自动删除尺码图片</div>
                                                    <div className="ada-toggle-row-desc">
                                                        删除图文详情中的尺码表图片。
                                                    </div>
                                                </div>
                                                <div className="ada-config-switch-row">
                                                    <Switch
                                                        checked={deleteSizeImages}
                                                        onChange={setDeleteSizeImages}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="ada-config-card is-stacked" data-config-section="image">
                                    <div className="ada-config-card-main">
                                        <div className="ada-config-card-title">图片裂变</div>
                                        <div className="ada-config-card-desc">
                                            按图片类型配置裂变处理，开启后生效。
                                        </div>
                                    </div>
                                    <div className="ada-image-subcards">
                                        <div className="ada-image-subcard">
                                            <div className="ada-config-card-head-row">
                                                <div className="ada-config-card-main">
                                                    <div className="ada-config-subcard-title">推广图</div>
                                                    <div className="ada-config-card-desc">
                                                        自动生成推广图，或从指定图片中随机选图。
                                                    </div>
                                                </div>
                                                <div className="ada-config-switch-row">
                                                    <Switch checked onChange={() => {}} disabled />
                                                </div>
                                            </div>
                                            <div className="ada-check-options is-column">
                                                <label
                                                    className={`ada-check-card ${promoMode === 'random' ? 'is-checked' : ''}`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="fission-promo"
                                                        checked={promoMode === 'random'}
                                                        onChange={() => setPromoMode('random')}
                                                    />
                                                    <span>
                                                        <strong>随机选图</strong>
                                                        <em>从主图、SKU 图、详情图中随机选图。</em>
                                                    </span>
                                                </label>
                                                <label
                                                    className={`ada-check-card ${promoMode === 'auto' ? 'is-checked' : ''}`}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="fission-promo"
                                                        checked={promoMode === 'auto'}
                                                        onChange={() => setPromoMode('auto')}
                                                    />
                                                    <span>
                                                        <strong>自动生成</strong>
                                                        <em>随机选择主图、SKU 图、详情图作为参考图。</em>
                                                    </span>
                                                </label>
                                            </div>
                                        </div>
                                        {renderImageSubcard(
                                            '主图',
                                            '主图',
                                            '',
                                            true,
                                            () => {},
                                            (
                                                <div className="ada-config-group">
                                                    <div className="ada-config-group-label">裂变范围</div>
                                                    <div className="ada-check-options">
                                                        <label
                                                            className={`ada-check-option ${mainImageScope === 'all' ? 'is-checked' : ''}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="fission-main-image-scope"
                                                                checked={mainImageScope === 'all'}
                                                                onChange={() => setMainImageScope('all')}
                                                            />
                                                            <span>全部主图</span>
                                                        </label>
                                                        <label
                                                            className={`ada-check-option ${mainImageScope === 'first' ? 'is-checked' : ''}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="fission-main-image-scope"
                                                                checked={mainImageScope === 'first'}
                                                                onChange={() => setMainImageScope('first')}
                                                            />
                                                            <span>仅首图</span>
                                                        </label>
                                                    </div>
                                                </div>
                                            ),
                                            true,
                                            mainImageScope === 'first' ? (
                                                <div className="ada-toggle-rows is-joined">
                                                    <div className="ada-toggle-row">
                                                        <div className="ada-toggle-row-main">
                                                            <div className="ada-toggle-row-title">规格图随机拼图</div>
                                                            <div className="ada-toggle-row-desc">
                                                                根据规格数量从拼图模板中选择一个合适的模板。
                                                            </div>
                                                        </div>
                                                        <div className="ada-config-switch-row">
                                                            <Switch checked={mainSkuCollage} onChange={setMainSkuCollage} />
                                                        </div>
                                                    </div>
                                                    {mainSkuCollage && (
                                                        <div className="ada-toggle-row">
                                                            <div className="ada-toggle-row-main">
                                                                <div className="ada-toggle-row-title">生效类目</div>
                                                                <div className="ada-toggle-row-desc">
                                                                    不选时全部类目生效；选择后只对该类目及其全部下级生效。
                                                                </div>
                                                            </div>
                                                            <div className="ada-config-switch-row">
                                                                <CategoryCascader
                                                                    options={categoryOptions}
                                                                    value={skuCollageCategory}
                                                                    onChange={setSkuCollageCategory}
                                                                    width={200}
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="ada-toggle-rows is-joined">
                                                    <div className="ada-toggle-row">
                                                        <div className="ada-toggle-row-main">
                                                            <div className="ada-toggle-row-title">随机打乱主图顺序</div>
                                                            <div className="ada-toggle-row-desc">
                                                                裂变后随机打乱主图的排列顺序。
                                                            </div>
                                                        </div>
                                                        <div className="ada-config-switch-row">
                                                            <Switch
                                                                checked={mainShuffleOrder}
                                                                onChange={setMainShuffleOrder}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                        {renderImageSubcard(
                                            'SKU图',
                                            'SKU图',
                                            '',
                                            imageSkuEnabled,
                                            setImageSkuEnabled,
                                        )}
                                        {renderImageSubcard(
                                            '详情图',
                                            '详情图',
                                            '',
                                            imageDetailEnabled,
                                            setImageDetailEnabled,
                                        )}
                                    </div>
                                </div>
                                <div className="ada-config-card is-stacked" data-config-section="video">
                                    <div className="ada-config-card-main">
                                        <div className="ada-config-card-title">视频裂变</div>
                                        <div className="ada-config-card-desc">处理采集商品中的视频文件。</div>
                                    </div>
                                    <div className="ada-toggle-rows">
                                        <div className="ada-toggle-row">
                                            <div className="ada-toggle-row-main">
                                                <div className="ada-toggle-row-title">删除视频</div>
                                                <div className="ada-toggle-row-desc">
                                                    删除采集商品中的视频文件。
                                                </div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch checked={videoEnabled} onChange={setVideoEnabled} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                </div>
                            </div>
                        ) : configTab === 'listing' ? (
                            <div className="ada-config-cards">
                                <div className="ada-config-card is-stacked">
                                    <Field
                                        label="每名商户每个店铺最多铺货数量"
                                        required
                                        error={listingError}
                                    >
                                        <input
                                            className="ada-input"
                                            type="number"
                                            min={1}
                                            step={1}
                                            style={{ width: 220 }}
                                            value={listingDraft}
                                            onChange={(event) => {
                                                setListingDraft(event.target.value);
                                                if (listingError) setListingError('');
                                            }}
                                        />
                                    </Field>
                                </div>
                            </div>
                        ) : (
                            <div className="ada-config-cards">
                                <div className="ada-hint-box is-highlight">
                                    仅对刊登失败的商品生效，刊登失败后，按以下策略对当前商品对应项重新裂变。
                                </div>
                                <div className="ada-image-subcards">
                                    <div className="ada-image-subcard">
                                        <div className="ada-config-card-head-row">
                                            <div className="ada-config-card-main">
                                                <div className="ada-config-subcard-title">标题裂变</div>
                                                <div className="ada-config-card-desc">AI 自动生成标题。</div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch checked onChange={() => {}} disabled />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="ada-image-subcard">
                                        <div className="ada-config-card-head-row">
                                            <div className="ada-config-card-main">
                                                <div className="ada-config-subcard-title">主图裂变</div>
                                                <div className="ada-config-card-desc">按范围重新处理主图。</div>
                                            </div>
                                            <div className="ada-config-switch-row">
                                                <Switch
                                                    checked={cyclicImageEnabled}
                                                    onChange={setCyclicImageEnabled}
                                                />
                                            </div>
                                        </div>
                                        {cyclicImageEnabled && (
                                            <>
                                                <div className="ada-config-group">
                                                    <div className="ada-config-group-label">改图范围</div>
                                                    <div className="ada-check-options">
                                                        <label
                                                            className={`ada-check-option ${cyclicImageScope === 'all' ? 'is-checked' : ''}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="cyclic-main-image-scope"
                                                                checked={cyclicImageScope === 'all'}
                                                                onChange={() => setCyclicImageScope('all')}
                                                            />
                                                            <span>全部主图</span>
                                                        </label>
                                                        <label
                                                            className={`ada-check-option ${cyclicImageScope === 'first' ? 'is-checked' : ''}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="cyclic-main-image-scope"
                                                                checked={cyclicImageScope === 'first'}
                                                                onChange={() => setCyclicImageScope('first')}
                                                            />
                                                            <span>仅首图</span>
                                                        </label>
                                                    </div>
                                                </div>
                                                <div className="ada-config-group">
                                                    <div className="ada-config-group-label">处理项</div>
                                                    <div className="ada-check-options">
                                                        {imageFissionFeatures.map((option) => {
                                                            const checked = cyclicImageFeatures.includes(option);
                                                            return (
                                                                <label
                                                                    key={option}
                                                                    className={`ada-check-option ${checked ? 'is-checked' : ''}`}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={checked}
                                                                        onChange={(event) => {
                                                                            const next = event.target.checked
                                                                                ? [...cyclicImageFeatures, option]
                                                                                : cyclicImageFeatures.filter(
                                                                                      (item) => item !== option,
                                                                                  );
                                                                            next.sort(
                                                                                (a, b) =>
                                                                                    imageFissionFeatures.indexOf(a) -
                                                                                    imageFissionFeatures.indexOf(b),
                                                                            );
                                                                            setCyclicImageFeatures(next);
                                                                        }}
                                                                    />
                                                                    <span>{option}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                                {cyclicImageScope === 'first' ? (
                                                    <div className="ada-toggle-rows is-joined">
                                                        <div className="ada-toggle-row">
                                                            <div className="ada-toggle-row-main">
                                                                <div className="ada-toggle-row-title">
                                                                    规格图随机拼图
                                                                </div>
                                                                <div className="ada-toggle-row-desc">
                                                                    根据规格数量从拼图模板中选择一个合适的模板。
                                                                </div>
                                                            </div>
                                                            <div className="ada-config-switch-row">
                                                                <Switch
                                                                    checked={cyclicSkuCollage}
                                                                    onChange={setCyclicSkuCollage}
                                                                />
                                                            </div>
                                                        </div>
                                                        {cyclicSkuCollage && (
                                                            <div className="ada-toggle-row">
                                                                <div className="ada-toggle-row-main">
                                                                    <div className="ada-toggle-row-title">
                                                                        生效类目
                                                                    </div>
                                                                    <div className="ada-toggle-row-desc">
                                                                        不选时全部类目生效；选择后只对该类目及其全部下级生效。
                                                                    </div>
                                                                </div>
                                                                <div className="ada-config-switch-row">
                                                                    <CategoryCascader
                                                                        options={categoryOptions}
                                                                        value={cyclicSkuCollageCategory}
                                                                        onChange={setCyclicSkuCollageCategory}
                                                                        width={200}
                                                                    />
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="ada-toggle-rows is-joined">
                                                        <div className="ada-toggle-row">
                                                            <div className="ada-toggle-row-main">
                                                                <div className="ada-toggle-row-title">
                                                                    随机打乱主图顺序
                                                                </div>
                                                                <div className="ada-toggle-row-desc">
                                                                    裂变后随机打乱主图的排列顺序。
                                                                </div>
                                                            </div>
                                                            <div className="ada-config-switch-row">
                                                                <Switch
                                                                    checked={cyclicShuffleOrder}
                                                                    onChange={setCyclicShuffleOrder}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </Dialog>
    );
}
