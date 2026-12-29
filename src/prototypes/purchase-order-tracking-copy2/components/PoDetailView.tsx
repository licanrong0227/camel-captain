import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  FileDown,
  FileUp,
  Pencil,
  Plus,
} from 'lucide-react';
import '../purchase-management.css';
import { Modal, Btn } from './Dialogs';
import { Select } from './Select';
import NumberInput from './NumberInput';
import { Checkbox, EmptyBlock, ExecStatusTag, MethodTag, PayTag, PoStatusTag, Toast, useToast } from './pmUi';
import { downloadVirtualTemplate } from './virtualPurchaseTemplate';
import {
  EXECUTION_STATUS_LABELS,
  EXECUTION_TYPE_LABELS,
  ONLINE_PLATFORMS,
  PURCHASE_ACCOUNT_LIST,
  SYS_SUPPLIERS,
  applyPoVoid,
  canSyncExecution,
  computeAdjustmentNet,
  computeExecutionCost,
  computeLineStats,
  computePoStatus,
  computePoTotals,
  countsAsActual,
  fmtMoney,
  formatNow,
  generateOnlineOrderNo,
  round2,
  type AmountAdjustment,
  type DetailLine,
  type ExecutionLine,
  type InOutRecord,
  type PurchaseExecution,
  type PurchaseLog,
  type PurchaseOrder,
} from '../data/inboundPurchaseManagement';

type DetailTab = 'lines' | 'executions' | 'logs';

const DEFAULT_COST: Record<string, number> = {
  '1108649788': 30,
  '1140678887': 45,
  '1101970196': 28,
  '1140794932': 88,
  '1098945523': 22,
  '1123519396': 56,
  '1106527389': 48,
  '1098327144': 39,
};

function defaultUnitPrice(line: DetailLine): number {
  return DEFAULT_COST[line.productCode] || 20;
}

function lineStatusInfo(po: PurchaseOrder, line: DetailLine): { label: string; tone: string } {
  const stats = computeLineStats(po, line);
  if (po.voided) return { label: '已作废', tone: 'gray' };
  if (po.costOnly) return { label: '已完成 · 仅成本', tone: 'success' };
  if (po.archived) return { label: '已归档', tone: 'archived' };
  if (stats.pendingQty > 0) {
    return stats.actualQty > 0 ? { label: '采购中', tone: 'blue' } : { label: '待采购', tone: 'pending' };
  }
  if (stats.pendingInboundQty > 0) {
    return stats.inboundQty > 0 ? { label: '部分入库', tone: 'blue' } : { label: '待入库', tone: 'blue' };
  }
  if (stats.actualQty > 0) return { label: '已入库', tone: 'success' };
  return { label: '已关闭', tone: 'gray' };
}

function appendLog(po: PurchaseOrder, action: string, content: string): PurchaseLog[] {
  return [{ id: `log-${Date.now()}-${Math.random()}`, time: formatNow(), action, content }, ...po.logs];
}

function execTotal(exec: PurchaseExecution): number {
  if (!countsAsActual(exec.status)) return 0;
  return computeExecutionCost(exec).total;
}

function shipInfoText(exec: PurchaseExecution, includeCarrier = false): string {
  const contact = exec.contactName ? `${exec.contactName}${exec.contactPhone ? ` ${exec.contactPhone}` : ''}` : exec.contactPhone || '';
  const express = [includeCarrier ? exec.carrier : '', exec.trackingNo].filter(Boolean).join(' ');
  return [exec.shipMethod, express, exec.plateNo, contact].filter(Boolean).join(' · ');
}

function hasShipInfo(exec: PurchaseExecution): boolean {
  return !!(exec.shipMethod || exec.carrier || exec.trackingNo || exec.plateNo || exec.contactName || exec.contactPhone);
}

function isPendingBackfillOnly(po: PurchaseOrder): boolean {
  if (po.method !== 'manual' || po.costOnly || po.voided || po.archived) return false;
  if (!po.executions.length) return false;
  if (po.lines.some((line) => line.inboundQty > 0)) return false;
  if (computePoStatus(po) !== 'purchasing') return false;
  return po.executions.every((exec) => exec.status === 'pending_backfill');
}

export default function PoDetailView({
  po,
  setOrders,
  onInbound,
  onOpenInbound,
  autoOpenNext = false,
  onAutoOpenNextHandled,
}: {
  po: PurchaseOrder;
  setOrders: React.Dispatch<React.SetStateAction<PurchaseOrder[]>>;
  onInbound: (
    poId: number,
    entries: { lineId: string; qty: number; remark: string }[],
    source: '手动登记' | '扫码入库',
    operator: string,
  ) => void;
  onOpenInbound: () => void;
  autoOpenNext?: boolean;
  onAutoOpenNextHandled?: () => void;
}) {
  const { toast, notify } = useToast();
  const [tab, setTab] = useState<DetailTab>('lines');
  const [selectedLineIds, setSelectedLineIds] = useState<string[]>([]);
  const [newExecOpen, setNewExecOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [voidPoOpen, setVoidPoOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [accountExec, setAccountExec] = useState<PurchaseExecution | null>(null);
  const [traceExec, setTraceExec] = useState<PurchaseExecution | null>(null);
  const [voidExec, setVoidExec] = useState<PurchaseExecution | null>(null);
  const [voidExecLine, setVoidExecLine] = useState<{ exec: PurchaseExecution; line: ExecutionLine } | null>(null);
  const [closeLine, setCloseLine] = useState<DetailLine | null>(null);
  const [editPlanLine, setEditPlanLine] = useState<DetailLine | null>(null);
  const [inboundLines, setInboundLines] = useState<DetailLine[] | null>(null);
  const [backfillOpen, setBackfillOpen] = useState(false);
  const [importBackfillOpen, setImportBackfillOpen] = useState(false);
  const [editCostOpen, setEditCostOpen] = useState(false);
  const [editExec, setEditExec] = useState<PurchaseExecution | null>(null);
  const [selectedSyncIds, setSelectedSyncIds] = useState<string[]>([]);
  const [batchSyncing, setBatchSyncing] = useState(false);
  const [syncingExecId, setSyncingExecId] = useState<string | null>(null);
  const [highlightNextStep, setHighlightNextStep] = useState(false);
  const [previewSrc, setPreviewSrc] = useState('');

  const status = computePoStatus(po);
  const totals = computePoTotals(po);
  const lineStats = useMemo(() => {
    const map: Record<string, ReturnType<typeof computeLineStats>> = {};
    po.lines.forEach((line) => {
      map[line.id] = computeLineStats(po, line);
    });
    return map;
  }, [po]);

  const updatePo = (updater: (current: PurchaseOrder) => PurchaseOrder) => {
    setOrders((prev) => prev.map((item) => (item.id === po.id ? updater(item) : item)));
  };

  useEffect(() => {
    if (!autoOpenNext) return;
    if ((po.method === 'online' || po.method === 'invite') && (status === 'pending' || status === 'purchasing')) {
      setNewExecOpen(true);
    }
    if (po.method === 'manual' && !po.costOnly && status !== 'void' && status !== 'archived') {
      setHighlightNextStep(true);
    }
    onAutoOpenNextHandled?.();
  }, [autoOpenNext]);

  const copyText = (text: string, tip = '已复制') => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => undefined);
      }
    } catch (error) {
      // ignore
    }
    notify('success', tip);
  };

  const exportManualTable = () => {
    const pendingLines = po.lines.filter((line) => computeLineStats(po, line).pendingQty > 0);
    const existing = po.executions.find((exec) => exec.status === 'pending_backfill');
    if (!pendingLines.length && !existing) {
      notify('warning', '没有待采购的明细行可导出');
      return;
    }
    const now = formatNow();
    if (existing) {
      updatePo((current) => ({
        ...current,
        logs: appendLog(current, '导出采购表格', `重新导出 ${po.lines.length} 个 SKU，发送给供应商 ${current.supplierName || '-'}`),
        executions: current.executions.map((exec) =>
          exec.id === existing.id ? { ...exec, exportedAt: now } : exec,
        ),
      }));
      notify('success', '采购表格已重新导出');
      return;
    }
    const exec: PurchaseExecution = {
      id: `exec-${Date.now()}`,
      type: 'manual',
      channel: '手工采购',
      supplier: po.supplierName,
      channelOrderNo: '',
      payStatus: 'na',
      status: 'pending_backfill',
      shippingFee: 0,
      exportedAt: now,
      createdAt: now,
      remark: '已导出采购表格，等待线下回填',
      lines: pendingLines.map((line, index) => {
        const stats = computeLineStats(po, line);
        return {
          id: `el-${Date.now()}-${index}`,
          detailLineId: line.id,
          qty: stats.pendingQty,
          unitPrice: 0,
        };
      }),
    };
    updatePo((current) => ({
      ...current,
      executions: [...current.executions, exec],
      logs: appendLog(
        current,
        '导出采购表格',
        `导出 ${pendingLines.length} 个 SKU，共 ${pendingLines.reduce((sum, line) => sum + computeLineStats(current, line).pendingQty, 0)} 件，发送给供应商 ${current.supplierName || '-'}`,
      ),
    }));
    notify('success', '采购表格已导出，采购单进入采购中·待回填');
  };

  const eligibleInboundIds = selectedLineIds.filter((id) => {
    const line = po.lines.find((item) => item.id === id);
    return !!line && lineStats[line.id].pendingInboundQty > 0;
  });

  const toggleLine = (id: string) => {
    setSelectedLineIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const allLineChecked = po.lines.length > 0 && eligibleInboundIds.length === po.lines.filter((line) => lineStats[line.id].pendingInboundQty > 0).length;

  const selectAllInboundable = () => {
    if (allLineChecked) {
      setSelectedLineIds([]);
    } else {
      setSelectedLineIds(po.lines.filter((line) => lineStats[line.id].pendingInboundQty > 0).map((line) => line.id));
    }
  };

  const archivable = isPendingBackfillOnly(po);
  const hasBackfillable = po.lines.some((line) => lineStats[line.id].pendingQty > 0)
    || po.executions.some((exec) => exec.status === 'pending_backfill' && exec.lines.some((line) => !line.voided));
  const openBackfill = () => {
    if (!hasBackfillable) {
      notify('warning', '当前没有需要回填的明细行');
      return;
    }
    setBackfillOpen(true);
  };
  const openImportBackfill = () => {
    if (!hasBackfillable) {
      notify('warning', '当前没有需要回填的明细行');
      return;
    }
    setImportBackfillOpen(true);
  };

  const syncableExecs = !po.voided && !po.archived ? po.executions.filter(canSyncExecution) : [];
  const selectedSyncCount = selectedSyncIds.filter((id) => syncableExecs.some((exec) => exec.id === id)).length;
  const allSyncChecked = syncableExecs.length > 0 && selectedSyncCount === syncableExecs.length;
  const toggleSyncExec = (id: string) => {
    if (!syncableExecs.some((exec) => exec.id === id)) return;
    setSelectedSyncIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };
  const toggleAllSync = () => {
    setSelectedSyncIds(allSyncChecked ? [] : syncableExecs.map((exec) => exec.id));
  };
  const runSingleSync = (exec: PurchaseExecution) => {
    if (syncingExecId) return;
    setSyncingExecId(exec.id);
    window.setTimeout(() => {
      const now = formatNow();
      updatePo((current) => ({
        ...current,
        executions: current.executions.map((item) =>
          item.id === exec.id ? { ...item, syncedAt: now } : item,
        ),
        logs: appendLog(current, '同步执行数据', `${EXECUTION_TYPE_LABELS[exec.type]} ${exec.channelOrderNo || '未绑定'} 同步状态、单价、数量、运费、退款、物流`),
      }));
      setSyncingExecId(null);
      notify('success', '同步成功，已更新订单状态、单价、数量、运费与物流信息');
    }, 600);
  };

  const runBatchSync = () => {
    const targets = syncableExecs.filter((exec) => selectedSyncIds.includes(exec.id));
    if (!targets.length) {
      notify('warning', '请先勾选可同步的线上采购执行');
      return;
    }
    setBatchSyncing(true);
    window.setTimeout(() => {
      const now = formatNow();
      const names = targets.map((exec) => `${exec.platform || exec.channel} ${exec.channelOrderNo}`).join('、');
      updatePo((current) => ({
        ...current,
        executions: current.executions.map((exec) =>
          targets.some((item) => item.id === exec.id) ? { ...exec, syncedAt: now } : exec,
        ),
        logs: appendLog(current, '批量同步执行数据', `批量同步 ${targets.length} 条线上执行：${names}`),
      }));
      setBatchSyncing(false);
      setSelectedSyncIds([]);
      notify('success', `批量同步完成，成功 ${targets.length} 条，失败 0 条`);
    }, 600);
  };

  const flowStage = po.voided ? 0 : po.archived || status === 'completed' ? 3 : po.executions.length ? 2 : 1;

  return (
    <div className="pm-detail">
      <div className="pm-detail__header">
        <div>
          <div className="pm-detail__title-row">
            <button
              type="button"
              className="pt-copy-pill pm-detail__copy"
              title="点击复制采购单号"
              onClick={() => copyText(po.no, '采购单号已复制')}
            >
              <span className="pt-copy-pill__text">{po.no}</span>
              <Copy size={13} className="pt-copy-pill__icon" />
            </button>
            <PoStatusTag po={po} />
            <MethodTag method={po.method} />
            {po.costOnly ? <span className="pm-tag pm-tag--cost">仅成本</span> : null}
          </div>
          <div className="pm-detail__meta">
            <span>采购员：<b>{po.creator}</b></span>
            <span>创建时间：<b>{po.createdAt}</b></span>
            {po.supplierName ? <span>供应商：<b>{po.supplierName}</b></span> : null}
            {po.remark ? <span>备注：<b>{po.remark}</b></span> : null}
          </div>
        </div>
        <div className="pm-detail__actions">
          {po.method === 'online' && !po.costOnly && (status === 'pending' || status === 'purchasing') ? (
            <Btn type="primary" icon={<Plus size={14} />} onClick={() => setNewExecOpen(true)}>
              新建执行
            </Btn>
          ) : null}
          {po.method === 'invite' && (status === 'pending' || status === 'purchasing') ? (
            <Btn type="primary" icon={<Plus size={14} />} onClick={() => setNewExecOpen(true)}>
              发起邀约
            </Btn>
          ) : null}
          {po.method === 'manual' && !po.costOnly && status !== 'void' && status !== 'archived' ? (
            <>
              <Btn className={highlightNextStep ? 'pm-next-highlight' : ''} icon={<FileDown size={14} />} onClick={exportManualTable}>
                导出采购表格
              </Btn>
              <Btn className={highlightNextStep ? 'pm-next-highlight' : ''} icon={<Pencil size={14} />} onClick={openBackfill}>
                手动录入回填
              </Btn>
              <Btn icon={<FileUp size={14} />} onClick={openImportBackfill}>
                导入回填
              </Btn>
            </>
          ) : null}
          {po.costOnly && status !== 'void' ? (
            <Btn type="primary" icon={<Pencil size={14} />} onClick={() => setEditCostOpen(true)}>
              编辑数据
            </Btn>
          ) : null}
          {archivable ? (
            <Btn onClick={() => setArchiveOpen(true)}>归档</Btn>
          ) : null}
          {!po.costOnly ? (
            <Btn onClick={() => setNoteOpen(true)}>编辑备注</Btn>
          ) : null}
          {(status === 'pending' || status === 'purchasing' || (po.costOnly && status === 'completed')) ? (
            <Btn type="ghost" onClick={() => setVoidPoOpen(true)}>作废采购单</Btn>
          ) : null}
        </div>
      </div>

      <div className="pm-flow">
        {[
          { no: 1, label: '建单', desc: '确认采购明细与方式' },
          {
            no: 2,
            label: po.method === 'online' ? '线上采购' : po.method === 'invite' ? '邀约供应商' : '手工回填',
            desc: po.method === 'online' ? '新建执行并自动回填订单号' : po.method === 'invite' ? '发起邀约，可多次邀约不同供应商' : '导出采购表格，手动/导入回填',
          },
          { no: 3, label: '入库完成', desc: '登记入库，全部入库后完成' },
        ].map((step, index) => (
          <React.Fragment key={step.no}>
            {index > 0 ? <span className={`pm-flow__line${flowStage > index ? ' is-done' : ''}`} /> : null}
            <div className={`pm-flow__step${flowStage === step.no ? ' is-active' : flowStage > step.no ? ' is-done' : ''}`}>
              <span className="pm-flow__index">{flowStage > step.no ? '✓' : step.no}</span>
              <div>
                <div className="pm-flow__label">{step.label}</div>
                <div className="pm-flow__desc">{step.desc}</div>
              </div>
            </div>
          </React.Fragment>
        ))}
      </div>

      {highlightNextStep && po.method === 'manual' && !po.costOnly && status !== 'void' && status !== 'archived' ? (
        <div className="pm-next-step">
          <div>
            <b>下一步：完成手工采购回填</b>
            <span>先导出采购表格发送给供应商，拿到报价与发货信息后点击「手动录入回填」或「导入回填」完成采购。</span>
          </div>
          <button type="button" className="pm-link-btn pm-link-btn--muted" onClick={() => setHighlightNextStep(false)}>知道了</button>
        </div>
      ) : null}

      <div className="pm-summary">
        <div className="pm-summary__item">
          <div className="pm-summary__label">计划数量</div>
          <div className="pm-summary__value">{totals.planQty}</div>
        </div>
        <div className="pm-summary__item">
          <div className="pm-summary__label">实际采购数量</div>
          <div className="pm-summary__value">{totals.actualQty}</div>
        </div>
        <div className="pm-summary__item">
          <div className="pm-summary__label">待采购数量</div>
          <div className={`pm-summary__value${status === 'void' || status === 'archived' || po.costOnly ? ' is-muted' : totals.pendingQty > 0 ? ' is-orange' : ''}`}>
            {status === 'void' || status === 'archived' || po.costOnly ? '-' : totals.pendingQty}
          </div>
        </div>
        <div className="pm-summary__item">
          <div className="pm-summary__label">已关闭数量</div>
          <div className={`pm-summary__value${totals.closedQty > 0 ? '' : ' is-muted'}`}>
            {po.costOnly || status === 'void' || status === 'archived' ? '-' : totals.closedQty}
          </div>
        </div>
        <div className="pm-summary__item">
          <div className="pm-summary__label">已入库数量</div>
          <div className={`pm-summary__value${!po.costOnly && status !== 'void' && status !== 'archived' && totals.actualQty > 0 && totals.inboundQty >= totals.actualQty ? ' is-green' : ''}`}>
            {po.costOnly || status === 'void' || status === 'archived' ? '-' : totals.inboundQty}
          </div>
        </div>
        <div className="pm-summary__item">
          <div className="pm-summary__label">待入库数量</div>
          <div className={`pm-summary__value${totals.pendingInboundQty > 0 ? ' is-orange' : totals.pendingInboundQty === 0 && !po.costOnly && status !== 'void' && status !== 'archived' && totals.actualQty > 0 ? ' is-green' : ''}`}>
            {po.costOnly || status === 'void' || status === 'archived' ? '-' : totals.pendingInboundQty}
          </div>
        </div>
        <div className="pm-summary__item pm-summary__item--cost">
          <div className="pm-summary__label">采购总额（RMB）</div>
          <div className="pm-summary__value is-orange">{fmtMoney(totals.totalCost)}</div>
        </div>
      </div>

      <div className="pm-detail__body">
        <div className="pm-tabs pm-tabs--line">
          <button type="button" className={`pm-tab${tab === 'lines' ? ' is-active' : ''}`} onClick={() => setTab('lines')}>
            采购明细
            <span className="pm-tab__count">{po.lines.length}</span>
          </button>
          <button type="button" className={`pm-tab${tab === 'executions' ? ' is-active' : ''}`} onClick={() => setTab('executions')}>
            执行跟踪
            <span className="pm-tab__count">{po.executions.filter((exec) => exec.status !== 'void').length}</span>
          </button>
          <button type="button" className={`pm-tab${tab === 'logs' ? ' is-active' : ''}`} onClick={() => setTab('logs')}>
            操作日志
            <span className="pm-tab__count">{po.logs.length}</span>
          </button>
        </div>

        {tab === 'lines' ? (
          <>
            <div className="pm-detail__section-head">
              <div className="pm-detail__section-note">
                明细行按「商品 × SKU」汇总，来源订单明细记录在商品信息下方；待采购数量 = 计划 − 实际采购 − 已关闭。
                {po.costOnly ? ' 外部导入仅成本单不参与入库流转。' : ''}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {po.method === 'manual' && !po.costOnly && status !== 'void' && status !== 'archived' ? (
                  <button type="button" className="pm-link-btn pm-link-btn--muted" onClick={() => setTab('executions')}>
                    查看执行跟踪
                  </button>
                ) : null}
                {eligibleInboundIds.length > 0 ? (
                  <Btn
                    type="primary"
                    onClick={() => {
                      const lines = po.lines.filter((line) => eligibleInboundIds.includes(line.id));
                      setInboundLines(lines);
                    }}
                  >
                    批量登记入库（{eligibleInboundIds.length}）
                  </Btn>
                ) : null}
                {!po.costOnly ? (
                  <button type="button" className="pm-link-btn pm-link-btn--muted" onClick={onOpenInbound}>
                    前往出入库管理
                  </button>
                ) : null}
              </div>
            </div>
            <div className="pm-table-wrap">
              <table className="pt-table pm-table--detail-lines">
                <thead>
                  <tr>
                    <th style={{ width: 42 }} className="is-center">
                      <Checkbox
                        checked={allLineChecked && eligibleInboundIds.length > 0}
                        indeterminate={eligibleInboundIds.length > 0 && !allLineChecked}
                        disabled={!po.lines.some((line) => lineStats[line.id].pendingInboundQty > 0)}
                        onChange={selectAllInboundable}
                      />
                    </th>
                    <th>商品信息 / 来源订单</th>
                    <th className="is-right" style={{ width: 74 }}>计划数量</th>
                    <th className="is-right" style={{ width: 96 }}>实际采购数量</th>
                    <th className="is-right" style={{ width: 92 }}>待采购数量</th>
                    <th className="is-right" style={{ width: 82 }}>已关闭数量</th>
                    <th className="is-right" style={{ width: 86 }}>已入库数量</th>
                    <th className="is-right" style={{ width: 86 }}>待入库数量</th>
                    <th className="is-right" style={{ width: 110 }}>商品成本 / 采购总额</th>
                    <th style={{ width: 132 }}>明细状态</th>
                    <th style={{ width: 196 }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {po.lines.map((line) => {
                    const stats = lineStats[line.id];
                    const statusInfo = lineStatusInfo(po, line);
                    const canClose = stats.pendingQty > 0 && !po.voided && !po.archived && !po.costOnly;
                    const canEditPlan = stats.actualQty === 0 && !po.voided && !po.archived && !po.costOnly;
                    const canInbound = stats.pendingInboundQty > 0 && !po.voided && !po.archived && !po.costOnly;
                    return (
                      <tr key={line.id} className="pt-row">
                        <td className="is-center">
                          <Checkbox
                            checked={selectedLineIds.includes(line.id) && stats.pendingInboundQty > 0}
                            disabled={stats.pendingInboundQty <= 0}
                            onChange={() => toggleLine(line.id)}
                          />
                        </td>
                        <td>
                          <div className="pm-goods">
                            <img
                              className="pm-goods__img"
                              src={line.image}
                              alt=""
                              referrerPolicy="no-referrer"
                              onClick={() => setPreviewSrc(line.image)}
                            />
                            <div className="pm-goods__main">
                              <div className="pm-goods__title" title={line.title}>{line.title}</div>
                              <div className="pm-goods__meta">
                                <span>编码 <b>{line.productCode}</b></span>
                                <span>SKU <b>{line.skuSpec}</b></span>
                              </div>
                              {line.sourceOrders.length ? (
                                <div className="pm-source-orders">
                                  {line.sourceOrders.map((so) => (
                                    <span className="pm-source-chip" key={`${line.id}-${so.orderNo}`}>
                                      {so.orderNo} × {so.qty}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <div className="pm-goods__sub">{po.costOnly ? '外部导入 · 无系统来源订单' : '无关联订单'}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="is-right">{stats.planQty}</td>
                        <td className="is-right">{stats.actualQty}</td>
                        <td className="is-right">{status === 'void' || status === 'archived' || po.costOnly ? '-' : stats.pendingQty}</td>
                        <td className="is-right">{stats.closedQty}</td>
                        <td className="is-right">{po.costOnly || status === 'void' || status === 'archived' ? '-' : stats.inboundQty}</td>
                        <td className="is-right">{po.costOnly || status === 'void' || status === 'archived' ? '-' : stats.pendingInboundQty}</td>
                        <td className="is-right">
                          {stats.goodsCost > 0 ? (
                            <div>{fmtMoney(stats.goodsCost)}</div>
                          ) : (
                            <span className="pm-muted">-</span>
                          )}
                        </td>
                        <td>
                          <div className="pm-line-status">
                            <span className={`pm-tag pm-tag--${statusInfo.tone}`}>{statusInfo.label}</span>
                            {po.voided ? <span className="pm-cell-sub">作废</span> : null}
                          </div>
                        </td>
                        <td className="pm-op-cell">
                          {canClose ? (
                            <button type="button" className="pm-link-btn" onClick={() => setCloseLine(line)}>
                              关闭剩余需求
                            </button>
                          ) : null}
                          {canClose && canEditPlan ? <span className="pm-op-sep" /> : null}
                          {canEditPlan ? (
                            <button type="button" className="pm-link-btn pm-link-btn--muted" onClick={() => setEditPlanLine(line)}>
                              修改计划数量
                            </button>
                          ) : null}
                          {canInbound ? (
                            <>
                              {(canClose || canEditPlan) ? <span className="pm-op-sep" /> : null}
                              <button type="button" className="pm-link-btn" onClick={() => setInboundLines([line])}>
                                登记入库
                              </button>
                            </>
                          ) : null}
                          {!canClose && !canEditPlan && !canInbound ? <span className="pm-muted">-</span> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : null}

        {tab === 'executions' ? (
          <div className="pm-detail__scroll">
            {po.method === 'online' && !po.costOnly && po.executions.length > 0 ? (
              <div className="pm-exec-toolbar">
                <label className="pm-exec-toolbar__check">
                  <Checkbox
                    checked={allSyncChecked}
                    indeterminate={selectedSyncCount > 0 && !allSyncChecked}
                    disabled={!syncableExecs.length}
                    onChange={toggleAllSync}
                  />
                  <span>全选可同步</span>
                </label>
                <span className="pm-exec-toolbar__hint">仅线上采购、未作废且已回填渠道订单号的执行可同步</span>
                <span className="pm-exec-toolbar__count">已选 {selectedSyncCount} 条</span>
                <Btn
                  type="primary"
                  loading={batchSyncing}
                  disabled={selectedSyncCount === 0 || batchSyncing}
                  onClick={runBatchSync}
                >
                  {batchSyncing ? '同步中...' : '批量同步'}
                </Btn>
              </div>
            ) : null}
            {po.executions.length === 0 ? (
              <div className="pm-exec-empty">
                <b>暂无采购执行</b>
                {po.method === 'online' ? '点击右上角「新建执行」，选择明细行与已授权采购账号发起下单' : po.method === 'invite' ? '点击右上角「发起邀约」，选择明细行与供应商发送邀约' : '点击右上角「导出采购表格」或「手动录入回填」开始手工采购'}
              </div>
            ) : (
              <div className="pm-exec-list">
                {po.executions.map((exec, execIndex) => {
                  const isVoid = exec.status === 'void';
                  const isAbnormal = exec.status === 'abnormal';
                  const validLines = exec.lines.filter((line) => !line.voided);
                  const total = execTotal(exec);
                  const firstLine = po.lines.find((line) => line.id === exec.lines[0]?.detailLineId);
                  let title = `${EXECUTION_TYPE_LABELS[exec.type]} #${execIndex + 1}`;
                  if (exec.type === 'online') title = `${exec.platform || exec.channel} 订单 #${execIndex + 1}`;
                  else if (exec.type === 'invite') title = `供应商邀约 · ${exec.supplier || exec.channel.replace(/^供应商：/, '')}`;
                  else if (exec.type === 'manual') title = `手工回填 · ${exec.supplier || '线下采购'}`;
                  else title = `外部导入 · ${exec.supplier || '线下采购'}`;
                  return (
                    <div
                      key={exec.id}
                      className={`pm-exec-card${isVoid ? ' is-voided' : ''}${isAbnormal ? ' is-abnormal' : ''}`}
                    >
                      <div className="pm-exec-head">
                        {!isVoid && canSyncExecution(exec) ? (
                          <span className="pm-exec-check" title="勾选后可批量同步">
                            <Checkbox
                              checked={selectedSyncIds.includes(exec.id)}
                              onChange={() => toggleSyncExec(exec.id)}
                            />
                          </span>
                        ) : null}
                        <div className="pm-exec-head__left">
                          <div className="pm-exec-head__title">
                            <span>{title}</span>
                            <ExecStatusTag status={exec.status} />
                            {exec.payStatus !== 'na' ? <PayTag status={exec.payStatus} /> : null}
                            {isAbnormal ? <span className="pm-tag pm-tag--danger">异常</span> : null}
                          </div>
                          <div className="pm-exec-head__meta">
                            {exec.channelOrderNo ? (
                              <span>
                                {exec.type === 'invite' ? '邀约编号' : '渠道订单号'}：
                                <button
                                  type="button"
                                  className="pm-channel-no"
                                  title="点击复制订单号"
                                  onClick={() => copyText(exec.channelOrderNo, '订单号已复制')}
                                >
                                  {exec.channelOrderNo}
                                </button>
                                <button
                                  type="button"
                                  className="pm-link-btn pm-link-btn--muted"
                                  style={{ marginLeft: 4 }}
                                  title="复制订单号"
                                  onClick={() => copyText(exec.channelOrderNo, '订单号已复制')}
                                >
                                  <Copy size={12} />
                                </button>
                              </span>
                            ) : (
                              <span>
                                {exec.type === 'invite' ? '邀约编号' : '渠道订单号'}：<b className="pm-muted">未绑定</b>
                              </span>
                            )}
                            {exec.account ? <span>采购账号：<b>{exec.account}</b></span> : null}
                            {exec.supplier && exec.type !== 'online' ? <span>供应商：<b>{exec.supplier}</b></span> : null}
                            {hasShipInfo(exec) ? (
                              <span>
                                发货信息：<b>{shipInfoText(exec, true)}</b>
                              </span>
                            ) : null}
                            <span>创建：<b>{exec.createdAt.slice(0, 16)}</b></span>
                            {exec.exportedAt ? <span>导出：<b>{exec.exportedAt.slice(0, 16)}</b></span> : null}
                            {exec.syncedAt ? <span>最近同步：<b>{exec.syncedAt.slice(0, 16)}</b></span> : null}
                          </div>
                        </div>
                        <div className="pm-exec-head__right">
                          {total > 0 ? <span className="pm-amount">{fmtMoney(total)}</span> : null}
                          {!isVoid ? (
                            <button type="button" className="pm-link-btn" onClick={() => setEditExec(exec)}>
                              编辑采购信息
                            </button>
                          ) : null}
                          {exec.type === 'online' && !isVoid && canSyncExecution(exec) ? (
                            <>
                              <span className="pm-op-sep" />
                              <button
                                type="button"
                                className="pm-link-btn pm-link-btn--muted pm-link-btn--loading"
                                disabled={syncingExecId === exec.id}
                                onClick={() => runSingleSync(exec)}
                              >
                                {syncingExecId === exec.id ? <span className="pt-btn-spinner" aria-hidden="true" /> : null}
                                {syncingExecId === exec.id ? '同步中...' : '同步'}
                              </button>
                            </>
                          ) : null}
                          {exec.type === 'online' && !isVoid && exec.payStatus === 'unpaid' ? (
                            <>
                              <span className="pm-op-sep" />
                              <button type="button" className="pm-link-btn pm-link-btn--muted" onClick={() => setAccountExec(exec)}>
                                更换账号
                              </button>
                            </>
                          ) : null}
                          {exec.trackingNo ? (
                            <>
                              {!isVoid ? <span className="pm-op-sep" /> : null}
                              <button type="button" className="pm-link-btn pm-link-btn--muted" onClick={() => setTraceExec(exec)}>
                                物流轨迹
                              </button>
                            </>
                          ) : null}
                          {!isVoid && exec.type !== 'manual_external' ? (
                            <>
                              <span className="pm-op-sep" />
                              <button type="button" className="pm-link-btn pm-link-btn--danger" onClick={() => setVoidExec(exec)}>
                                作废执行
                              </button>
                            </>
                          ) : null}
                        </div>
                      </div>
                      {exec.abnormalReason ? (
                        <div className="pm-exec-reason pm-exec-reason--danger">异常原因：{exec.abnormalReason}</div>
                      ) : null}
                      {exec.voidReason ? (
                        <div className="pm-exec-reason pm-exec-reason--danger">作废原因：{exec.voidReason}</div>
                      ) : null}
                      {exec.remark ? (
                        <div className="pm-exec-reason" style={{ background: '#f7f8fa', borderColor: '#eef0f3', color: '#606266' }}>
                          备注：{exec.remark}
                        </div>
                      ) : null}
                      {exec.accountHistory && exec.accountHistory.length ? (
                        <div className="pm-exec-reason" style={{ background: '#f7f8fa', borderColor: '#eef0f3', color: '#606266' }}>
                          {exec.accountHistory.map((item, index) => (
                            <div key={index}>
                              更换账号：{item.from} → {item.to}，原订单号 {item.oldOrderNo || '无'} 已作废，新订单号 {item.newOrderNo}（{item.time}）
                            </div>
                          ))}
                        </div>
                      ) : null}
                      <table className="pm-exec-lines">
                        <thead>
                          <tr>
                            <th>商品 / SKU</th>
                            <th>来源平台订单号</th>
                            <th className="is-right">本次执行数量</th>
                            <th className="is-right">单价</th>
                            <th className="is-right">小计</th>
                            <th>发货信息</th>
                            <th>行状态</th>
                            <th style={{ width: 110 }}>操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {exec.lines.map((execLine) => {
                            const detailLine = po.lines.find((line) => line.id === execLine.detailLineId);
                            if (!detailLine) return null;
                            const voided = !!execLine.voided || isVoid;
                            return (
                              <tr key={execLine.id} className={voided ? 'pm-exec-line-voided' : undefined}>
                                <td>
                                  <div className="pm-exec-goods">
                                    <img
                                      src={detailLine.image}
                                      alt=""
                                      referrerPolicy="no-referrer"
                                      onClick={() => setPreviewSrc(detailLine.image)}
                                    />
                                    <div className="pm-exec-goods__main">
                                      <div className="pm-exec-goods__title" title={detailLine.title}>{detailLine.title}</div>
                                      <div className="pm-exec-goods__meta">
                                        {detailLine.productCode} · {detailLine.skuSpec}
                                      </div>
                                      {execLine.voided && execLine.voidReason ? (
                                        <span className="pm-void-reason-inline">作废原因：{execLine.voidReason}</span>
                                      ) : null}
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  {detailLine.sourceOrders.length ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                      {detailLine.sourceOrders.map((so) => (
                                        <span key={so.orderNo} style={{ fontSize: 12 }}>{so.orderNo} × {so.qty}</span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="pm-muted">-</span>
                                  )}
                                </td>
                                <td className="is-right">{execLine.qty}</td>
                                <td className="is-right">
                                  {execLine.unitPrice > 0 ? fmtMoney(execLine.unitPrice) : <span className="pm-muted">-</span>}
                                </td>
                                <td className="is-right">
                                  {execLine.unitPrice > 0 ? fmtMoney(execLine.qty * execLine.unitPrice) : <span className="pm-muted">-</span>}
                                </td>
                                <td>{hasShipInfo(exec) ? shipInfoText(exec, true) : <span className="pm-muted">-</span>}</td>
                                <td>
                                  {voided ? (
                                    <span className="pm-tag pm-tag--gray">已作废</span>
                                  ) : exec.status === 'abnormal' ? (
                                    <span className="pm-tag pm-tag--danger">异常</span>
                                  ) : (
                                    <span className="pm-tag pm-tag--blue">{EXECUTION_STATUS_LABELS[exec.status]}</span>
                                  )}
                                </td>
                                <td className="pm-op-cell">
                                  {!voided && exec.type !== 'manual_external' ? (
                                    <button
                                      type="button"
                                      className="pm-link-btn pm-link-btn--danger"
                                      onClick={() => setVoidExecLine({ exec, line: execLine })}
                                    >
                                      作废执行行
                                    </button>
                                  ) : (
                                    <span className="pm-muted">-</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {validLines.length === 0 && !isVoid ? (
                        <div style={{ padding: '8px 14px', fontSize: 12, color: '#909399' }}>该执行下暂无有效执行行</div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {tab === 'logs' ? (
          <div className="pm-detail__scroll">
            {po.logs.length ? (
              <div className="pm-log-list">
                {po.logs.map((item) => (
                  <div className="pm-log-item" key={item.id}>
                    <span className="pm-log-time">{item.time}</span>
                    <span className="pm-log-action">{item.action}</span>
                    <span className="pm-log-content">{item.content}</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyBlock title="暂无操作日志" />
            )}
          </div>
        ) : null}
      </div>

      {newExecOpen ? (
        <NewExecutionDialog
          po={po}
          onClose={() => setNewExecOpen(false)}
          onSubmit={(execData, summary) => {
            updatePo((current) => ({
              ...current,
              executions: [...current.executions, execData],
              logs: appendLog(current, po.method === 'invite' ? '发起邀约' : '新增执行', summary),
            }));
            notify('success', po.method === 'invite' ? '邀约已发送给供应商' : '采购执行已创建，订单号已自动回填');
            setNewExecOpen(false);
          }}
        />
      ) : null}

      {noteOpen ? (
        <NoteDialog
          value={po.remark}
          onClose={() => setNoteOpen(false)}
          onSubmit={(value) => {
            updatePo((current) => ({
              ...current,
              remark: value,
              logs: appendLog(current, '修改备注', value ? `备注更新为：${value}` : '清空备注'),
            }));
            notify('success', '备注已更新');
            setNoteOpen(false);
          }}
        />
      ) : null}

      {accountExec ? (
        <ChangeAccountDialog
          exec={accountExec}
          onClose={() => setAccountExec(null)}
          onSubmit={(nextAccount) => {
            const now = formatNow();
            const newOrderNo = generateOnlineOrderNo();
            updatePo((current) => ({
              ...current,
              executions: current.executions.map((exec) =>
                exec.id === accountExec.id
                  ? {
                      ...exec,
                      account: nextAccount,
                      channelOrderNo: newOrderNo,
                      payStatus: 'unpaid',
                      status: 'pending_payment',
                      accountHistory: [
                        ...(exec.accountHistory || []),
                        {
                          from: exec.account || '-',
                          to: nextAccount,
                          time: now,
                          oldOrderNo: exec.channelOrderNo || '无',
                          newOrderNo,
                        },
                      ],
                    }
                  : exec,
              ),
              logs: appendLog(
                current,
                '更换采购账号',
                `原账号 ${accountExec.account || '-'} → ${nextAccount}，原订单号 ${accountExec.channelOrderNo || '无'} 已作废，新订单号 ${newOrderNo}`,
              ),
            }));
            notify('success', '采购账号已更换，新订单号已自动生成');
            setAccountExec(null);
          }}
        />
      ) : null}

      {traceExec ? (
        <TraceModal exec={traceExec} onClose={() => setTraceExec(null)} />
      ) : null}

      {voidExec ? (
        <ReasonDialog
          title="作废执行"
          target={`${EXECUTION_TYPE_LABELS[voidExec.type]} ${voidExec.channelOrderNo || ''}`}
          tip="作废后该执行不可恢复，已计入的实际采购数量将回到待采购；如需直接把剩余需求收尾，可勾选下方选项。"
          confirmText="确认作废"
          showCloseDemand
          onClose={() => setVoidExec(null)}
          onSubmit={({ reason, closeDemand }) => {
            updatePo((current) => {
              const exec = current.executions.find((item) => item.id === voidExec.id);
              if (!exec) return current;
              const closedQtyByLine: Record<string, number> = {};
              exec.lines.forEach((line) => {
                if (line.voided) return;
                closedQtyByLine[line.detailLineId] = (closedQtyByLine[line.detailLineId] || 0) + line.qty;
              });
              const nextLines = current.lines.map((line) => {
                if (!closeDemand) return line;
                const stats = computeLineStats(current, line);
                const corresponding = closedQtyByLine[line.id] || 0;
                if (!corresponding) return line;
                const available = Math.max(0, line.planQty - stats.actualQty - line.closedQty);
                return { ...line, closedQty: Math.min(line.planQty, line.closedQty + Math.min(corresponding, available)) };
              });
              return {
                ...current,
                lines: nextLines,
                executions: current.executions.map((item) =>
                  item.id === voidExec.id ? { ...item, status: 'void', voidReason: reason } : item,
                ),
                logs: appendLog(
                  current,
                  '作废执行',
                  `${EXECUTION_TYPE_LABELS[voidExec.type]} ${voidExec.channelOrderNo || ''}，原因：${reason}${closeDemand ? '；同时关闭对应需求' : ''}`,
                ),
              };
            });
            notify('success', '执行已作废');
            setVoidExec(null);
          }}
        />
      ) : null}

      {voidExecLine ? (
        <ReasonDialog
          title="作废执行行"
          target={`${voidExecLine.exec.channel || '执行'} · ${po.lines.find((line) => line.id === voidExecLine.line.detailLineId)?.skuSpec || ''}`}
          tip="作废后该执行行不可恢复，对应数量将从实际采购中扣除并回到待采购；可勾选「同时不再采购这部分」关闭对应需求。"
          confirmText="确认作废"
          showCloseDemand
          onClose={() => setVoidExecLine(null)}
          onSubmit={({ reason, closeDemand }) => {
            updatePo((current) => {
              const targetLine = current.lines.find((line) => line.id === voidExecLine.line.detailLineId);
              const nextLines = current.lines.map((line) => {
                if (line.id !== voidExecLine.line.detailLineId || !closeDemand || !targetLine) return line;
                const stats = computeLineStats(current, line);
                return { ...line, closedQty: Math.min(line.planQty, line.closedQty + Math.min(voidExecLine.line.qty, stats.pendingQty + voidExecLine.line.qty)) };
              });
              const nextExecs = current.executions.map((exec) => {
                if (exec.id !== voidExecLine.exec.id) return exec;
                const nextExecLines = exec.lines.map((line) =>
                  line.id === voidExecLine.line.id ? { ...line, voided: true, voidReason: reason } : line,
                );
                const allVoided = nextExecLines.every((line) => line.voided);
                return {
                  ...exec,
                  lines: nextExecLines,
                  status: allVoided ? 'void' : exec.status,
                  voidReason: allVoided ? '执行内全部执行行已作废' : exec.voidReason,
                };
              });
              return {
                ...current,
                lines: nextLines,
                executions: nextExecs,
                logs: appendLog(
                  current,
                  '作废执行行',
                  `${targetLine?.skuSpec || ''}（${voidExecLine.line.qty} 件），原因：${reason}${closeDemand ? '；同时关闭对应需求' : ''}`,
                ),
              };
            });
            notify('success', '执行行已作废');
            setVoidExecLine(null);
          }}
        />
      ) : null}

      {closeLine ? (
        <ReasonDialog
          title="关闭剩余需求"
          target={`${closeLine.title}（${closeLine.skuSpec}）待采购 ${lineStats[closeLine.id].pendingQty} 件`}
          tip="关闭后该明细行待采购数量归零并记录已关闭数量；订单侧需求不会减少，后续仍可对剩余数量再发起新的采购单。"
          confirmText="确认关闭"
          reasonLabel="关闭原因"
          onClose={() => setCloseLine(null)}
          onSubmit={({ reason }) => {
            const pending = lineStats[closeLine.id].pendingQty;
            updatePo((current) => ({
              ...current,
              lines: current.lines.map((line) =>
                line.id === closeLine.id ? { ...line, closedQty: line.closedQty + pending } : line,
              ),
              logs: appendLog(current, '关闭剩余需求', `${closeLine.skuSpec} 关闭 ${pending} 件，原因：${reason}`),
            }));
            notify('success', `已关闭 ${pending} 件剩余需求`);
            setCloseLine(null);
          }}
        />
      ) : null}

      {editPlanLine ? (
        <EditPlanDialog
          line={editPlanLine}
          onClose={() => setEditPlanLine(null)}
          onSubmit={(qty) => {
            updatePo((current) => ({
              ...current,
              lines: current.lines.map((line) => (line.id === editPlanLine.id ? { ...line, planQty: qty } : line)),
              logs: appendLog(current, '修改计划数量', `${editPlanLine.skuSpec} 计划数量 ${editPlanLine.planQty} → ${qty}`),
            }));
            notify('success', '计划数量已修改');
            setEditPlanLine(null);
          }}
        />
      ) : null}

      {inboundLines ? (
        <InboundDialog
          po={po}
          lines={inboundLines}
          onClose={() => setInboundLines(null)}
          onSubmit={(entries, remark) => {
            const nextPoForCheck: PurchaseOrder = {
              ...po,
              lines: po.lines.map((line) => {
                const entry = entries.find((item) => item.lineId === line.id);
                return entry ? { ...line, inboundQty: line.inboundQty + entry.qty } : line;
              }),
            };
            onInbound(po.id, entries.map((item) => ({ ...item, remark })), '手动登记', po.creator);
            const completedNow = computePoStatus(nextPoForCheck) === 'completed' && status !== 'completed';
            notify('success', completedNow ? '登记入库成功，采购单已全部入库，状态更新为已完成' : '登记入库成功');
            setSelectedLineIds([]);
            setInboundLines(null);
          }}
        />
      ) : null}

      {backfillOpen ? (
        <BackfillDialog
          po={po}
          onClose={() => setBackfillOpen(false)}
          onSubmit={(payload) => {
            const now = formatNow();
            updatePo((current) => {
              const existing = current.executions.find((exec) => exec.status === 'pending_backfill');
              const targetLines = payload.rows.filter((row) => row.qty > 0);
              const baseExec: PurchaseExecution = existing || {
                id: `exec-${Date.now()}`,
                type: 'manual',
                channel: '手工采购',
                supplier: payload.supplier,
                channelOrderNo: '',
                payStatus: 'na',
                status: 'pending_inbound',
                shippingFee: 0,
                createdAt: now,
                lines: [],
              };
              const nextExecLines: ExecutionLine[] = targetLines.map((row, index) => {
                const old = baseExec.lines.find((line) => line.detailLineId === row.lineId);
                return {
                  id: old?.id || `el-${Date.now()}-${index}`,
                  detailLineId: row.lineId,
                  qty: row.qty,
                  unitPrice: row.unitPrice,
                  voided: old?.voided,
                  voidReason: old?.voidReason,
                };
              });
              const nextExec: PurchaseExecution = {
                ...baseExec,
                supplier: payload.supplier,
                trackingNo: payload.trackingNo,
                shippingFee: payload.shippingFee,
                remark: payload.remark,
                exportedAt: baseExec.exportedAt || now,
                status: 'pending_inbound',
                lines: nextExecLines,
              };
              const executions = existing
                ? current.executions.map((exec) => (exec.id === existing.id ? nextExec : exec))
                : [...current.executions, nextExec];
              return {
                ...current,
                supplierName: payload.supplier,
                executions,
                logs: appendLog(
                  current,
                  existing ? '修改回填数据' : '手动录入回填',
                  `${targetLines.length} 个 SKU 实际采购 ${targetLines.reduce((sum, row) => sum + row.qty, 0)} 件，采购运费 ${fmtMoney(payload.shippingFee)}${payload.trackingNo ? `，国内运单号 ${payload.trackingNo}` : ''}`,
                ),
              };
            });
            notify('success', '回填成功，实际采购数量已更新');
            setBackfillOpen(false);
          }}
        />
      ) : null}

      {importBackfillOpen ? (
        <ImportBackfillDialog
          po={po}
          onClose={() => setImportBackfillOpen(false)}
          onSubmit={(rows, trackingNo) => {
            const now = formatNow();
            updatePo((current) => {
              const existing = current.executions.find((exec) => exec.status === 'pending_backfill');
              const baseExec: PurchaseExecution = existing || {
                id: `exec-${Date.now()}`,
                type: 'manual',
                channel: '手工采购',
                supplier: current.supplierName,
                channelOrderNo: '',
                payStatus: 'na',
                status: 'pending_inbound',
                shippingFee: 0,
                createdAt: now,
                lines: [],
              };
              const nextExecLines: ExecutionLine[] = rows.map((row, index) => {
                const old = baseExec.lines.find((line) => line.detailLineId === row.lineId);
                return {
                  id: old?.id || `el-${Date.now()}-${index}`,
                  detailLineId: row.lineId,
                  qty: row.qty,
                  unitPrice: row.unitPrice,
                  voided: old?.voided,
                  voidReason: old?.voidReason,
                };
              });
              const nextExec: PurchaseExecution = {
                ...baseExec,
                trackingNo,
                status: 'pending_inbound',
                exportedAt: baseExec.exportedAt || now,
                lines: nextExecLines,
              };
              const executions = existing
                ? current.executions.map((exec) => (exec.id === existing.id ? nextExec : exec))
                : [...current.executions, nextExec];
              return {
                ...current,
                executions,
                logs: appendLog(
                  current,
                  '导入回填',
                  `导入 ${rows.length} 个 SKU，实际采购 ${rows.reduce((sum, row) => sum + row.qty, 0)} 件，国内运单号 ${trackingNo}`,
                ),
              };
            });
            notify('success', '导入成功，回填数据已更新');
            setImportBackfillOpen(false);
          }}
        />
      ) : null}

      {editCostOpen ? (
        <CostOnlyDialog
          po={po}
          onClose={() => setEditCostOpen(false)}
          onSubmit={(payload) => {
            updatePo((current) => {
              const line = current.lines[0];
              const exec = current.executions[0];
              const qty = payload.qty;
              const unitPrice = round2(payload.goodsCost / Math.max(1, qty));
              const lineQty = qty;
              const nextLine: DetailLine = { ...line, planQty: lineQty };
              const nextExec: PurchaseExecution = {
                ...exec,
                channel: payload.channel,
                platform: payload.channel === '线下采购' ? undefined : payload.channel,
                channelOrderNo: payload.channelOrderNo,
                supplier: payload.supplier,
                shippingFee: payload.shippingFee,
                lines: [{ ...exec.lines[0], qty: lineQty, unitPrice }],
              };
              return {
                ...current,
                supplierName: payload.supplier,
                lines: [nextLine],
                executions: [nextExec],
                logs: appendLog(
                  current,
                  '编辑手工采购单',
                  `实际采购 ${lineQty} 件，商品成本 ${fmtMoney(payload.goodsCost)}，采购运费 ${fmtMoney(payload.shippingFee)}`,
                ),
              };
            });
            notify('success', '数据已更新');
            setEditCostOpen(false);
          }}
        />
      ) : null}

      {voidPoOpen ? (
        <ReasonDialog
          title="作废采购单"
          target={po.no}
          tip="作废后该采购单不可恢复，所有执行及数量保留记录并从实际采购中扣除，采购单状态变更为「已作废」。"
          confirmText="确认作废"
          onClose={() => setVoidPoOpen(false)}
          onSubmit={({ reason }) => {
            updatePo((current) => ({
              ...applyPoVoid(current, reason),
              logs: appendLog(current, '作废采购单', `原因：${reason}`),
            }));
            notify('success', '采购单已作废');
            setVoidPoOpen(false);
          }}
        />
      ) : null}

      {archiveOpen ? (
        <Modal
          title="归档手工采购单"
          width={480}
          onClose={() => setArchiveOpen(false)}
          footer={
            <div>
              <Btn onClick={() => setArchiveOpen(false)}>取消</Btn>
              <Btn
                type="primary"
                onClick={() => {
                  updatePo((current) => ({
                    ...current,
                    archived: true,
                    archivedAt: formatNow(),
                    logs: appendLog(current, '归档采购单', '不再跟踪该手工采购单（待回填）'),
                  }));
                  notify('success', '手工采购单已归档');
                  setArchiveOpen(false);
                }}
              >
                确认归档
              </Btn>
            </div>
          }
        >
          <div className="pm-modal-form">
            <div className="pm-warn-box">
              归档后该手工采购单将变更为「已归档」，不再跟踪、不计入待处理，且不可恢复为采购中。
            </div>
            <div className="pm-info-box">
              采购单 <b>{po.no}</b> 已导出采购表格但尚未回填；如线下已完成对接且无需再维护系统数据，可归档。
            </div>
          </div>
        </Modal>
      ) : null}

      {editExec ? (
        <ExecutionCostDialog
          po={po}
          exec={editExec}
          onClose={() => setEditExec(null)}
          onSubmit={(nextExec, summary) => {
            updatePo((current) => ({
              ...current,
              supplierName:
                nextExec.type === 'manual' || nextExec.type === 'manual_external'
                  ? nextExec.supplier || current.supplierName
                  : current.supplierName,
              executions: current.executions.map((exec) => (exec.id === nextExec.id ? nextExec : exec)),
              logs: appendLog(
                current,
                nextExec.type === 'online' ? '编辑采购信息（修正金额）' : '编辑采购信息',
                summary,
              ),
            }));
            notify('success', '采购信息已保存，采购单总额已重新汇总');
            setEditExec(null);
          }}
        />
      ) : null}

      {previewSrc ? (
        <div className="pt-img-preview" onClick={() => setPreviewSrc('')}>
          <img src={previewSrc} alt="" referrerPolicy="no-referrer" />
        </div>
      ) : null}

      <Toast toast={toast} />
    </div>
  );
}

/* ---------- 新建执行 / 发起邀约 ---------- */
function NewExecutionDialog({
  po,
  onClose,
  onSubmit,
}: {
  po: PurchaseOrder;
  onClose: () => void;
  onSubmit: (exec: PurchaseExecution, summary: string) => void;
}) {
  const isInvite = po.method === 'invite';
  const availableLines = po.lines.filter((line) => computeLineStats(po, line).pendingQty > 0);
  const [picked, setPicked] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    availableLines.forEach((line) => {
      init[line.id] = computeLineStats(po, line).pendingQty;
    });
    return init;
  });
  const [platform, setPlatform] = useState('1688');
  const [account, setAccount] = useState(PURCHASE_ACCOUNT_LIST[0].name);
  const [supplier, setSupplier] = useState(SYS_SUPPLIERS[0]);
  const [remark, setRemark] = useState('');
  const [error, setError] = useState('');

  const toggle = (id: string, max: number) => {
    setPicked((prev) => {
      const next = { ...prev };
      if (next[id] !== undefined) delete next[id];
      else next[id] = max;
      return next;
    });
    setError('');
  };

  const submit = () => {
    const chosen = po.lines.filter((line) => picked[line.id] !== undefined);
    if (!chosen.length) {
      setError('请至少选择一个明细行');
      return;
    }
    for (const line of chosen) {
      const qty = Number(picked[line.id]);
      const max = computeLineStats(po, line).pendingQty;
      if (!Number.isInteger(qty) || qty <= 0) {
        setError('执行数量须为大于 0 的正整数');
        return;
      }
      if (qty > max) {
        setError(`执行数量不能超过待采购数量（${line.skuSpec} 待采购 ${max} 件）`);
        return;
      }
    }
    const now = formatNow();
    const usableAccounts = PURCHASE_ACCOUNT_LIST.filter((item) => item.platform === platform || platform === '其他平台');
    const accountName = isInvite ? undefined : (account || usableAccounts[0]?.name || PURCHASE_ACCOUNT_LIST[0].name);
    const nextSeq = po.executions.length + 1;
    const exec: PurchaseExecution = {
      id: `exec-${Date.now()}`,
      type: isInvite ? 'invite' : 'online',
      channel: isInvite ? `供应商：${supplier}` : platform,
      platform: isInvite ? undefined : platform,
      supplier: isInvite ? supplier : undefined,
      account: accountName,
      channelOrderNo: isInvite ? `YQ${po.no.replace(/^PO/, '')}-${String(nextSeq).padStart(2, '0')}` : generateOnlineOrderNo(),
      payStatus: isInvite ? 'na' : 'unpaid',
      status: isInvite ? 'pending_confirm' : 'pending_payment',
      shippingFee: 0,
      createdAt: now,
      remark,
      lines: chosen.map((line, index) => ({
        id: `el-${Date.now()}-${index}`,
        detailLineId: line.id,
        qty: Number(picked[line.id]),
        unitPrice: defaultUnitPrice(line),
      })),
    };
    const totalQty = chosen.reduce((sum, line) => sum + Number(picked[line.id]), 0);
    const summary = isInvite
      ? `供应商 ${supplier}，邀约编号 ${exec.channelOrderNo}，邀约数量 ${totalQty} 件`
      : `${platform} 平台，采购账号 ${accountName}，执行数量 ${totalQty} 件，系统自动回填订单号 ${exec.channelOrderNo}`;
    onSubmit(exec, summary);
  };

  const accounts = PURCHASE_ACCOUNT_LIST.filter((item) => platform === '其他平台' || item.platform === platform);
  React.useEffect(() => {
    if (!isInvite && accounts.length && !accounts.some((item) => item.name === account)) {
      setAccount(accounts[0].name);
    }
  }, [platform]);

  return (
    <Modal
      title={isInvite ? '发起邀约' : '新建执行'}
      width={720}
      top="10vh"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>{isInvite ? '发送邀约' : '创建执行'}</Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        {!isInvite ? (
          <>
            <div className="pm-field">
              <label className="pm-required">采购平台</label>
              <div className="pm-field__control">
                <Select
                  value={platform}
                  options={ONLINE_PLATFORMS.map((item) => ({ label: item, value: item }))}
                  width={200}
                  onChange={(v) => setPlatform(String(v))}
                />
              </div>
            </div>
            <div className="pm-field">
              <label className="pm-required">采购账号</label>
              <div className="pm-field__control">
                <Select
                  value={account}
                  options={accounts.map((item) => ({ label: `${item.name}（已授权）`, value: item.name }))}
                  width={280}
                  onChange={(v) => setAccount(String(v))}
                />
                <div className="pm-field__hint">仅可选择已完成账号授权（系统 → 采购账号授权）的采购账号下单；创建后系统自动回填渠道订单号，无需手动填写；未付款的执行可更换账号重新下单。</div>
              </div>
            </div>
          </>
        ) : (
          <div className="pm-field">
            <label className="pm-required">邀约供应商</label>
            <div className="pm-field__control">
              <Select
                value={supplier}
                options={SYS_SUPPLIERS.map((item) => ({ label: item, value: item }))}
                width={240}
                onChange={(v) => setSupplier(String(v))}
              />
              <div className="pm-field__hint">可多次发起邀约，把同一采购单的不同明细行分配给不同供应商；供应商确认时填写单价与可供应数量。</div>
            </div>
          </div>
        )}

        <div className="pm-field">
          <label className="pm-required">执行明细</label>
          <div className="pm-field__control">
            <div className="pm-pick-list">
              {availableLines.map((line) => {
                const checked = picked[line.id] !== undefined;
                const pending = computeLineStats(po, line).pendingQty;
                return (
                  <div className="pm-pick-row" key={line.id} onClick={() => toggle(line.id, pending)}>
                    <input type="checkbox" checked={checked} onChange={() => undefined} readOnly />
                    <img src={line.image} alt="" referrerPolicy="no-referrer" />
                    <div className="pm-pick-row__main">
                      <div className="pm-pick-row__title">{line.title}</div>
                      <div className="pm-pick-row__meta">
                        {line.productCode} · {line.skuSpec} · 待采购 {pending} 件
                      </div>
                    </div>
                    {checked ? (
                      <div className="pm-pick-row__qty" onClick={(event) => event.stopPropagation()}>
                        <NumberInput
                          compact
                          value={String(picked[line.id] ?? '')}
                          min={1}
                          max={pending}
                          ariaLabel="执行数量"
                          onChange={(value) => {
                            setPicked((prev) => ({ ...prev, [line.id]: value === '' ? 0 : Number(value) }));
                            setError('');
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {availableLines.length === 0 ? (
                <div className="pm-empty">当前没有待采购的明细行</div>
              ) : null}
            </div>
            {error ? <div className="pm-field__error">{error}</div> : null}
          </div>
        </div>

        <div className="pm-field">
          <label>备注</label>
          <div className="pm-field__control">
            <textarea
              className="pm-textarea"
              rows={2}
              placeholder={isInvite ? '选填，例如期望交期、包装要求' : '选填，例如包裹备注'}
              value={remark}
              onChange={(event) => setRemark(event.target.value)}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 备注 ---------- */
function NoteDialog({ value, onClose, onSubmit }: { value: string; onClose: () => void; onSubmit: (v: string) => void }) {
  const [text, setText] = useState(value);
  return (
    <Modal
      title="编辑备注"
      width={500}
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={() => onSubmit(text.trim())}>保存</Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-field">
          <label>备注</label>
          <div className="pm-field__control">
            <textarea className="pm-textarea" rows={4} placeholder="选填" value={text} onChange={(event) => setText(event.target.value)} />
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 更换采购账号 ---------- */
function ChangeAccountDialog({
  exec,
  onClose,
  onSubmit,
}: {
  exec: PurchaseExecution;
  onClose: () => void;
  onSubmit: (account: string) => void;
}) {
  const accounts = PURCHASE_ACCOUNT_LIST.filter((item) => item.platform === exec.platform || exec.platform === '其他平台' || !exec.platform);
  const [value, setValue] = useState(accounts.find((item) => item.name !== exec.account)?.name || accounts[0]?.name || '');
  const [error, setError] = useState('');
  return (
    <Modal
      title="更换采购账号"
      width={520}
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn
            type="primary"
            onClick={() => {
              if (!value) {
                setError('请选择新的采购账号');
                return;
              }
              if (value === exec.account) {
                setError('新采购账号不能与当前账号相同');
                return;
              }
              onSubmit(value);
            }}
          >
            确认更换
          </Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-warn-box">
          当前执行未付款，可更换账号重新下单：原渠道订单号 {exec.channelOrderNo || '无'} 将作废留痕，并生成新的订单号；已付款执行不可更换账号。
        </div>
        <div className="pm-field">
          <label>当前账号</label>
          <div className="pm-field__control" style={{ paddingTop: 6, fontSize: 13 }}>{exec.account || '-'}</div>
        </div>
        <div className="pm-field">
          <label className="pm-required">新采购账号</label>
          <div className="pm-field__control">
            <Select
              value={value}
              options={accounts.map((item) => ({ label: `${item.name}（已授权）`, value: item.name }))}
              width={280}
              onChange={(v) => { setValue(String(v)); setError(''); }}
            />
            {error ? <div className="pm-field__error">{error}</div> : null}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 物流轨迹 ---------- */
function TraceModal({ exec, onClose }: { exec: PurchaseExecution; onClose: () => void }) {
  const steps = [
    { time: exec.createdAt, text: `${EXECUTION_TYPE_LABELS[exec.type]}已创建${exec.channelOrderNo ? `，单号 ${exec.channelOrderNo}` : ''}` },
    ...(exec.payStatus === 'paid' ? [{ time: exec.createdAt, text: '采购账号已付款' }] : []),
    ...(exec.trackingNo || exec.plateNo
      ? [{ time: exec.syncedAt || exec.createdAt, text: `已发货：${shipInfoText(exec, true)}` }]
      : []),
    ...(exec.status === 'in_transit' ? [{ time: exec.syncedAt || exec.createdAt, text: '运输中，包裹在途' }] : []),
    ...(exec.status === 'pending_inbound' || exec.status === 'inbound'
      ? [{ time: exec.syncedAt || exec.createdAt, text: exec.status === 'inbound' ? '货物已全部入库' : '货物已到达，待仓库入库' }]
      : []),
  ];
  return (
    <Modal
      title="物流轨迹"
      width={560}
      onClose={onClose}
      footer={<div><Btn onClick={onClose}>关闭</Btn></div>}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="pm-info-box">
          发货方式：<b>{exec.shipMethod || '-'}</b>　物流公司：<b>{exec.carrier || '-'}</b>　运单号：<b>{exec.trackingNo || '-'}</b>
          {exec.contactName || exec.contactPhone ? (
            <>　联系人：<b>{[exec.contactName, exec.contactPhone].filter(Boolean).join(' ')}</b></>
          ) : null}
        </div>
        <div className="pt-timeline">
          {[...steps].reverse().map((step, index) => (
            <div className={`pt-timeline-item${index === 0 ? ' trace-step-latest' : ''}`} key={index}>
              <div className="pt-timeline-axis">
                <span className={`pt-timeline-dot${index === 0 ? ' is-latest' : ''}`} />
              </div>
              <div className="pt-timeline-content">
                <div className="pt-timeline-time">{step.time}</div>
                <div className="pt-timeline-remark">{step.text}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 通用原因弹窗 ---------- */
function ReasonDialog({
  title,
  target,
  tip,
  confirmText,
  reasonLabel = '原因',
  showCloseDemand = false,
  onClose,
  onSubmit,
}: {
  title: string;
  target: string;
  tip: string;
  confirmText: string;
  reasonLabel?: string;
  showCloseDemand?: boolean;
  onClose: () => void;
  onSubmit: (payload: { reason: string; closeDemand: boolean }) => void;
}) {
  const [reason, setReason] = useState('');
  const [closeDemand, setCloseDemand] = useState(false);
  const [error, setError] = useState('');
  return (
    <Modal
      title={title}
      width={520}
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn
            type="primary"
            onClick={() => {
              const next = reason.trim();
              if (!next) {
                setError(`请填写${reasonLabel}`);
                return;
              }
              onSubmit({ reason: next, closeDemand });
            }}
          >
            {confirmText}
          </Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-info-box">{target}</div>
        <div className="pm-warn-box">{tip}</div>
        <div className="pm-field">
          <label className="pm-required">{reasonLabel}</label>
          <div className="pm-field__control">
            <textarea
              className={`pm-textarea${error ? ' is-error' : ''}`}
              rows={3}
              placeholder={`请填写${reasonLabel}`}
              value={reason}
              onChange={(event) => { setReason(event.target.value); setError(''); }}
            />
            {error ? <div className="pm-field__error">{error}</div> : null}
          </div>
        </div>
        {showCloseDemand ? (
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#303133', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={closeDemand}
              style={{ accentColor: '#ff7d29' }}
              onChange={(event) => setCloseDemand(event.target.checked)}
            />
            同时不再采购这部分（关闭对应需求）
          </label>
        ) : null}
      </div>
    </Modal>
  );
}

/* ---------- 修改计划数量 ---------- */
function EditPlanDialog({
  line,
  onClose,
  onSubmit,
}: {
  line: DetailLine;
  onClose: () => void;
  onSubmit: (qty: number) => void;
}) {
  const [value, setValue] = useState(String(line.planQty));
  const [error, setError] = useState('');
  return (
    <Modal
      title="修改计划数量"
      width={480}
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn
            type="primary"
            onClick={() => {
              const qty = Number(value);
              if (!Number.isInteger(qty) || qty <= 0) {
                setError('计划数量须为大于 0 的正整数');
                return;
              }
              if (qty < line.closedQty) {
                setError(`计划数量不能小于已关闭数量 ${line.closedQty}`);
                return;
              }
              onSubmit(qty);
            }}
          >
            保存
          </Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-info-box">
          {line.title}（{line.skuSpec}）当前计划数量：<b>{line.planQty}</b> 件；仅在该明细行没有任何实际采购时可修改，已有实际采购后请使用「关闭剩余需求」。
        </div>
        <div className="pm-field">
          <label className="pm-required">计划数量</label>
          <div className="pm-field__control">
            <NumberInput
              value={value}
              min={Math.max(1, line.closedQty)}
              ariaLabel="计划数量"
              error={Boolean(error)}
              onChange={(next) => { setValue(next); setError(''); }}
            />
            {error ? <div className="pm-field__error">{error}</div> : null}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 登记入库 ---------- */
function InboundDialog({
  po,
  lines,
  onClose,
  onSubmit,
}: {
  po: PurchaseOrder;
  lines: DetailLine[];
  onClose: () => void;
  onSubmit: (entries: { lineId: string; qty: number }[], remark: string) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    lines.forEach((line) => {
      init[line.id] = String(computeLineStats(po, line).pendingInboundQty);
    });
    return init;
  });
  const [remark, setRemark] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    const entries: { lineId: string; qty: number }[] = [];
    for (const line of lines) {
      const max = computeLineStats(po, line).pendingInboundQty;
      const qty = Number(values[line.id]);
      if (!Number.isInteger(qty) || qty <= 0) {
        setError(`请输入大于 0 的入库数量（${line.skuSpec}）`);
        return;
      }
      if (qty > max) {
        setError(`入库数量不能超过待入库数量（${line.skuSpec} 待入库 ${max} 件）`);
        return;
      }
      entries.push({ lineId: line.id, qty });
    }
    onSubmit(entries, remark.trim());
  };

  return (
    <Modal
      title="登记入库"
      width={620}
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>确认入库</Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-info-box">
          登记入库后会写入出入库记录，并更新明细行已入库数量；当采购单待采购数量与待入库数量均为 0 时，采购单自动变为「已完成」。
        </div>
        <table className="pm-backfill-table">
          <thead>
            <tr>
              <th>商品 / SKU</th>
              <th style={{ width: 90 }}>待入库</th>
              <th style={{ width: 130 }}>本次入库数量</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => {
              const stats = computeLineStats(po, line);
              return (
                <tr key={line.id}>
                  <td>
                    <div className="pm-backfill-goods">
                      <img src={line.image} alt="" referrerPolicy="no-referrer" />
                      <div>
                        <div className="pm-backfill-goods__title">{line.title}</div>
                        <div className="pm-backfill-goods__meta">{line.productCode} · {line.skuSpec}</div>
                      </div>
                    </div>
                  </td>
                  <td>{stats.pendingInboundQty}</td>
                  <td>
                    <NumberInput
                      compact
                      value={values[line.id] ?? ''}
                      min={1}
                      max={stats.pendingInboundQty}
                      ariaLabel="本次入库数量"
                      error={Boolean(error)}
                      onChange={(value) => {
                        setValues((prev) => ({ ...prev, [line.id]: value }));
                        setError('');
                      }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {error ? <div className="pm-field__error">{error}</div> : null}
        <div className="pm-field">
          <label>备注</label>
          <div className="pm-field__control">
            <textarea className="pm-textarea" rows={2} placeholder="选填，例如到货批次、包裹备注" value={remark} onChange={(event) => setRemark(event.target.value)} />
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 手动录入回填 ---------- */
function BackfillDialog({
  po,
  onClose,
  onSubmit,
}: {
  po: PurchaseOrder;
  onClose: () => void;
  onSubmit: (payload: {
    supplier: string;
    trackingNo: string;
    shippingFee: number;
    remark: string;
    rows: { lineId: string; qty: number; unitPrice: number }[];
  }) => void;
}) {
  const editableLines = po.lines.filter(
    (line) => computeLineStats(po, line).pendingQty > 0 || po.executions.some((exec) => exec.status === 'pending_backfill' && exec.lines.some((item) => item.detailLineId === line.id)),
  );
  const pendingInit = po.executions.find((exec) => exec.status === 'pending_backfill');
  const [supplier, setSupplier] = useState(po.supplierName || pendingInit?.supplier || '');
  const [trackingNo, setTrackingNo] = useState(pendingInit?.trackingNo || '');
  const [shippingFee, setShippingFee] = useState(String(pendingInit?.shippingFee || 0));
  const [remark, setRemark] = useState(pendingInit?.remark || '');
  const [rows, setRows] = useState<Record<string, { qty: string; unitPrice: string }>>(() => {
    const pendingExec = po.executions.find((exec) => exec.status === 'pending_backfill');
    const init: Record<string, { qty: string; unitPrice: string }> = {};
    editableLines.forEach((line) => {
      const stats = computeLineStats(po, line);
      const existing = pendingExec?.lines.find((item) => item.detailLineId === line.id);
      init[line.id] = {
        qty: String(existing ? existing.qty : stats.pendingQty),
        unitPrice: String(existing && existing.unitPrice > 0 ? existing.unitPrice : defaultUnitPrice(line)),
      };
    });
    return init;
  });
  const [error, setError] = useState('');

  const submit = () => {
    const list: { lineId: string; qty: number; unitPrice: number }[] = [];
    for (const line of editableLines) {
      const row = rows[line.id];
      const qty = Number(row.qty);
      const price = Number(row.unitPrice);
      const pending = computeLineStats(po, line).pendingQty;
      if (!Number.isInteger(qty) || qty <= 0) {
        setError(`请输入大于 0 的实际采购数量（${line.skuSpec}）`);
        return;
      }
      if (qty > pending) {
        setError(`实际采购数量不能超过待采购数量（${line.skuSpec} 待采购 ${pending} 件）`);
        return;
      }
      if (!Number.isFinite(price) || price < 0) {
        setError(`请输入正确的采购单价（${line.skuSpec}）`);
        return;
      }
      if (qty > 0) list.push({ lineId: line.id, qty, unitPrice: round2(price) });
    }
    if (!list.length) {
      setError('请至少回填一个明细行');
      return;
    }
    const supplierName = supplier.trim();
    onSubmit({
      supplier: supplierName,
      trackingNo: trackingNo.trim(),
      shippingFee: Math.max(0, round2(Number(shippingFee) || 0)),
      remark: remark.trim(),
      rows: list,
    });
  };

  return (
    <Modal
      title="手动录入回填"
      width={900}
      top="8vh"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>保存回填</Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-info-box">以表格形态维护本采购单的回填数据；默认带入计划数量与参考单价，实际采购数量可以小于待采购数量（短供）。</div>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div className="pm-field" style={{ flex: '1 1 200px' }}>
            <label>供应商</label>
            <div className="pm-field__control">
              <input
                className="pm-input"
                placeholder="选填，可填系统内或系统外供应商"
                value={supplier}
                onChange={(event) => { setSupplier(event.target.value); setError(''); }}
              />
              <div className="pm-supplier-chips">
                {SYS_SUPPLIERS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={`pm-supplier-chip${supplier.trim() === name ? ' is-active' : ''}`}
                    onClick={() => { setSupplier(name); setError(''); }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="pm-field" style={{ flex: '1 1 200px' }}>
            <label>国内运单号</label>
            <div className="pm-field__control">
              <input className="pm-input" placeholder="选填" value={trackingNo} onChange={(event) => setTrackingNo(event.target.value)} />
            </div>
          </div>
          <div className="pm-field" style={{ flex: '1 1 200px' }}>
            <label>采购运费</label>
            <div className="pm-field__control">
              <NumberInput
                mode="amount"
                min={0}
                unit="¥"
                placeholder="0.00"
                ariaLabel="采购运费"
                value={shippingFee}
                onChange={(value) => {
                  setShippingFee(value);
                  setError('');
                }}
              />
            </div>
          </div>
        </div>
        <table className="pm-backfill-table">
          <thead>
            <tr>
              <th>商品 / SKU</th>
              <th style={{ width: 70 }}>待采购</th>
              <th style={{ width: 110 }}>实际采购数量</th>
              <th style={{ width: 110 }}>采购单价（¥）</th>
              <th style={{ width: 100 }}>小计</th>
            </tr>
          </thead>
          <tbody>
            {editableLines.map((line) => {
              const stats = computeLineStats(po, line);
              const row = rows[line.id];
              const subtotal = (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
              return (
                <tr key={line.id}>
                  <td>
                    <div className="pm-backfill-goods">
                      <img src={line.image} alt="" referrerPolicy="no-referrer" />
                      <div>
                        <div className="pm-backfill-goods__title">{line.title}</div>
                        <div className="pm-backfill-goods__meta">{line.productCode} · {line.skuSpec}</div>
                      </div>
                    </div>
                  </td>
                  <td>{stats.pendingQty > 0 ? stats.pendingQty : stats.planQty}</td>
                  <td>
                    <NumberInput
                      compact
                      value={row.qty}
                      min={1}
                      max={stats.pendingQty || undefined}
                      ariaLabel="实际采购数量"
                      error={Boolean(error)}
                      onChange={(value) => {
                        setRows((prev) => ({ ...prev, [line.id]: { ...prev[line.id], qty: value } }));
                        setError('');
                      }}
                    />
                  </td>
                  <td>
                    <NumberInput
                      compact
                      mode="amount"
                      min={0}
                      value={row.unitPrice}
                      ariaLabel="采购单价"
                      error={Boolean(error)}
                      onChange={(value) => {
                        setRows((prev) => ({ ...prev, [line.id]: { ...prev[line.id], unitPrice: value } }));
                        setError('');
                      }}
                    />
                  </td>
                  <td>{fmtMoney(subtotal)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {error ? <div className="pm-field__error">{error}</div> : null}
        <div className="pm-field">
          <label>备注</label>
          <div className="pm-field__control">
            <textarea className="pm-textarea" rows={2} placeholder="选填" value={remark} onChange={(event) => setRemark(event.target.value)} />
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 导入回填 ---------- */
function ImportBackfillDialog({
  po,
  onClose,
  onSubmit,
}: {
  po: PurchaseOrder;
  onClose: () => void;
  onSubmit: (rows: { lineId: string; qty: number; unitPrice: number }[], trackingNo: string) => void;
}) {
  const pendingLines = po.lines.filter((line) => computeLineStats(po, line).pendingQty > 0 || po.executions.some((exec) => exec.status === 'pending_backfill' && exec.lines.some((l) => l.detailLineId === line.id)));
  const pendingExec = po.executions.find((exec) => exec.status === 'pending_backfill');
  const buildRows = () => pendingLines.map((line) => {
    const stats = computeLineStats(po, line);
    const existing = pendingExec?.lines.find((item) => item.detailLineId === line.id);
    return {
      lineId: line.id,
      line,
      qty: String(existing ? existing.qty : Math.max(1, stats.pendingQty || stats.planQty)),
      unitPrice: String(existing && existing.unitPrice > 0 ? existing.unitPrice : defaultUnitPrice(line)),
    };
  });
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState(buildRows);
  const trackingNo = pendingExec?.trackingNo || 'ZTO20261228001';
  const [existingAction, setExistingAction] = useState<'skip' | 'overwrite'>('overwrite');
  const [error, setError] = useState('');

  const resetImport = () => {
    setFile(null);
    setRows(buildRows());
    setError('');
  };

  const submit = () => {
    if (!file) {
      setError('请选择要导入的文件');
      return;
    }
    if (!rows.length) {
      setError('没有可导入的明细行');
      return;
    }
    const list: { lineId: string; qty: number; unitPrice: number }[] = [];
    for (const row of rows) {
      const qty = Number(row.qty);
      const price = Number(row.unitPrice);
      const pending = computeLineStats(po, row.line).pendingQty;
      if (!Number.isInteger(qty) || qty <= 0) {
        setError(`请输入大于 0 的采购数量（${row.line.skuSpec}）`);
        return;
      }
      if (qty > pending) {
        setError(`采购数量不能超过待采购数量（${row.line.skuSpec} 待采购 ${pending} 件）`);
        return;
      }
      if (!Number.isFinite(price) || price < 0) {
        setError(`请输入正确的采购单价（${row.line.skuSpec}）`);
        return;
      }
      list.push({ lineId: row.lineId, qty, unitPrice: round2(price) });
    }
    onSubmit(list, trackingNo.trim());
  };

  return (
    <Modal
      title="导入回填"
      width={860}
      top="8vh"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>开始导入</Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-info-box">导入采购单数据模板，将按采购单号 + SKU 匹配并回填本手工采购单的实际采购数量、成本、运费与国内运单号；校验表格可直接修改或删除行。</div>
        <div className="pm-field">
          <label className="pm-required">选择文件</label>
          <div className="pm-field__control">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <label className="pt-btn pt-btn--default" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                <FileUp size={14} />
                <span>选择文件</span>
                <input
                  type="file"
                  accept=".xls,.xlsx,.csv"
                  style={{ display: 'none' }}
                  onChange={(event) => {
                    const picked = event.target.files && event.target.files[0];
                    if (picked) {
                      setFile(picked);
                      setRows(buildRows());
                    }
                    setError('');
                    event.target.value = '';
                  }}
                />
              </label>
              <span style={{ fontSize: 13, color: file ? '#303133' : '#909399' }}>{file ? file.name : '支持 .xls / .xlsx / .csv'}</span>
              <button type="button" className="pm-link-btn" onClick={() => downloadVirtualTemplate('采购单数据导入模板.xls')}>
                下载模板
              </button>
              {file ? (
                <button type="button" className="pm-link-btn" onClick={resetImport}>
                  重新导入
                </button>
              ) : null}
            </div>
            {error ? <div className="pm-field__error">{error}</div> : null}
          </div>
        </div>
        <div className="pm-field">
          <label>已存在的数据</label>
          <div className="pm-field__control">
            <div className="pm-radio-group">
              {(['skip', 'overwrite'] as const).map((item) => (
                <label key={item} className={`pm-radio${existingAction === item ? ' is-checked' : ''}`} onClick={() => setExistingAction(item)}>
                  <span className="pm-radio__dot" />
                  <span>{item === 'skip' ? '跳过' : '覆盖'}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        {file ? (
          rows.length ? (
            <table className="pm-backfill-table">
              <thead>
                <tr>
                  <th>采购单号</th>
                  <th>商品 / SKU</th>
                  <th style={{ width: 110 }}>采购数量</th>
                  <th style={{ width: 110 }}>采购单价（¥）</th>
                  <th>国内运单号</th>
                  <th style={{ width: 60 }}>操作</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.lineId}>
                    <td>{po.no}</td>
                    <td>
                      {row.line.title}
                      <div className="pm-backfill-goods__meta">{row.line.skuSpec}</div>
                    </td>
                    <td>
                      <NumberInput
                        compact
                        value={row.qty}
                        min={1}
                        max={computeLineStats(po, row.line).pendingQty || undefined}
                        ariaLabel="采购数量"
                        onChange={(value) => {
                          setRows((prev) => prev.map((item) => (item.lineId === row.lineId ? { ...item, qty: value } : item)));
                          setError('');
                        }}
                      />
                    </td>
                    <td>
                      <NumberInput
                        compact
                        mode="amount"
                        min={0}
                        value={row.unitPrice}
                        ariaLabel="采购单价"
                        onChange={(value) => {
                          setRows((prev) => prev.map((item) => (item.lineId === row.lineId ? { ...item, unitPrice: value } : item)));
                          setError('');
                        }}
                      />
                    </td>
                    <td>{trackingNo || '-'}</td>
                    <td>
                      <button
                        type="button"
                        className="pm-link-btn pm-link-btn--danger"
                        onClick={() => {
                          setRows((prev) => prev.filter((item) => item.lineId !== row.lineId));
                          setError('');
                        }}
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="pm-info-box">已删除全部导入行，点击「重新导入」可恢复校验表格。</div>
          )
        ) : null}
      </div>
    </Modal>
  );
}

/* ---------- 编辑执行采购信息 / 成本 ---------- */
type CostFieldKey = 'shippingFee' | 'refundAmount' | 'shippingRefund';

const COST_FIELD_META: Record<CostFieldKey, { title: string; label: string }> = {
  shippingFee: { title: '编辑采购运费', label: '采购运费' },
  refundAmount: { title: '编辑退款金额', label: '退款金额' },
  shippingRefund: { title: '编辑运费退费', label: '运费退费' },
};

const ADJUST_MODE_OPTIONS = [
  { label: '加', value: 'add' },
  { label: '减', value: 'minus' },
];

type AdjustmentRow = { name: string; mode: 'add' | 'minus'; value: string };

const fmtSignedMoney = (value: number) => (value < 0 ? `− ${fmtMoney(Math.abs(value))}` : fmtMoney(value));

const formatAdjustmentItems = (items: AmountAdjustment[]) =>
  items.length
    ? items
        .map((item) => `${item.name || '未命名修正项'} ${item.mode === 'minus' ? '减' : '加'} ${fmtMoney(item.value)}`)
        .join('、')
    : '无';

const toAdjustmentRows = (items?: AmountAdjustment[]): AdjustmentRow[] =>
  items && items.length
    ? items.map((item) => ({
        name: item.name || '',
        mode: item.mode === 'minus' ? 'minus' : 'add',
        value: String(item.value === null || item.value === undefined ? '' : item.value),
      }))
    : [{ name: '', mode: 'add', value: '' }];

function ExecutionCostDialog({
  po,
  exec,
  onClose,
  onSubmit,
}: {
  po: PurchaseOrder;
  exec: PurchaseExecution;
  onClose: () => void;
  onSubmit: (nextExec: PurchaseExecution, summary: string) => void;
}) {
  const isOnline = exec.type === 'online';
  const isVoid = exec.status === 'void';
  const qtyLocked = isOnline || isVoid || exec.status === 'inbound';
  const priceLocked = isOnline || isVoid;
  const shippingLocked = isOnline;
  const [supplier, setSupplier] = useState(exec.supplier || '');
  const [shipMethod, setShipMethod] = useState(exec.shipMethod || (exec.trackingNo ? '快递' : ''));
  const [carrier, setCarrier] = useState(exec.carrier || '');
  const [trackingNo, setTrackingNo] = useState(exec.trackingNo || '');
  const [plateNo, setPlateNo] = useState(exec.plateNo || '');
  const [contactName, setContactName] = useState(exec.contactName || '');
  const [contactPhone, setContactPhone] = useState(exec.contactPhone || '');
  const [shippingFee, setShippingFee] = useState(String(exec.shippingFee || 0));
  const [refundAmount, setRefundAmount] = useState(String(exec.refundAmount || 0));
  const [shippingRefund, setShippingRefund] = useState(String(exec.shippingRefund || 0));
  const [adjustments, setAdjustments] = useState<AdjustmentRow[]>(() => toAdjustmentRows(exec.adjustments));
  const [adjustEdit, setAdjustEdit] = useState<AdjustmentRow[] | null>(null);
  const [remark, setRemark] = useState(exec.remark || '');
  const [rows, setRows] = useState<Record<string, { qty: string; unitPrice: string }>>(() => {
    const init: Record<string, { qty: string; unitPrice: string }> = {};
    exec.lines.forEach((line) => {
      init[line.id] = { qty: String(line.qty), unitPrice: String(line.unitPrice) };
    });
    return init;
  });
  const [error, setError] = useState('');
  const [fieldEdit, setFieldEdit] = useState<{ key: CostFieldKey; value: string } | null>(null);

  const openFieldEdit = (key: CostFieldKey) => {
    const current =
      key === 'shippingFee' ? shippingFee : key === 'refundAmount' ? refundAmount : shippingRefund;
    setFieldEdit({ key, value: current });
  };

  const confirmFieldEdit = () => {
    if (!fieldEdit) return;
    let value = fieldEdit.value.trim();
    if (value.endsWith('.')) value = value.slice(0, -1);
    if (fieldEdit.key === 'shippingFee') setShippingFee(value);
    else if (fieldEdit.key === 'refundAmount') setRefundAmount(value);
    else setShippingRefund(value);
    setError('');
    setFieldEdit(null);
  };

  const openAdjustEdit = () => {
    setAdjustEdit(
      adjustments.length
        ? adjustments.map((item) => ({ ...item }))
        : [{ name: '', mode: 'add', value: '' }],
    );
  };

  const commitAdjustEdit = () => {
    if (!adjustEdit) return;
    setAdjustments(
      adjustEdit.map((row) => ({
        ...row,
        value: row.value.endsWith('.') ? row.value.slice(0, -1) : row.value,
      })),
    );
    setAdjustEdit(null);
  };

  const adjustEditNet = round2(
    (adjustEdit || []).reduce(
      (sum, item) => sum + (item.mode === 'minus' ? -(Number(item.value) || 0) : Number(item.value) || 0),
      0,
    ),
  );
  const adjustEditTotalText =
    adjustEditNet === 0
      ? '¥ 0.00'
      : `${adjustEditNet > 0 ? '+' : '−'} ¥ ${round2(Math.abs(adjustEditNet)).toFixed(2)}`;

  const maxQtyFor = (detailLineId: string) => {
    const detail = po.lines.find((line) => line.id === detailLineId);
    if (!detail) return 0;
    const otherActual = po.executions
      .filter((item) => item.id !== exec.id && item.status !== 'void' && countsAsActual(item.status))
      .reduce(
        (sum, item) =>
          sum +
          item.lines
            .filter((line) => !line.voided && line.detailLineId === detailLineId)
            .reduce((inner, line) => inner + line.qty, 0),
        0,
      );
    return Math.max(0, detail.planQty - detail.closedQty - otherActual);
  };

  const previewGoodsCost = exec.lines.reduce((sum, line) => {
    if (line.voided) return sum;
    if (isOnline) return sum + line.qty * line.unitPrice;
    const row = rows[line.id];
    return sum + (Number(row?.qty) || 0) * (Number(row?.unitPrice) || 0);
  }, 0);
  const previewShippingFee = Math.max(0, Number(shippingFee) || 0);
  const previewRefund = isOnline ? Math.max(0, exec.refundAmount || 0) : Math.max(0, Number(refundAmount) || 0);
  const previewShippingRefund = isOnline ? Math.max(0, exec.shippingRefund || 0) : Math.max(0, Number(shippingRefund) || 0);
  const previewAdjustment = computeAdjustmentNet(
    adjustments.map((item) => ({ name: item.name, mode: item.mode, value: Number(item.value) || 0 })),
  );
  const previewTotal = round2(previewGoodsCost + previewShippingFee - previewRefund + previewShippingRefund + previewAdjustment);

  const submit = () => {
    const nextLines: ExecutionLine[] = [];
    let totalQty = 0;
    for (const line of exec.lines) {
      if (line.voided) {
        nextLines.push(line);
        continue;
      }
      const row = rows[line.id];
      const detail = po.lines.find((item) => item.id === line.detailLineId);
      let qty = line.qty;
      let unitPrice = line.unitPrice;
      if (!qtyLocked) {
        qty = Number(row?.qty);
        if (!Number.isInteger(qty) || qty <= 0) {
          setError('采购数量须为大于 0 的正整数');
          return;
        }
        const max = maxQtyFor(line.detailLineId);
        if (qty > max) {
          setError('采购数量不能超过该明细行剩余可采购数量（' + (detail?.skuSpec || '') + ' 最多 ' + max + ' 件）');
          return;
        }
      }
      if (!priceLocked) {
        unitPrice = Number(row?.unitPrice);
        if (!Number.isFinite(unitPrice) || unitPrice < 0) {
          setError('请输入正确的采购单价');
          return;
        }
        unitPrice = round2(unitPrice);
      }
      totalQty += qty;
      nextLines.push({ ...line, qty, unitPrice });
    }
    const fee = Number(shippingFee);
    const refund = Number(refundAmount);
    const shipRefund = Number(shippingRefund);
    if (!Number.isFinite(fee) || fee < 0) {
      setError('请输入正确的采购运费');
      return;
    }
    if (!Number.isFinite(refund) || refund < 0) {
      setError('请输入正确的退款金额');
      return;
    }
    if (!Number.isFinite(shipRefund) || shipRefund < 0) {
      setError('请输入正确的运费退费');
      return;
    }
    const cleanedAdjustments: AmountAdjustment[] = adjustments
      .map((item) => ({
        name: item.name.trim(),
        mode: item.mode,
        value: round2(Number(item.value) || 0),
      }))
      .filter((item) => item.name || item.value);
    const nextAdjustmentNet = computeAdjustmentNet(cleanedAdjustments);
    const nextExec: PurchaseExecution = {
      ...exec,
      supplier: shippingLocked ? exec.supplier : supplier.trim(),
      shipMethod: shippingLocked ? exec.shipMethod : shipMethod || undefined,
      carrier: shippingLocked ? exec.carrier : shipMethod === '快递' ? carrier.trim() || undefined : undefined,
      trackingNo: shippingLocked ? exec.trackingNo : shipMethod === '快递' ? trackingNo.trim() || undefined : undefined,
      plateNo: shippingLocked ? exec.plateNo : shipMethod === '货拉拉' ? plateNo.trim() || undefined : undefined,
      contactName:
        shippingLocked
          ? exec.contactName
          : shipMethod === '货拉拉' || shipMethod === '自送'
            ? contactName.trim() || undefined
            : undefined,
      contactPhone:
        shippingLocked
          ? exec.contactPhone
          : shipMethod === '货拉拉' || shipMethod === '自送'
            ? contactPhone.trim() || undefined
            : undefined,
      shippingFee: shippingLocked ? exec.shippingFee : round2(fee),
      refundAmount: isOnline ? exec.refundAmount || 0 : round2(Math.max(0, refund)),
      shippingRefund: isOnline ? exec.shippingRefund || 0 : round2(Math.max(0, shipRefund)),
      adjustments: cleanedAdjustments,
      remark: remark.trim(),
      lines: nextLines,
    };
    const goodsCost = round2(previewGoodsCost);
    const summary =
      (nextExec.supplier ? '供应商 ' + nextExec.supplier + '；' : '') +
      '实际采购 ' + totalQty + ' 件，商品成本 ' + fmtMoney(goodsCost) +
      '，采购运费 ' + fmtMoney(nextExec.shippingFee) +
      '，退款 ' + fmtMoney(nextExec.refundAmount || 0) +
      '，运费退费 ' + fmtMoney(nextExec.shippingRefund || 0) +
      '，修正项：' + formatAdjustmentItems(cleanedAdjustments) + '（合计 ' + fmtSignedMoney(nextAdjustmentNet) + '）';
    onSubmit(nextExec, summary);
  };

  const adjustmentOperator = previewAdjustment < 0 ? '−' : '+';
  const activeLines = exec.lines.filter((line) => !line.voided);
  const lineSubtotal = (line: ExecutionLine) => {
    if (isOnline) return line.qty * line.unitPrice;
    const row = rows[line.id];
    return (Number(row?.qty) || 0) * (Number(row?.unitPrice) || 0);
  };

  const renderEditPencil = (label: string, onEdit: () => void) => (
    <button type="button" className="pr-formula-edit" aria-label={`编辑${label}`} onClick={onEdit}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    </button>
  );

  const renderFormulaPart = (
    label: string,
    display: string,
    options?: { fixed?: boolean; onEdit?: () => void; title?: string },
  ) => (
    <div className={`pr-formula-part${options?.fixed ? ' pr-formula-part--fixed' : ''}`}>
      <div className="pr-formula-part-label" title={options?.title || label}>
        {label}
      </div>
      <div className="pr-formula-part-row">
        <span className="pr-formula-part-value" title={display}>
          {display}
        </span>
        {options?.onEdit ? renderEditPencil(label, options.onEdit) : null}
      </div>
    </div>
  );

  return (
    <>
    <Modal
      title="编辑采购信息 / 成本"
      width={960}
      top="8vh"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>保存</Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-info-box">
          {isOnline
            ? '该执行为线上采购，渠道订单号、采购数量、单价、采购运费与发货信息由平台同步，仅可修改修正金额与备注；保存后采购单总额按执行自动重新汇总。'
            : '可维护该执行的采购数量、单价、运费、退款/退费、修正金额与发货信息；保存后采购单总额按执行自动重新汇总。'}
        </div>
        <div className="pm-cost-grid">
          <div className="pm-field">
            <label>供应商</label>
            <div className="pm-field__control">
              <input
                className={'pm-input' + (shippingLocked ? ' is-readonly' : '')}
                readOnly={shippingLocked}
                placeholder={shippingLocked ? '-' : '选填，可填系统内或系统外供应商'}
                value={shippingLocked ? exec.supplier || '-' : supplier}
                onChange={(event) => { setSupplier(event.target.value); setError(''); }}
              />
            </div>
          </div>
          <div className="pm-field">
            <label>发货方式</label>
            <div className="pm-field__control">
              {shippingLocked ? (
                <input className="pm-input is-readonly" readOnly value={exec.shipMethod || '-'} />
              ) : (
                <Select
                  value={shipMethod}
                  clearable
                  options={[
                    { label: '快递', value: '快递' },
                    { label: '货拉拉', value: '货拉拉' },
                    { label: '自送', value: '自送' },
                  ]}
                  width={200}
                  onChange={(value) => { setShipMethod(String(value || '')); setError(''); }}
                />
              )}
            </div>
          </div>
        </div>

        {shippingLocked ? (
          <div className="pm-field">
            <label>发货信息</label>
            <div className="pm-field__control">
              <input className="pm-input is-readonly" readOnly value={hasShipInfo(exec) ? shipInfoText(exec, true) : '-'} />
              <div className="pm-field__hint">发货信息由平台同步，不可手动修改。</div>
            </div>
          </div>
        ) : null}
        {!shippingLocked && shipMethod === '快递' ? (
          <div className="pm-cost-grid">
            <div className="pm-field">
              <label>物流公司</label>
              <div className="pm-field__control">
                <input
                  className="pm-input"
                  placeholder="例如 顺丰速运"
                  value={carrier}
                  onChange={(event) => setCarrier(event.target.value)}
                />
              </div>
            </div>
            <div className="pm-field">
              <label>运单号</label>
              <div className="pm-field__control">
                <input
                  className="pm-input"
                  placeholder="请输入快递运单号"
                  value={trackingNo}
                  onChange={(event) => setTrackingNo(event.target.value)}
                />
              </div>
            </div>
          </div>
        ) : null}
        {!shippingLocked && (shipMethod === '货拉拉' || shipMethod === '自送') ? (
          <div className="pm-cost-grid">
            {shipMethod === '货拉拉' ? (
              <div className="pm-field">
                <label>车牌号</label>
                <div className="pm-field__control">
                  <input
                    className="pm-input"
                    placeholder="例如 粤A·8K621"
                    value={plateNo}
                    onChange={(event) => setPlateNo(event.target.value)}
                  />
                </div>
              </div>
            ) : null}
            <div className="pm-field">
              <label>联系人</label>
              <div className="pm-field__control">
                <input className="pm-input" placeholder="选填" value={contactName} onChange={(event) => setContactName(event.target.value)} />
              </div>
            </div>
            <div className="pm-field">
              <label>联系电话</label>
              <div className="pm-field__control">
                <input className="pm-input" placeholder="选填" value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} />
              </div>
            </div>
          </div>
        ) : null}

        <table className="pm-backfill-table pm-cost-table">
          <thead>
            <tr>
              <th>商品 / SKU</th>
              <th style={{ width: 112 }}>采购数量</th>
              <th style={{ width: 128 }}>采购单价（¥）</th>
              <th style={{ width: 100 }}>小计</th>
              <th style={{ width: 70 }}>状态</th>
            </tr>
          </thead>
          <tbody>
            {exec.lines.map((line) => {
              const detail = po.lines.find((item) => item.id === line.detailLineId);
              if (!detail) return null;
              const row = rows[line.id];
              const subtotal = isOnline ? line.qty * line.unitPrice : (Number(row?.qty) || 0) * (Number(row?.unitPrice) || 0);
              return (
                <tr key={line.id}>
                  <td>
                    <div className="pm-backfill-goods">
                      <img src={detail.image} alt="" referrerPolicy="no-referrer" />
                      <div>
                        <div className="pm-backfill-goods__title">{detail.title}</div>
                        <div className="pm-backfill-goods__meta">{detail.productCode} · {detail.skuSpec}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <NumberInput
                      compact
                      readOnly={qtyLocked}
                      value={qtyLocked ? String(line.qty) : row?.qty ?? ''}
                      min={1}
                      max={maxQtyFor(line.detailLineId)}
                      ariaLabel="采购数量"
                      onChange={(value) => {
                        setRows((prev) => ({ ...prev, [line.id]: { ...prev[line.id], qty: value } }));
                        setError('');
                      }}
                    />
                  </td>
                  <td>
                    <NumberInput
                      compact
                      mode="amount"
                      min={0}
                      readOnly={priceLocked}
                      value={priceLocked ? String(line.unitPrice) : row?.unitPrice ?? ''}
                      ariaLabel="采购单价"
                      onChange={(value) => {
                        setRows((prev) => ({ ...prev, [line.id]: { ...prev[line.id], unitPrice: value } }));
                        setError('');
                      }}
                    />
                  </td>
                  <td>{fmtMoney(subtotal)}</td>
                  <td>
                    {line.voided ? <span className="pm-tag pm-tag--gray">已作废</span> : <span className="pm-muted">有效</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="pr-formula-wrap">
          <div className="pr-formula-row">
            <div className="pr-formula-result">
              <div className="pr-formula-label">商品成本（RMB）</div>
              <div className="pr-formula-value">{fmtMoney(previewGoodsCost)}</div>
            </div>
            <span className="pr-formula-eq">=</span>
            <div className="pr-formula-parts">
              {activeLines.length === 0
                ? renderFormulaPart('商品小计', fmtMoney(0), { fixed: true })
                : activeLines.map((line, index) => {
                    const detail = po.lines.find((item) => item.id === line.detailLineId);
                    const label = detail?.skuSpec || detail?.productCode || `商品 ${index + 1}`;
                    return (
                      <React.Fragment key={line.id}>
                        {index > 0 ? <span className="pr-formula-op">+</span> : null}
                        {renderFormulaPart(`小计 · ${label}`, fmtMoney(lineSubtotal(line)), {
                          fixed: true,
                          title: `${detail?.title || label} 小计`,
                        })}
                      </React.Fragment>
                    );
                  })}
            </div>
          </div>
          <div className="pr-formula-row">
            <div className="pr-formula-result">
              <div className="pr-formula-label">执行合计（RMB）</div>
              <div className="pr-formula-value">{fmtMoney(previewTotal)}</div>
            </div>
            <span className="pr-formula-eq">=</span>
            <div className="pr-formula-parts">
              {renderFormulaPart('商品成本', fmtMoney(previewGoodsCost), { fixed: true })}
              <span className="pr-formula-op">+</span>
              {renderFormulaPart('采购运费', fmtMoney(previewShippingFee), {
                onEdit: shippingLocked ? undefined : () => openFieldEdit('shippingFee'),
              })}
              <span className="pr-formula-op">−</span>
              {renderFormulaPart('退款金额', fmtMoney(previewRefund), {
                onEdit: isOnline ? undefined : () => openFieldEdit('refundAmount'),
              })}
              <span className="pr-formula-op">+</span>
              {renderFormulaPart('运费退费', fmtMoney(previewShippingRefund), {
                onEdit: isOnline ? undefined : () => openFieldEdit('shippingRefund'),
              })}
              <span className="pr-formula-op">{adjustmentOperator}</span>
              {renderFormulaPart('修正金额', fmtMoney(Math.abs(previewAdjustment)), {
                onEdit: openAdjustEdit,
              })}
            </div>
          </div>
        </div>

        <div className="pm-field">
          <label>备注</label>
          <div className="pm-field__control">
            <textarea className="pm-textarea" rows={2} placeholder="选填" value={remark} onChange={(event) => setRemark(event.target.value)} />
          </div>
        </div>
        {error ? <div className="pm-field__error">{error}</div> : null}
      </div>
    </Modal>
    {fieldEdit ? (
      <div
        className="pt-sub-overlay"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setFieldEdit(null);
        }}
      >
        <div
          className="pt-sub-modal"
          role="dialog"
          aria-modal="true"
          aria-label={COST_FIELD_META[fieldEdit.key].title}
        >
          <div className="pt-sub-header">
            <span className="pt-sub-title">{COST_FIELD_META[fieldEdit.key].title}</span>
            <button
              type="button"
              className="pt-sub-close"
              aria-label="Close"
              onClick={() => setFieldEdit(null)}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="pt-sub-body">
            <div className="pt-form-item pr-sub-form-item">
              <label>{COST_FIELD_META[fieldEdit.key].label}</label>
              <div className="pt-form-control">
                <NumberInput
                  mode="amount"
                  min={0}
                  autoFocus
                  ariaLabel={COST_FIELD_META[fieldEdit.key].label}
                  value={fieldEdit.value}
                  onChange={(value) => setFieldEdit((prev) => (prev ? { ...prev, value } : prev))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') confirmFieldEdit();
                  }}
                />
              </div>
            </div>
          </div>
          <div className="pt-sub-footer">
            <Btn type="orange-outline" onClick={() => setFieldEdit(null)}>取消</Btn>
            <Btn type="primary" onClick={confirmFieldEdit}>确定</Btn>
          </div>
        </div>
      </div>
    ) : null}
    {adjustEdit ? (
      <div
        className="pt-sub-overlay"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setAdjustEdit(null);
        }}
      >
        <div
          className="pt-sub-modal pt-sub-modal--adjust"
          role="dialog"
          aria-modal="true"
          aria-label="编辑修正金额"
        >
          <div className="pt-sub-header">
            <span className="pt-sub-title">编辑修正金额</span>
            <button
              type="button"
              className="pt-sub-close"
              aria-label="Close"
              onClick={() => setAdjustEdit(null)}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="pt-sub-body">
            <div className="amount-adjust-list">
              {adjustEdit.map((item, index) => (
                <div className="amount-adjust-row" key={index}>
                  <input
                    className="pt-input amount-adjust-name"
                    placeholder="请输入修正项名称"
                    value={item.name}
                    onChange={(event) =>
                      setAdjustEdit((prev) =>
                        (prev || []).map((row, i) => (i === index ? { ...row, name: event.target.value } : row)),
                      )
                    }
                  />
                  <div className="amount-adjust-mode">
                    <Select
                      value={item.mode}
                      options={ADJUST_MODE_OPTIONS}
                      width="100%"
                      onChange={(v) =>
                        setAdjustEdit((prev) =>
                          (prev || []).map((row, i) =>
                            i === index ? { ...row, mode: v === 'minus' ? 'minus' : 'add' } : row,
                          ),
                        )
                      }
                    />
                  </div>
                  <div className="amount-adjust-value">
                    <NumberInput
                      mode="amount"
                      min={0}
                      unit="RMB"
                      placeholder="金额"
                      ariaLabel="金额"
                      value={item.value}
                      onChange={(value) =>
                        setAdjustEdit((prev) =>
                          (prev || []).map((row, i) => (i === index ? { ...row, value } : row)),
                        )
                      }
                    />
                  </div>
                  <button
                    type="button"
                    className="amount-adjust-remove"
                    aria-label="删除修正项"
                    onClick={() => setAdjustEdit((prev) => (prev || []).filter((_, i) => i !== index))}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                      <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="amount-adjust-add"
              onClick={() => setAdjustEdit((prev) => [...(prev || []), { name: '', mode: 'add', value: '' }])}
            >
              + 添加一项
            </button>
            <div className="amount-adjust-total">
              <span>修正金额合计</span>
              <span className="amount-adjust-total__value">{adjustEditTotalText}</span>
            </div>
          </div>
          <div className="pt-sub-footer">
            <Btn type="orange-outline" onClick={() => setAdjustEdit(null)}>取消</Btn>
            <Btn type="primary" onClick={commitAdjustEdit}>确定</Btn>
          </div>
        </div>
      </div>
    ) : null}
    </>
  );
}

/* ---------- 仅成本编辑 ---------- */
function CostOnlyDialog({
  po,
  onClose,
  onSubmit,
}: {
  po: PurchaseOrder;
  onClose: () => void;
  onSubmit: (payload: {
    channel: string;
    channelOrderNo: string;
    supplier: string;
    qty: number;
    goodsCost: number;
    shippingFee: number;
  }) => void;
}) {
  const line = po.lines[0];
  const exec = po.executions[0];
  const stats = computeLineStats(po, line);
  const [channel, setChannel] = useState(exec?.channel || '1688');
  const [channelOrderNo, setChannelOrderNo] = useState(exec?.channelOrderNo || '');
  const [supplier, setSupplier] = useState(po.supplierName || SYS_SUPPLIERS[0]);
  const [qty, setQty] = useState(String(line.planQty));
  const [goodsCost, setGoodsCost] = useState(String(stats.goodsCost || ''));
  const [shippingFee, setShippingFee] = useState(String(exec?.shippingFee || 0));
  const [error, setError] = useState('');

  return (
    <Modal
      title="编辑手工采购单（仅成本）"
      width={620}
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn
            type="primary"
            onClick={() => {
              const q = Number(qty);
              const g = Number(goodsCost);
              const f = Number(shippingFee);
              if (!Number.isInteger(q) || q <= 0) {
                setError('采购数量须为大于 0 的正整数');
                return;
              }
              if (!Number.isFinite(g) || g < 0) {
                setError('请输入正确的商品成本');
                return;
              }
              if (!Number.isFinite(f) || f < 0) {
                setError('请输入正确的采购运费');
                return;
              }
              onSubmit({ channel, channelOrderNo: channelOrderNo.trim(), supplier: supplier.trim(), qty: q, goodsCost: round2(g), shippingFee: round2(f) });
            }}
          >
            保存
          </Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-info-box">{line.title}（{line.skuSpec}）· 仅维护成本数据，不参与采购跟踪与入库流转。</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px 16px' }}>
          <div className="pm-field">
            <label>采购渠道</label>
            <div className="pm-field__control">
              <Select value={channel} options={['1688', '线下采购', '淘宝', '拼多多', '其他平台'].map((item) => ({ label: item, value: item }))} width={200} onChange={(v) => setChannel(String(v))} />
            </div>
          </div>
          <div className="pm-field">
            <label>平台订单号</label>
            <div className="pm-field__control">
              <input className="pm-input" value={channelOrderNo} placeholder="选填" onChange={(event) => setChannelOrderNo(event.target.value)} />
            </div>
          </div>
          <div className="pm-field">
            <label>供应商</label>
            <div className="pm-field__control">
              <input
                className="pm-input"
                placeholder="请输入供应商名称"
                value={supplier}
                onChange={(event) => setSupplier(event.target.value)}
              />
            </div>
          </div>
          <div className="pm-field">
            <label>采购数量</label>
            <div className="pm-field__control">
              <NumberInput value={qty} min={1} ariaLabel="采购数量" onChange={setQty} />
            </div>
          </div>
          <div className="pm-field">
            <label>商品成本</label>
            <div className="pm-field__control">
              <NumberInput mode="amount" min={0} ariaLabel="商品成本" value={goodsCost} onChange={setGoodsCost} />
            </div>
          </div>
          <div className="pm-field">
            <label>采购运费</label>
            <div className="pm-field__control">
              <NumberInput mode="amount" min={0} ariaLabel="采购运费" value={shippingFee} onChange={setShippingFee} />
            </div>
          </div>
        </div>
        {error ? <div className="pm-field__error">{error}</div> : null}
      </div>
    </Modal>
  );
}
