import React, { useEffect, useMemo, useState } from 'react';
import { useDist, useToast } from '../store/store';
import {
    ConfirmDialog,
    Dialog,
    EmptyState,
    Field,
    Pagination,
    Switch,
    Tag,
    activityMeta,
    memberTone,
    reviewMeta,
} from '../components/ui';
import type { Activity, DistTenant } from '../store/types';

function activityToneClass(activity: Activity) {
    if (activity.result === 'approved') return 'is-approved';
    if (activity.result === 'rejected') return 'is-rejected';
    if (activity.result === 'pending') return 'is-pending';
    if (activity.result === 'withdrawn') return 'is-withdrawn';
    if (activity.action.includes('启用')) return 'is-approved';
    if (activity.action.includes('停用')) return 'is-withdrawn';
    return 'is-default';
}

export function DistributionTenantsPage() {
    const { state, dispatch } = useDist();
    const toast = useToast();

    const [keyword, setKeyword] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [enabledFilter, setEnabledFilter] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    useEffect(() => {
        setPage(1);
    }, [keyword, statusFilter, enabledFilter]);

    const tenantMap = useMemo(() => new Map(state.tenants.map((tenant) => [tenant.id, tenant])), [state.tenants]);
    const records = useMemo(
        () =>
            state.records
                .filter((record) => {
                    const tenant = tenantMap.get(record.tenantId);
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
                    if (statusFilter && record.status !== statusFilter) return false;
                    if (enabledFilter === 'enabled' && !record.enabled) return false;
                    if (enabledFilter === 'disabled' && record.enabled) return false;
                    return true;
                })
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        [state.records, tenantMap, keyword, statusFilter, enabledFilter],
    );

    const availableTenants = useMemo(
        () => state.tenants.filter((tenant) => !state.records.some((record) => record.tenantId === tenant.id)),
        [state.tenants, state.records],
    );

    const pageCount = Math.max(1, Math.ceil(records.length / pageSize));
    const currentPage = Math.min(page, pageCount);
    const pagedRecords = records.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const [addOpen, setAddOpen] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickerQuery, setPickerQuery] = useState('');
    const [pickerSelected, setPickerSelected] = useState('');
    const [draftTenantId, setDraftTenantId] = useState('');
    const [draftRemark, setDraftRemark] = useState('');
    const [addErrors, setAddErrors] = useState<Record<string, string>>({});

    const [confirmDisable, setConfirmDisable] = useState<DistTenant | null>(null);
    const [timelineRecord, setTimelineRecord] = useState<DistTenant | null>(null);
    const [resubmitRecord, setResubmitRecord] = useState<DistTenant | null>(null);
    const [resubmitRemark, setResubmitRemark] = useState('');

    const selectedTenant = draftTenantId ? tenantMap.get(draftTenantId) : undefined;
    const resubmitTenant = resubmitRecord ? tenantMap.get(resubmitRecord.tenantId) : undefined;
    const resubmitLatestReview = resubmitRecord
        ? state.reviews
              .filter((review) => review.recordId === resubmitRecord.id)
              .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]
        : undefined;
    const resubmitRejectReason =
        resubmitLatestReview?.status === 'rejected' ? resubmitLatestReview.reviewRemark || '' : '';
    const timelineTenant = timelineRecord ? tenantMap.get(timelineRecord.tenantId) : undefined;
    const timelineItems = timelineRecord
        ? (state.activities || [])
              .filter((activity) => activity.recordId === timelineRecord.id)
              .sort((a, b) => b.time.localeCompare(a.time))
        : [];


    const pickerRows = useMemo(
        () =>
            availableTenants.filter(
                (tenant) =>
                    !pickerQuery ||
                    tenant.id.includes(pickerQuery) ||
                    tenant.username.includes(pickerQuery) ||
                    tenant.nickname.includes(pickerQuery) ||
                    tenant.phone.includes(pickerQuery),
            ),
        [availableTenants, pickerQuery],
    );

    const openAdd = () => {
        setDraftTenantId('');
        setDraftRemark('');
        setAddErrors({});
        setPickerQuery('');
        setPickerSelected('');
        setAddOpen(true);
    };

    const openPicker = () => {
        setPickerQuery('');
        setPickerSelected(draftTenantId);
        setPickerOpen(true);
    };

    const submitAdd = () => {
        const errors: Record<string, string> = {};
        if (!draftTenantId) errors.tenant = '请选择租户';
        setAddErrors(errors);
        if (Object.keys(errors).length) return;
        dispatch({
            type: 'ADD',
            tenantId: draftTenantId,
            remark: draftRemark.trim(),
        });
        toast('已提交审核，审核通过后生效');
        setAddOpen(false);
    };

    const openResubmit = (record: DistTenant) => {
        setResubmitRecord(record);
        setResubmitRemark(record.remark);
    };

    const submitResubmit = () => {
        if (!resubmitRecord) return;
        dispatch({ type: 'RESUBMIT', recordId: resubmitRecord.id, remark: resubmitRemark.trim() });
        toast('已重新提交审核');
        setResubmitRecord(null);
    };


    const toggleEnabled = (record: DistTenant, value: boolean) => {
        if (value) {
            dispatch({ type: 'TOGGLE', recordId: record.id });
            toast('已启用');
        } else {
            setConfirmDisable(record);
        }
    };

    return (
        <div className="ada-stack ada-list-page">
            <section className="ada-card ada-list-card">
                <div className="ada-card-head" data-annotation-id="adt-row-actions">
                    <div className="ada-card-title">铺货租户</div>
                    <div className="ada-head-actions">
                        <button type="button" className="ada-btn ada-btn-sm ada-btn-warning" onClick={openAdd}>
                            新增铺货租户
                        </button>
                    </div>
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
                        <span className="ada-filter-label">审核状态</span>
                        <select className="ada-select" style={{ width: 130 }} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                            <option value="">全部</option>
                            <option value="pending">待审核</option>
                            <option value="approved">已通过</option>
                            <option value="rejected">已驳回</option>
                        </select>
                    </label>
                    <label className="ada-filter-item">
                        <span className="ada-filter-label">启用状态</span>
                        <select className="ada-select" style={{ width: 120 }} value={enabledFilter} onChange={(event) => setEnabledFilter(event.target.value)}>
                            <option value="">全部</option>
                            <option value="enabled">已启用</option>
                            <option value="disabled">未启用</option>
                        </select>
                    </label>
                    <button
                        type="button"
                        className="ada-btn ada-btn-sm"
                        onClick={() => {
                            setKeyword('');
                            setStatusFilter('');
                            setEnabledFilter('');
                        }}
                    >
                        重置
                    </button>
                </div>

                <div className="ada-table-wrap">
                    <table className="ada-table is-compact" style={{ minWidth: 970 }}>
                        <colgroup>
                            <col style={{ width: 200 }} />
                            <col style={{ width: 115 }} />
                            <col style={{ width: 95 }} />
                            <col style={{ width: 175 }} />
                            <col style={{ width: 75 }} />
                            <col style={{ width: 145 }} />
                            <col style={{ width: 165 }} />
                        </colgroup>
                        <thead>
                            <tr>
                                <th>租户</th>
                                <th>手机号</th>
                                <th>会员类型</th>
                                <th data-annotation-id="adt-status-enable">审核状态</th>
                                <th>启用</th>
                                <th>创建时间</th>
                                <th className="is-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {records.length === 0 && (
                                <tr>
                                    <td colSpan={7}>
                                        <EmptyState title="暂无铺货租户" desc="从已注册租户中选择开通自动铺货。" />
                                    </td>
                                </tr>
                            )}
                            {pagedRecords.map((record) => {
                                const tenant = tenantMap.get(record.tenantId);
                                if (!tenant) return null;
                                const latestReview = state.reviews
                                    .filter((review) => review.recordId === record.id)
                                    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
                                const rejectReason =
                                    latestReview?.status === 'rejected' ? latestReview.reviewRemark || '' : '';
                                return (
                                    <tr key={record.id}>
                                        <td>
                                            <div className="ada-strong">{tenant.nickname}</div>
                                            <div className="ada-muted">
                                                {tenant.id} · {tenant.username}
                                            </div>
                                        </td>
                                        <td>{tenant.phone}</td>
                                        <td>
                                            <Tag tone={memberTone(tenant.memberType)}>{tenant.memberType}</Tag>
                                        </td>
                                        <td>
                                            <div className="ada-tag-row">
                                                <Tag tone={reviewMeta[record.status].tone}>{reviewMeta[record.status].label}</Tag>
                                            </div>
                                            {rejectReason && (
                                                <div className="ada-reject-reason" title={rejectReason}>
                                                    驳回原因：{rejectReason}
                                                </div>
                                            )}
                                        </td>
                                        <td>
                                            <Switch
                                                checked={record.enabled}
                                                disabled={record.status !== 'approved'}
                                                title={record.status !== 'approved' ? '审核通过后可启用' : undefined}
                                                onChange={(value) => toggleEnabled(record, value)}
                                            />
                                        </td>
                                        <td>{record.createdAt}</td>
                                        <td className="is-right">
                                            <span className="ada-row-actions">
                                                {record.status === 'rejected' && (
                                                    <button
                                                        type="button"
                                                        className="ada-link-btn"
                                                        onClick={() => openResubmit(record)}
                                                    >
                                                        重新发起
                                                    </button>
                                                )}
                                                <button type="button" className="ada-link-btn" onClick={() => setTimelineRecord(record)}>
                                                    日志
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
                    total={records.length}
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
                open={addOpen}
                title="新增铺货租户"
                width={620}
                onClose={() => setAddOpen(false)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setAddOpen(false)}>
                            取消
                        </button>
                        <button type="button" className="ada-btn ada-btn-primary" onClick={submitAdd}>
                            提交审核
                        </button>
                    </>
                }
            >
                <div className="ada-form">
                    <div data-annotation-id="adt-tenant-scope">
                        <Field label="选择租户" required error={addErrors.tenant}>
                            <button type="button" className="ada-select-trigger" onClick={openPicker}>
                                <span className={selectedTenant ? '' : 'ada-placeholder'}>
                                    {selectedTenant
                                        ? `${selectedTenant.nickname}（${selectedTenant.id} · ${selectedTenant.username}）`
                                        : '请选择已注册租户'}
                                </span>
                                <span className="ada-caret">▾</span>
                            </button>
                        </Field>
                    </div>

                    {selectedTenant && (
                        <div className="ada-tenant-summary">
                            <div>
                                <span className="ada-kv-label">手机号</span>
                                {selectedTenant.phone}
                            </div>
                            <div>
                                <span className="ada-kv-label">会员类型</span>
                                {selectedTenant.memberType}
                            </div>
                        </div>
                    )}

                    <Field label="申请备注" hint={`${draftRemark.length}/200`}>
                        <textarea
                            className="ada-textarea"
                            rows={3}
                            maxLength={200}
                            placeholder="请说明本次开通用途，便于审核"
                            value={draftRemark}
                            onChange={(event) => setDraftRemark(event.target.value)}
                        />
                    </Field>
                </div>
            </Dialog>

            <Dialog
                open={pickerOpen}
                title="选择租户"
                width={780}
                zIndex={1100}
                onClose={() => setPickerOpen(false)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setPickerOpen(false)}>
                            取消
                        </button>
                        <button
                            type="button"
                            className="ada-btn ada-btn-primary"
                            disabled={!pickerSelected}
                            onClick={() => {
                                setDraftTenantId(pickerSelected);
                                setPickerOpen(false);
                            }}
                        >
                            确定选择
                        </button>
                    </>
                }
            >
                <div className="ada-form">
                    <input
                        className="ada-input"
                        placeholder="搜索租户 ID / 用户名 / 昵称 / 手机号"
                        value={pickerQuery}
                        onChange={(event) => setPickerQuery(event.target.value)}
                    />
                    <div className="ada-picker-table">
                        <table className="ada-table is-compact">
                            <colgroup>
                                <col style={{ width: 40 }} />
                                <col style={{ width: 175 }} />
                                <col style={{ width: 105 }} />
                                <col style={{ width: 80 }} />
                                <col style={{ width: 70 }} />
                            </colgroup>
                            <thead>
                                <tr>
                                    <th />
                                    <th>租户</th>
                                    <th>手机号</th>
                                    <th>会员类型</th>
                                    <th>用户类型</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pickerRows.length === 0 && (
                                    <tr>
                                        <td colSpan={5}>
                                            <EmptyState title="没有可选择的租户" desc="已加入铺货的租户不会重复出现在这里。" />
                                        </td>
                                    </tr>
                                )}
                                {pickerRows.map((tenant) => (
                                    <tr
                                        key={tenant.id}
                                        className={`is-clickable ${pickerSelected === tenant.id ? 'is-selected' : ''}`}
                                        onClick={() => setPickerSelected(tenant.id)}
                                    >
                                        <td>
                                            <input type="radio" checked={pickerSelected === tenant.id} readOnly />
                                        </td>
                                        <td>
                                            <div className="ada-strong">{tenant.nickname}</div>
                                            <div className="ada-muted">
                                                {tenant.id} · {tenant.username}
                                            </div>
                                        </td>
                                        <td>{tenant.phone}</td>
                                        <td>
                                            <Tag tone={memberTone(tenant.memberType)}>{tenant.memberType}</Tag>
                                        </td>
                                        <td>{tenant.userType}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="ada-muted">仅显示尚未加入铺货的已注册租户。</div>
                </div>
            </Dialog>

            <Dialog
                open={timelineRecord !== null}
                title={timelineTenant ? `操作日志 · ${timelineTenant.nickname}` : '操作日志'}
                width={720}
                onClose={() => setTimelineRecord(null)}
                footer={
                    <button type="button" className="ada-btn" onClick={() => setTimelineRecord(null)}>
                        关闭
                    </button>
                }
            >
                {timelineRecord && timelineTenant && (
                    <div className="ada-stack">
                        <div className="ada-tenant-summary">
                            <div>
                                <span className="ada-kv-label">租户</span>
                                {timelineTenant.nickname}（{timelineTenant.id} · {timelineTenant.username}）
                            </div>
                            <div>
                                <span className="ada-kv-label">手机号</span>
                                {timelineTenant.phone}
                            </div>
                            <div>
                                <span className="ada-kv-label">审核状态</span>
                                <Tag tone={reviewMeta[timelineRecord.status].tone}>{reviewMeta[timelineRecord.status].label}</Tag>
                            </div>
                            <div>
                                <span className="ada-kv-label">启用状态</span>
                                {timelineRecord.status === 'approved'
                                    ? timelineRecord.enabled
                                        ? '已启用'
                                        : '已停用'
                                    : '审核通过后可启用'}
                            </div>
                        </div>
                        {timelineItems.length === 0 ? (
                            <EmptyState title="暂无操作日志" />
                        ) : (
                            <div className="ada-timeline">
                                {timelineItems.map((activity) => (
                                    <div key={activity.id} className={`ada-timeline-item ${activityToneClass(activity)}`}>
                                        <span className="ada-timeline-dot" />
                                        <div className="ada-timeline-time">{activity.time}</div>
                                        <div className="ada-timeline-card">
                                            <div className="ada-timeline-head">
                                                <span className="ada-strong">{activity.action}</span>
                                                {activity.result &&
                                                    (activity.action.includes('审核') || activity.result === 'withdrawn') && (
                                                        <Tag tone={activityMeta[activity.result].tone}>
                                                            {activityMeta[activity.result].label}
                                                        </Tag>
                                                    )}
                                            </div>
                                            <div className="ada-timeline-actor">操作人：{activity.actor}</div>
                                            {activity.summary.length > 0 && (
                                                <ul className="ada-timeline-lines">
                                                    {activity.summary.map((line, index) => (
                                                        <li key={index}>{line}</li>
                                                    ))}
                                                </ul>
                                            )}
                                            {activity.remark && (
                                                <div className="ada-timeline-remark">
                                                    {activity.action.includes('审核') ? '审核意见' : '备注'}：{activity.remark}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </Dialog>

            <Dialog
                open={resubmitRecord !== null}
                title={resubmitTenant ? `重新发起申请 · ${resubmitTenant.nickname}` : '重新发起申请'}
                width={560}
                onClose={() => setResubmitRecord(null)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setResubmitRecord(null)}>
                            取消
                        </button>
                        <button type="button" className="ada-btn ada-btn-primary" onClick={submitResubmit}>
                            提交审核
                        </button>
                    </>
                }
            >
                {resubmitRecord && resubmitTenant && (
                    <div className="ada-form">
                        <div className="ada-tenant-summary">
                            <div>
                                <span className="ada-kv-label">租户</span>
                                {resubmitTenant.nickname}（{resubmitTenant.id} · {resubmitTenant.username}）
                            </div>
                            <div>
                                <span className="ada-kv-label">手机号</span>
                                {resubmitTenant.phone}
                            </div>
                        </div>
                        {resubmitRejectReason && (
                            <div className="ada-hint-box">驳回原因：{resubmitRejectReason}</div>
                        )}
                        <Field label="申请备注" hint={`${resubmitRemark.length}/200`}>
                            <textarea
                                className="ada-textarea"
                                rows={3}
                                maxLength={200}
                                placeholder="请补充申请说明，便于审核"
                                value={resubmitRemark}
                                onChange={(event) => setResubmitRemark(event.target.value)}
                            />
                        </Field>
                    </div>
                )}
            </Dialog>

            <ConfirmDialog
                open={confirmDisable !== null}
                title="停用铺货租户"
                danger
                confirmText="确认停用"
                onCancel={() => setConfirmDisable(null)}
                onConfirm={() => {
                    if (confirmDisable) {
                        dispatch({ type: 'TOGGLE', recordId: confirmDisable.id });
                        toast('已停用');
                    }
                    setConfirmDisable(null);
                }}
            >
                停用后该租户将不能继续自动铺货，已上架商品不受影响。
            </ConfirmDialog>
        </div>
    );
}
