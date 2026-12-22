import React, { useEffect, useMemo, useState } from 'react';
import { Inbox, Sparkles } from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { CategoryCell, Pagination, SimpleSelect, StatusTag } from '../components/controls';
import { StartDialog } from '../components/StartDialog';
import type { CreateTaskInput } from '../components/StartDialog';
import { TaskDetailDialog } from '../components/TaskDetailDialog';
import { TerminateDialog } from '../components/TerminateDialog';
import { advanceData, createSeedData, nowStamp, taskFinishedAt, taskListed, taskPlan, taskStatus, terminateReasonText } from '../store/data';
import type { DistData, DistTask, TaskStatus, TaskStore } from '../store/data';

const STATUS_OPTIONS = ['全部状态', '排队中', '进行中', '终止中', '已完成', '已终止'];
const STATUS_BY_LABEL: Record<string, TaskStatus | ''> = {
    排队中: 'queued',
    进行中: 'running',
    终止中: 'terminating',
    已完成: 'completed',
    已终止: 'terminated',
};

function nextTaskId(tasks: DistTask[]) {
    const today = nowStamp().slice(0, 10).replace(/-/g, '');
    const prefix = `BW${today}`;
    const used = tasks
        .map((task) => (task.id.startsWith(prefix) ? Number(task.id.slice(prefix.length)) : NaN))
        .filter((value) => !Number.isNaN(value));
    const next = (used.length ? Math.max(...used) : 0) + 1;
    return `${prefix}${String(next).padStart(3, '0')}`;
}

export function AiDistributionPage() {
    const [data, setData] = useState<DistData>(createSeedData);
    const [statusLabel, setStatusLabel] = useState('全部状态');
    const [createdFrom, setCreatedFrom] = useState('');
    const [createdTo, setCreatedTo] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [startOpen, setStartOpen] = useState(false);
    const [detailId, setDetailId] = useState<string | null>(null);
    const [terminateId, setTerminateId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setData((prev) => advanceData(prev));
        }, 3000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(null), 2400);
        return () => window.clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
        setPage(1);
    }, [statusLabel, createdFrom, createdTo]);

    const showToast = (text: string) => setToast({ id: Date.now(), text });

    const rows = useMemo(() => {
        const status = STATUS_BY_LABEL[statusLabel] || '';
        return data.tasks
            .filter((task) => {
                if (status && taskStatus(task) !== status) return false;
                const day = task.createdAt.slice(0, 10);
                if (createdFrom && day < createdFrom) return false;
                if (createdTo && day > createdTo) return false;
                return true;
            })
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }, [data.tasks, statusLabel, createdFrom, createdTo]);

    const stats = useMemo(() => {
        let running = 0;
        let planned = 0;
        let listed = 0;
        data.tasks.forEach((task) => {
            if (taskStatus(task) === 'running') running += 1;
            planned += taskPlan(task);
            listed += taskListed(task);
        });
        return { running, planned, listed };
    }, [data.tasks]);

    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    const currentPage = Math.min(page, pageCount);
    const pagedRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const detailTask = detailId ? data.tasks.find((task) => task.id === detailId) : undefined;
    const terminateTask = terminateId ? data.tasks.find((task) => task.id === terminateId) : undefined;

    const createTask = (input: CreateTaskInput) => {
        const taskId = nextTaskId(data.tasks);
        setData((prev) => {
            const entries: TaskStore[] = input.stores.map((config) => {
                const hasActive = prev.tasks.some((task) =>
                    task.stores.some(
                        (entry) =>
                            entry.storeId === config.storeId && (entry.status === 'running' || entry.status === 'queued'),
                    ),
                );
                return {
                    storeId: config.storeId,
                    planCount: config.planCount,
                    shippingTemplate: config.shippingTemplate,
                    afterSaleTemplate: config.afterSaleTemplate,
                    discount: config.discount,
                    sizeTemplate: config.sizeTemplate || undefined,
                    status: hasActive ? 'queued' : 'running',
                    reviewingCount: 0,
                    products: [],
                };
            });
            const task: DistTask = {
                id: taskId,
                categories: input.categories,
                stores: entries,
                createdAt: nowStamp(),
            };
            const stores = prev.stores.map((store) => {
                const config = input.stores.find((item) => item.storeId === store.id);
                return config ? { ...store, lastDiscount: config.discount } : store;
            });
            return { stores, tasks: [task, ...prev.tasks] };
        });
        setStartOpen(false);
        showToast('铺货任务已创建');
    };

    const confirmTerminate = () => {
        if (!terminateTask) return;
        const targetId = terminateTask.id;
        const hasReviewing = terminateTask.stores.some(
            (entry) =>
                (entry.status === 'running' || entry.status === 'queued') && entry.reviewingCount > 0,
        );
        setData((prev) => ({
            ...prev,
            tasks: prev.tasks.map((task) =>
                task.id === targetId
                    ? {
                          ...task,
                          terminateReason: 'manual' as const,
                          stores: task.stores.map((entry) => {
                              if (entry.status !== 'running' && entry.status !== 'queued') return entry;
                              if (entry.reviewingCount > 0) {
                                  return { ...entry, status: 'terminating' as TaskStatus };
                              }
                              return { ...entry, status: 'terminated' as TaskStatus, finishedAt: nowStamp() };
                          }),
                      }
                    : task,
            ),
        }));
        setTerminateId(null);
        showToast(hasReviewing ? '任务终止中，等待审核结果返回' : '任务已终止');
    };

    const resetFilters = () => {
        setStatusLabel('全部状态');
        setCreatedFrom('');
        setCreatedTo('');
    };

    const toggleFinishedTime = (task: DistTask) => {
        const status = taskStatus(task);
        if (status !== 'running' && status !== 'queued') return true;
        return false;
    };

    return (
        <div className="hd-l2 ad-list-page">
            <Breadcrumb items={['铺货', 'AI铺货']} />

            <div className="hd-l2-title-row">
                <h1 className="hd-l2-title">AI铺货</h1>
            </div>

            <section className="hd-glass ad-list-card">
                <div className="ad-filter">
                    <div className="ad-filter-item">
                        <span className="ad-filter-label">状态</span>
                        <SimpleSelect width={130} value={statusLabel} options={STATUS_OPTIONS} onChange={setStatusLabel} />
                    </div>
                    <div className="ad-filter-item">
                        <span className="ad-filter-label">创建时间</span>
                        <span className="ad-date-range">
                            <input className="ad-input" type="date" value={createdFrom} onChange={(event) => setCreatedFrom(event.target.value)} />
                            <span className="ad-muted">至</span>
                            <input className="ad-input" type="date" value={createdTo} onChange={(event) => setCreatedTo(event.target.value)} />
                        </span>
                    </div>
                    <button type="button" className="ad-btn ad-btn-sm" onClick={resetFilters}>
                        重置
                    </button>
                    <button type="button" className="ad-ai-btn ad-filter-cta" onClick={() => setStartOpen(true)}>
                        <svg className="ad-ai-defs" aria-hidden="true" focusable="false">
                            <defs>
                                <linearGradient id="ad-ai-stroke" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                                    <stop offset="0" stopColor="#3d8bff" />
                                    <stop offset="0.55" stopColor="#a56bff" />
                                    <stop offset="1" stopColor="#ff6fae" />
                                </linearGradient>
                            </defs>
                        </svg>
                        <Sparkles size={14} className="ad-ai-btn-icon" />
                        <span className="ad-ai-btn-text">铺货</span>
                    </button>
                </div>

                <div className="ad-stats">
                    <div className="ad-stat">
                        <span className="ad-stat-label">进行中任务</span>
                        <span className="ad-stat-value is-blue">
                            {stats.running}
                            <em className="ad-stat-unit">个</em>
                        </span>
                    </div>
                    <div className="ad-stat">
                        <span className="ad-stat-label">累计计划铺货</span>
                        <span className="ad-stat-value">
                            {stats.planned}
                            <em className="ad-stat-unit">件</em>
                        </span>
                    </div>
                    <div className="ad-stat">
                        <span className="ad-stat-label">累计已上架</span>
                        <span className="ad-stat-value is-green">
                            {stats.listed}
                            <em className="ad-stat-unit">件</em>
                        </span>
                    </div>
                </div>

                <div className="ad-table-wrap">
                    <table className="ad-table" style={{ minWidth: 1024 }}>
                        <colgroup>
                            <col style={{ width: 160 }} />
                            <col style={{ width: 170 }} />
                            <col style={{ width: 70 }} />
                            <col style={{ width: 70 }} />
                            <col style={{ width: 140 }} />
                            <col style={{ width: 90 }} />
                            <col style={{ width: 120 }} />
                            <col style={{ width: 120 }} />
                            <col style={{ width: 84 }} />
                        </colgroup>
                        <thead>
                            <tr>
                                <th>店铺</th>
                                <th>类目</th>
                                <th className="is-right">计划数量</th>
                                <th className="is-right">已上架</th>
                                <th>进度</th>
                                <th>状态</th>
                                <th>创建时间</th>
                                <th>结束时间</th>
                                <th className="is-right">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={9}>
                                        <div className="ad-empty">
                                            <Inbox size={26} />
                                            <div className="ad-empty-title">还没有铺货任务</div>
                                            <div className="ad-empty-desc">
                                                {data.tasks.length === 0 ? '点击「铺货」创建第一个任务。' : '调整状态或创建时间后重试。'}
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                pagedRows.map((task) => {
                                    const status = taskStatus(task);
                                    const plan = taskPlan(task);
                                    const listed = taskListed(task);
                                    const percent = plan ? Math.min(100, Math.round((listed / plan) * 100)) : 0;
                                    const finishedAt = taskFinishedAt(task);
                                    const canTerminate = status === 'running' || status === 'queued';
                                    const firstStore = data.stores.find((store) => store.id === task.stores[0]?.storeId);
                                    return (
                                        <tr key={task.id} className="is-clickable" onClick={() => setDetailId(task.id)}>
                                            <td>
                                                <div className="ad-strong">{firstStore?.name || task.stores[0]?.storeId || '-'}</div>
                                                {task.stores.length > 1 ? <div className="ad-muted">等 {task.stores.length} 家</div> : null}
                                            </td>
                                            <td>
                                                <CategoryCell categories={task.categories} />
                                            </td>
                                            <td className="is-right">{plan}</td>
                                            <td className="is-right">{listed}</td>
                                            <td>
                                                <div className="ad-progress-cell">
                                                    <div className={`ad-progress${status === 'completed' ? ' is-done' : ''}`}>
                                                        <span style={{ width: `${percent}%` }} />
                                                    </div>
                                                    <span className="ad-progress-num">{percent}%</span>
                                                </div>
                                            </td>
                                            <td>
                                                <StatusTag
                                                    status={status}
                                                    tip={status === 'terminated' ? terminateReasonText(task.terminateReason) : undefined}
                                                />
                                            </td>
                                            <td>{task.createdAt}</td>
                                            <td className={toggleFinishedTime(task) ? 'ad-muted' : ''}>{finishedAt || '-'}</td>
                                            <td className="is-right" onClick={(event) => event.stopPropagation()}>
                                                <span className="ad-row-actions">
                                                    {canTerminate ? (
                                                        <button type="button" className="ad-link-btn is-danger" onClick={() => setTerminateId(task.id)}>
                                                            终止
                                                        </button>
                                                    ) : null}
                                                    <button type="button" className="ad-link-btn" onClick={() => setDetailId(task.id)}>
                                                        详情
                                                    </button>
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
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

            {startOpen ? (
                <StartDialog stores={data.stores} tasks={data.tasks} onClose={() => setStartOpen(false)} onCreate={createTask} />
            ) : null}

            {detailTask ? (
                <TaskDetailDialog
                    task={detailTask}
                    stores={data.stores}
                    onClose={() => setDetailId(null)}
                    onTerminate={() => setTerminateId(detailTask.id)}
                />
            ) : null}

            {terminateTask ? (
                <TerminateDialog task={terminateTask} onClose={() => setTerminateId(null)} onConfirm={confirmTerminate} />
            ) : null}

            {toast ? (
                <div className="ad-toast" key={toast.id}>
                    {toast.text}
                </div>
            ) : null}
        </div>
    );
}
