import React, { useEffect, useMemo, useState } from 'react';
import { useDist, useToast } from '../store/store';
import { Dialog, EmptyState, Field, Pagination, Tag, approverMeta, fmt, memberTone, reviewMeta } from '../components/ui';
import type { ReviewRequest } from '../store/types';

export function DistributionTenantAuditPage() {
    const { state, dispatch } = useDist();
    const toast = useToast();
    const [keyword, setKeyword] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    useEffect(() => {
        setPage(1);
    }, [keyword, typeFilter, statusFilter]);

    const tenantMap = useMemo(() => new Map(state.tenants.map((tenant) => [tenant.id, tenant])), [state.tenants]);

    const rows = useMemo(
        () =>
            state.reviews
                .filter((review) => {
                    const tenant = tenantMap.get(review.tenantId);
                    if (!tenant) return false;
                    if (
                        keyword &&
                        !tenant.id.includes(keyword) &&
                        !tenant.username.includes(keyword) &&
                        !tenant.nickname.includes(keyword) &&
                        !tenant.phone.includes(keyword)
                    ) {
                        return false;
                    }
                    if (typeFilter && review.type !== typeFilter) return false;
                    if (statusFilter && review.status !== statusFilter) return false;
                    return true;
                })
                .sort((a, b) => {
                    if (a.status === 'pending' && b.status !== 'pending') return -1;
                    if (b.status === 'pending' && a.status !== 'pending') return 1;
                    return b.submittedAt.localeCompare(a.submittedAt);
                }),
        [state.reviews, tenantMap, keyword, typeFilter, statusFilter],
    );

    const [targetId, setTargetId] = useState<string | null>(null);
    const [reviewRemark, setReviewRemark] = useState('');
    const [remarkError, setRemarkError] = useState('');

    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    const currentPage = Math.min(page, pageCount);
    const pagedRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const target = targetId ? state.reviews.find((review) => review.id === targetId) || null : null;
    const tenant = target ? tenantMap.get(target.tenantId) : undefined;
    const currentIndex = target ? (target.approvers || []).findIndex((approver) => approver.status === 'pending') : -1;
    const currentApprover = target && currentIndex >= 0 ? (target.approvers || [])[currentIndex] : undefined;
    const readonly = !target || target.status !== 'pending' || !currentApprover;

    const openReview = (review: ReviewRequest) => {
        setTargetId(review.id);
        setReviewRemark('');
        setRemarkError('');
    };

    const submit = (result: 'approved' | 'rejected') => {
        if (!target || !currentApprover) return;
        if (result === 'rejected' && !reviewRemark.trim()) {
            setRemarkError('驳回必须填写审核备注');
            return;
        }
        const nextWaiting =
            result === 'approved'
                ? (target.approvers || []).slice(currentIndex + 1).find((approver) => approver.status === 'waiting')
                : undefined;
        dispatch({ type: 'REVIEW', reviewId: target.id, result, remark: reviewRemark.trim() });
        if (nextWaiting) {
            toast(`审核通过，待${nextWaiting.name}审核`);
            setReviewRemark('');
            setRemarkError('');
            return;
        }
        toast(result === 'approved' ? '审核通过' : '已驳回');
        setTargetId(null);
    };

    return (
        <div className="ada-stack ada-list-page">
            <section className="ada-card ada-list-card">
                <div className="ada-card-head">
                    <div className="ada-card-title">铺货租户审核</div>
                </div>

                <div className="ada-filter">
                    <label className="ada-filter-item">
                        <span className="ada-filter-label">租户</span>
                        <input
                            className="ada-input"
                            style={{ width: 210 }}
                            placeholder="租户 ID / 用户名 / 昵称 / 手机号"
                            value={keyword}
                            onChange={(event) => setKeyword(event.target.value)}
                        />
                    </label>
                    <label className="ada-filter-item">
                        <span className="ada-filter-label">申请类型</span>
                        <select className="ada-select" style={{ width: 120 }} value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                            <option value="">全部</option>
                            <option value="create">新增</option>
                            <option value="change">修改</option>
                        </select>
                    </label>
                    <label className="ada-filter-item">
                        <span className="ada-filter-label">审核状态</span>
                        <select className="ada-select" style={{ width: 130 }} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                            <option value="">全部</option>
                            <option value="pending">待审核</option>
                            <option value="approved">已通过</option>
                            <option value="rejected">已驳回</option>
                        </select>
                    </label>
                    <button
                        type="button"
                        className="ada-btn ada-btn-sm"
                        onClick={() => {
                            setKeyword('');
                            setTypeFilter('');
                            setStatusFilter('');
                        }}
                    >
                        重置
                    </button>
                </div>

                <div className="ada-table-wrap">
                    <table className="ada-table is-compact" style={{ minWidth: 1360 }}>
                        <colgroup>
                            <col style={{ width: 120 }} />
                            <col style={{ width: 175 }} />
                            <col style={{ width: 70 }} />
                            <col style={{ width: 110 }} />
                            <col style={{ width: 140 }} />
                            <col style={{ width: 90 }} />
                            <col style={{ width: 140 }} />
                            <col style={{ width: 185 }} />
                            <col style={{ width: 130 }} />
                            <col style={{ width: 130 }} />
                            <col style={{ width: 75 }} />
                        </colgroup>
                        <thead>
                            <tr>
                                <th>申请编号</th>
                                <th>租户</th>
                                <th>申请类型</th>
                                <th>专用店铺</th>
                                <th>专用算力点数</th>
                                <th>审核状态</th>
                                <th>申请信息</th>
                                <th>审核人及状态</th>
                                <th>申请备注</th>
                                <th>审核备注</th>
                                <th className="is-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 && (
                                <tr>
                                    <td colSpan={11}>
                                        <EmptyState title="暂无审核记录" desc="新增或修改铺货租户后会在这里生成审核申请。" />
                                    </td>
                                </tr>
                            )}
                            {pagedRows.map((review) => {
                                const item = tenantMap.get(review.tenantId);
                                if (!item) return null;
                                const approvers = review.approvers || [];
                                const approvedCount = approvers.filter((approver) => approver.status === 'approved').length;
                                return (
                                    <tr key={review.id}>
                                        <td className="ada-mono">{review.id}</td>
                                        <td>
                                            <div className="ada-strong">{item.nickname}</div>
                                            <div className="ada-muted">
                                                {item.id} · {item.username}
                                            </div>
                                        </td>
                                        <td>
                                            <Tag tone={review.type === 'create' ? 'primary' : 'warning'}>
                                                {review.type === 'create' ? '新增' : '修改'}
                                            </Tag>
                                        </td>
                                        <td>
                                            {review.previousShops} → {review.proposedShops}
                                        </td>
                                        <td>
                                            {fmt(review.previousCompute)} → {fmt(review.proposedCompute)}
                                        </td>
                                        <td>
                                            <Tag tone={reviewMeta[review.status].tone}>{reviewMeta[review.status].label}</Tag>
                                            <div className="ada-muted">
                                                {approvedCount}/{approvers.length} 已通过
                                            </div>
                                        </td>
                                        <td>
                                            <div>{review.applicant}</div>
                                            <div className="ada-muted">{review.submittedAt}</div>
                                        </td>
                                        <td>
                                            <div className="ada-approver-list">
                                                {approvers.map((approver) => (
                                                    <div key={approver.name} className="ada-approver-line">
                                                        <span>{approver.name}</span>
                                                        <Tag tone={approverMeta[approver.status].tone}>
                                                            {approverMeta[approver.status].label}
                                                        </Tag>
                                                    </div>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="ada-wrap-text">{review.remark || '-'}</td>
                                        <td className="ada-wrap-text">{review.reviewRemark || '-'}</td>
                                        <td className="is-right">
                                            <span className="ada-row-actions">
                                                <button type="button" className="ada-link-btn" onClick={() => openReview(review)}>
                                                    查看
                                                </button>
                                                {review.status === 'pending' && (
                                                    <button type="button" className="ada-link-btn" onClick={() => openReview(review)}>
                                                        审核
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
                    total={rows.length}
                    page={currentPage}
                    pageSize={pageSize}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                />
            </section>

            <Dialog
                open={target !== null}
                title={target?.type === 'change' ? '铺货租户变更审核' : '铺货租户审核'}
                width={720}
                onClose={() => setTargetId(null)}
                footer={
                    !readonly ? (
                        <>
                            <button type="button" className="ada-btn ada-btn-danger" onClick={() => submit('rejected')}>
                                驳回
                            </button>
                            <button type="button" className="ada-btn ada-btn-primary" onClick={() => submit('approved')}>
                                审核通过
                            </button>
                        </>
                    ) : (
                        <button type="button" className="ada-btn" onClick={() => setTargetId(null)}>
                            关闭
                        </button>
                    )
                }
            >
                {target && tenant && (
                    <div className="ada-stack">
                        <div className="ada-review-status">
                            <Tag tone={reviewMeta[target.status].tone}>{reviewMeta[target.status].label}</Tag>
                            <Tag tone={target.type === 'create' ? 'primary' : 'warning'}>
                                {target.type === 'create' ? '新增铺货租户' : '修改专用额度'}
                            </Tag>
                        </div>

                        <div className="ada-compare-grid">
                            <div className="ada-compare-card">
                                <div className="ada-compare-title">修改后的</div>
                                <div className="ada-compare-row">
                                    <span className="ada-kv-label">租户</span>
                                    {tenant.nickname}（{tenant.id} · {tenant.username}）
                                </div>
                                <div className="ada-compare-row">
                                    <span className="ada-kv-label">会员类型</span>
                                    <Tag tone={memberTone(tenant.memberType)}>{tenant.memberType}</Tag>
                                </div>
                                <div className="ada-compare-row">
                                    <span className="ada-kv-label">专用店铺数</span>
                                    <strong>{target.proposedShops}</strong>
                                </div>
                                <div className="ada-compare-row">
                                    <span className="ada-kv-label">专用算力点数</span>
                                    <strong>{fmt(target.proposedCompute)}</strong>
                                </div>
                            </div>
                            <div className="ada-compare-card">
                                <div className="ada-compare-title">原值</div>
                                <div className="ada-compare-row">
                                    <span className="ada-kv-label">租户</span>
                                    {tenant.nickname}（{tenant.id} · {tenant.username}）
                                </div>
                                <div className="ada-compare-row">
                                    <span className="ada-kv-label">会员类型</span>
                                    <Tag tone={memberTone(tenant.memberType)}>{tenant.memberType}</Tag>
                                </div>
                                <div className="ada-compare-row">
                                    <span className="ada-kv-label">专用店铺数</span>
                                    {target.type === 'create' ? '未开通' : target.previousShops}
                                </div>
                                <div className="ada-compare-row">
                                    <span className="ada-kv-label">专用算力点数</span>
                                    {target.type === 'create' ? '未开通' : fmt(target.previousCompute)}
                                </div>
                            </div>
                        </div>

                        <div className="ada-review-block">
                            <div className="ada-compare-title">申请信息</div>
                            <div className="ada-review-meta">
                                <div>
                                    <span className="ada-kv-label">申请人</span>
                                    {target.applicant}
                                </div>
                                <div>
                                    <span className="ada-kv-label">申请时间</span>
                                    {target.submittedAt}
                                </div>
                                <div className="is-full">
                                    <span className="ada-kv-label">申请备注</span>
                                    <span className="ada-wrap-text">{target.remark || '-'}</span>
                                </div>
                            </div>
                        </div>

                        <div className="ada-review-block">
                            <div className="ada-compare-title ada-review-title-row">
                                <span>审核信息</span>
                                {!readonly && currentApprover && (
                                    <span className="ada-current-reviewer">
                                        当前审核人：{currentApprover.name}
                                    </span>
                                )}
                            </div>
                            <div className="ada-table-wrap">
                                <table className="ada-table is-compact ada-audit-approvers">
                                    <colgroup>
                                        <col style={{ width: 90 }} />
                                        <col style={{ width: 150 }} />
                                        <col style={{ width: 90 }} />
                                        <col style={{ width: 80 }} />
                                        <col />
                                    </colgroup>
                                    <thead>
                                        <tr>
                                            <th>审核人</th>
                                            <th>时间</th>
                                            <th>状态</th>
                                            <th>结果</th>
                                            <th>理由</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(target.approvers || []).map((approver) => (
                                            <tr key={approver.name}>
                                                <td>{approver.name}</td>
                                                <td>{approver.reviewedAt || '-'}</td>
                                                <td>
                                                    <Tag tone={approverMeta[approver.status].tone}>
                                                        {approverMeta[approver.status].label}
                                                    </Tag>
                                                </td>
                                                <td>
                                                    {approver.status === 'approved'
                                                        ? '通过'
                                                        : approver.status === 'rejected'
                                                          ? '驳回'
                                                          : '-'}
                                                </td>
                                                <td className="ada-wrap-text">{approver.remark || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {!readonly && (
                            <Field label="审核备注" required error={remarkError} hint="驳回时必须填写原因；通过可不填">
                                <textarea
                                    className="ada-textarea"
                                    rows={3}
                                    placeholder="请输入审核备注"
                                    value={reviewRemark}
                                    onChange={(event) => {
                                        setReviewRemark(event.target.value);
                                        setRemarkError('');
                                    }}
                                />
                            </Field>
                        )}
                    </div>
                )}
            </Dialog>
        </div>
    );
}
