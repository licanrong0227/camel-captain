import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ExternalLink, GitBranch, Loader2, Pause, Pencil, Play, RotateCw, Upload } from 'lucide-react';
import { useDist, useToast } from '../store/store';
import { Dialog, Drawer, EmptyState, Field, HelpTip, Pagination, Tag, Thumb, fmt } from '../components/ui';
import { LinkImportDialog } from '../components/LinkImportDialog';
import { FissionDialog } from '../components/FissionDialog';
import { CategoryCascader } from '../components/CategoryCascader';
import { isDhgateLink } from '../store/linkUtils';
import { buildCategoryPath, buildCollectedDetail, categoryOptions } from '../store/detailUtils';
import type { CollectionItem, CollectionStatus, FissionConfig, FissionItem, FissionResult, FissionStatus } from '../store/types';
import type { PageProps } from './types';

const collectionMeta: Record<CollectionStatus, { label: string; tone: 'info' | 'warning' | 'success' | 'primary' | 'danger' }> = {
    pending: { label: '待采集', tone: 'info' },
    queued: { label: '排队中', tone: 'info' },
    collecting: { label: '采集中', tone: 'warning' },
    collected: { label: '已采集', tone: 'success' },
    failed: { label: '采集失败', tone: 'danger' },
};

const matchesCategoryPath = (category: string | undefined, selected: string[][]) => {
    if (selected.length === 0) return true;
    const parts = buildCategoryPath(category).split(' > ');
    return selected.some((path) => path.every((segment, index) => parts[index] === segment));
};

const fissionMeta: Record<FissionStatus, { label: string; tone: 'info' | 'warning' | 'success' | 'primary' | 'muted' }> = {
    none: { label: '未裂变', tone: 'muted' },
    queuing: { label: '排队中', tone: 'info' },
    fissioning: { label: '裂变中', tone: 'warning' },
    fissioned: { label: '已裂变', tone: 'primary' },
};

const fissionResultMeta: Record<FissionResult, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
    success: { label: '裂变成功', tone: 'success' },
    partial: { label: '裂变异常', tone: 'warning' },
    failed: { label: '裂变失败', tone: 'danger' },
};

function CollectionStatusTag({ status }: { status: CollectionStatus }) {
    return (
        <Tag tone={collectionMeta[status].tone}>
            {status === 'collecting' && <Loader2 size={11} className="ada-spin" />}
            {collectionMeta[status].label}
        </Tag>
    );
}

function FissionStatusTag({ status }: { status: FissionStatus }) {
    return (
        <Tag tone={fissionMeta[status].tone}>
            {status === 'fissioning' && <Loader2 size={11} className="ada-spin" />}
            {fissionMeta[status].label}
        </Tag>
    );
}

const isPreCollection = (status: CollectionStatus) =>
    status === 'pending' || status === 'queued' || status === 'collecting' || status === 'failed';


const canEditLink = (item: CollectionItem) =>
    item.status === 'pending' || (item.status === 'failed' && !item.collectVersion);

function updateTime(item: FissionItem) {
    return item.publishedAt || item.publishFailedAt || item.publishingAt || item.createdAt;
}

type FissionRuleExecResult = 'skipped' | 'success' | 'failed';

// 演示参数：佣金率 12%、折扣率 85%（公式见裂变配置-价格裂变）
const FISSION_COMMISSION_RATE = 0.12;
const PUBLISH_DISCOUNT_RATE = 0.85;
const calcFissionPrice = (price: number) => Number((price * (1 - FISSION_COMMISSION_RATE)).toFixed(2));
const calcPublishPrice = (price: number) => Number((calcFissionPrice(price) / PUBLISH_DISCOUNT_RATE).toFixed(2));

function hashText(text: string) {
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
        hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    }
    return hash;
}

function buildFissionRuleResults(config: FissionConfig, overall: FissionResult, seed: string) {
    const hash = hashText(seed);
    const rules = [
        {
            key: 'title',
            name: '标题裂变',
            enabled: config.autoTitle,
            reasons: [
                'AI 标题生成接口未返回成功',
                '标题生成接口调用超时',
                'AI 返回的标题内容为空',
            ],
        },
        {
            key: 'keyword',
            name: '关键词裂变',
            enabled: config.keyword.enabled,
            reasons: [
                'AI 关键词生成接口未返回成功',
                '关键词生成接口调用超时',
                'AI 返回的关键词为空',
            ],
        },
        {
            key: 'shortDesc',
            name: '短描裂变',
            enabled: config.shortDesc.enabled,
            reasons: [
                'AI 短描生成接口未返回成功',
                '短描生成接口调用超时',
                'AI 返回的短描为空',
            ],
        },
        {
            key: 'price',
            name: '价格裂变',
            enabled: config.price.enabled,
            reasons: [
                '店铺折扣率缺失，裂变价格计算失败',
                '价格计算服务返回异常',
                '佣金率缺失，裂变价格计算失败',
            ],
        },
        {
            key: 'detailTemplate',
            name: '详情描述裂变 · 自动删除产品模板',
            enabled: config.detailDesc.autoDeleteTemplate,
            reasons: ['未识别到产品模板区域', '产品模板图片解析失败'],
        },
        {
            key: 'detailImages',
            name: '详情描述裂变 · 自动删除详情图片',
            enabled: config.detailDesc.autoDeleteImages,
            reasons: ['详情图片解析失败', '详情图片下载超时'],
        },
        {
            key: 'sizeImages',
            name: '详情描述裂变 · 自动删除尺码图片',
            enabled: config.detailDesc.autoDeleteSizeImages && !config.detailDesc.autoDeleteImages,
            reasons: ['未识别到尺码表图片', '尺码表图片解析失败'],
        },
        {
            key: 'promo',
            name: '图片裂变 · 推广图',
            enabled: config.image.promo.enabled,
            reasons: ['推广图生成接口未返回成功', '推广图生成接口调用超时'],
        },
        {
            key: 'mainImage',
            name: '图片裂变 · 主图',
            enabled: config.image.main.enabled,
            reasons: ['图片处理接口调用超时', '主图转白底处理失败', '主图去水印处理失败'],
        },
        {
            key: 'skuImage',
            name: '图片裂变 · SKU图',
            enabled: config.image.sku.enabled,
            reasons: ['SKU 图处理接口未返回成功', 'SKU 图处理接口调用超时'],
        },
        {
            key: 'detailImage',
            name: '图片裂变 · 详情图',
            enabled: config.image.detail.enabled,
            reasons: ['详情图处理接口未返回成功', '详情图处理接口调用超时'],
        },
        {
            key: 'video',
            name: '视频裂变',
            enabled: config.video.enabled,
            reasons: ['视频文件下载失败', '视频删除接口未返回成功'],
        },
    ];

    let enabledIndex = -1;
    return rules.map((rule, index) => {
        if (!rule.enabled) {
            return { ...rule, result: 'skipped' as FissionRuleExecResult, reason: '' };
        }
        enabledIndex += 1;
        const failed = overall === 'failed' || (overall === 'partial' && enabledIndex % 2 === 1);
        return {
            ...rule,
            result: (failed ? 'failed' : 'success') as FissionRuleExecResult,
            reason: failed ? rule.reasons[(hash + index) % rule.reasons.length] : '',
        };
    });
}

function buildFissionLogs(item: FissionItem, parentTitle: string) {
    const logs = [
        {
            time: item.createdAt,
            action: '生成裂变商品',
            actor: '系统',
            detail: `父商品：${parentTitle}`,
            url: '',
        },
    ];
    if (item.publishing) {
        logs.push({
            time: item.publishingAt || '-',
            action: '刊登中',
            actor: item.publisherName || '系统',
            detail: `刊登店铺：${[item.publisherName, item.storeName].filter(Boolean).join(' · ') || '-'}`,
            url: '',
        });
    }
    if (item.publishFailed) {
        logs.push({
            time: item.publishFailedAt || '-',
            action: '刊登失败',
            actor: item.publisherName || '系统',
            detail: `失败原因：${item.publishFailReason || '平台审核未通过'}`,
            url: '',
        });
    }
    if (item.published) {
        logs.push({
            time: item.publishedAt || '-',
            action: '刊登成功',
            actor: item.publisherName || '-',
            detail: `刊登店铺：${item.storeName || '-'}`,
            url: item.onlineUrl || '',
        });
    }
    return logs.sort((a, b) => b.time.localeCompare(a.time));
}

export function ProductPoolBatchPage({ onNavigate }: PageProps) {
    const { state, dispatch } = useDist();
    const toast = useToast();
    const batches = state.batches || [];
    const batch = batches.find((item) => item.id === state.activeBatchId) || batches[0];
    const collectionItems = (state.collectionItems || []).filter((item) => item.batchId === batch?.id);
    const fissionItems = (state.fissionItems || []).filter((item) => item.batchId === batch?.id);
    const effectiveWaterline = state.waterline ?? 20;
    const parentMap = useMemo(() => new Map(collectionItems.map((item) => [item.id, item])), [collectionItems]);

    const [tab, setTab] = useState<'collection' | 'fission'>('collection');
    const [importOpen, setImportOpen] = useState(false);
    const [collectionStatus, setCollectionStatus] = useState('');
    const [fissionStatusFilter, setFissionStatusFilter] = useState('');
    const [collectionCategory, setCollectionCategory] = useState<string[][]>([]);
    const [fissionCategory, setFissionCategory] = useState<string[][]>([]);
    const [collectionKeyword, setCollectionKeyword] = useState('');
    const [waterlineFilter, setWaterlineFilter] = useState('');
    const [publishFilter, setPublishFilter] = useState('');
    const [fissionResultFilter, setFissionResultFilter] = useState('');
    const [publisherFilter, setPublisherFilter] = useState('');
    const [fissionKeyword, setFissionKeyword] = useState('');
    const [detailId, setDetailId] = useState<string | null>(null);
    const [detailTab, setDetailTab] = useState('basic');
    const [previewImage, setPreviewImage] = useState<{ hue: number; label: string; placeholder?: boolean } | null>(
        null,
    );
    const [deleteTarget, setDeleteTarget] = useState<{
        pool: 'collection' | 'fission';
        id: string;
        label: string;
    } | null>(null);
    const [previewVideo, setPreviewVideo] = useState<{ name: string; hue: number } | null>(null);
    const [videoPlaying, setVideoPlaying] = useState(false);
    const [videoProgress, setVideoProgress] = useState(0);
    const [fissionDetailId, setFissionDetailId] = useState<string | null>(null);
    const [ruleResultId, setRuleResultId] = useState<string | null>(null);
    const [logId, setLogId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [selectedFissionIds, setSelectedFissionIds] = useState<string[]>([]);
    const [retryTargets, setRetryTargets] = useState<string[] | null>(null);
    const [collectionPage, setCollectionPage] = useState(1);
    const [collectionPageSize, setCollectionPageSize] = useState(10);
    const [fissionPage, setFissionPage] = useState(1);
    const [fissionPageSize, setFissionPageSize] = useState(10);
    const [linkEditId, setLinkEditId] = useState<string | null>(null);
    const [linkDraft, setLinkDraft] = useState('');
    const [linkError, setLinkError] = useState('');
    const [fissionDialogIds, setFissionDialogIds] = useState<string[] | null>(null);
    const [cancelFissionId, setCancelFissionId] = useState<string | null>(null);

    useEffect(() => {
        setSelectedIds([]);
    }, [collectionStatus, fissionStatusFilter, collectionCategory, collectionKeyword, waterlineFilter, tab]);

    useEffect(() => {
        setCollectionPage(1);
    }, [collectionStatus, fissionStatusFilter, collectionCategory, collectionKeyword, waterlineFilter, tab]);

    useEffect(() => {
        setFissionPage(1);
        setSelectedFissionIds([]);
    }, [publishFilter, fissionResultFilter, fissionCategory, publisherFilter, fissionKeyword, tab]);

    useEffect(() => {
        setDetailTab('basic');
    }, [detailId, fissionDetailId]);

    useEffect(() => {
        if (!detailId && !fissionDetailId) return undefined;
        if (detailId) {
            const item = (state.collectionItems || []).find((entry) => entry.id === detailId);
            if (!item || (isPreCollection(item.status) && !item.title)) return undefined;
        }
        const body = document.querySelector('.ada-dialog-body') as HTMLElement | null;
        if (!body) return undefined;
        const keys = ['basic', 'attributes', 'keywords', 'short', 'videos', 'mainImages', 'price', 'specs', 'skus', 'sizeChart', 'description'];
        const onScroll = () => {
            const bodyTop = body.getBoundingClientRect().top;
            let active = keys[0];
            for (const key of keys) {
                const section = document.querySelector(
                    `.ada-detail-dialog [data-detail-section="${key}"]`,
                ) as HTMLElement | null;
                if (!section) continue;
                if (section.getBoundingClientRect().top - bodyTop <= 80) {
                    active = key;
                } else {
                    break;
                }
            }
            setDetailTab(active);
        };
        body.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => body.removeEventListener('scroll', onScroll);
    }, [detailId, fissionDetailId]);


    useEffect(() => {
        if (!previewImage && !previewVideo) return undefined;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            setPreviewImage(null);
            setPreviewVideo(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [previewImage, previewVideo]);

    useEffect(() => {
        if (!previewVideo || !videoPlaying) return undefined;
        const timer = window.setInterval(() => {
            setVideoProgress((prev) => Math.min(100, prev + 100 / (15 * 5)));
        }, 200);
        return () => window.clearInterval(timer);
    }, [previewVideo, videoPlaying]);

    useEffect(() => {
        if (videoPlaying && videoProgress >= 100) setVideoPlaying(false);
    }, [videoPlaying, videoProgress]);

    if (!batch) {
        return (
            <div className="ada-card">
                <EmptyState title="没有可查看的商品池批次" desc="请先返回商品池创建批次。" />
                <div className="ada-center">
                    <button type="button" className="ada-btn" onClick={() => onNavigate('product-pools')}>
                        返回商品池
                    </button>
                </div>
            </div>
        );
    }

    const pendingItems = collectionItems.filter((item) => item.status === 'pending');
    const collectedCount = collectionItems.filter((item) => item.status === 'collected').length;
    const fissionedCount = collectionItems.filter((item) => (item.fissionStatus ?? 'none') === 'fissioned').length;
    const failedCount = collectionItems.filter((item) => item.status === 'failed').length;
    const belowCollectionWaterlineCount = collectionItems.filter((item) => {
        if (item.status !== 'collected') return false;
        const children = fissionItems.filter((child) => child.parentId === item.id);
        const remaining = children.filter((child) => !child.published && !child.publishing && !child.publishFailed).length;
        return remaining < effectiveWaterline;
    }).length;
    const publishedFissionCount = fissionItems.filter((item) => item.published).length;
    const publishingCount = fissionItems.filter((item) => !item.published && item.publishing).length;
    const publishFailedCount = fissionItems.filter((item) => !item.published && item.publishFailed).length;
    const fissionSuccessCount = fissionItems.filter(
        (item) => !item.processing && (item.fissionResult || 'success') === 'success',
    ).length;
    const fissionPartialCount = fissionItems.filter((item) => !item.processing && item.fissionResult === 'partial').length;
    const fissionFailedCount = fissionItems.filter((item) => !item.processing && item.fissionResult === 'failed').length;
    const fissionProcessingCount = fissionItems.filter(
        (item) => item.processing && !item.queued,
    ).length;
    const fissionQueuedCount = fissionItems.filter((item) => item.queued).length;

    const filteredCollection = collectionItems.filter((item) => {
        if (collectionStatus && item.status !== collectionStatus) return false;
        if (fissionStatusFilter && (item.fissionStatus ?? 'none') !== fissionStatusFilter) return false;
        if (!matchesCategoryPath(item.category, collectionCategory)) return false;
        if (
            collectionKeyword &&
            !item.link.includes(collectionKeyword) &&
            !(item.title || '').includes(collectionKeyword) &&
            !(item.productId || '').includes(collectionKeyword)
        ) {
            return false;
        }
        if (waterlineFilter === 'below') {
            if (item.status !== 'collected') return false;
            const children = fissionItems.filter((child) => child.parentId === item.id);
            const remaining = children.filter(
                (child) => !child.published && !child.publishing && !child.publishFailed,
            ).length;
            if (remaining >= effectiveWaterline) return false;
        }
        return true;
    });

    const publisherOptions = Array.from(
        new Map(
            fissionItems
                .filter((item) => item.publisherId && item.publisherName)
                .map((item) => [item.publisherId as string, item.publisherName as string]),
        ).entries(),
    );

    const filteredFission = fissionItems.filter((item) => {
        if (fissionResultFilter === 'queuing') {
            if (!item.queued) return false;
        } else if (fissionResultFilter === 'processing') {
            if (!item.processing || item.queued) return false;
        } else if (fissionResultFilter) {
            if (item.processing || item.queued || (item.fissionResult || 'success') !== fissionResultFilter) {
                return false;
            }
        }
        if (publishFilter === 'published' && !item.published) return false;
        if (publishFilter === 'publishing' && (item.published || !item.publishing)) return false;
        if (publishFilter === 'unpublished' && (item.published || item.publishing || item.publishFailed)) return false;
        if (publishFilter === 'failed' && (item.published || !item.publishFailed)) return false;
        if (!matchesCategoryPath(item.category, fissionCategory)) return false;
        if (publisherFilter && item.publisherId !== publisherFilter) return false;
        if (fissionKeyword) {
            const parent = parentMap.get(item.parentId);
            const text = `${item.title} ${item.productId} ${item.storeName || ''} ${parent?.title || ''} ${parent?.productId || ''}`;
            if (!text.includes(fissionKeyword)) return false;
        }
        return true;
    });

    const collectionPageCount = Math.max(1, Math.ceil(filteredCollection.length / collectionPageSize));
    const collectionCurrentPage = Math.min(collectionPage, collectionPageCount);
    const pagedCollection = filteredCollection.slice(
        (collectionCurrentPage - 1) * collectionPageSize,
        collectionCurrentPage * collectionPageSize,
    );
    const fissionPageCount = Math.max(1, Math.ceil(filteredFission.length / fissionPageSize));
    const fissionCurrentPage = Math.min(fissionPage, fissionPageCount);
    const pagedFission = filteredFission.slice(
        (fissionCurrentPage - 1) * fissionPageSize,
        fissionCurrentPage * fissionPageSize,
    );

    const canRetryFission = (item: FissionItem) => {
        const parent = parentMap.get(item.parentId);
        if (item.processing) return false;
        if (parent?.fissionStatus === 'fissioning' || parent?.fissionStatus === 'queuing') return false;
        if (item.publishFailed) return true;
        return !!item.fissionResult && item.fissionResult !== 'success';
    };
    const retryableFiltered = filteredFission.filter(canRetryFission);
    const selectedRetryItems = fissionItems.filter(
        (item) => selectedFissionIds.includes(item.id) && canRetryFission(item),
    );
    const allRetryableSelected =
        retryableFiltered.length > 0 &&
        retryableFiltered.every((item) => selectedFissionIds.includes(item.id));
    const someRetryableSelected = retryableFiltered.some((item) =>
        selectedFissionIds.includes(item.id),
    );

    const toggleAllRetryable = () => {
        if (allRetryableSelected) {
            setSelectedFissionIds((prev) =>
                prev.filter((id) => !retryableFiltered.some((item) => item.id === id)),
            );
        } else {
            setSelectedFissionIds((prev) =>
                Array.from(new Set([...prev, ...retryableFiltered.map((item) => item.id)])),
            );
        }
    };

    const toggleFissionSelected = (id: string) => {
        setSelectedFissionIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
        );
    };

    const canCollectItem = (item: CollectionItem) =>
        item.status === 'pending' ||
        item.status === 'failed' ||
        (item.status === 'collected' &&
            item.fissionStatus !== 'fissioning' &&
            item.fissionStatus !== 'queuing');
    const canFissionItem = (item: CollectionItem) =>
        item.status === 'collected' &&
        item.fissionStatus !== 'fissioning' &&
        item.fissionStatus !== 'queuing';
    const selectedItems = collectionItems.filter((item) => selectedIds.includes(item.id));
    const selectedCollectable = selectedItems.filter(canCollectItem);
    const selectedFissionable = selectedItems.filter(canFissionItem);
    const allFilteredSelected =
        filteredCollection.length > 0 && filteredCollection.every((item) => selectedIds.includes(item.id));
    const someFilteredSelected = filteredCollection.some((item) => selectedIds.includes(item.id));

    const toggleAllFiltered = () => {
        if (allFilteredSelected) {
            setSelectedIds((prev) => prev.filter((id) => !filteredCollection.some((item) => item.id === id)));
        } else {
            setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredCollection.map((item) => item.id)])));
        }
    };

    const toggleSelected = (id: string) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    };

    const fissionDialogTargets = fissionDialogIds
        ? collectionItems.filter((item) => fissionDialogIds.includes(item.id))
        : [];
    const cancelFissionItem = cancelFissionId
        ? collectionItems.find((item) => item.id === cancelFissionId) || null
        : null;

    const openFissionDialog = (ids: string[]) => {
        const targets = collectionItems.filter(
            (item) => ids.includes(item.id) && canFissionItem(item),
        );
        if (targets.length === 0) return;
        setFissionDialogIds(targets.map((item) => item.id));
    };

    const confirmFission = (count: number) => {
        if (!fissionDialogIds || fissionDialogIds.length === 0) return;
        dispatch({ type: 'START_FISSION', ids: fissionDialogIds, count });
        toast(`已提交 ${fissionDialogIds.length} 个商品的裂变任务`);
        setSelectedIds((prev) => prev.filter((id) => !fissionDialogIds.includes(id)));
        setFissionDialogIds(null);
    };

    const fissionDetail = fissionDetailId ? fissionItems.find((item) => item.id === fissionDetailId) || null : null;
    const fissionDetailParent = fissionDetail ? parentMap.get(fissionDetail.parentId) : undefined;
    const ruleResultItem = ruleResultId ? fissionItems.find((item) => item.id === ruleResultId) || null : null;
    const ruleResultRows = ruleResultItem
        ? buildFissionRuleResults(state.fissionConfig, ruleResultItem.fissionResult || 'success', ruleResultItem.id)
        : [];
    const hasRuleFailures = ruleResultRows.some((rule) => rule.result === 'failed');
    const collectionDetailItem = detailId ? collectionItems.find((item) => item.id === detailId) || null : null;
    const fissionDetailItem: CollectionItem | null = fissionDetail
        ? {
              id: fissionDetail.id,
              batchId: fissionDetail.batchId,
              link: fissionDetailParent?.link || '',
              status: 'collected',
              title: fissionDetail.title,
              productId: fissionDetail.productId,
              category: fissionDetail.category,
              price: fissionDetail.price,
              imageHue: fissionDetail.imageHue,
              collectedAt: fissionDetail.createdAt,
              firstCollectedAt: fissionDetail.createdAt,
              collectVersion: 1,
              fissionStatus: 'fissioned',
          }
        : null;
    const detailItem = collectionDetailItem || fissionDetailItem;
    const detailKind: 'collection' | 'fission' = collectionDetailItem ? 'collection' : 'fission';
    const detailPre = collectionDetailItem
        ? isPreCollection(collectionDetailItem.status) && !collectionDetailItem.title
        : false;
    const detailData = detailItem && !detailPre ? buildCollectedDetail(detailItem) : null;
    const detailParagraphs = detailData ? detailData.description.split('\n') : [];
    const closeDetail = () => {
        setDetailId(null);
        setFissionDetailId(null);
    };

    const scrollToDetailSection = (key: string) => {
        setDetailTab(key);
        const target = document.querySelector(
            `.ada-detail-dialog [data-detail-section="${key}"]`,
        ) as HTMLElement | null;
        if (!target) return;
        const scroller = target.closest('.ada-dialog-body') as HTMLElement | null;
        if (scroller) {
            const offset = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 56;
            scroller.scrollTo({ top: offset, behavior: 'auto' });
        } else {
            target.scrollIntoView({ behavior: 'auto', block: 'start' });
        }
    };


    const confirmDelete = () => {
        if (!deleteTarget) return;
        if (deleteTarget.pool === 'collection') {
            dispatch({ type: 'DELETE_COLLECTIONS', ids: [deleteTarget.id] });
            setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
        } else {
            dispatch({ type: 'DELETE_FISSIONS', ids: [deleteTarget.id] });
        }
        toast('已删除商品');
        setDeleteTarget(null);
    };

    const openVideoPreview = (video: NonNullable<typeof previewVideo>) => {
        setPreviewVideo(video);
        setVideoProgress(0);
        setVideoPlaying(true);
    };

    const toggleVideoPlay = () => {
        if (!previewVideo) return;
        if (!videoPlaying && videoProgress >= 100) setVideoProgress(0);
        setVideoPlaying(!videoPlaying);
    };

    const seekVideo = (event: React.MouseEvent<HTMLDivElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        setVideoProgress(ratio * 100);
    };
    const logItem = logId ? fissionItems.find((item) => item.id === logId) || null : null;

    const startCollect = (ids: string[]) => {
        const targets = collectionItems.filter(
            (item) =>
                ids.includes(item.id) &&
                (item.status === 'pending' ||
                    item.status === 'failed' ||
                    item.status === 'collected'),
        );
        if (targets.length === 0) return;
        dispatch({ type: 'START_COLLECT', ids: targets.map((item) => item.id) });
        const recollect = targets.some((item) => item.status === 'collected');
        toast(recollect ? `已加入重新采集队列 ${targets.length} 个商品` : `已加入采集队列 ${targets.length} 个商品`);
    };

    const linkEditItem = linkEditId ? collectionItems.find((item) => item.id === linkEditId) || null : null;

    const openLinkEdit = (id: string) => {
        const item = collectionItems.find((entry) => entry.id === id);
        if (!item) return;
        setLinkDraft(item.link);
        setLinkError('');
        setLinkEditId(id);
    };

    const submitLinkEdit = () => {
        if (!linkEditItem) return;
        const failed = linkEditItem.status === 'failed';
        if (!canEditLink(linkEditItem)) {
            setLinkEditId(null);
            return;
        }
        const value = linkDraft.trim();
        if (!value) {
            setLinkError('请输入商品链接');
            return;
        }
        if (!/^https?:\/\/\S+$/i.test(value)) {
            setLinkError('请输入以 http:// 或 https:// 开头的有效链接');
            return;
        }
        if (!isDhgateLink(value)) {
            setLinkError('仅支持敦煌（dhgate.com）商品链接');
            return;
        }
        if (value === linkEditItem.link) {
            setLinkError(failed ? '链接未修改；如需用原链接重试，请直接点击「重新采集」' : '链接未修改');
            return;
        }
        if (collectionItems.some((item) => item.id !== linkEditItem.id && item.link === value)) {
            setLinkError('该链接已存在于当前批次，请勿重复采集');
            return;
        }
        if (failed) {
            dispatch({ type: 'RETRY_WITH_LINK', id: linkEditItem.id, link: value });
            toast('链接已更新，正在重新采集');
        } else {
            dispatch({ type: 'UPDATE_LINK', id: linkEditItem.id, link: value });
            toast('链接已更新');
        }
        setLinkEditId(null);
    };


    const openFissionByParent = (parentId: string, mode: 'all' | 'published' = 'all') => {
        const parent = collectionItems.find((item) => item.id === parentId);
        setFissionKeyword(parent?.productId || parent?.title || '');
        setTab('fission');
        setPublishFilter(mode === 'published' ? 'published' : '');
        setPublisherFilter('');
    };

    return (
        <div className="ada-stack ada-list-page">
            <section className="ada-card ada-list-card">
                <div className="ada-card-head">
                    <div>
                        <button type="button" className="ada-back-link" onClick={() => onNavigate('product-pools')}>
                            <ChevronLeft size={16} /> 返回商品池
                        </button>
                        <div className="ada-pool-title">{batch.name}</div>
                        <div className="ada-muted">
                            {batch.remark || '-'} · {batch.createdBy} 创建于 {batch.createdAt}
                        </div>
                    </div>
                </div>

                <div className="ada-tabs">
                    <button
                        type="button"
                        className={`ada-tab ${tab === 'collection' ? 'is-active' : ''}`}
                        onClick={() => setTab('collection')}
                    >
                        采集池 {collectionItems.length}
                    </button>
                    <button
                        type="button"
                        className={`ada-tab ${tab === 'fission' ? 'is-active' : ''}`}
                        onClick={() => {
                            setTab('fission');
                        }}
                    >
                        裂变池 {fissionItems.length}
                    </button>
                </div>

                {tab === 'collection' ? (
                    <div className="ada-pool-stats" data-annotation-id="adb-collection-actions">
                        <div>
                            <span>采集池总数</span>
                            <strong>{collectionItems.length}</strong>
                        </div>
                        <div>
                            <span>待采集</span>
                            <strong>{pendingItems.length}</strong>
                        </div>
                        <div>
                            <span>采集失败</span>
                            <strong>{failedCount}</strong>
                        </div>
                        <div>
                            <span>已采集</span>
                            <strong>{collectedCount}</strong>
                        </div>
                        <div>
                            <span>已裂变</span>
                            <strong>{fissionedCount}</strong>
                        </div>
                        <div data-annotation-id="adb-waterline">
                            <span>低于水位线</span>
                            <strong className={belowCollectionWaterlineCount > 0 ? 'is-low' : ''}>
                                {belowCollectionWaterlineCount}
                            </strong>
                        </div>
                    </div>
                ) : (
                    <div className="ada-pool-stats is-fission" data-annotation-id="adb-fission-actions">
                        <div>
                            <span>裂变池总数</span>
                            <strong>{fissionItems.length}</strong>
                        </div>
                        <div>
                            <span>排队中</span>
                            <strong>{fissionQueuedCount}</strong>
                        </div>
                        <div>
                            <span>裂变中</span>
                            <strong>{fissionProcessingCount}</strong>
                        </div>
                        <div>
                            <span>裂变成功</span>
                            <strong>{fissionSuccessCount}</strong>
                        </div>
                        <div>
                            <span>裂变异常</span>
                            <strong>{fissionPartialCount}</strong>
                        </div>
                        <div>
                            <span>裂变失败</span>
                            <strong>{fissionFailedCount}</strong>
                        </div>
                        <div>
                            <span>未刊登</span>
                            <strong>{fissionItems.length - publishedFissionCount - publishingCount - publishFailedCount}</strong>
                        </div>
                        <div>
                            <span>刊登中</span>
                            <strong>{publishingCount}</strong>
                        </div>
                        <div>
                            <span>刊登失败</span>
                            <strong>{publishFailedCount}</strong>
                        </div>
                        <div>
                            <span>已刊登</span>
                            <strong>{publishedFissionCount}</strong>
                        </div>
                    </div>
                )}

                {tab === 'collection' ? (
                    <>
                        <div className="ada-filter">
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">采集状态</span>
                                <select
                                    className="ada-select"
                                    style={{ width: 120 }}
                                    value={collectionStatus}
                                    onChange={(event) => setCollectionStatus(event.target.value)}
                                >
                                    <option value="">全部</option>
                                    <option value="pending">待采集</option>
                                    <option value="queued">排队中</option>
                                    <option value="collecting">采集中</option>
                                    <option value="failed">采集失败</option>
                                    <option value="collected">已采集</option>
                                </select>
                            </label>
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">裂变状态</span>
                                <select
                                    className="ada-select"
                                    style={{ width: 130 }}
                                    value={fissionStatusFilter}
                                    onChange={(event) => setFissionStatusFilter(event.target.value)}
                                >
                                    <option value="">全部</option>
                                    <option value="none">未裂变</option>
                                    <option value="queuing">排队中</option>
                                    <option value="fissioning">裂变中</option>
                                    <option value="fissioned">已裂变</option>
                                </select>
                            </label>
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">类目</span>
                                <CategoryCascader
                                    options={categoryOptions}
                                    value={collectionCategory}
                                    onChange={setCollectionCategory}
                                />
                            </label>
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">关键词</span>
                                <input
                                    className="ada-input"
                                    style={{ width: 200 }}
                                    placeholder="商品标题 / IC / 链接"
                                    value={collectionKeyword}
                                    onChange={(event) => setCollectionKeyword(event.target.value)}
                                />
                            </label>
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">水位</span>
                                <select
                                    className="ada-select"
                                    style={{ width: 170 }}
                                    value={waterlineFilter}
                                    onChange={(event) => setWaterlineFilter(event.target.value)}
                                >
                                    <option value="">全部</option>
                                    <option value="below">低于水位线</option>
                                </select>
                            </label>
                            <button
                                type="button"
                                className="ada-btn ada-btn-sm"
                                onClick={() => {
                                    setCollectionStatus('');
                                    setFissionStatusFilter('');
                                    setCollectionCategory([]);
                                    setCollectionKeyword('');
                                    setWaterlineFilter('');
                                }}
                            >
                                重置
                            </button>
                            <div className="ada-filter-actions" data-annotation-id="adb-concurrency">
                                <button
                                    type="button"
                                    className="ada-btn ada-btn-sm"
                                    onClick={() => setImportOpen(true)}
                                >
                                    <Upload size={13} /> 导入链接
                                </button>
                                <button
                                    type="button"
                                    className={`ada-btn ada-btn-sm ada-btn-warning ${selectedCollectable.length === 0 ? 'is-disabled' : ''}`}
                                    aria-disabled={selectedCollectable.length === 0}
                                    onClick={() => {
                                        if (selectedCollectable.length === 0) return;
                                        startCollect(selectedCollectable.map((item) => item.id));
                                        setSelectedIds([]);
                                    }}
                                >
                                    <Play size={13} /> 批量采集
                                    <HelpTip text="仅对可采集状态的商品生效：待采集、采集失败、已采集。" />
                                </button>
                                <button
                                    type="button"
                                    className={`ada-btn ada-btn-sm ${selectedFissionable.length === 0 ? 'is-disabled' : ''}`}
                                    aria-disabled={selectedFissionable.length === 0}
                                    onClick={() => {
                                        if (selectedFissionable.length === 0) return;
                                        openFissionDialog(selectedFissionable.map((item) => item.id));
                                    }}
                                >
                                    <GitBranch size={13} /> 批量裂变
                                    <HelpTip text="仅对已采集且未在裂变中的商品生效。" />
                                </button>
                            </div>
                        </div>

                        <div className="ada-table-wrap">
                            <table className="ada-table is-compact" style={{ minWidth: 1440 }}>
                                <colgroup>
                                    <col style={{ width: 40 }} />
                                    <col style={{ width: 205 }} />
                                    <col style={{ width: 180 }} />
                                    <col style={{ width: 140 }} />
                                    <col style={{ width: 90 }} />
                                    <col style={{ width: 100 }} />
                                    <col style={{ width: 80 }} />
                                    <col style={{ width: 75 }} />
                                    <col style={{ width: 70 }} />
                                    <col style={{ width: 100 }} />
                                    <col style={{ width: 100 }} />
                                    <col style={{ width: 80 }} />
                                    <col style={{ width: 190 }} />
                                </colgroup>
                                <thead data-annotation-id="adb-two-states">
                                    <tr>
                                        <th className="ada-th-check">
                                            <input
                                                type="checkbox"
                                                className="ada-checkbox"
                                                checked={allFilteredSelected}
                                                disabled={filteredCollection.length === 0}
                                                ref={(el) => {
                                                    if (el) el.indeterminate = someFilteredSelected && !allFilteredSelected;
                                                }}
                                                onChange={toggleAllFiltered}
                                                title="全选当前筛选下的商品"
                                            />
                                        </th>
                                        <th>商品信息</th>
                                        <th>
                                            链接
                                            <HelpTip text="仅待采集和首次采集失败（从未成功采集过）的商品可点击铅笔图标修改采集链接，仅支持敦煌（dhgate.com）商品链接。" />
                                        </th>
                                        <th>类目</th>
                                        <th>采集状态</th>
                                        <th>裂变状态</th>
                                        <th>已裂变</th>
                                        <th>已刊登</th>
                                        <th>
                                            水位
                                            <HelpTip text="水位 = 未刊登商品数，即还剩多少裂变商品可用于刊登；实际低于水位线时标红，可在商品池首页「配置」中调整水位线。" />
                                        </th>
                                        <th>首次采集时间</th>
                                        <th>最新采集时间</th>
                                        <th>采集版本</th>
                                        <th className="is-right">
                                            操作
                                            <HelpTip text="仅未采集的商品可删除：待采集、首次采集失败（从未成功采集过）。" />
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCollection.length === 0 && (
                                        <tr>
                                            <td colSpan={13}>
                                                <EmptyState
                                                    title={collectionItems.length === 0 ? '批次内暂无商品' : '没有符合条件的商品'}
                                                    desc={collectionItems.length === 0 ? '导入商品链接后会进入采集池。' : undefined}
                                                />
                                            </td>
                                        </tr>
                                    )}
                                    {pagedCollection.map((item) => {
                                        const pre = isPreCollection(item.status) && !item.title;
                                        const editableLink = canEditLink(item);
                                        const children = fissionItems.filter((child) => child.parentId === item.id);
                                        const childCount = children.length;
                                        const publishedCount = children.filter((child) => child.published).length;
                                        const waterlineApplicable = item.status === 'collected';
                                        const waterlineRemaining = children.filter(
                                            (child) => !child.published && !child.publishing && !child.publishFailed,
                                        ).length;
                                        const belowWaterline =
                                            waterlineApplicable && waterlineRemaining < effectiveWaterline;
                                        return (
                                            <tr key={item.id} className={selectedIds.includes(item.id) ? 'is-selected' : ''}>
                                                <td className="ada-td-check">
                                                    <input
                                                        type="checkbox"
                                                        className="ada-checkbox"
                                                        checked={selectedIds.includes(item.id)}
                                                        onChange={() => toggleSelected(item.id)}
                                                    />
                                                </td>
                                                <td>
                                                    <div className="ada-product-cell">
                                                        <Thumb hue={item.imageHue} placeholder={pre} />
                                                        <div className="ada-product-text">
                                                            {pre ? (
                                                                <>
                                                                    <div className={item.status === 'failed' ? 'ada-fail-text' : 'ada-muted'}>
                                                                        {item.status === 'collecting'
                                                                            ? '采集中…'
                                                                            : item.status === 'queued'
                                                                              ? '排队中商品'
                                                                              : item.status === 'failed'
                                                                                ? '采集失败商品'
                                                                                : '未采集'}
                                                                    </div>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <div className="ada-strong">{item.title}</div>
                                                                    <div className="ada-muted ada-mono">{item.productId}</div>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    <div className="ada-link-cell">
                                                        <a
                                                            className="ada-link-text"
                                                            href={item.link}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            title={item.link}
                                                        >
                                                            {item.link}
                                                        </a>
                                                        {editableLink && (
                                                            <button
                                                                type="button"
                                                                className="ada-link-edit"
                                                                title="修改链接"
                                                                aria-label="修改链接"
                                                                onClick={() => openLinkEdit(item.id)}
                                                            >
                                                                <Pencil size={12} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="ada-category-path">
                                                    {pre ? '-' : buildCategoryPath(item.category)}
                                                </td>
                                                <td>
                                                    <span title={item.status === 'failed' ? item.failReason : undefined}>
                                                        <CollectionStatusTag status={item.status} />
                                                    </span>
                                                </td>
                                                <td>
                                                    {item.fissionStatus && item.fissionStatus !== 'none' ? (
                                                        <FissionStatusTag status={item.fissionStatus} />
                                                    ) : item.status === 'collected' ? (
                                                        <FissionStatusTag status="none" />
                                                    ) : (
                                                        <span className="ada-muted">-</span>
                                                    )}
                                                    {item.fissionStatus === 'fissioning' && item.fissionTarget && (
                                                        <div
                                                            className={`ada-fission-progress ${item.fissionRequestCancel ? 'is-cancelling' : ''}`}
                                                            title={
                                                                item.fissionRequestCancel
                                                                    ? '已申请取消，将在最近一个商品裂变完成后终止任务'
                                                                    : undefined
                                                            }
                                                        >
                                                            已裂变 {item.fissionDone || 0}/{item.fissionTarget}
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    {childCount > 0 ? (
                                                        <button
                                                            type="button"
                                                            className="ada-link-btn"
                                                            onClick={() => openFissionByParent(item.id)}
                                                        >
                                                            {childCount} 个 ›
                                                        </button>
                                                    ) : (
                                                        <span className="ada-muted">0</span>
                                                    )}
                                                </td>
                                                <td>
                                                    {publishedCount > 0 ? (
                                                        <button
                                                            type="button"
                                                            className="ada-link-btn"
                                                            onClick={() => openFissionByParent(item.id, 'published')}
                                                        >
                                                            {publishedCount} 个 ›
                                                        </button>
                                                    ) : (
                                                        <span className="ada-muted">0</span>
                                                    )}
                                                </td>
                                                <td>
                                                    {waterlineApplicable ? (
                                                        <span
                                                            className={`ada-waterline ${belowWaterline ? 'is-low' : ''}`}
                                                            title={
                                                                belowWaterline
                                                                    ? `低于水位线 ${effectiveWaterline}，建议增加裂变`
                                                                    : `水位正常，当前水位线 ${effectiveWaterline}`
                                                            }
                                                        >
                                                            {waterlineRemaining}/{effectiveWaterline}
                                                        </span>
                                                    ) : (
                                                        <span className="ada-muted">-</span>
                                                    )}
                                                </td>
                                                <td>{item.firstCollectedAt || item.collectedAt || '-'}</td>
                                                <td>{item.collectedAt || '-'}</td>
                                                <td className="ada-mono" title={pre ? undefined : `共采集 ${item.collectVersion || 1} 次`}>
                                                    {pre ? '-' : `v${item.collectVersion || 1}`}
                                                </td>
                                                <td className="is-right">
                                                    <span className="ada-row-actions">
                                                        {(item.status === 'pending' || item.status === 'failed') && (
                                                            <button
                                                                type="button"
                                                                className="ada-row-btn is-primary"
                                                                onClick={() => {
                                                                    startCollect([item.id]);
                                                                    setSelectedIds((prev) => prev.filter((id) => id !== item.id));
                                                                }}
                                                            >
                                                                {item.status === 'failed' ? '重新采集' : '采集'}
                                                            </button>
                                                        )}
                                                        {item.status === 'collected' &&
                                                            item.fissionStatus !== 'fissioning' &&
                                                            item.fissionStatus !== 'queuing' && (
                                                            <button
                                                                type="button"
                                                                className="ada-row-btn is-primary"
                                                                onClick={() => startCollect([item.id])}
                                                            >
                                                                重新采集
                                                            </button>
                                                        )}
                                                        {canFissionItem(item) && (
                                                            <button
                                                                type="button"
                                                                className="ada-row-btn is-warning"
                                                                onClick={() => openFissionDialog([item.id])}
                                                            >
                                                                裂变
                                                            </button>
                                                        )}
                                                        {item.fissionStatus === 'fissioning' && (
                                                            <button
                                                                type="button"
                                                                className="ada-row-btn is-danger"
                                                                onClick={() => setCancelFissionId(item.id)}
                                                            >
                                                                取消裂变
                                                            </button>
                                                        )}
                                                        <button
                                                            type="button"
                                                            className="ada-row-btn"
                                                            onClick={() => setDetailId(item.id)}
                                                        >
                                                            查看
                                                        </button>
                                                        {(item.status === 'pending' ||
                                                            (item.status === 'failed' && !item.collectVersion)) && (
                                                            <button
                                                                type="button"
                                                                className="ada-row-btn is-danger"
                                                                onClick={() =>
                                                                    setDeleteTarget({
                                                                        pool: 'collection',
                                                                        id: item.id,
                                                                        label: item.title || item.link,
                                                                    })
                                                                }
                                                            >
                                                                删除
                                                            </button>
                                                        )}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            total={filteredCollection.length}
                            page={collectionCurrentPage}
                            pageSize={collectionPageSize}
                            onPageChange={setCollectionPage}
                            onPageSizeChange={(size) => {
                                setCollectionPageSize(size);
                                setCollectionPage(1);
                            }}
                        />
                    </>
                ) : (
                    <>
                        <div className="ada-filter" data-annotation-id="adb-filters">
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">裂变状态</span>
                                <select
                                    className="ada-select"
                                    style={{ width: 130 }}
                                    value={fissionResultFilter}
                                    onChange={(event) => setFissionResultFilter(event.target.value)}
                                >
                                    <option value="">全部</option>
                                    <option value="queuing">排队中</option>
                                    <option value="processing">裂变中</option>
                                    <option value="success">裂变成功</option>
                                    <option value="partial">裂变异常</option>
                                    <option value="failed">裂变失败</option>
                                </select>
                            </label>
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">刊登状态</span>
                                <select className="ada-select" style={{ width: 120 }} value={publishFilter} onChange={(event) => setPublishFilter(event.target.value)}>
                                    <option value="">全部</option>
                                    <option value="unpublished">未刊登</option>
                                    <option value="publishing">刊登中</option>
                                    <option value="failed">刊登失败</option>
                                    <option value="published">已刊登</option>
                                </select>
                            </label>
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">类目</span>
                                <CategoryCascader
                                    options={categoryOptions}
                                    value={fissionCategory}
                                    onChange={setFissionCategory}
                                />
                            </label>
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">租户</span>
                                <select className="ada-select" style={{ width: 140 }} value={publisherFilter} onChange={(event) => setPublisherFilter(event.target.value)}>
                                    <option value="">全部</option>
                                    {publisherOptions.map(([id, name]) => (
                                        <option key={id} value={id}>
                                            {name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">关键词</span>
                                <input
                                    className="ada-input"
                                    style={{ width: 220 }}
                                    placeholder="商品标题 / IC / 父商品IC / 店铺名"
                                    value={fissionKeyword}
                                    onChange={(event) => setFissionKeyword(event.target.value)}
                                />
                            </label>
                            <button
                                type="button"
                                className="ada-btn ada-btn-sm"
                                onClick={() => {
                                    setFissionResultFilter('');
                                    setPublishFilter('');
                                    setFissionCategory([]);
                                    setPublisherFilter('');
                                    setFissionKeyword('');
                                }}
                            >
                                重置
                            </button>
                            <div className="ada-filter-actions">
                                <button
                                    type="button"
                                    className={`ada-btn ada-btn-sm ${selectedRetryItems.length === 0 ? 'is-disabled' : ''}`}
                                    aria-disabled={selectedRetryItems.length === 0}
                                    onClick={() => {
                                        if (selectedRetryItems.length === 0) return;
                                        setRetryTargets(selectedRetryItems.map((item) => item.id));
                                    }}
                                >
                                    <RotateCw size={13} /> 批量重新裂变
                                    <HelpTip text="仅对刊登失败、裂变异常、裂变失败的商品生效；刊登失败的商品重新排队裂变，其余只重新执行失败的规则项。" />
                                </button>
                            </div>
                        </div>

                        <div className="ada-table-wrap">
                            <table className="ada-table is-compact" style={{ minWidth: 1340 }}>
                                <colgroup>
                                    <col style={{ width: 40 }} />
                                    <col style={{ width: 240 }} />
                                    <col style={{ width: 170 }} />
                                    <col style={{ width: 140 }} />
                                    <col style={{ width: 200 }} />
                                    <col style={{ width: 150 }} />
                                    <col style={{ width: 240 }} />
                                </colgroup>
                                <thead>
                                    <tr>
                                        <th className="ada-th-check">
                                            <input
                                                type="checkbox"
                                                className="ada-checkbox"
                                                checked={allRetryableSelected}
                                                disabled={retryableFiltered.length === 0}
                                                ref={(el) => {
                                                    if (el) {
                                                        el.indeterminate =
                                                            someRetryableSelected && !allRetryableSelected;
                                                    }
                                                }}
                                                onChange={toggleAllRetryable}
                                                title="全选当前筛选下可重新裂变的商品"
                                            />
                                        </th>
                                        <th>商品信息</th>
                                        <th>类目</th>
                                        <th>
                                            裂变状态
                                            <HelpTip text={'裂变成功：全部裂变规则处理完成\n裂变异常：部分裂变规则未生效\n裂变失败：全部规则未生效，内容与采集池完全一致。'} />
                                        </th>
                                        <th data-annotation-id="adb-publish-states">
                                            刊登
                                            <HelpTip text={'刊登中：已提交刊登，正在敦煌平台审核。\n刊登失败：审核未通过，显示失败原因；平台更换链接后重新排队裂变，完成后回到未刊登。\n已刊登：审核通过并成功上架，列表保留刊登成功时的信息快照，之后商户重新编辑或下架不影响这里。'} />
                                        </th>
                                        <th>更新时间</th>
                                        <th className="is-right">
                                            操作
                                            <HelpTip text="仅未刊登（含刊登失败）的裂变商品可删除。" />
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredFission.length === 0 && (
                                        <tr>
                                            <td colSpan={7}>
                                                <EmptyState
                                                    title={fissionItems.length === 0 ? '裂变池暂无商品' : '没有符合条件的商品'}
                                                    desc={fissionItems.length === 0 ? '采集池商品裂变后，子商品会进入这里。' : undefined}
                                                />
                                            </td>
                                        </tr>
                                    )}
                                    {pagedFission.map((item) => {
                                        const parent = parentMap.get(item.parentId);
                                        const productLink = item.published ? item.onlineUrl : undefined;
                                        return (
                                            <tr key={item.id} className={selectedFissionIds.includes(item.id) ? 'is-selected' : ''}>
                                                <td className="ada-td-check">
                                                    <input
                                                        type="checkbox"
                                                        className="ada-checkbox"
                                                        checked={selectedFissionIds.includes(item.id)}
                                                        disabled={!canRetryFission(item)}
                                                        onChange={() => toggleFissionSelected(item.id)}
                                                        title={
                                                            item.processing
                                                                ? '裂变中，暂不可操作'
                                                                : canRetryFission(item)
                                                                  ? '选择重新裂变'
                                                                  : '裂变成功，无需重新裂变'
                                                        }
                                                    />
                                                </td>
                                                <td>
                                                    <div className="ada-product-cell">
                                                        <Thumb hue={item.imageHue} />
                                                        <div className="ada-product-text">
                                                            {productLink ? (
                                                                <a
                                                                    className="ada-product-link"
                                                                    href={productLink}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                >
                                                                    {item.title}
                                                                </a>
                                                            ) : (
                                                                <div className="ada-strong">{item.title}</div>
                                                            )}
                                                            <div className="ada-muted ada-mono">
                                                                {item.published ? item.productId : '-'}
                                                            </div>
                                                            <div className="ada-muted">父商品：{parent?.productId || item.parentId}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="ada-category-path">{buildCategoryPath(item.category)}</td>
                                                <td>
                                                    {item.queued ? (
                                                        <Tag tone="info">排队中</Tag>
                                                    ) : item.processing ? (
                                                        <Tag tone="warning">
                                                            <Loader2 size={11} className="ada-spin" />
                                                            裂变中
                                                        </Tag>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="ada-status-btn"
                                                            title="查看裂变规则执行结果"
                                                            onClick={() => setRuleResultId(item.id)}
                                                        >
                                                            <Tag tone={fissionResultMeta[item.fissionResult || 'success'].tone}>
                                                                {fissionResultMeta[item.fissionResult || 'success'].label}
                                                                <span className="ada-status-caret" aria-hidden>
                                                                    ›
                                                                </span>
                                                            </Tag>
                                                        </button>
                                                    )}
                                                </td>
                                                <td>
                                                    {item.processing ? (
                                                        <span className="ada-muted">-</span>
                                                    ) : item.publishing ? (
                                                        <>
                                                            <Tag tone="primary">刊登中</Tag>
                                                            <div className="ada-muted">
                                                                {[item.publisherName, item.storeName]
                                                                    .filter(Boolean)
                                                                    .join(' · ') || '-'}
                                                            </div>
                                                        </>
                                                    ) : item.publishFailed ? (
                                                        <>
                                                            <Tag tone="danger">刊登失败</Tag>
                                                            <div className="ada-muted">
                                                                {item.publishFailReason || '平台审核未通过'}
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Tag tone={item.published ? 'success' : 'info'}>{item.published ? '已刊登' : '未刊登'}</Tag>
                                                            {(item.publisherName || item.storeName) && (
                                                                <div className="ada-muted">
                                                                    {[item.publisherName, item.storeName]
                                                                        .filter(Boolean)
                                                                        .join(' · ')}
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </td>
                                                <td>{item.processing ? '-' : updateTime(item)}</td>
                                                <td className="is-right">
                                                    {item.processing ? (
                                                        <span className="ada-muted">
                                                            {item.queued ? '排队中，暂不可操作' : '裂变中，暂不可操作'}
                                                        </span>
                                                    ) : (
                                                        <span className="ada-row-actions">
                                                            {canRetryFission(item) && (
                                                                <button
                                                                    type="button"
                                                                    className="ada-row-btn is-warning"
                                                                    onClick={() => setRetryTargets([item.id])}
                                                                >
                                                                    重新裂变
                                                                </button>
                                                            )}
                                                            <button type="button" className="ada-row-btn" onClick={() => setFissionDetailId(item.id)}>
                                                                查看
                                                            </button>
                                                            <button type="button" className="ada-row-btn" onClick={() => setLogId(item.id)}>
                                                                日志
                                                            </button>
                                                            {!item.published && !item.publishing && (
                                                                <button
                                                                    type="button"
                                                                    className="ada-row-btn is-danger"
                                                                    onClick={() =>
                                                                        setDeleteTarget({
                                                                            pool: 'fission',
                                                                            id: item.id,
                                                                            label: item.title,
                                                                        })
                                                                    }
                                                                >
                                                                    删除
                                                                </button>
                                                            )}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            total={filteredFission.length}
                            page={fissionCurrentPage}
                            pageSize={fissionPageSize}
                            onPageChange={setFissionPage}
                            onPageSizeChange={(size) => {
                                setFissionPageSize(size);
                                setFissionPage(1);
                            }}
                        />
                    </>
                )}
            </section>

            <LinkImportDialog
                open={importOpen}
                title={`导入商品链接 · ${batch.name}`}
                existingLinks={collectionItems.map((item) => item.link)}
                onClose={() => setImportOpen(false)}
                onSubmit={(links) => {
                    dispatch({ type: 'IMPORT_LINKS', batchId: batch.id, links });
                    toast(`已导入 ${links.length} 条链接`);
                }}
            />

            <FissionDialog
                open={fissionDialogIds !== null}
                targets={fissionDialogTargets}
                onClose={() => setFissionDialogIds(null)}
                onConfirm={confirmFission}
            />

            <Dialog
                open={cancelFissionItem !== null}
                title="取消裂变"
                width={460}
                onClose={() => setCancelFissionId(null)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setCancelFissionId(null)}>
                            继续裂变
                        </button>
                        <button
                            type="button"
                            className="ada-btn ada-btn-danger"
                            onClick={() => {
                                if (cancelFissionItem) {
                                    dispatch({ type: 'CANCEL_FISSION', ids: [cancelFissionItem.id] });
                                }
                                setCancelFissionId(null);
                            }}
                        >
                            确认取消
                        </button>
                    </>
                }
            >
                {cancelFissionItem && (
                    <div className="ada-confirm-text">将在最近一个商品裂变完成后终止任务。</div>
                )}
            </Dialog>


            <Dialog
                open={deleteTarget !== null}
                title="删除商品"
                width={460}
                onClose={() => setDeleteTarget(null)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setDeleteTarget(null)}>
                            取消
                        </button>
                        <button type="button" className="ada-btn ada-btn-danger" onClick={confirmDelete}>
                            删除
                        </button>
                    </>
                }
            >
                {deleteTarget && (
                    <div className="ada-stack">
                        <div className="ada-confirm-text">确认删除该商品？删除后不可恢复。</div>
                        <div className="ada-muted">{deleteTarget.label}</div>
                    </div>
                )}
            </Dialog>

            <Dialog
                open={detailId !== null || fissionDetailId !== null}
                title={
                    detailKind === 'fission'
                        ? fissionDetail
                            ? `裂变商品详情 · ${fissionDetail.title}`
                            : '裂变商品详情'
                        : detailItem
                          ? detailPre
                              ? detailItem.status === 'failed'
                                  ? '商品详情 · 采集失败'
                                  : detailItem.status === 'queued'
                                    ? '商品详情 · 排队中'
                                    : detailItem.status === 'collecting'
                                      ? '商品详情 · 采集中'
                                      : '商品详情 · 未采集'
                              : `采集商品详情 · ${detailItem.productId}`
                          : '采集商品详情'
                }
                width={detailPre ? 620 : 1080}
                onClose={closeDetail}
                footer={
                    detailKind === 'collection' &&
                    detailItem &&
                    !detailPre &&
                    detailItem.status === 'collected' &&
                    detailItem.fissionStatus !== 'fissioning' &&
                    detailItem.fissionStatus !== 'queuing' ? (
                        <>
                            <button type="button" className="ada-btn" onClick={closeDetail}>
                                关闭
                            </button>
                            <button
                                type="button"
                                className="ada-btn ada-btn-primary"
                                onClick={() => startCollect([detailItem.id])}
                            >
                                重新采集
                            </button>
                        </>
                    ) : (
                        <button type="button" className="ada-btn" onClick={closeDetail}>
                            关闭
                        </button>
                    )
                }
            >
                {detailItem && (
                    <div className="ada-stack ada-detail-dialog">
                        <div className="ada-product-head">
                            <button
                                type="button"
                                className="ada-thumb-btn"
                                aria-label="查看大图"
                                onClick={() =>
                                    setPreviewImage({
                                        hue: detailItem.imageHue ?? 0,
                                        label: detailItem.title || '商品主图',
                                        placeholder: detailPre,
                                    })
                                }
                            >
                                <Thumb hue={detailItem.imageHue} size={72} placeholder={detailPre} />
                            </button>
                            <div>
                                <div className="ada-detail-title">
                                    {detailPre
                                        ? detailItem.status === 'collecting'
                                            ? '采集中商品'
                                            : detailItem.status === 'queued'
                                              ? '排队中商品'
                                              : detailItem.status === 'failed'
                                                ? '采集失败商品'
                                                : '未采集'
                                        : detailItem.title}
                                </div>
                                {detailKind === 'fission' ? (
                                    <div className="ada-muted ada-mono">
                                        {fissionDetail?.published ? fissionDetail.productId : '-'}
                                    </div>
                                ) : (
                                    !detailPre && <div className="ada-muted ada-mono">{detailItem.productId}</div>
                                )}
                                <div className="ada-tag-row">
                                    {detailKind === 'fission' && fissionDetail ? (
                                        <>
                                            <Tag
                                                tone={
                                                    fissionResultMeta[fissionDetail.fissionResult || 'success']
                                                        .tone
                                                }
                                            >
                                                {
                                                    fissionResultMeta[fissionDetail.fissionResult || 'success']
                                                        .label
                                                }
                                            </Tag>
                                            <Tag
                                                tone={
                                                    fissionDetail.published
                                                        ? 'success'
                                                        : fissionDetail.publishing
                                                          ? 'primary'
                                                          : fissionDetail.publishFailed
                                                            ? 'danger'
                                                            : 'info'
                                                }
                                            >
                                                {fissionDetail.published
                                                    ? '已刊登'
                                                    : fissionDetail.publishing
                                                      ? '刊登中'
                                                      : fissionDetail.publishFailed
                                                        ? '刊登失败'
                                                        : '未刊登'}
                                            </Tag>
                                        </>
                                    ) : (
                                        <>
                                            <CollectionStatusTag status={detailItem.status} />
                                            {!detailPre && (
                                                <FissionStatusTag status={detailItem.fissionStatus ?? 'none'} />
                                            )}
                                            {!detailPre && (
                                                <Tag tone="muted">采集版本 v{detailItem.collectVersion || 1}</Tag>
                                            )}
                                            {!detailPre && <Tag tone="info">敦煌网</Tag>}
                                        </>
                                    )}
                                </div>
                                {detailKind === 'fission' && fissionDetail && (
                                    <div className="ada-muted">
                                        父商品：{fissionDetailParent?.productId || fissionDetail.parentId}
                                        {fissionDetail.published && fissionDetail.storeName
                                            ? ` · 店铺：${fissionDetail.storeName}`
                                            : ''}
                                        {fissionDetail.publishing
                                            ? ` · 刊登中：${[fissionDetail.publisherName, fissionDetail.storeName]
                                                  .filter(Boolean)
                                                  .join(' · ')}`
                                            : ''}
                                        {fissionDetail.publishFailed
                                            ? ` · 刊登失败：${fissionDetail.publishFailReason || '平台审核未通过'}`
                                            : ''}
                                    </div>
                                )}
                            </div>
                        </div>

                        {!detailPre && (detailItem.status === 'queued' || detailItem.status === 'collecting') && (
                            <div className="ada-hint-box">
                                {detailItem.status === 'queued'
                                    ? '已加入重新采集队列，完成后会更新采集结果和版本号。'
                                    : '正在重新采集，完成后会更新采集结果和版本号。'}
                            </div>
                        )}

                        {detailPre || !detailData ? (
                            <div className="ada-review-block">
                                <div className="ada-compare-row">
                                    <span className="ada-kv-label">商品链接</span>
                                    <a className="ada-link-text" href={detailItem.link} target="_blank" rel="noreferrer">
                                        {detailItem.link}
                                    </a>
                                </div>
                                {detailItem.status === 'failed' && (
                                    <div className="ada-fail-text">失败原因：{detailItem.failReason || '未知原因'}</div>
                                )}
                                <div className="ada-hint-box">
                                    {detailItem.status === 'collecting'
                                        ? '正在采集中，完成后会补充主图、标题、类目、价格和 SKU 信息。'
                                        : detailItem.status === 'queued'
                                          ? '当前采集任务较多，已加入采集队列；前面的任务完成后会自动进入采集。'
                                          : detailItem.status === 'failed'
                                            ? canEditLink(detailItem)
                                                ? '首次采集失败，可能是链接有误；可修改商品链接后重新采集，或直接用原链接重试。'
                                                : '该商品已有成功采集记录，本次失败可排除链接问题；仅支持直接用原链接重新采集。'
                                            : '采集完成前仅展示商品链接，主图、标题、类目等信息暂为占位。'}
                                </div>
                                {detailItem.status === 'failed' ? (
                                    <div className="ada-inline-actions">
                                        {canEditLink(detailItem) && (
                                            <button type="button" className="ada-btn" onClick={() => openLinkEdit(detailItem.id)}>
                                                修改链接
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className="ada-btn ada-btn-primary"
                                            onClick={() => startCollect([detailItem.id])}
                                        >
                                            重新采集
                                        </button>
                                    </div>
                                ) : detailItem.status === 'pending' ? (
                                    <div className="ada-inline-actions">
                                        <button type="button" className="ada-btn" onClick={() => openLinkEdit(detailItem.id)}>
                                            修改链接
                                        </button>
                                        <button
                                            type="button"
                                            className="ada-btn ada-btn-primary"
                                            onClick={() => startCollect([detailItem.id])}
                                        >
                                            开始采集
                                        </button>
                                    </div>
                                ) : null}
                            </div>
                        ) : (
                            <>
                                <div className="ada-tabs ada-detail-anchor">
                                    {([
                                        { key: 'basic', label: '基本信息' },
                                        { key: 'attributes', label: '产品属性', count: detailData.attributes.length },
                                        { key: 'keywords', label: '关键词', count: detailData.keywords.length },
                                        { key: 'short', label: '短描述' },
                                        { key: 'videos', label: '视频', count: detailData.videos.length },
                                        { key: 'mainImages', label: '主图', count: detailData.images.length },
                                        { key: 'price', label: '起订与阶梯价' },
                                        { key: 'specs', label: '规格', count: detailData.specs.length },
                                        { key: 'skus', label: 'SKU', count: detailData.skus.length },
                                        { key: 'sizeChart', label: '尺码表' },
                                        { key: 'description', label: '图文详情' },
                                    ] as { key: string; label: string; count?: number }[]).map((section) => (
                                        <button
                                            key={section.key}
                                            type="button"
                                            className={`ada-tab ${detailTab === section.key ? 'is-active' : ''}`}
                                            onClick={() => scrollToDetailSection(section.key)}
                                        >
                                            {section.label}
                                            {section.count != null && (
                                                <span className="ada-tab-count">{section.count}</span>
                                            )}
                                        </button>
                                    ))}
                                </div>

                                <div className="ada-detail-section">
                                        <div className="ada-detail-info" data-detail-section="basic">
                                            <div className="ada-detail-info-row">
                                                <span>主编码</span>
                                                <strong>{detailItem.productId}</strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>敦煌 Item Code</span>
                                                <strong>{detailData.itemCode}</strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>来源平台</span>
                                                <strong>{detailData.source}</strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>类目 ID</span>
                                                <strong>{detailData.categoryId}</strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>类目名称</span>
                                                <strong>{detailItem.category}</strong>
                                            </div>
                                            <div className="ada-detail-info-row is-wide">
                                                <span>类目路径</span>
                                                <strong>{detailData.categoryPath}</strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>币种 / 语种</span>
                                                <strong>
                                                    {detailData.currency} / {detailData.language}
                                                </strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>起订量</span>
                                                <strong>{detailData.moq}</strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>价格区间</span>
                                                <strong>
                                                    ${detailData.priceRange} {detailData.currency}
                                                </strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>产品重量</span>
                                                <strong>{detailData.weight}</strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>包装尺寸</span>
                                                <strong>{detailData.packageSize}</strong>
                                            </div>
                                            <div className="ada-detail-info-row">
                                                <span>{detailKind === 'fission' ? '生成时间' : '首次采集时间'}</span>
                                                <strong>{detailItem.firstCollectedAt || detailItem.collectedAt}</strong>
                                            </div>
                                            {detailKind !== 'fission' && (
                                                <>
                                                    <div className="ada-detail-info-row">
                                                        <span>最新采集时间</span>
                                                        <strong>{detailItem.collectedAt}</strong>
                                                    </div>
                                                    <div className="ada-detail-info-row">
                                                        <span>采集版本</span>
                                                        <strong>
                                                            v{detailItem.collectVersion || 1}（共采集{' '}
                                                            {detailItem.collectVersion || 1} 次）
                                                        </strong>
                                                    </div>
                                                </>
                                            )}
                                            <div className="ada-detail-info-row is-wide">
                                                <span>{detailKind === 'fission' ? '来源链接' : '采集网址'}</span>
                                                <a
                                                    className="ada-link-text"
                                                    href={detailItem.link}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    {detailItem.link}
                                                </a>
                                            </div>
                                            <div className="ada-detail-info-row is-wide">
                                                <span>商品标题</span>
                                                <strong>{detailItem.title}</strong>
                                            </div>
                                        </div>

                                        <div className="ada-review-block" data-detail-section="attributes">
                                            <div className="ada-compare-title">
                                                产品属性
                                                <span className="ada-title-count">{detailData.attributes.length}</span>
                                            </div>
                                            <div className="ada-attr-grid">
                                                {detailData.attributes.map((attr) => (
                                                    <div key={attr.name} className="ada-attr-item">
                                                        <span>{attr.name}</span>
                                                        <strong>{attr.value}</strong>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="ada-review-block" data-detail-section="keywords">
                                            <div className="ada-compare-title">
                                                关键词
                                                <span className="ada-title-count">{detailData.keywords.length}</span>
                                            </div>
                                            <div className="ada-tag-row">
                                                {detailData.keywords.map((keyword) => (
                                                    <Tag key={keyword} tone="info">
                                                        {keyword}
                                                    </Tag>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="ada-review-block" data-detail-section="short">
                                            <div className="ada-compare-title">短描述</div>
                                            <ul className="ada-short-desc">
                                                {detailData.shortDescription.map((line) => (
                                                    <li key={line}>{line}</li>
                                                ))}
                                            </ul>
                                        </div>

                                        {detailKind === 'collection' && detailItem.fissionStatus === 'fissioned' && (
                                            <div className="ada-review-block">
                                                <div className="ada-compare-row">
                                                    <span className="ada-kv-label">已裂变</span>
                                                    {fissionItems.filter((child) => child.parentId === detailItem.id).length}{' '}
                                                    个商品
                                                </div>
                                                <button
                                                    type="button"
                                                    className="ada-btn ada-btn-sm"
                                                    onClick={() => {
                                                        openFissionByParent(detailItem.id);
                                                        setDetailId(null);
                                                    }}
                                                >
                                                    查看裂变商品
                                                </button>
                                            </div>
                                        )}

                                </div>

                                <div className="ada-detail-section">
                                        <div className="ada-review-block" data-detail-section="videos">
                                            <div className="ada-compare-title">
                                                视频
                                                <span className="ada-title-count">{detailData.videos.length}</span>
                                            </div>
                                            <div className="ada-video-grid">
                                                {detailData.videos.map((video) => (
                                                    <div className="ada-video-card" key={video.name}>
                                                        <button
                                                            type="button"
                                                            className="ada-video-poster"
                                                            aria-label={`播放 ${video.name}`}
                                                            style={{
                                                                background: `linear-gradient(135deg, hsl(${video.hue} 42% 78%), hsl(${(video.hue + 32) % 360} 40% 48%))`,
                                                            }}
                                                            onClick={() => openVideoPreview(video)}
                                                        >
                                                            <span className="ada-video-play">
                                                                <Play size={18} fill="currentColor" />
                                                            </span>
                                                        </button>
                                                        <div className="ada-video-info">
                                                            <div className="ada-video-name" title={video.name}>
                                                                {video.name}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="ada-review-block" data-detail-section="mainImages">
                                            <div className="ada-compare-title">
                                                主图
                                                <span className="ada-title-count">{detailData.images.length}</span>
                                            </div>
                                            <div className="ada-gallery">
                                                {detailData.images.map((image, index) => (
                                                    <div className="ada-gallery-item" key={`main-${index}`}>
                                                        <button
                                                            type="button"
                                                            className="ada-thumb-btn"
                                                            aria-label={`查看主图 ${index + 1}`}
                                                            onClick={() =>
                                                                setPreviewImage({
                                                                    hue: image.hue,
                                                                    label: `主图 ${index + 1} · ${image.size}`,
                                                                })
                                                            }
                                                        >
                                                            <Thumb hue={image.hue} size={124} />
                                                        </button>
                                                        <span>主图 {index + 1}</span>
                                                        <span className="ada-muted">{image.size}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                </div>

                                <div className="ada-detail-section">
                                        <div className="ada-review-block" data-detail-section="price">
                                            <div className="ada-compare-title">起订量与阶梯价</div>
                                            <div className="ada-price-tiers">
                                                {detailData.priceTiers.map((tier) => (
                                                    <div className="ada-price-tier" key={tier.qty}>
                                                        <span>{tier.qty}</span>
                                                        <strong>${fmt(tier.price)}</strong>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="ada-muted">
                                                起订量 {detailData.moq}；币种 {detailData.currency}
                                            </div>
                                        </div>
                                        <div className="ada-review-block" data-detail-section="specs">
                                            <div className="ada-compare-title">
                                                规格
                                                <span className="ada-title-count">{detailData.specs.length}</span>
                                            </div>
                                            {detailData.specs.map((spec) => (
                                                <div className="ada-spec-row" key={spec.name}>
                                                    <span className="ada-kv-label">{spec.name}</span>
                                                    <div className="ada-spec-values">
                                                        {spec.values.map((value) => (
                                                            <div className="ada-spec-value" key={value.label}>
                                                                <button
                                                                    type="button"
                                                                    className="ada-thumb-btn"
                                                                    aria-label={`查看${spec.name} ${value.label}图片`}
                                                                    onClick={() =>
                                                                        setPreviewImage({
                                                                            hue: value.hue ?? 0,
                                                                            label: `${spec.name} ${value.label}`,
                                                                            placeholder: value.hue == null,
                                                                        })
                                                                    }
                                                                >
                                                                    <Thumb
                                                                        hue={value.hue ?? 0}
                                                                        size={32}
                                                                        placeholder={value.hue == null}
                                                                    />
                                                                </button>
                                                                <span>{value.label}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="ada-review-block" data-detail-section="skus">
                                            <div className="ada-compare-title">
                                                SKU
                                                <span className="ada-title-count">{detailData.skus.length}</span>
                                            </div>
                                            <div className="ada-table-wrap">
                                                <table className="ada-table is-compact" style={{ minWidth: detailKind === 'fission' ? 960 : 760 }}>
                                                    <colgroup>
                                                        <col style={{ width: 58 }} />
                                                        <col style={{ width: 100 }} />
                                                        <col style={{ width: 90 }} />
                                                        <col style={{ width: 130 }} />
                                                        <col style={{ width: 80 }} />
                                                        <col style={{ width: 90 }} />
                                                        {detailKind === 'fission' && (
                                                            <>
                                                                <col style={{ width: 90 }} />
                                                                <col style={{ width: 90 }} />
                                                            </>
                                                        )}
                                                        <col style={{ width: 90 }} />
                                                    </colgroup>
                                                    <thead>
                                                        <tr>
                                                            <th>图片</th>
                                                            <th>颜色</th>
                                                            <th>尺寸</th>
                                                            <th>SKU编码</th>
                                                            <th className="is-right">库存</th>
                                                            <th className="is-right">{detailKind === 'fission' ? '采集价格' : '价格'}</th>
                                                            {detailKind === 'fission' && (
                                                                <>
                                                                    <th className="is-right">裂变价格</th>
                                                                    <th className="is-right">刊登价格</th>
                                                                </>
                                                            )}
                                                            <th className="is-right">重量</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {detailData.skus.map((sku) => (
                                                            <tr key={sku.skuCode}>
                                                                <td>
                                                                    <button
                                                                        type="button"
                                                                        className="ada-thumb-btn"
                                                                        aria-label="查看SKU图片"
                                                                        onClick={() =>
                                                                            setPreviewImage({
                                                                                hue: sku.hue,
                                                                                label: `${sku.color} ${sku.size}`,
                                                                            })
                                                                        }
                                                                    >
                                                                        <Thumb hue={sku.hue} size={34} />
                                                                    </button>
                                                                </td>
                                                                <td>{sku.color}</td>
                                                                <td>{sku.size}</td>
                                                                <td className="ada-mono">{sku.skuCode}</td>
                                                                <td className="is-right">{fmt(sku.stock)}</td>
                                                                <td className="is-right">${fmt(sku.price)}</td>
                                                                {detailKind === 'fission' && (
                                                                    <>
                                                                        <td className="is-right">${fmt(calcFissionPrice(sku.price))}</td>
                                                                        <td className="is-right">
                                                                            {fissionDetail?.published
                                                                                ? `$${fmt(calcPublishPrice(sku.price))}`
                                                                                : '-'}
                                                                        </td>
                                                                    </>
                                                                )}
                                                                <td className="is-right">{sku.weight} KG</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                        <div className="ada-review-block" data-detail-section="sizeChart">
                                            <div className="ada-compare-title">尺码表</div>
                                            <div className="ada-size-chart-wrap">
                                                <div className="ada-size-chart-title">
                                                    商品尺码表 · {detailData.source}
                                                </div>
                                                <table className="ada-size-chart">
                                                    <thead>
                                                        <tr>
                                                            {detailData.sizeChart.columns.map((column) => (
                                                                <th key={column}>{column}</th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {detailData.sizeChart.rows.map((row) => (
                                                            <tr key={row.label}>
                                                                <td>{row.label}</td>
                                                                {row.values.map((value, index) => (
                                                                    <td key={index}>{value}</td>
                                                                ))}
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                        <div className="ada-review-block" data-detail-section="description">
                                            <div className="ada-compare-title">图文详情</div>
                                            <div className="ada-rich-content">
                                                {detailParagraphs.map((line, index) => {
                                                    const match = line.match(/^【(.+?)】(.*)$/);
                                                    const image = detailData.detailImages[index];
                                                    return (
                                                        <React.Fragment key={`paragraph-${index}`}>
                                                            <div className="ada-rich-paragraph">
                                                                {match ? (
                                                                    <>
                                                                        <div className="ada-rich-heading">{match[1]}</div>
                                                                        <div>{match[2]}</div>
                                                                    </>
                                                                ) : (
                                                                    line
                                                                )}
                                                            </div>
                                                            {image && (
                                                                <div
                                                                    className="ada-rich-image"
                                                                    role="button"
                                                                    tabIndex={0}
                                                                    onClick={() =>
                                                                        setPreviewImage({
                                                                            hue: image.hue,
                                                                            label: `详情图 ${index + 1}`,
                                                                        })
                                                                    }
                                                                    onKeyDown={(event) => {
                                                                        if (event.key === 'Enter' || event.key === ' ') {
                                                                            setPreviewImage({
                                                                                hue: image.hue,
                                                                                label: `详情图 ${index + 1}`,
                                                                            });
                                                                        }
                                                                    }}
                                                                    style={{
                                                                        background: `linear-gradient(135deg, hsl(${image.hue} 46% 92%), hsl(${(image.hue + 28) % 360} 44% 80%))`,
                                                                    }}
                                                                >
                                                                </div>
                                                            )}
                                                        </React.Fragment>
                                                    );
                                                })}
                                                {detailData.detailImages
                                                    .slice(detailParagraphs.length)
                                                    .map((image, index) => (
                                                        <div
                                                            className="ada-rich-image"
                                                            key={`detail-image-${index}`}
                                                            role="button"
                                                            tabIndex={0}
                                                            onClick={() =>
                                                                setPreviewImage({
                                                                    hue: image.hue,
                                                                    label: `详情图 ${detailParagraphs.length + index + 1}`,
                                                                })
                                                            }
                                                            onKeyDown={(event) => {
                                                                if (event.key === 'Enter' || event.key === ' ') {
                                                                    setPreviewImage({
                                                                        hue: image.hue,
                                                                        label: `详情图 ${detailParagraphs.length + index + 1}`,
                                                                    });
                                                                }
                                                            }}
                                                            style={{
                                                                background: `linear-gradient(135deg, hsl(${image.hue} 46% 92%), hsl(${(image.hue + 28) % 360} 44% 80%))`,
                                                            }}
                                                        >
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </Dialog>

            <Dialog
                open={ruleResultItem !== null}
                title="裂变规则执行结果"
                width={720}
                onClose={() => setRuleResultId(null)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setRuleResultId(null)}>
                            关闭
                        </button>
                        {hasRuleFailures && ruleResultItem && canRetryFission(ruleResultItem) && (
                            <button
                                type="button"
                                className="ada-btn ada-btn-primary"
                                onClick={() => {
                                    if (!ruleResultItem) return;
                                    setRetryTargets([ruleResultItem.id]);
                                }}
                            >
                                重新裂变失败项
                            </button>
                        )}
                    </>
                }
            >
                {ruleResultItem && (
                    <div className="ada-stack">
                        <div className="ada-product-head">
                            <Thumb hue={ruleResultItem.imageHue} size={56} />
                            <div>
                                <div className="ada-detail-title">{ruleResultItem.title}</div>
                                <div className="ada-muted">
                                    父商品：
                                    {parentMap.get(ruleResultItem.parentId)?.productId || ruleResultItem.parentId}
                                </div>
                                <div className="ada-tag-row">
                                    <Tag tone={fissionResultMeta[ruleResultItem.fissionResult || 'success'].tone}>
                                        {fissionResultMeta[ruleResultItem.fissionResult || 'success'].label}
                                    </Tag>
                                </div>
                            </div>
                        </div>
                        <div className="ada-table-wrap">
                            <table className="ada-table is-compact" style={{ minWidth: 660 }}>
                                <colgroup>
                                    <col style={{ width: 280 }} />
                                    <col style={{ width: 100 }} />
                                    <col />
                                </colgroup>
                                <thead>
                                    <tr>
                                        <th>裂变规则</th>
                                        <th>执行结果</th>
                                        <th>失败原因</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ruleResultRows.map((rule) => (
                                        <tr key={rule.key}>
                                            <td>{rule.name}</td>
                                            <td>
                                                {rule.result === 'skipped' ? (
                                                    <Tag tone="muted">未启用</Tag>
                                                ) : rule.result === 'success' ? (
                                                    <Tag tone="success">裂变成功</Tag>
                                                ) : (
                                                    <Tag tone="danger">裂变失败</Tag>
                                                )}
                                            </td>
                                            <td>{rule.result === 'failed' ? rule.reason : '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </Dialog>

            <Dialog
                open={retryTargets !== null}
                title="重新裂变"
                width={460}
                onClose={() => setRetryTargets(null)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setRetryTargets(null)}>
                            取消
                        </button>
                        <button
                            type="button"
                            className="ada-btn ada-btn-primary"
                            onClick={() => {
                                if (!retryTargets) return;
                                const publishFailedIds = retryTargets.filter((id) =>
                                    fissionItems.some((item) => item.id === id && item.publishFailed),
                                );
                                const ruleIds = retryTargets.filter((id) => !publishFailedIds.includes(id));
                                if (publishFailedIds.length) {
                                    dispatch({ type: 'REQUEUE_PUBLISH_FAILED', ids: publishFailedIds });
                                }
                                if (ruleIds.length) {
                                    dispatch({ type: 'RETRY_FISSION_RULES', ids: ruleIds });
                                }
                                toast(`已提交 ${retryTargets.length} 个商品的重新裂变任务`);
                                setSelectedFissionIds((prev) =>
                                    prev.filter((id) => !retryTargets.includes(id)),
                                );
                                setRetryTargets(null);
                                setRuleResultId(null);
                            }}
                        >
                            重新裂变
                        </button>
                    </>
                }
            >
                {retryTargets && (
                    <div className="ada-stack">
                        <div className="ada-confirm-text">
                            刊登失败的商品将重新排队进行裂变；裂变异常或失败的仅重新执行失败的规则项，已成功的规则不会重复执行。
                        </div>
                        <div className="ada-muted">已选 {retryTargets.length} 个商品</div>
                    </div>
                )}
            </Dialog>

            <Drawer
                open={logId !== null}
                title={logItem ? `操作日志 · ${logItem.title}` : '操作日志'}
                width={560}
                onClose={() => setLogId(null)}
                footer={
                    <button type="button" className="ada-btn" onClick={() => setLogId(null)}>
                        关闭
                    </button>
                }
            >
                {logItem && (
                    <div className="ada-stack">
                        <div className="ada-table-wrap">
                            <table className="ada-table is-compact">
                                <colgroup>
                                    <col style={{ width: 130 }} />
                                    <col style={{ width: 100 }} />
                                    <col style={{ width: 110 }} />
                                    <col />
                                </colgroup>
                                <thead>
                                    <tr>
                                        <th>时间</th>
                                        <th>操作</th>
                                        <th>操作人</th>
                                        <th>说明</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {buildFissionLogs(logItem, parentMap.get(logItem.parentId)?.title || logItem.parentId).map(
                                        (log, index) => (
                                            <tr key={`${log.action}-${index}`}>
                                                <td>{log.time}</td>
                                                <td>{log.action}</td>
                                                <td>{log.actor}</td>
                                                <td className="ada-wrap-text">
                                                    {log.detail}
                                                    {log.url && (
                                                        <>
                                                            {' '}
                                                            <a className="ada-link-text" href={log.url} target="_blank" rel="noreferrer">
                                                                查看线上链接
                                                                <ExternalLink size={11} />
                                                            </a>
                                                        </>
                                                    )}
                                                </td>
                                            </tr>
                                        ),
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="ada-muted">
                            日志记录刊登店铺与操作时间；刊登成功后可直接打开线上链接。
                        </div>
                    </div>
                )}
            </Drawer>
            <Dialog
                open={linkEditId !== null}
                title="修改采集链接"
                width={520}
                onClose={() => setLinkEditId(null)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setLinkEditId(null)}>
                            取消
                        </button>
                        <button type="button" className="ada-btn ada-btn-primary" onClick={submitLinkEdit}>
                            {linkEditItem?.status === 'failed' ? '保存并重新采集' : '保存'}
                        </button>
                    </>
                }
            >
                {linkEditItem && (
                    <div className="ada-stack">
                        <Field
                            label="商品链接"
                            required
                            error={linkError}
                            hint={
                                linkEditItem.status === 'failed'
                                    ? '仅支持敦煌（dhgate.com）商品链接；保存后将使用新链接重新进入采集队列。'
                                    : '仅支持敦煌（dhgate.com）商品链接；保存后将更新该商品的采集链接。'
                            }
                        >
                            <input
                                className="ada-input"
                                style={{ width: '100%' }}
                                value={linkDraft}
                                placeholder="https://www.dhgate.com/product/..."
                                onChange={(event) => {
                                    setLinkDraft(event.target.value);
                                    if (linkError) setLinkError('');
                                }}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') submitLinkEdit();
                                }}
                            />
                        </Field>
                        {linkEditItem.status === 'failed' ? (
                            <div className="ada-hint-box">上次失败原因：{linkEditItem.failReason || '未知原因'}</div>
                        ) : (
                            <div className="ada-hint-box">
                                {linkEditItem.status === 'queued' || linkEditItem.status === 'collecting'
                                    ? '该商品正在采集队列中，保存后将使用新链接继续采集。'
                                    : '该商品尚未采集，保存后将在采集时使用新链接。'}
                            </div>
                        )}
                    </div>
                )}
            </Dialog>

            {previewImage &&
                createPortal(
                    <div
                        className="ada-image-viewer"
                        role="dialog"
                        aria-modal="true"
                        aria-label="图片预览"
                        onClick={() => setPreviewImage(null)}
                    >
                        <button
                            type="button"
                            className="ada-image-viewer-close"
                            aria-label="关闭"
                            onClick={(event) => {
                                event.stopPropagation();
                                setPreviewImage(null);
                            }}
                        >
                            ×
                        </button>
                        <div className="ada-image-viewer-body" onClick={(event) => event.stopPropagation()}>
                            <div
                                className="ada-image-viewer-canvas"
                                style={{
                                    background: previewImage.placeholder
                                        ? '#f5f7fa'
                                        : `linear-gradient(135deg, hsl(${previewImage.hue} 46% 92%), hsl(${(previewImage.hue + 28) % 360} 44% 80%))`,
                                }}
                            />
                            <div className="ada-image-viewer-caption">{previewImage.label}</div>
                        </div>
                    </div>,
                    document.body,
                )}

            {previewVideo &&
                createPortal(
                    <div
                        className="ada-video-viewer"
                        role="dialog"
                        aria-modal="true"
                        aria-label="视频预览"
                        onClick={() => setPreviewVideo(null)}
                    >
                        <button
                            type="button"
                            className="ada-image-viewer-close"
                            aria-label="关闭"
                            onClick={(event) => {
                                event.stopPropagation();
                                setPreviewVideo(null);
                            }}
                        >
                            ×
                        </button>
                        <div className="ada-video-viewer-body" onClick={(event) => event.stopPropagation()}>
                            <div
                                className="ada-video-stage"
                                style={{
                                    background: `linear-gradient(135deg, hsl(${previewVideo.hue} 42% 62%), hsl(${(previewVideo.hue + 32) % 360} 40% 26%))`,
                                }}
                            >
                                <button
                                    type="button"
                                    className="ada-video-stage-toggle"
                                    aria-label={videoPlaying ? '暂停' : '播放'}
                                    onClick={toggleVideoPlay}
                                >
                                    {videoPlaying ? (
                                        <Pause size={26} fill="currentColor" />
                                    ) : (
                                        <Play size={26} fill="currentColor" />
                                    )}
                                </button>
                                <div className="ada-video-stage-controls">
                                    <div className="ada-video-stage-track" onClick={seekVideo}>
                                        <div
                                            className="ada-video-stage-progress"
                                            style={{ width: `${videoProgress}%` }}
                                        />
                                        <span
                                            className="ada-video-stage-knob"
                                            style={{ left: `${videoProgress}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="ada-video-viewer-caption">
                                <div className="ada-video-viewer-name">{previewVideo.name}</div>
                            </div>
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
