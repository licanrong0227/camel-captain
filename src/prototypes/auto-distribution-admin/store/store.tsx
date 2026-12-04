import React, { createContext, useContext, useEffect, useReducer } from 'react';
import type { Activity, CollectionItem, DistState, FissionConfig, FissionItem, FissionResult, ReviewRequest } from './types';
import { mockCollectedInfo, seedState } from './seed';

export type Action =
    | { type: 'ADD'; tenantId: string; shops: number; compute: number; remark: string }
    | { type: 'EDIT'; recordId: string; shops: number; compute: number; remark: string }
    | { type: 'TOGGLE'; recordId: string }
    | { type: 'REVIEW'; reviewId: string; result: 'approved' | 'rejected'; remark: string }
    | { type: 'CREATE_BATCH'; name: string; remark: string; links: string[] }
    | { type: 'IMPORT_LINKS'; batchId: string; links: string[] }
    | { type: 'START_COLLECT'; ids: string[] }
    | { type: 'START_FISSION'; ids: string[]; count: number }
    | { type: 'CANCEL_FISSION'; ids: string[] }
    | { type: 'DELETE_COLLECTIONS'; ids: string[] }
    | { type: 'DELETE_FISSIONS'; ids: string[] }
    | { type: 'RETRY_FISSION_RULES'; ids: string[] }
    | { type: 'UPDATE_LINK'; id: string; link: string }
    | { type: 'RETRY_WITH_LINK'; id: string; link: string }
    | { type: 'SET_ACTIVE_BATCH'; id: string | null }
    | { type: 'SET_AUTO_COLLECT'; value: boolean }
    | { type: 'SET_WATERLINE'; value: number }
    | {
          type: 'SET_FISSION_CONFIG';
          config: FissionConfig;
      }
    | { type: 'TICK' }
    | { type: 'TOAST'; text: string }
    | { type: 'CLEAR_TOAST'; id: number };

const DistContext = createContext<{ state: DistState; dispatch: React.Dispatch<Action> } | null>(null);

function nowText() {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function hashText(text: string) {
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
        hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    }
    return hash;
}

function buildFissionChild(
    parent: CollectionItem,
    index: number,
    createdAt: string,
    queued = false,
): FissionItem {
    return {
        id: `F${parent.id}-${index}`,
        batchId: parent.batchId,
        parentId: parent.id,
        title: `${parent.title || '裂变商品'} · 裂变${index}`,
        productId: `${parent.productId || parent.id}-${index}`,
        category: parent.category || '',
        price: Number(((parent.price || 20) + (index % 5) * 0.8).toFixed(2)),
        imageHue: ((parent.imageHue ?? 20) + index * 9) % 360,
        createdAt,
        claimed: false,
        published: false,
        processing: true,
        queued,
    };
}

function nextRecordId(seq: number) {
    return `PH202611${String(seq).padStart(3, '0')}`;
}

function nextReviewId(seq: number) {
    return `SH202611${String(seq).padStart(3, '0')}`;
}

const num = (n: number) => n.toLocaleString('en-US');

function withActivity(state: DistState, data: Omit<Activity, 'id'>): DistState {
    const current = state.activities || [];
    const activity: Activity = { ...data, id: `LG${current.length + 1}` };
    return { ...state, activities: [activity, ...current] };
}

function reducer(state: DistState, action: Action): DistState {
    switch (action.type) {
        case 'ADD': {
            const exists = state.records.some((record) => record.tenantId === action.tenantId);
            if (exists) return state;
            const seq = state.seq + 1;
            const recordId = nextRecordId(seq);
            const reviewId = nextReviewId(seq);
            const submittedAt = nowText();
            const record = {
                id: recordId,
                tenantId: action.tenantId,
                shops: action.shops,
                compute: action.compute,
                usedShops: 0,
                usedCompute: 0,
                status: 'pending' as const,
                enabled: false,
                remark: action.remark,
                createdAt: submittedAt,
                pendingReviewId: reviewId,
            };
            const review: ReviewRequest = {
                id: reviewId,
                recordId,
                tenantId: action.tenantId,
                type: 'create',
                previousShops: 0,
                previousCompute: 0,
                proposedShops: action.shops,
                proposedCompute: action.compute,
                status: 'pending',
                applicant: 'admin',
                submittedAt,
                remark: action.remark,
                approvers: [
                    { name: 'admin', status: 'pending' },
                    { name: '傅红相', status: 'waiting' },
                ],
            };
            return withActivity(
                { ...state, seq, records: [record, ...state.records], reviews: [review, ...state.reviews] },
                {
                    recordId,
                    tenantId: action.tenantId,
                    time: submittedAt,
                    actor: 'admin',
                    action: '提交新增申请',
                    summary: [`专用店铺数：${action.shops}`, `专用算力点数：${num(action.compute)}`],
                    result: 'pending',
                    remark: action.remark,
                },
            );
        }
        case 'EDIT': {
            const record = state.records.find((item) => item.id === action.recordId);
            if (!record) return state;
            if (action.shops < record.usedShops || action.compute < record.usedCompute) return state;
            if (record.status === 'pending') {
                const updatedAt = nowText();
                return withActivity(
                    {
                        ...state,
                        records: state.records.map((item) =>
                            item.id === record.id
                                ? { ...item, shops: action.shops, compute: action.compute, remark: action.remark }
                                : item,
                        ),
                        reviews: state.reviews.map((review) =>
                            review.id === record.pendingReviewId
                                ? {
                                      ...review,
                                      proposedShops: action.shops,
                                      proposedCompute: action.compute,
                                      remark: action.remark,
                                      submittedAt: updatedAt,
                                  }
                                : review,
                        ),
                    },
                    {
                        recordId: record.id,
                        tenantId: record.tenantId,
                        time: updatedAt,
                        actor: 'admin',
                        action: '更新申请',
                        summary: [
                            `专用店铺：${record.shops} → ${action.shops}`,
                            `专用算力：${num(record.compute)} → ${num(action.compute)}`,
                        ],
                        result: 'pending',
                        remark: action.remark,
                    },
                );
            }
            if (record.status === 'rejected') {
                const seq = state.seq + 1;
                const reviewId = nextReviewId(seq);
                const submittedAt = nowText();
                const review: ReviewRequest = {
                    id: reviewId,
                    recordId: record.id,
                    tenantId: record.tenantId,
                    type: 'create',
                    previousShops: 0,
                    previousCompute: 0,
                    proposedShops: action.shops,
                    proposedCompute: action.compute,
                    status: 'pending',
                    applicant: 'admin',
                    submittedAt,
                    remark: action.remark,
                    approvers: [
                        { name: 'admin', status: 'pending' },
                        { name: '傅红相', status: 'waiting' },
                    ],
                };
                return withActivity(
                    {
                        ...state,
                        seq,
                        records: state.records.map((item) =>
                            item.id === record.id
                                ? {
                                      ...item,
                                      shops: action.shops,
                                      compute: action.compute,
                                      remark: action.remark,
                                      status: 'pending',
                                      enabled: false,
                                      pendingReviewId: reviewId,
                                  }
                                : item,
                        ),
                        reviews: [review, ...state.reviews],
                    },
                    {
                        recordId: record.id,
                        tenantId: record.tenantId,
                        time: submittedAt,
                        actor: 'admin',
                        action: '重新提交申请',
                        summary: [
                            `专用店铺：${record.shops} → ${action.shops}`,
                            `专用算力：${num(record.compute)} → ${num(action.compute)}`,
                        ],
                        result: 'pending',
                        remark: action.remark,
                    },
                );
            }
            if (record.pendingChange) {
                const pendingReviewId = record.pendingReviewId;
                if (action.shops === record.shops && action.compute === record.compute) {
                    return withActivity(
                        {
                            ...state,
                            records: state.records.map((item) =>
                                item.id === record.id
                                    ? { ...item, remark: action.remark, pendingChange: undefined, pendingReviewId: undefined }
                                    : item,
                            ),
                            reviews: state.reviews.filter((review) => review.id !== pendingReviewId),
                        },
                        {
                            recordId: record.id,
                            tenantId: record.tenantId,
                            time: nowText(),
                            actor: 'admin',
                            action: '撤销待审核变更',
                            summary: [`恢复为当前生效额度：店铺 ${record.shops}，算力 ${num(record.compute)}`],
                            result: 'withdrawn',
                            remark: action.remark,
                        },
                    );
                }
                const submittedAt = nowText();
                return withActivity(
                    {
                        ...state,
                        records: state.records.map((item) =>
                            item.id === record.id
                                ? {
                                      ...item,
                                      remark: action.remark,
                                      pendingChange: {
                                          shops: action.shops,
                                          compute: action.compute,
                                          remark: action.remark,
                                          submittedAt,
                                      },
                                  }
                                : item,
                        ),
                        reviews: state.reviews.map((review) =>
                            review.id === pendingReviewId
                                ? {
                                      ...review,
                                      proposedShops: action.shops,
                                      proposedCompute: action.compute,
                                      remark: action.remark,
                                      submittedAt,
                                  }
                                : review,
                        ),
                    },
                    {
                        recordId: record.id,
                        tenantId: record.tenantId,
                        time: submittedAt,
                        actor: 'admin',
                        action: '更新修改申请',
                        summary: [
                            `专用店铺：${record.shops} → ${action.shops}`,
                            `专用算力：${num(record.compute)} → ${num(action.compute)}`,
                        ],
                        result: 'pending',
                        remark: action.remark,
                    },
                );
            }
            if (record.shops === action.shops && record.compute === action.compute) {
                return withActivity(
                    {
                        ...state,
                        records: state.records.map((item) =>
                            item.id === record.id ? { ...item, remark: action.remark } : item,
                        ),
                    },
                    {
                        recordId: record.id,
                        tenantId: record.tenantId,
                        time: nowText(),
                        actor: 'admin',
                        action: '修改备注',
                        summary: [`备注：${action.remark || '-'}`],
                    },
                );
            }
            const seq = state.seq + 1;
            const reviewId = nextReviewId(seq);
            const submittedAt = nowText();
            const review: ReviewRequest = {
                id: reviewId,
                recordId: record.id,
                tenantId: record.tenantId,
                type: 'change',
                previousShops: record.shops,
                previousCompute: record.compute,
                proposedShops: action.shops,
                proposedCompute: action.compute,
                status: 'pending',
                applicant: 'admin',
                submittedAt,
                remark: action.remark,
                approvers: [
                    { name: 'admin', status: 'pending' },
                    { name: '傅红相', status: 'waiting' },
                ],
            };
            return withActivity(
                {
                    ...state,
                    seq,
                    records: state.records.map((item) =>
                        item.id === record.id
                            ? {
                                  ...item,
                                  remark: action.remark,
                                  pendingReviewId: reviewId,
                                  pendingChange: {
                                      shops: action.shops,
                                      compute: action.compute,
                                      remark: action.remark,
                                      submittedAt,
                                  },
                              }
                            : item,
                    ),
                    reviews: [review, ...state.reviews],
                },
                {
                    recordId: record.id,
                    tenantId: record.tenantId,
                    time: submittedAt,
                    actor: 'admin',
                    action: '提交修改申请',
                    summary: [
                        `专用店铺：${record.shops} → ${action.shops}`,
                        `专用算力：${num(record.compute)} → ${num(action.compute)}`,
                    ],
                    result: 'pending',
                    remark: action.remark,
                },
            );
        }
        case 'TOGGLE': {
            const record = state.records.find((item) => item.id === action.recordId);
            if (!record || record.status !== 'approved') return state;
            const enabled = !record.enabled;
            return withActivity(
                {
                    ...state,
                    records: state.records.map((item) =>
                        item.id === action.recordId ? { ...item, enabled } : item,
                    ),
                },
                {
                    recordId: record.id,
                    tenantId: record.tenantId,
                    time: nowText(),
                    actor: 'admin',
                    action: enabled ? '启用租户' : '停用租户',
                    summary: [
                        enabled
                            ? '已恢复自动铺货'
                            : '已停止自动铺货，已上架商品与已用额度不受影响',
                    ],
                },
            );
        }
        case 'REVIEW': {
            const review = state.reviews.find((item) => item.id === action.reviewId);
            if (!review || review.status !== 'pending') return state;
            const approvers = review.approvers || [];
            const currentIndex = approvers.findIndex((approver) => approver.status === 'pending');
            if (currentIndex < 0) return state;
            const current = approvers[currentIndex];
            const approved = action.result === 'approved';
            const reviewedAt = nowText();
            let nextApprovers = approvers.map((approver, index) =>
                index === currentIndex
                    ? { ...approver, status: action.result, reviewedAt, remark: action.remark }
                    : approver,
            );
            if (approved) {
                const nextIndex = nextApprovers.findIndex(
                    (approver, index) => index > currentIndex && approver.status === 'waiting',
                );
                if (nextIndex >= 0) {
                    nextApprovers = nextApprovers.map((approver, index) =>
                        index === nextIndex ? { ...approver, status: 'pending' as const } : approver,
                    );
                }
            }
            const allApproved = nextApprovers.every((approver) => approver.status === 'approved');
            const anyRejected = nextApprovers.some((approver) => approver.status === 'rejected');
            const finalStatus: 'pending' | 'approved' | 'rejected' = anyRejected
                ? 'rejected'
                : allApproved
                  ? 'approved'
                  : 'pending';
            const isFinal = finalStatus !== 'pending';
            const records = isFinal
                ? state.records.map((record) => {
                      if (record.id !== review.recordId) return record;
                      if (review.type === 'create') {
                          return finalStatus === 'approved'
                              ? {
                                    ...record,
                                    status: 'approved' as const,
                                    enabled: true,
                                    approvedAt: reviewedAt,
                                    pendingReviewId: undefined,
                                }
                              : {
                                    ...record,
                                    status: 'rejected' as const,
                                    enabled: false,
                                    pendingReviewId: undefined,
                                };
                      }
                      return finalStatus === 'approved'
                          ? {
                                ...record,
                                shops: review.proposedShops,
                                compute: review.proposedCompute,
                                pendingChange: undefined,
                                pendingReviewId: undefined,
                            }
                          : { ...record, pendingChange: undefined, pendingReviewId: undefined };
                  })
                : state.records;
            return withActivity(
                {
                    ...state,
                    reviews: state.reviews.map((item) =>
                        item.id === review.id
                            ? {
                                  ...item,
                                  approvers: nextApprovers,
                                  status: finalStatus,
                                  reviewer: current.name,
                                  reviewedAt,
                                  reviewRemark: action.remark,
                              }
                            : item,
                    ),
                    records,
                },
                {
                    recordId: review.recordId,
                    tenantId: review.tenantId,
                    time: reviewedAt,
                    actor: current.name,
                    action: approved ? '审核通过' : '审核驳回',
                    summary: [
                        `专用店铺：${review.previousShops} → ${review.proposedShops}`,
                        `专用算力：${num(review.previousCompute)} → ${num(review.proposedCompute)}`,
                    ],
                    result: action.result,
                    remark: action.remark,
                },
            );
        }
        case 'CREATE_BATCH': {
            const seq = state.seq + 1;
            const batchId = `PB202612${String(seq).padStart(3, '0')}`;
            const batch = {
                id: batchId,
                name: action.name,
                remark: action.remark,
                createdBy: 'admin',
                createdAt: nowText(),
            };
            const links = Array.from(new Set(action.links.filter(Boolean)));
            const items: CollectionItem[] = links.map((link, index) => ({
                id: `C${batchId.slice(2)}-${index + 1}`,
                batchId,
                link,
                status: state.autoCollect ? 'queued' : 'pending',
                queueTick: state.autoCollect ? (state.tick || 0) + 2 : undefined,
            }));
            return {
                ...state,
                seq,
                batches: [batch, ...(state.batches || [])],
                collectionItems: [...(state.collectionItems || []), ...items],
                activeBatchId: batchId,
            };
        }
        case 'IMPORT_LINKS': {
            const batch = (state.batches || []).find((item) => item.id === action.batchId);
            if (!batch) return state;
            const currentItems = state.collectionItems || [];
            const existing = new Set(currentItems.filter((item) => item.batchId === action.batchId).map((item) => item.link));
            const unique = Array.from(new Set(action.links.filter(Boolean))).filter((link) => !existing.has(link));
            if (unique.length === 0) return state;
            const base = currentItems.filter((item) => item.batchId === action.batchId).length;
            const items: CollectionItem[] = unique.map((link, index) => ({
                id: `C${action.batchId.slice(2)}-${base + index + 1}`,
                batchId: action.batchId,
                link,
                status: state.autoCollect ? 'queued' : 'pending',
                queueTick: state.autoCollect ? (state.tick || 0) + 2 : undefined,
            }));
            return { ...state, collectionItems: [...currentItems, ...items] };
        }
        case 'START_COLLECT': {
            const ids = new Set(action.ids);
            return {
                ...state,
                collectionItems: (state.collectionItems || []).map((item) =>
                    ids.has(item.id) &&
                    (item.status === 'pending' ||
                        item.status === 'failed' ||
                        item.status === 'collected')
                        ? {
                              ...item,
                              status: 'queued' as const,
                              queueTick: (state.tick || 0) + 2,
                              collectTick: undefined,
                              failReason: undefined,
                          }
                        : item,
                ),
            };
        }
        case 'UPDATE_LINK': {
            return {
                ...state,
                collectionItems: (state.collectionItems || []).map((item) =>
                    item.id === action.id && item.status !== 'collected'
                        ? { ...item, link: action.link }
                        : item,
                ),
            };
        }
        case 'RETRY_WITH_LINK': {
            return {
                ...state,
                collectionItems: (state.collectionItems || []).map((item) =>
                    item.id === action.id && item.status === 'failed'
                        ? {
                              ...item,
                              link: action.link,
                              status: 'queued' as const,
                              queueTick: (state.tick || 0) + 2,
                              collectTick: undefined,
                              failReason: undefined,
                          }
                        : item,
                ),
            };
        }
        case 'DELETE_COLLECTIONS': {
            const ids = new Set(action.ids);
            return {
                ...state,
                collectionItems: (state.collectionItems || []).filter(
                    (item) =>
                        !(
                            ids.has(item.id) &&
                            (item.status === 'pending' ||
                                (item.status === 'failed' && !item.collectVersion))
                        ),
                ),
                fissionItems: (state.fissionItems || []).filter((child) => !ids.has(child.parentId)),
            };
        }
        case 'DELETE_FISSIONS': {
            const ids = new Set(action.ids);
            return {
                ...state,
                fissionItems: (state.fissionItems || []).filter(
                    (item) => !(ids.has(item.id) && !item.claimed && !item.processing),
                ),
            };
        }
        case 'RETRY_FISSION_RULES': {
            const ids = new Set(action.ids);
            return {
                ...state,
                fissionItems: (state.fissionItems || []).map((item) => {
                    const parent = (state.collectionItems || []).find(
                        (entry) => entry.id === item.parentId,
                    );
                    return ids.has(item.id) &&
                        !item.processing &&
                        item.fissionResult &&
                        item.fissionResult !== 'success' &&
                        parent?.fissionStatus !== 'fissioning' &&
                        parent?.fissionStatus !== 'queuing'
                        ? {
                              ...item,
                              processing: true,
                              queued: false,
                              retrying: true,
                              finishTick: (state.tick || 0) + 3,
                              fissionResult: undefined,
                          }
                        : item;
                }),
            };
        }
        case 'TICK': {
            const tick = (state.tick || 0) + 1;
            const completed = (state.collectionItems || []).map((item): CollectionItem => {
                if (item.status === 'collecting' && item.collectTick != null && tick >= item.collectTick) {
                    const info = mockCollectedInfo(item.link);
                    const collectedAt = nowText();
                    return {
                        ...item,
                        ...info,
                        status: 'collected',
                        collectedAt,
                        firstCollectedAt: item.firstCollectedAt || item.collectedAt || collectedAt,
                        collectTick: undefined,
                        collectVersion: (item.collectVersion || 0) + 1,
                    };
                }
                return item;
            });
            let slots = Math.max(0, 2 - completed.filter((item) => item.status === 'collecting').length);
            const items = completed.map((item): CollectionItem => {
                if (slots > 0 && item.status === 'queued' && item.queueTick != null && tick >= item.queueTick) {
                    slots -= 1;
                    return {
                        ...item,
                        status: 'collecting' as const,
                        collectTick: tick + 3,
                        queueTick: undefined,
                    };
                }
                return item;
            });
            const fissionBase = state.fissionItems || [];
            const fissionUpdates = new Map<string, FissionItem>();
            const removedIds = new Set<string>();
            const createdChildren: FissionItem[] = [];
            let cancelled = false;
            const getChild = (child: FissionItem) => fissionUpdates.get(child.id) || child;
            const getChildren = (parentId: string) =>
                [...fissionBase, ...createdChildren]
                    .filter((child) => child.parentId === parentId)
                    .map(getChild);

            let workingItems = items.map((item): CollectionItem => {
                if (item.fissionStatus !== 'queuing' || !item.fissionTarget) return item;
                const children = getChildren(item.id);
                const done = item.fissionDone ?? 0;
                const hasPending = children.some((child) => child.processing);
                if (!hasPending && done < item.fissionTarget) {
                    const existingCount = children.length;
                    for (
                        let index = existingCount + 1;
                        index <= existingCount + (item.fissionTarget - done);
                        index += 1
                    ) {
                        createdChildren.push(buildFissionChild(item, index, nowText(), true));
                    }
                }
                return item;
            });

            let activeCount = workingItems.filter(
                (item) => item.fissionStatus === 'fissioning',
            ).length;
            const promoted = new Set<string>();
            const queuedParents = workingItems
                .filter((item) => item.fissionStatus === 'queuing' && !!item.fissionTarget)
                .sort(
                    (a, b) =>
                        (a.queueTick ?? Number.MAX_SAFE_INTEGER) -
                        (b.queueTick ?? Number.MAX_SAFE_INTEGER),
                );
            for (const parent of queuedParents) {
                if (activeCount >= 2) break;
                activeCount += 1;
                promoted.add(parent.id);
                getChildren(parent.id).forEach((child) => {
                    if (child.processing) {
                        fissionUpdates.set(child.id, { ...child, queued: false });
                    }
                });
            }
            if (promoted.size > 0) {
                workingItems = workingItems.map((item) =>
                    promoted.has(item.id)
                        ? {
                              ...item,
                              fissionStatus: 'fissioning' as const,
                              queueTick: undefined,
                              fissionNextTick: tick + 1,
                          }
                        : item,
                );
            }

            const afterFission = workingItems.map((item): CollectionItem => {
                if (item.fissionStatus !== 'fissioning' || !item.fissionTarget) return item;
                const target = item.fissionTarget;
                const children = getChildren(item.id);
                let pending = children.filter(
                    (child) => child.processing && !child.queued && !child.retrying,
                );
                const done = item.fissionDone ?? 0;

                if (pending.length === 0 && done < target && !item.fissionRequestCancel) {
                    const existingCount = children.length;
                    for (
                        let index = existingCount + 1;
                        index <= existingCount + (target - done);
                        index += 1
                    ) {
                        createdChildren.push(buildFissionChild(item, index, nowText()));
                    }
                    pending = createdChildren.filter((child) => child.parentId === item.id);
                }

                if (pending.length === 0) {
                    return {
                        ...item,
                        fissionStatus: done > 0 ? ('fissioned' as const) : ('none' as const),
                        fissionTarget: undefined,
                        fissionDone: undefined,
                        fissionRequestCancel: undefined,
                        fissionNextTick: undefined,
                    };
                }

                if (item.fissionNextTick != null && tick < item.fissionNextTick) {
                    return item;
                }

                const child = pending[0];
                const nextDone = done + 1;
                const result: FissionResult = child.retrying
                    ? 'success'
                    : hashText(child.id) % 10 === 0
                      ? 'failed'
                      : hashText(child.id) % 5 === 0
                        ? 'partial'
                        : 'success';
                fissionUpdates.set(child.id, {
                    ...child,
                    processing: false,
                    queued: false,
                    retrying: undefined,
                    finishTick: undefined,
                    fissionResult: result,
                });

                if (item.fissionRequestCancel) {
                    cancelled = true;
                    pending.slice(1).forEach((rest) => removedIds.add(rest.id));
                    return {
                        ...item,
                        fissionStatus: nextDone > 0 ? ('fissioned' as const) : ('none' as const),
                        fissionTarget: undefined,
                        fissionDone: undefined,
                        fissionRequestCancel: undefined,
                        fissionNextTick: undefined,
                    };
                }
                if (nextDone >= target) {
                    return {
                        ...item,
                        fissionStatus: 'fissioned' as const,
                        fissionTarget: undefined,
                        fissionDone: undefined,
                        fissionRequestCancel: undefined,
                        fissionNextTick: undefined,
                    };
                }
                return { ...item, fissionDone: nextDone, fissionNextTick: tick + 3 };
            });
            const nextFissionItems = [...fissionBase, ...createdChildren]
                .filter((child) => !removedIds.has(child.id))
                .map((child) => fissionUpdates.get(child.id) || child)
                .map((child) =>
                    child.processing &&
                    child.retrying &&
                    (child.finishTick ?? 0) <= tick
                        ? {
                              ...child,
                              processing: false,
                              retrying: undefined,
                              finishTick: undefined,
                              fissionResult: 'success' as const,
                          }
                        : child,
                );
            if (cancelled) {
                const seq = state.seq + 1;
                return {
                    ...state,
                    seq,
                    tick,
                    collectionItems: afterFission,
                    fissionItems: nextFissionItems,
                    toast: { id: seq, text: '已取消裂变' },
                };
            }
            return {
                ...state,
                tick,
                collectionItems: afterFission,
                fissionItems: nextFissionItems,
            };
        }
        case 'START_FISSION': {
            const ids = new Set(action.ids);
            const count = Math.max(1, Math.floor(action.count));
            const createdAt = nowText();
            const existing = state.fissionItems || [];
            const newChildren: FissionItem[] = [];
            const collectionItems = (state.collectionItems || []).map((item) => {
                if (!ids.has(item.id) || item.status !== 'collected') return item;
                const childCount = existing.filter((child) => child.parentId === item.id).length;
                for (let index = childCount + 1; index <= childCount + count; index += 1) {
                    newChildren.push(buildFissionChild(item, index, createdAt, true));
                }
                return {
                    ...item,
                    fissionStatus: 'queuing' as const,
                    fissionTarget: count,
                    fissionDone: 0,
                    queueTick: state.tick || 0,
                    fissionNextTick: undefined,
                    fissionRequestCancel: false,
                };
            });
            return {
                ...state,
                collectionItems,
                fissionItems: [...existing, ...newChildren],
            };
        }
        case 'CANCEL_FISSION': {
            const ids = new Set(action.ids);
            return {
                ...state,
                collectionItems: (state.collectionItems || []).map((item) =>
                    ids.has(item.id) && item.fissionStatus === 'fissioning'
                        ? { ...item, fissionRequestCancel: true }
                        : item,
                ),
            };
        }
        case 'SET_ACTIVE_BATCH': {
            return { ...state, activeBatchId: action.id };
        }
        case 'SET_AUTO_COLLECT': {
            return { ...state, autoCollect: action.value };
        }
        case 'SET_WATERLINE': {
            return { ...state, waterline: Math.max(0, Math.floor(action.value)) };
        }
        case 'SET_FISSION_CONFIG': {
            return {
                ...state,
                fissionConfig: {
                    ...action.config,
                    count: Math.max(1, Math.floor(action.config.count)),
                },
            };
        }
        case 'TOAST': {
            const seq = state.seq + 1;
            return { ...state, seq, toast: { id: seq, text: action.text } };
        }
        case 'CLEAR_TOAST': {
            if (!state.toast || state.toast.id !== action.id) return state;
            return { ...state, toast: null };
        }
        default:
            return state;
    }
}

export function DistProvider({ children }: { children: React.ReactNode }) {
    const [state, dispatch] = useReducer(reducer, seedState);
    useEffect(() => {
        const timer = window.setInterval(() => dispatch({ type: 'TICK' }), 1000);
        return () => window.clearInterval(timer);
    }, []);
    return <DistContext.Provider value={{ state, dispatch }}>{children}</DistContext.Provider>;
}

export function useDist() {
    const ctx = useContext(DistContext);
    if (!ctx) throw new Error('useDist must be used inside DistProvider');
    return ctx;
}

export function useToast() {
    const { dispatch } = useDist();
    return (text: string) => dispatch({ type: 'TOAST', text });
}
