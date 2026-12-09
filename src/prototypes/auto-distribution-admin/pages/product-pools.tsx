import React, { useEffect, useMemo, useState } from 'react';
import { Folder, Settings } from 'lucide-react';
import { useDist, useToast } from '../store/store';
import { Dialog, EmptyState, Field, Pagination } from '../components/ui';
import { FissionConfigDialog } from '../components/FissionConfigDialog';
import { LinkImportDialog } from '../components/LinkImportDialog';
import { parseDhgateLinks, parseLinks } from '../store/linkUtils';
import type { ProductBatch } from '../store/types';
import type { PageProps } from './types';

export function ProductPoolsPage({ onNavigate }: PageProps) {
    const { state, dispatch } = useDist();
    const toast = useToast();
    const [createOpen, setCreateOpen] = useState(false);
    const [name, setName] = useState('');
    const [remark, setRemark] = useState('');
    const [linksText, setLinksText] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [importBatch, setImportBatch] = useState<ProductBatch | null>(null);
    const [keyword, setKeyword] = useState('');
    const [createdFrom, setCreatedFrom] = useState('');
    const [createdTo, setCreatedTo] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [configOpen, setConfigOpen] = useState(false);

    useEffect(() => {
        setPage(1);
    }, [keyword, createdFrom, createdTo]);

    const batches = state.batches || [];
    const collectionItems = state.collectionItems || [];
    const fissionItems = state.fissionItems || [];

    const batchStats = useMemo(
        () =>
            new Map(
                batches.map((batch) => {
                    const items = collectionItems.filter((item) => item.batchId === batch.id);
                    return [
                        batch.id,
                        {
                            total: items.length,
                            collected: items.filter((item) => item.status === 'collected').length,
                            failed: items.filter((item) => item.status === 'failed').length,
                            fissioned: items.filter((item) => item.fissionStatus === 'fissioned').length,
                            fissionCount: fissionItems.filter((item) => item.batchId === batch.id).length,
                        },
                    ];
                }),
            ),
        [batches, collectionItems, fissionItems],
    );

    const filteredBatches = batches.filter((batch) => {
        if (keyword && !batch.name.includes(keyword) && !batch.remark.includes(keyword)) return false;
        const day = batch.createdAt.slice(0, 10);
        if (createdFrom && day < createdFrom) return false;
        if (createdTo && day > createdTo) return false;
        return true;
    });

    const pageCount = Math.max(1, Math.ceil(filteredBatches.length / pageSize));
    const currentPage = Math.min(page, pageCount);
    const pagedBatches = filteredBatches.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const enterBatch = (batch: ProductBatch) => {
        dispatch({ type: 'SET_ACTIVE_BATCH', id: batch.id });
        onNavigate('product-pool-batch');
    };

    const openCreate = () => {
        setName('');
        setRemark('');
        setLinksText('');
        setErrors({});
        setCreateOpen(true);
    };

    const readBatchFile = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const content = String(reader.result || '');
            setLinksText((prev) => (prev ? `${prev}\n${content}` : content));
        };
        reader.readAsText(file);
    };

    const submitCreate = () => {
        const nextErrors: Record<string, string> = {};
        if (!name.trim()) nextErrors.name = '请输入批次名称';
        else if (batches.some((batch) => batch.name === name.trim())) nextErrors.name = '批次名称已存在';
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) return;
        const links = parseDhgateLinks(linksText);
        dispatch({ type: 'CREATE_BATCH', name: name.trim(), remark: remark.trim(), links });
        toast(links.length ? `批次已创建，已导入 ${links.length} 条敦煌链接` : '批次已创建');
        setCreateOpen(false);
    };

    const dhgateLinks = parseDhgateLinks(linksText);
    const parsedLinkCount = parseLinks(linksText).length;
    const invalidLinkCount = parsedLinkCount - dhgateLinks.length;

    return (
        <div className="ada-stack ada-list-page">
            <section className="ada-card ada-list-card">
                <div className="ada-card-head">
                    <div>
                        <div className="ada-card-title">商品池</div>
                        <div className="ada-muted">每个批次相当于一个包，包内默认包含采集池与裂变池。</div>
                    </div>
                    <div className="ada-inline-actions">
                        <button
                            type="button"
                            className="ada-btn ada-btn-sm"
                            data-annotation-id="adp-global-config"
                            onClick={() => setConfigOpen(true)}
                        >
                            <Settings size={13} /> 配置
                        </button>
                        <button type="button" className="ada-btn ada-btn-sm ada-btn-warning" onClick={openCreate}>
                            新建批次
                        </button>
                    </div>
                </div>

                {batches.length === 0 ? (
                    <EmptyState title="暂无商品池批次" desc="先创建一个批次，再导入商品链接。" />
                ) : (
                    <>
                        <div className="ada-filter">
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">批次关键词</span>
                                <input
                                    className="ada-input"
                                    style={{ width: 220 }}
                                    placeholder="批次名称 / 备注"
                                    value={keyword}
                                    onChange={(event) => setKeyword(event.target.value)}
                                />
                            </label>
                            <label className="ada-filter-item">
                                <span className="ada-filter-label">创建时间</span>
                                <span className="ada-date-range">
                                    <input
                                        className="ada-input"
                                        type="date"
                                        value={createdFrom}
                                        onChange={(event) => setCreatedFrom(event.target.value)}
                                    />
                                    <span className="ada-muted">至</span>
                                    <input
                                        className="ada-input"
                                        type="date"
                                        value={createdTo}
                                        onChange={(event) => setCreatedTo(event.target.value)}
                                    />
                                </span>
                            </label>
                            <button
                                type="button"
                                className="ada-btn ada-btn-sm"
                                onClick={() => {
                                    setKeyword('');
                                    setCreatedFrom('');
                                    setCreatedTo('');
                                }}
                            >
                                重置
                            </button>
                        </div>

                        <div className="ada-table-wrap">
                            <table className="ada-table is-compact" style={{ minWidth: 1150 }}>
                                <colgroup>
                                    <col style={{ width: 300 }} />
                                    <col style={{ width: 90 }} />
                                    <col style={{ width: 90 }} />
                                    <col style={{ width: 90 }} />
                                    <col style={{ width: 90 }} />
                                    <col style={{ width: 100 }} />
                                    <col style={{ width: 100 }} />
                                    <col style={{ width: 170 }} />
                                    <col style={{ width: 130 }} />
                                </colgroup>
                                <thead>
                                    <tr>
                                        <th>批次</th>
                                        <th className="is-right" data-annotation-id="adp-counts">采集池</th>
                                        <th className="is-right">采集失败</th>
                                        <th className="is-right">已采集</th>
                                        <th className="is-right">已裂变</th>
                                        <th className="is-right">裂变池</th>
                                        <th>创建人</th>
                                        <th>创建时间</th>
                                        <th className="is-right">操作</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredBatches.length === 0 && (
                                        <tr>
                                            <td colSpan={9}>
                                                <EmptyState title="没有符合条件的批次" desc="调整关键词或创建时间后重试。" />
                                            </td>
                                        </tr>
                                    )}
                                    {pagedBatches.map((batch) => {
                                        const stats = batchStats.get(batch.id) || { total: 0, collected: 0, failed: 0, fissioned: 0, fissionCount: 0 };
                                        return (
                                            <tr key={batch.id} className="is-clickable" onClick={() => enterBatch(batch)}>
                                                <td>
                                                    <div className="ada-batch-cell">
                                                        <span className="ada-batch-folder is-small">
                                                            <Folder size={18} strokeWidth={1.6} />
                                                        </span>
                                                        <div>
                                                            <div className="ada-strong">{batch.name}</div>
                                                            <div className="ada-muted">{batch.remark || '-'}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="is-right">{stats.total}</td>
                                                <td className="is-right">{stats.failed}</td>
                                                <td className="is-right">{stats.collected}</td>
                                                <td className="is-right">{stats.fissioned}</td>
                                                <td className="is-right">{stats.fissionCount}</td>
                                                <td>{batch.createdBy}</td>
                                                <td>{batch.createdAt}</td>
                                                <td className="is-right">
                                                    <span className="ada-row-actions">
                                                        <button
                                                            type="button"
                                                            className="ada-link-btn"
                                                            onClick={(event) => {
                                                                event.stopPropagation();
                                                                enterBatch(batch);
                                                            }}
                                                        >
                                                            进入
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="ada-link-btn"
                                                            onClick={(event) => {
                                                                event.stopPropagation();
                                                                setImportBatch(batch);
                                                            }}
                                                        >
                                                            导入链接
                                                        </button>
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination
                            total={filteredBatches.length}
                            page={currentPage}
                            pageSize={pageSize}
                            onPageChange={setPage}
                            onPageSizeChange={(size) => {
                                setPageSize(size);
                                setPage(1);
                            }}
                        />
                    </>
                )}
            </section>

            <Dialog
                open={createOpen}
                title="新建商品池批次"
                width={560}
                onClose={() => setCreateOpen(false)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setCreateOpen(false)}>
                            取消
                        </button>
                        <button type="button" className="ada-btn ada-btn-primary" onClick={submitCreate}>
                            创建批次
                        </button>
                    </>
                }
            >
                <div className="ada-form">
                    <Field label="批次名称" required error={errors.name}>
                        <input
                            className="ada-input"
                            placeholder="例如：2026-12 箱包热销批次"
                            value={name}
                            onChange={(event) => {
                                setName(event.target.value);
                                setErrors({});
                            }}
                        />
                    </Field>
                    <Field label="备注" hint={`${remark.length}/100`}>
                        <input
                            className="ada-input"
                            maxLength={100}
                            placeholder="可选，说明批次用途"
                            value={remark}
                            onChange={(event) => setRemark(event.target.value)}
                        />
                    </Field>
                    <Field
                        label="商品链接"
                        hint={`已识别 ${dhgateLinks.length} 条敦煌链接${invalidLinkCount > 0 ? `，${invalidLinkCount} 条非敦煌链接将忽略` : ''}；也可先创建批次，之后再导入或批量添加。`}
                    >
                        <div className="ada-link-file">
                            <input type="file" accept=".txt,.csv" onChange={readBatchFile} />
                            <span className="ada-btn ada-btn-sm">选择 .txt / .csv 文件</span>
                        </div>
                        <textarea
                            className="ada-textarea"
                            rows={6}
                            placeholder={'每行一条敦煌商品链接，例如：\nhttps://www.dhgate.com/product/women-tote-bag/660011223344.html'}
                            value={linksText}
                            onChange={(event) => setLinksText(event.target.value)}
                        />
                    </Field>
                </div>
            </Dialog>

            <FissionConfigDialog open={configOpen} onClose={() => setConfigOpen(false)} />

            <LinkImportDialog
                open={importBatch !== null}
                title={importBatch ? `导入商品链接 · ${importBatch.name}` : '导入商品链接'}
                existingLinks={importBatch ? collectionItems.filter((item) => item.batchId === importBatch.id).map((item) => item.link) : []}
                onClose={() => setImportBatch(null)}
                onSubmit={(links) => {
                    if (!importBatch) return;
                    dispatch({ type: 'IMPORT_LINKS', batchId: importBatch.id, links });
                    toast(`已导入 ${links.length} 条链接`);
                }}
            />
        </div>
    );
}
