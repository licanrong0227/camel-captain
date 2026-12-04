import React, { useEffect, useMemo, useState } from 'react';
import { useDist, useToast } from '../store/store';
import {
    ConfirmDialog,
    Dialog,
    EmptyState,
    Field,
    Pagination,
    Progress,
    Switch,
    Tag,
    activityMeta,
    fmt,
    memberTone,
    reviewMeta,
} from '../components/ui';
import type { Activity, DistTenant, RegisteredTenant } from '../store/types';
import { buildComputeRecords, buildShopRecords } from '../store/consumptionUtils';

const usedComputeOf = (tenant: RegisteredTenant) => Math.max(0, tenant.computeTotal - tenant.computeBalance);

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
    const [draftShops, setDraftShops] = useState('20');
    const [draftCompute, setDraftCompute] = useState('20000');
    const [draftRemark, setDraftRemark] = useState('');
    const [addErrors, setAddErrors] = useState<Record<string, string>>({});

    const [editRecord, setEditRecord] = useState<DistTenant | null>(null);
    const [editShops, setEditShops] = useState('');
    const [editCompute, setEditCompute] = useState('');
    const [editRemark, setEditRemark] = useState('');
    const [editErrors, setEditErrors] = useState<Record<string, string>>({});

    const [confirmDisable, setConfirmDisable] = useState<DistTenant | null>(null);
    const [timelineRecord, setTimelineRecord] = useState<DistTenant | null>(null);
    const [consumeRecord, setConsumeRecord] = useState<DistTenant | null>(null);
    const [shopDetailRecord, setShopDetailRecord] = useState<DistTenant | null>(null);
    const [computeUseFilter, setComputeUseFilter] = useState('');
    const [computeKeyword, setComputeKeyword] = useState('');
    const [computePage, setComputePage] = useState(1);
    const [computePageSize, setComputePageSize] = useState(10);

    const selectedTenant = draftTenantId ? tenantMap.get(draftTenantId) : undefined;
    const editTenant = editRecord ? tenantMap.get(editRecord.tenantId) : undefined;
    const timelineTenant = timelineRecord ? tenantMap.get(timelineRecord.tenantId) : undefined;
    const timelineItems = timelineRecord
        ? (state.activities || [])
              .filter((activity) => activity.recordId === timelineRecord.id)
              .sort((a, b) => b.time.localeCompare(a.time))
        : [];

    const consumeTenant = consumeRecord ? tenantMap.get(consumeRecord.tenantId) : undefined;
    const shopDetailTenant = shopDetailRecord ? tenantMap.get(shopDetailRecord.tenantId) : undefined;
    const shopDetailRows = useMemo(
        () =>
            shopDetailRecord
                ? buildShopRecords(shopDetailRecord).filter((item) => item.status === 'granted')
                : [],
        [shopDetailRecord],
    );
    const computeRecords = useMemo(() => {
        if (!consumeRecord) return [];
        const sorted = buildComputeRecords(consumeRecord).sort((a, b) => b.time.localeCompare(a.time));
        let remainingUsed = consumeRecord.usedCompute;
        return sorted.map((item) => {
            const balanceAfter = Math.max(0, consumeRecord.compute - remainingUsed);
            remainingUsed -= item.amount;
            return { ...item, balanceAfter };
        });
    }, [consumeRecord]);
    const computeUseOptions = Array.from(new Set(computeRecords.map((item) => item.use)));
    const filteredComputeRecords = computeRecords.filter((item) => {
        if (computeUseFilter && item.use !== computeUseFilter) return false;
        if (
            computeKeyword &&
            !item.productName.includes(computeKeyword) &&
            !item.productCode.includes(computeKeyword)
        ) {
            return false;
        }
        return true;
    });
    const computePageCount = Math.max(1, Math.ceil(filteredComputeRecords.length / computePageSize));
    const computeCurrentPage = Math.min(computePage, computePageCount);
    const pagedComputeRecords = filteredComputeRecords.slice(
        (computeCurrentPage - 1) * computePageSize,
        computeCurrentPage * computePageSize,
    );

    useEffect(() => {
        setComputePage(1);
    }, [computeUseFilter, computeKeyword, consumeRecord]);

    const openConsume = (record: DistTenant) => {
        setConsumeRecord(record);
        setComputeUseFilter('');
        setComputeKeyword('');
        setComputePage(1);
    };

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
        setDraftShops('20');
        setDraftCompute('20000');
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
        if (!Number.isInteger(Number(draftShops)) || Number(draftShops) <= 0) errors.shops = '请输入正整数';
        if (!Number.isInteger(Number(draftCompute)) || Number(draftCompute) <= 0) errors.compute = '请输入正整数';
        setAddErrors(errors);
        if (Object.keys(errors).length) return;
        dispatch({
            type: 'ADD',
            tenantId: draftTenantId,
            shops: Number(draftShops),
            compute: Number(draftCompute),
            remark: draftRemark.trim(),
        });
        toast('已提交审核，审核通过后生效');
        setAddOpen(false);
    };

    const openEdit = (record: DistTenant) => {
        setEditRecord(record);
        setEditShops(String(record.pendingChange?.shops ?? record.shops));
        setEditCompute(String(record.pendingChange?.compute ?? record.compute));
        setEditRemark(record.pendingChange?.remark ?? record.remark);
        setEditErrors({});
    };

    const submitEdit = () => {
        if (!editRecord) return;
        const shops = Number(editShops);
        const compute = Number(editCompute);
        const errors: Record<string, string> = {};
        if (!Number.isInteger(shops) || shops <= 0) errors.shops = '请输入正整数';
        else if (shops < editRecord.usedShops) errors.shops = `不能小于已用店铺数 ${editRecord.usedShops}`;
        if (!Number.isInteger(compute) || compute <= 0) errors.compute = '请输入正整数';
        else if (compute < editRecord.usedCompute) errors.compute = `不能小于已用算力点数 ${fmt(editRecord.usedCompute)}`;
        setEditErrors(errors);
        if (Object.keys(errors).length) return;

        const quotaChanged = shops !== editRecord.shops || compute !== editRecord.compute;
        dispatch({
            type: 'EDIT',
            recordId: editRecord.id,
            shops,
            compute,
            remark: editRemark.trim(),
        });
        const hadPendingChange = editRecord.status === 'approved' && !!editRecord.pendingChange;
        const reverted = hadPendingChange && shops === editRecord.shops && compute === editRecord.compute;
        if (reverted) {
            toast('已撤销待审核变更');
        } else if (hadPendingChange || editRecord.status === 'pending') {
            toast('待审核申请已更新');
        } else if (editRecord.status === 'approved' && !quotaChanged) {
            toast('备注已保存');
        } else if (editRecord.status === 'approved') {
            toast('变更已提交审核');
        } else {
            toast('已重新提交审核');
        }
        setEditRecord(null);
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
                <div className="ada-card-head">
                    <div className="ada-card-title">铺货租户</div>
                    <button type="button" className="ada-btn ada-btn-sm ada-btn-warning" onClick={openAdd}>
                        新增铺货租户
                    </button>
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
                    <table className="ada-table is-compact" style={{ minWidth: 1265 }}>
                        <colgroup>
                            <col style={{ width: 200 }} />
                            <col style={{ width: 115 }} />
                            <col style={{ width: 95 }} />
                            <col style={{ width: 140 }} />
                            <col style={{ width: 155 }} />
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
                                <th>专用店铺 已用/总数</th>
                                <th>专用算力 已用/总数</th>
                                <th>审核状态</th>
                                <th>启用</th>
                                <th>创建时间</th>
                                <th className="is-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {records.length === 0 && (
                                <tr>
                                    <td colSpan={9}>
                                        <EmptyState title="暂无铺货租户" desc="从已注册租户中选择并配置专用店铺与算力点数。" />
                                    </td>
                                </tr>
                            )}
                            {pagedRecords.map((record) => {
                                const tenant = tenantMap.get(record.tenantId);
                                if (!tenant) return null;
                                const pending = record.status !== 'approved';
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
                                            <div className={`ada-usage ${pending ? 'is-pending' : ''}`}>
                                                <div className="ada-usage-head">
                                                    <span>
                                                        {record.usedShops} / {record.shops}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="ada-link-btn ada-usage-detail"
                                                        onClick={() => setShopDetailRecord(record)}
                                                    >
                                                        明细
                                                    </button>
                                                </div>
                                                <Progress used={record.usedShops} total={record.shops} />
                                                {pending && <span className="ada-muted">{record.status === 'pending' ? '待生效' : '未生效'}</span>}
                                            </div>
                                        </td>
                                        <td>
                                            <div className={`ada-usage ${pending ? 'is-pending' : ''}`}>
                                                <div className="ada-usage-head">
                                                    <span>
                                                        {fmt(record.usedCompute)} / {fmt(record.compute)}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="ada-link-btn ada-usage-detail"
                                                        onClick={() => openConsume(record)}
                                                    >
                                                        明细
                                                    </button>
                                                </div>
                                                <Progress used={record.usedCompute} total={record.compute} />
                                                {pending && <span className="ada-muted">{record.status === 'pending' ? '待生效' : '未生效'}</span>}
                                            </div>
                                        </td>
                                        <td>
                                            <div className="ada-tag-row">
                                                <Tag tone={reviewMeta[record.status].tone}>{reviewMeta[record.status].label}</Tag>
                                                {record.pendingChange && <Tag tone="warning">变更待审核</Tag>}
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
                                                <button type="button" className="ada-link-btn" onClick={() => setTimelineRecord(record)}>
                                                    日志
                                                </button>
                                                <button type="button" className="ada-link-btn" onClick={() => openEdit(record)}>
                                                    编辑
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
                            <div>
                                <span className="ada-kv-label">原有店铺</span>
                                {selectedTenant.shopCount} / {selectedTenant.shopLimit}
                            </div>
                            <div>
                                <span className="ada-kv-label">算力使用</span>
                                {fmt(usedComputeOf(selectedTenant))} / {fmt(selectedTenant.computeTotal)}
                            </div>
                        </div>
                    )}

                    <div className="ada-form-grid">
                        <Field label="专用店铺数" required error={addErrors.shops}>
                            <input className="ada-input" type="number" min={1} value={draftShops} onChange={(event) => setDraftShops(event.target.value)} />
                        </Field>
                        <Field label="专用算力点数" required error={addErrors.compute}>
                            <input className="ada-input" type="number" min={1} value={draftCompute} onChange={(event) => setDraftCompute(event.target.value)} />
                        </Field>
                    </div>
                    <div className="ada-hint-box">
                        专用店铺与算力点数在租户原有基础上新增，仅用于自动铺货；提交后需审核通过才生效。
                    </div>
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
                                <col style={{ width: 110 }} />
                                <col style={{ width: 120 }} />
                                <col style={{ width: 70 }} />
                            </colgroup>
                            <thead>
                                <tr>
                                    <th />
                                    <th>租户</th>
                                    <th>手机号</th>
                                    <th>会员类型</th>
                                    <th>原有店铺</th>
                                    <th>算力使用</th>
                                    <th>用户类型</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pickerRows.length === 0 && (
                                    <tr>
                                        <td colSpan={7}>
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
                                        <td>
                                            {tenant.shopCount} / {tenant.shopLimit}
                                        </td>
                                        <td>
                                            {fmt(usedComputeOf(tenant))} / {fmt(tenant.computeTotal)}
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
                open={editRecord !== null}
                title={editTenant ? `编辑铺货租户 · ${editTenant.nickname}` : '编辑铺货租户'}
                width={560}
                onClose={() => setEditRecord(null)}
                footer={
                    <>
                        <button type="button" className="ada-btn" onClick={() => setEditRecord(null)}>
                            取消
                        </button>
                        <button type="button" className="ada-btn ada-btn-primary" onClick={submitEdit}>
                            {(() => {
                                if (!editRecord) return '提交审核';
                                const shops = Number(editShops);
                                const compute = Number(editCompute);
                                const currentShops = editRecord.shops;
                                const currentCompute = editRecord.compute;
                                if (editRecord.status === 'approved' && editRecord.pendingChange && shops === currentShops && compute === currentCompute) {
                                    return '撤销变更';
                                }
                                if (editRecord.status === 'approved' && editRecord.pendingChange) return '更新审核申请';
                                if (editRecord.status === 'approved' && shops === currentShops && compute === currentCompute) {
                                    return '保存备注';
                                }
                                return '提交审核';
                            })()}
                        </button>
                    </>
                }
            >
                {editRecord && editTenant && (
                    <div className="ada-form">
                        <div className="ada-tenant-summary">
                            <div>
                                <span className="ada-kv-label">租户</span>
                                {editTenant.nickname}（{editTenant.id} · {editTenant.username}）
                            </div>
                            <div>
                                <span className="ada-kv-label">手机号</span>
                                {editTenant.phone}
                            </div>
                            <div>
                                <span className="ada-kv-label">原有店铺</span>
                                {editTenant.shopCount} / {editTenant.shopLimit}
                            </div>
                            <div>
                                <span className="ada-kv-label">算力使用</span>
                                {fmt(usedComputeOf(editTenant))} / {fmt(editTenant.computeTotal)}
                            </div>
                        </div>
                        <div className="ada-muted">租户基础信息以租户列表为准，此处仅调整专用店铺与算力配置。</div>
                        <div className="ada-hint-box">
                            {editRecord.status === 'pending' && '当前申请待审核，修改后将同步更新待审核申请。'}
                            {editRecord.status === 'rejected' && '修改后将重新提交审核。'}
                            {editRecord.status === 'approved' && editRecord.pendingChange &&
                                '当前有变更待审核，修改后将更新该审核申请；把额度改回当前值可撤销变更。'}
                            {editRecord.status === 'approved' && !editRecord.pendingChange &&
                                '修改专用店铺数或算力点数需重新审核，审核通过前按当前额度执行。'}
                        </div>
                        <div className="ada-form-grid">
                            <Field label="专用店铺数" required error={editErrors.shops}>
                                <input className="ada-input" type="number" min={1} value={editShops} onChange={(event) => setEditShops(event.target.value)} />
                            </Field>
                            <Field label="专用算力点数" required error={editErrors.compute}>
                                <input className="ada-input" type="number" min={1} value={editCompute} onChange={(event) => setEditCompute(event.target.value)} />
                            </Field>
                        </div>
                        <div className="ada-muted">
                            已用：店铺 {editRecord.usedShops} 个，算力 {fmt(editRecord.usedCompute)} 点
                        </div>
                        <Field label="申请备注" hint={`${editRemark.length}/200`}>
                            <textarea
                                className="ada-textarea"
                                rows={3}
                                maxLength={200}
                                value={editRemark}
                                onChange={(event) => setEditRemark(event.target.value)}
                            />
                        </Field>
                    </div>
                )}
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
                open={consumeRecord !== null}
                title={consumeTenant ? `算力消耗明细 · ${consumeTenant.nickname}` : '算力消耗明细'}
                width={920}
                onClose={() => setConsumeRecord(null)}
                footer={
                    <button type="button" className="ada-btn" onClick={() => setConsumeRecord(null)}>
                        关闭
                    </button>
                }
            >
                {consumeRecord && consumeTenant && (
                    <div className="ada-stack ada-consume-dialog">
                                <div className="ada-consume-summary">
                                    <span>
                                        消费次数 <strong>{computeRecords.length}</strong>
                                    </span>
                                    <span>
                                        消耗专用算力 <strong>{fmt(consumeRecord.usedCompute)}</strong>
                                    </span>
                                    <span>
                                        剩余 <strong>{fmt(Math.max(0, consumeRecord.compute - consumeRecord.usedCompute))}</strong>
                                    </span>
                                </div>
                                <div className="ada-filter">
                                    <label className="ada-filter-item">
                                        <span className="ada-filter-label">用途</span>
                                        <select
                                            className="ada-select"
                                            style={{ width: 160 }}
                                            value={computeUseFilter}
                                            onChange={(event) => setComputeUseFilter(event.target.value)}
                                        >
                                            <option value="">全部</option>
                                            {computeUseOptions.map((item) => (
                                                <option key={item} value={item}>
                                                    {item}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="ada-filter-item">
                                        <span className="ada-filter-label">商品</span>
                                        <input
                                            className="ada-input"
                                            style={{ width: 200 }}
                                            placeholder="商品名称 / 商品编号"
                                            value={computeKeyword}
                                            onChange={(event) => setComputeKeyword(event.target.value)}
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        className="ada-btn ada-btn-sm"
                                        onClick={() => {
                                            setComputeUseFilter('');
                                            setComputeKeyword('');
                                        }}
                                    >
                                        重置
                                    </button>
                                </div>
                                <div className="ada-table-wrap">
                                    <table className="ada-table is-compact" style={{ minWidth: 850 }}>
                                        <colgroup>
                                            <col style={{ width: 130 }} />
                                            <col style={{ width: 110 }} />
                                            <col style={{ width: 160 }} />
                                            <col style={{ width: 90 }} />
                                            <col style={{ width: 85 }} />
                                            <col style={{ width: 95 }} />
                                            <col style={{ width: 180 }} />
                                        </colgroup>
                                        <thead>
                                            <tr>
                                                <th>消费时间</th>
                                                <th>用途</th>
                                                <th>商品名称</th>
                                                <th>商品编号</th>
                                                <th className="is-right">消耗算力</th>
                                                <th className="is-right">消耗后余额</th>
                                                <th>说明</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredComputeRecords.length === 0 && (
                                                <tr>
                                                    <td colSpan={7}>
                                                        <EmptyState title="暂无算力消费记录" />
                                                    </td>
                                                </tr>
                                            )}
                                            {pagedComputeRecords.map((item) => (
                                                <tr key={item.id}>
                                                    <td>{item.time}</td>
                                                    <td>{item.use}</td>
                                                    <td>{item.productName}</td>
                                                    <td className="ada-mono">{item.productCode}</td>
                                                    <td className="is-right ada-danger-text">-{fmt(item.amount)}</td>
                                                    <td className="is-right">{fmt(item.balanceAfter)}</td>
                                                    <td className="ada-muted">{item.remark}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <Pagination
                                    total={filteredComputeRecords.length}
                                    page={computeCurrentPage}
                                    pageSize={computePageSize}
                                    onPageChange={setComputePage}
                                    onPageSizeChange={(size) => {
                                        setComputePageSize(size);
                                        setComputePage(1);
                                    }}
                                />
                    </div>
                )}
            </Dialog>

            <Dialog
                open={shopDetailRecord !== null}
                title={shopDetailTenant ? `店铺明细 · ${shopDetailTenant.nickname}` : '店铺明细'}
                width={680}
                onClose={() => setShopDetailRecord(null)}
                footer={
                    <button type="button" className="ada-btn" onClick={() => setShopDetailRecord(null)}>
                        关闭
                    </button>
                }
            >
                {shopDetailRecord && shopDetailTenant && (
                    <div className="ada-stack">
                        <div className="ada-consume-summary">
                            <span>
                                已授权店铺 <strong>{shopDetailRows.length}</strong>
                            </span>
                            <span>
                                已刊登商品合计{' '}
                                <strong>
                                    {fmt(shopDetailRows.reduce((sum, item) => sum + item.publishedCount, 0))}
                                </strong>
                            </span>
                        </div>
                        {shopDetailRows.length === 0 ? (
                            <EmptyState title="暂无已授权店铺" />
                        ) : (
                            <div className="ada-table-wrap">
                                <table className="ada-table is-compact" style={{ minWidth: 620 }}>
                                    <colgroup>
                                        <col style={{ width: 190 }} />
                                        <col style={{ width: 120 }} />
                                        <col style={{ width: 150 }} />
                                        <col style={{ width: 130 }} />
                                    </colgroup>
                                    <thead>
                                        <tr>
                                            <th>店铺名称</th>
                                            <th>店铺 ID</th>
                                            <th>授权时间</th>
                                            <th className="is-right">已刊登商品量</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {shopDetailRows.map((item) => (
                                            <tr key={item.id}>
                                                <td>{item.name}</td>
                                                <td className="ada-mono">{item.shopId}</td>
                                                <td>{item.grantedAt}</td>
                                                <td className="is-right">{fmt(item.publishedCount)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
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
                停用后该租户将不能继续自动铺货，已上架商品与已用额度不受影响。
            </ConfirmDialog>
        </div>
    );
}
