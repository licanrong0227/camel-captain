import React, { useState } from 'react';
import { PackageOpen, Search } from 'lucide-react';
import { Modal, StatusTag } from './controls';
import { taskFinishedAt, taskListed, taskPlan, taskStatus, terminateReasonText } from '../store/data';
import type { DistTask, Store } from '../store/data';

export function TaskDetailDialog({
    task,
    stores,
    onClose,
    onTerminate,
}: {
    task: DistTask;
    stores: Store[];
    onClose: () => void;
    onTerminate?: () => void;
}) {
    const [keyword, setKeyword] = useState('');
    const status = taskStatus(task);
    const plan = taskPlan(task);
    const listed = taskListed(task);
    const finishedAt = taskFinishedAt(task);
    const percent = plan ? Math.min(100, Math.round((listed / plan) * 100)) : 0;
    const canTerminate = status === 'running' || status === 'queued';
    const word = keyword.trim();
    const storeOf = (storeId: string) => stores.find((store) => store.id === storeId);

    const storeRows = task.stores
        .map((entry) => ({ entry, store: storeOf(entry.storeId) }))
        .filter(({ entry, store }) => {
            if (!word) return true;
            return (store?.name || '').includes(word) || entry.storeId.includes(word);
        });

    const products = task.stores
        .flatMap((entry) =>
            entry.products.map((product) => ({ product, storeId: entry.storeId, storeName: storeOf(entry.storeId)?.name || entry.storeId })),
        )
        .sort((a, b) => b.product.listedAt.localeCompare(a.product.listedAt));

    return (
        <Modal
            title="任务详情"
            width={980}
            onClose={onClose}
            footer={
                <>
                    {canTerminate && onTerminate ? (
                        <button type="button" className="ad-btn is-danger" onClick={onTerminate}>
                            终止任务
                        </button>
                    ) : null}
                    <button type="button" className="ad-btn" onClick={onClose}>
                        关闭
                    </button>
                </>
            }
        >
            <div className="ad-detail-head">
                <div className="ad-detail-head-main">
                    <div className="ad-detail-store">{task.stores.length} 家店铺 · 敦煌</div>
                </div>
                <StatusTag status={status} tip={status === 'terminated' ? terminateReasonText(task.terminateReason) : undefined} />
            </div>

            <div className="ad-detail-progress">
                <div className="ad-detail-progress-text">
                    <span className="ad-strong">
                        已上架 {listed} / 计划 {plan} 个
                    </span>
                    <span className="ad-muted">{percent}%</span>
                </div>
                <div className={`ad-progress${status === 'completed' ? ' is-done' : ''}`}>
                    <span style={{ width: `${percent}%` }} />
                </div>
            </div>

            <div className="ad-detail-info">
                <div className="ad-detail-info-item is-full">
                    <span className="ad-detail-info-label">类目</span>
                    <span className="ad-detail-info-value">{task.categories.join('、')}</span>
                </div>
                <div className="ad-detail-info-item">
                    <span className="ad-detail-info-label">创建时间</span>
                    <span className="ad-detail-info-value">{task.createdAt}</span>
                </div>
                <div className="ad-detail-info-item">
                    <span className="ad-detail-info-label">结束时间</span>
                    <span className="ad-detail-info-value">{finishedAt || '-'}</span>
                </div>
            </div>

            <div className="ad-detail-stores">
                <div className="ad-detail-section-head">
                    <div className="ad-detail-section-title">店铺进度（{task.stores.length}）</div>
                    <div className="ad-detail-search">
                        <Search size={13} />
                        <input
                            className="ad-input"
                            placeholder="搜索店铺名称 / ID"
                            value={keyword}
                            onChange={(event) => setKeyword(event.target.value)}
                        />
                    </div>
                </div>
                <div className="ad-detail-store-scroll">
                    <table className="ad-table ad-detail-store-table">
                        <colgroup>
                            <col style={{ width: 160 }} />
                            <col style={{ width: 128 }} />
                            <col style={{ width: 108 }} />
                            <col style={{ width: 64 }} />
                            <col style={{ width: 64 }} />
                            <col style={{ width: 64 }} />
                            <col style={{ width: 120 }} />
                            <col style={{ width: 90 }} />
                            <col style={{ width: 116 }} />
                        </colgroup>
                        <thead>
                            <tr>
                                <th>店铺</th>
                                <th>运费模板</th>
                                <th>售后服务模板</th>
                                <th className="is-right">折扣率</th>
                                <th className="is-right">计划数量</th>
                                <th className="is-right">已上架</th>
                                <th>进度</th>
                                <th>状态</th>
                                <th>结束时间</th>
                            </tr>
                        </thead>
                        <tbody>
                            {storeRows.length === 0 ? (
                                <tr>
                                    <td colSpan={9}>
                                        <div className="ad-detail-empty is-inline">没有匹配的店铺</div>
                                    </td>
                                </tr>
                            ) : (
                                storeRows.map(({ entry, store }) => {
                                    const entryPercent = entry.planCount
                                        ? Math.min(100, Math.round((entry.products.length / entry.planCount) * 100))
                                        : 0;
                                    return (
                                        <tr key={entry.storeId}>
                                            <td>
                                                <div className="ad-strong">{store?.name || entry.storeId}</div>
                                                <div className="ad-muted">{entry.storeId}</div>
                                            </td>
                                            <td>{entry.shippingTemplate}</td>
                                            <td>{entry.afterSaleTemplate}</td>
                                            <td className="is-right">{entry.discount}%</td>
                                            <td className="is-right">{entry.planCount}</td>
                                            <td className="is-right">{entry.products.length}</td>
                                            <td>
                                                <div className="ad-progress-cell">
                                                    <div className={`ad-progress${entry.status === 'completed' ? ' is-done' : ''}`}>
                                                        <span style={{ width: `${entryPercent}%` }} />
                                                    </div>
                                                    <span className="ad-progress-num">{entryPercent}%</span>
                                                </div>
                                            </td>
                                            <td>
                                                <StatusTag
                                                    status={entry.status}
                                                    tip={entry.status === 'terminated' ? terminateReasonText(task.terminateReason) : undefined}
                                                />
                                            </td>
                                            <td className={entry.finishedAt ? '' : 'ad-muted'}>{entry.finishedAt || '-'}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="ad-detail-products">
                <div className="ad-detail-section-title">已上架商品（{listed}）</div>
                {listed === 0 ? (
                    <div className="ad-detail-empty">
                        <PackageOpen size={22} />
                        <span>商品上架成功后会显示在这里</span>
                    </div>
                ) : (
                    <div className="ad-product-scroll">
                        <table className="ad-table ad-product-table">
                            <colgroup>
                                <col style={{ width: 150 }} />
                                <col />
                                <col style={{ width: 212 }} />
                                <col style={{ width: 116 }} />
                            </colgroup>
                            <thead>
                                <tr>
                                    <th>店铺</th>
                                    <th>商品</th>
                                    <th>类目</th>
                                    <th>上架时间</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map(({ product, storeId, storeName }) => (
                                    <tr key={product.id}>
                                        <td>
                                            <div className="ad-strong">{storeName}</div>
                                            <div className="ad-muted">{storeId}</div>
                                        </td>
                                        <td>
                                            <div className="ad-product-cell">
                                                <img className="ad-product-img" src={product.image} alt={product.title} />
                                                <div className="ad-product-info">
                                                    <a className="ad-product-title" href={product.url} target="_blank" rel="noreferrer">
                                                        {product.title}
                                                    </a>
                                                    <div className="ad-muted">{product.id}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="ad-product-category">{product.category}</div>
                                        </td>
                                        <td className="ad-muted">{product.listedAt}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </Modal>
    );
}
