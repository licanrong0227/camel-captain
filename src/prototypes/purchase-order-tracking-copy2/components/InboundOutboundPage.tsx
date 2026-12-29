import React, { useMemo, useState } from 'react';
import { ArrowLeft, Copy, Download, Search } from 'lucide-react';
import '../purchase-management.css';
import { TopBar } from './TopBar';
import { Modal, Btn } from './Dialogs';
import { Select } from './Select';
import NumberInput from './NumberInput';
import { DateRange } from './DateRange';
import { Pagination, Toast, useToast } from './pmUi';
import {
  INBOUND_DEMO_CODES,
  OUTBOUND_DEMO_PACKAGES,
  computeLineStats,
  computePoStatus,
  formatNow,
  registerInbound,
  type DetailLine,
  type InOutRecord,
  type PurchaseOrder,
} from '../data/inboundPurchaseManagement';

type ScanBarcodeType = 'domestic' | 'po' | 'platform';
type ScanType = 'inbound' | 'outbound';
type InboundMode = 'auto' | 'manual';

const BARCODE_TYPE_LABELS: Record<ScanBarcodeType, string> = {
  domestic: '国内运单号',
  po: '采购单号',
  platform: '平台订单号',
};

const SOURCE_OPTIONS = ['全部来源', '扫码入库', '扫码出库', '手动登记', '订单一键出库'];

function recalcRecordProgress(list: InOutRecord[]): InOutRecord[] {
  const groups = new Map<string, InOutRecord[]>();
  list.forEach((record) => {
    if (record.reversed) return;
    const key =
      record.type === 'inbound'
        ? `in|${record.poId ?? record.poNo}|${record.platformSku}`
        : `out|${record.platformOrderNo}|${record.platformSku}`;
    const bucket = groups.get(key) || [];
    bucket.push(record);
    groups.set(key, bucket);
  });
  const updates = new Map<number, { cumulative: number; status: InOutRecord['status'] }>();
  groups.forEach((bucket) => {
    const sorted = [...bucket].sort((a, b) => (a.time === b.time ? a.id - b.id : a.time < b.time ? -1 : 1));
    const total = Math.max(...sorted.map((item) => item.total));
    let running = 0;
    sorted.forEach((item) => {
      running += item.qty;
      const cumulative = Math.min(running, total);
      updates.set(item.id, {
        cumulative,
        status:
          cumulative >= total
            ? item.type === 'inbound'
              ? '全部入库'
              : '全部出库'
            : item.type === 'inbound'
              ? '部分入库'
              : '部分出库',
      });
    });
  });
  return list.map((record) => {
    const update = updates.get(record.id);
    return update ? { ...record, ...update } : record;
  });
}

function inferBarcodeType(code: string): ScanBarcodeType {
  if (/^PO/i.test(code)) return 'po';
  if (/^(SF|ZTO|YT|YD|STO|JT)/i.test(code)) return 'domestic';
  return 'platform';
}

function exportRecordsCsv(rows: InOutRecord[]) {
  const header = ['时间', '类型', '来源', '采购单号', '平台订单号', '平台SKU', '商品名称', '本次数量', '累计数量', '总量', '状态', '操作人', '备注'];
  const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const body = rows.map((row) =>
    [
      row.time,
      row.type === 'inbound' ? '入库' : '出库',
      row.source,
      row.poNo,
      row.platformOrderNo,
      row.platformSku,
      row.title,
      row.qty,
      row.cumulative,
      row.total,
      row.reversed ? `已撤销（${row.reverseReason || ''}）` : row.status,
      row.operator,
      row.remark,
    ]
      .map(escape)
      .join(','),
  );
  const csv = `\ufeff${[header.map(escape).join(','), ...body].join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `出入库记录_${formatNow().slice(0, 10).replace(/-/g, '')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function InboundOutboundPage({
  orders,
  records,
  setOrders,
  setRecords,
  onNavigate,
}: {
  orders: PurchaseOrder[];
  records: InOutRecord[];
  setOrders: React.Dispatch<React.SetStateAction<PurchaseOrder[]>>;
  setRecords: React.Dispatch<React.SetStateAction<InOutRecord[]>>;
  onNavigate?: (title: string) => void;
}) {
  const { toast, notify } = useToast();
  const [tab, setTab] = useState<'records' | 'scan'>('records');

  const copyValue = (value: string) => {
    const text = String(value || '');
    if (!text || text === '-') return;
    const fallbackCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // ignore
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => notify('success', `已复制：${text}`),
        () => {
          fallbackCopy();
          notify('success', `已复制：${text}`);
        },
      );
    } else {
      fallbackCopy();
      notify('success', `已复制：${text}`);
    }
  };

  // 记录筛选
  const [typeFilter, setTypeFilter] = useState<'all' | 'inbound' | 'outbound'>('all');
  const [sourceFilter, setSourceFilter] = useState('全部来源');
  const [operatorFilter, setOperatorFilter] = useState('全部操作人');
  const [keyword, setKeyword] = useState('');
  const [dates, setDates] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [reverseTarget, setReverseTarget] = useState<InOutRecord | null>(null);

  // 扫码作业
  const [barcodeType, setBarcodeType] = useState<ScanBarcodeType>('domestic');
  const [scanType, setScanType] = useState<ScanType>('inbound');
  const [inboundMode, setInboundMode] = useState<InboundMode>('auto');
  const [scanStarted, setScanStarted] = useState(false);
  const [scanInput, setScanInput] = useState('');
  const [scanError, setScanError] = useState('');
  const [sessionIds, setSessionIds] = useState<number[]>([]);
  const [manualInbound, setManualInbound] = useState<{
    po: PurchaseOrder;
    defaults: { lineId: string; qty: number }[];
    code: string;
  } | null>(null);

  const operators = useMemo(() => Array.from(new Set(records.map((item) => item.operator))), [records]);

  const filtered = useMemo(() => {
    return records.filter((record) => {
      if (typeFilter !== 'all' && record.type !== typeFilter) return false;
      if (sourceFilter !== '全部来源' && record.source !== sourceFilter) return false;
      if (operatorFilter !== '全部操作人' && record.operator !== operatorFilter) return false;
      if (keyword.trim()) {
        const kw = keyword.trim().toLowerCase();
        const haystack = [record.poNo, record.platformOrderNo, record.platformSku, record.title, record.remark]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(kw)) return false;
      }
      if (dates.length === 2 && dates[0] && dates[1]) {
        const day = record.time.slice(0, 10);
        if (day < dates[0] || day > dates[1]) return false;
      }
      return true;
    });
  }, [records, typeFilter, sourceFilter, operatorFilter, keyword, dates]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    setTypeFilter('all');
    setSourceFilter('全部来源');
    setOperatorFilter('全部操作人');
    setKeyword('');
    setDates([]);
    setPage(1);
  };

  const submitReverse = (record: InOutRecord, reason: string) => {
    const now = formatNow();
    setRecords((prev) =>
      recalcRecordProgress(prev.map((item) => (item.id === record.id ? { ...item, reversed: true, reverseReason: reason } : item))),
    );
    setOrders((prev) =>
      prev.map((po) => {
        let matched = false;
        const lines =
          record.type === 'inbound' && po.id === record.poId
            ? po.lines.map((line) => {
                if (matched || line.skuSpec !== record.platformSku) return line;
                matched = true;
                return { ...line, inboundQty: Math.max(0, line.inboundQty - record.qty) };
              })
            : po.lines;
        if (po.id !== record.poId) return po;
        return {
          ...po,
          lines,
          logs: [
            {
              id: `log-${Date.now()}-${record.id}`,
              time: now,
              action: record.type === 'inbound' ? '撤销入库' : '撤销出库',
              content: `${record.title}（${record.platformSku}）${record.type === 'inbound' ? `撤销入库 ${record.qty} 件` : `撤销出库记录`}，原因：${reason}`,
            },
            ...po.logs,
          ],
        };
      }),
    );
    notify('success', '该出入库记录已撤销');
    setReverseTarget(null);
  };

  /* ---------- 扫码匹配 ---------- */
  const findInboundTarget = (
    rawCode: string,
  ): { ok: true; po: PurchaseOrder; defaults: { lineId: string; qty: number }[] } | { ok: false; message: string } => {
    const code = rawCode.trim();
    const errors: string[] = [];
    const buildFromExec = (po: PurchaseOrder, execId: string): { lineId: string; qty: number }[] => {
      const exec = po.executions.find((item) => item.id === execId);
      if (!exec) return [];
      const entries: { lineId: string; qty: number }[] = [];
      exec.lines.forEach((execLine) => {
        if (execLine.voided) return;
        const line = po.lines.find((item) => item.id === execLine.detailLineId);
        if (!line) return;
        const stats = computeLineStats(po, line);
        if (stats.pendingInboundQty <= 0) return;
        const qty = Math.min(execLine.qty, stats.pendingInboundQty);
        const exist = entries.find((item) => item.lineId === line.id);
        if (exist) exist.qty = Math.min(stats.pendingInboundQty, exist.qty + qty);
        else entries.push({ lineId: line.id, qty });
      });
      return entries;
    };
    const activeOrders = orders.filter((po) => !po.voided && !po.archived && !po.costOnly);

    if (barcodeType === 'po') {
      const po = orders.find((item) => item.no.toUpperCase() === code.toUpperCase());
      if (!po) return { ok: false, message: `未找到采购单号「${code}」` };
      if (po.voided) return { ok: false, message: `采购单 ${po.no} 已作废，不可入库` };
      if (po.archived) return { ok: false, message: `采购单 ${po.no} 已归档，不可入库` };
      if (po.costOnly) return { ok: false, message: `采购单 ${po.no} 仅维护成本，不参与入库` };
      const defaults = po.lines
        .map((line) => ({ lineId: line.id, qty: computeLineStats(po, line).pendingInboundQty }))
        .filter((item) => item.qty > 0);
      if (!defaults.length) return { ok: false, message: `采购单 ${po.no} 当前没有待入库的商品` };
      return { ok: true, po, defaults };
    }

    const matched: { po: PurchaseOrder; execId: string }[] = [];
    activeOrders.forEach((po) => {
      po.executions.forEach((exec) => {
        if (exec.status === 'void') return;
        if (barcodeType === 'domestic') {
          if ((exec.trackingNo && exec.trackingNo.toUpperCase() === code.toUpperCase()) || (exec.plateNo && exec.plateNo.toUpperCase() === code.toUpperCase())) {
            matched.push({ po, execId: exec.id });
          }
        } else if (exec.channelOrderNo && exec.channelOrderNo.toUpperCase() === code.toUpperCase()) {
          matched.push({ po, execId: exec.id });
        }
      });
    });

    if (!matched.length) {
      return {
        ok: false,
        message:
          barcodeType === 'domestic'
            ? `未匹配到国内运单号「${code}」对应的采购执行，请确认条码类型或是否已回填物流单号`
            : `未匹配到平台订单号「${code}」对应的采购执行`,
      };
    }
    for (const item of matched) {
      const defaults = buildFromExec(item.po, item.execId);
      if (defaults.length) return { ok: true, po: item.po, defaults };
    }
    return { ok: false, message: `单号「${code}」对应的采购执行已全部入库，没有待入库的商品` };
  };

  const applyInbound = (
    po: PurchaseOrder,
    entries: { lineId: string; qty: number }[],
    code: string,
    remark: string,
  ) => {
    const result = registerInbound(
      orders,
      records,
      po.id,
      entries.map((entry) => ({ ...entry, remark })),
      '扫码入库',
      '仓管-小陈',
    );
    if (!result.added.length) {
      notify('warning', '没有可入库的数量');
      return;
    }
    setOrders(result.orders);
    setRecords(result.records);
    setSessionIds((prev) => [...result.added.map((item) => item.id), ...prev]);
    const qty = result.added.reduce((sum, item) => sum + item.qty, 0);
    if (result.completedNow) {
      notify('success', `扫码入库成功（${qty} 件），采购单 ${po.no} 已全部入库并完成`);
    } else {
      notify('success', `扫码入库成功（${qty} 件）`);
    }
    setScanError('');
    setScanInput('');
    void code;
  };

  const handleScan = () => {
    const code = scanInput.trim();
    if (!code) {
      setScanError('请扫描或输入条码');
      return;
    }
    if (scanType === 'inbound') {
      const target = findInboundTarget(code);
      if (!target.ok) {
        setScanError(target.message);
        return;
      }
      if (inboundMode === 'manual') {
        setScanError('');
        setManualInbound({ po: target.po, defaults: target.defaults, code });
        return;
      }
      applyInbound(target.po, target.defaults, code, `扫码入库（${code}）`);
      return;
    }
    // outbound
    const pkg = OUTBOUND_DEMO_PACKAGES.find((item) => item.code === code || item.orderNo === code);
    let info:
      | { orderNo: string; skuSpec: string; title: string; image: string; total: number; poId?: number; poNo: string }
      | undefined = pkg;
    if (!info) {
      const existing = records.find((item) => item.type === 'outbound' && item.platformOrderNo === code);
      if (existing) {
        info = {
          orderNo: existing.platformOrderNo,
          skuSpec: existing.platformSku,
          title: existing.title,
          image: existing.image,
          total: existing.total,
          poId: existing.poId,
          poNo: existing.poNo,
        };
      }
    }
    if (!info) {
      setScanError(`未匹配到可出库的包裹条码 / 平台订单号「${code}」`);
      return;
    }
    const validOuts = records.filter(
      (record) =>
        record.type === 'outbound' &&
        !record.reversed &&
        record.platformOrderNo === info!.orderNo &&
        record.platformSku === info!.skuSpec,
    );
    const already = validOuts.reduce((sum, item) => sum + item.qty, 0);
    if (already >= info.total) {
      setScanError(`包裹 ${info.orderNo} 已全部出库（${already}/${info.total}）`);
      return;
    }
    const cumulative = already + 1;
    const now = formatNow();
    const nextId = records.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const record: InOutRecord = {
      id: nextId,
      time: now,
      type: 'outbound',
      source: '扫码出库',
      poId: info.poId,
      poNo: info.poNo,
      platformOrderNo: info.orderNo,
      platformSku: info.skuSpec,
      title: info.title,
      image: info.image,
      qty: 1,
      cumulative,
      total: info.total,
      status: cumulative >= info.total ? '全部出库' : '部分出库',
      operator: '仓管-小陈',
      remark: `扫码出库，包裹 ${pkg ? pkg.code : info.orderNo}`,
    };
    setRecords((prev) => [record, ...prev]);
    if (info.poId) {
      setOrders((prev) =>
        prev.map((po) =>
          po.id === info!.poId
            ? {
                ...po,
                logs: [
                  {
                    id: `log-${Date.now()}-out`,
                    time: now,
                    action: '扫码出库',
                    content: `${info!.title}（${info!.skuSpec}）扫码出库 1 件（累计 ${cumulative}/${info!.total}）`,
                  },
                  ...po.logs,
                ],
              }
            : po,
        ),
      );
    }
    setSessionIds((prev) => [record.id, ...prev]);
    setScanError('');
    setScanInput('');
    notify('success', cumulative >= info.total ? '扫码出库成功，该包裹已全部出库' : '扫码出库成功');
  };

  const sessionRecords = useMemo(
    () => records.filter((item) => sessionIds.includes(item.id)),
    [records, sessionIds],
  );

  const inboundDemoCodes = useMemo(() => {
    const list = [...INBOUND_DEMO_CODES];
    if (!list.some((item) => item.code === 'PO202612250001')) {
      list.push({ code: 'PO202612250001', hint: '邀约采购单：多个待入库明细' });
    }
    return list;
  }, []);

  const workTable = (
    <div className="pm-table-wrap pm-io-scan-scroll">
      <table className="pt-table pm-table--io-scan">
        <thead>
          <tr>
            <th style={{ width: 164 }}>时间</th>
            <th style={{ width: 160 }}>扫码条码 / 平台单号</th>
            <th style={{ width: 120 }}>采购单号</th>
            <th style={{ width: 150 }}>平台订单号</th>
            <th style={{ width: 120 }}>平台SKU</th>
            <th>商品信息</th>
            <th className="is-right" style={{ width: 76 }}>本次数量</th>
            <th className="is-right" style={{ width: 96 }}>累计 / 总量</th>
            <th style={{ width: 100 }}>状态</th>
            <th style={{ width: 100 }}>操作人</th>
          </tr>
        </thead>
        <tbody>
          {sessionRecords.length ? (
            sessionRecords.map((record) => (
              <tr key={record.id} className={`pt-row${record.reversed ? ' pm-reversed-row' : ''}`}>
                <td>{record.time}</td>
                <td title={record.remark}>{record.remark.replace(/^扫码(入库|出库)[，·]?\s*/, '') || '-'}</td>
                <td className="pm-po-no">{record.poNo}</td>
                <td>{record.platformOrderNo || '-'}</td>
                <td>{record.platformSku}</td>
                <td>
                  <div className="pm-goods pm-goods--compact">
                    <img className="pm-goods__img" src={record.image} alt="" referrerPolicy="no-referrer" />
                    <div className="pm-goods__main">
                      <div className="pm-goods__title" title={record.title}>{record.title}</div>
                    </div>
                  </div>
                </td>
                <td className="is-right">{record.qty}</td>
                <td className="is-right">{record.cumulative} / {record.total}</td>
                <td>
                  <span className={`pm-tag ${record.status.startsWith('全部') ? 'pm-tag--success' : 'pm-tag--blue'}`}>
                    {record.reversed ? '已撤销' : record.status}
                  </span>
                </td>
                <td>{record.operator}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={10}>
                <div className="pm-empty">暂无扫码记录，请在右上角输入或扫描条码开始作业</div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="hd-page pt-page">
      <TopBar activeMenu="采购" onNavigate={onNavigate} />
      <div className="pt-body">
        <div className="pt-breadcrumb">
          <span className="crumb-link" onClick={() => onNavigate?.('采购单管理')}>采购</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-link" onClick={() => onNavigate?.('采购单管理')}>采购管理</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">出入库管理</span>
        </div>
        <div className="pm-shell">
          <div className="pm-card">
            <div className="pm-tabs">
              <button
                type="button"
                className={`pm-tab${tab === 'records' ? ' is-active' : ''}`}
                onClick={() => setTab('records')}
              >
                出入库记录
                <span className="pm-tab__count">{records.length}</span>
              </button>
              <button
                type="button"
                className={`pm-tab${tab === 'scan' ? ' is-active' : ''}`}
                onClick={() => {
                  setTab('scan');
                  setScanError('');
                }}
              >
                扫码作业
              </button>
            </div>

            {tab === 'records' ? (
              <div className="pm-io-records">
                <div className="pm-purpose-bar">
                  <div>
                    <b>统一登记采购入库与销售出库流水</b>
                    <span>采购模块仅登记入库，销售出库在订单侧「一键出库」或此处扫码出库；每笔记录可追溯采购单、平台订单号、SKU 与累计数量。</span>
                  </div>
                </div>
                <div className="page-query-form pm-filter-row">
                  <div className="pm-filter-item">
                    <label>类型</label>
                    <Select
                      value={typeFilter}
                      options={[
                        { label: '全部类型', value: 'all' },
                        { label: '入库', value: 'inbound' },
                        { label: '出库', value: 'outbound' },
                      ]}
                      width={120}
                      onChange={(value) => { setTypeFilter(value as 'all' | 'inbound' | 'outbound'); setPage(1); }}
                    />
                  </div>
                  <div className="pm-filter-item">
                    <label>来源</label>
                    <Select
                      value={sourceFilter}
                      options={SOURCE_OPTIONS.map((item) => ({ label: item, value: item }))}
                      width={140}
                      onChange={(value) => { setSourceFilter(String(value)); setPage(1); }}
                    />
                  </div>
                  <div className="pm-filter-item">
                    <label>操作人</label>
                    <Select
                      value={operatorFilter}
                      options={['全部操作人', ...operators].map((item) => ({ label: item, value: item }))}
                      width={128}
                      onChange={(value) => { setOperatorFilter(String(value)); setPage(1); }}
                    />
                  </div>
                  <div className="pm-filter-item pm-filter-item--date">
                    <label>时间</label>
                    <DateRange value={dates} onChange={(value) => { setDates(value); setPage(1); }} width={220} />
                  </div>
                  <div className="pm-filter-item pm-filter-item--search">
                    <div className="pm-search-wrap">
                      <Search size={14} />
                      <input
                        className="pm-input"
                        placeholder="采购单号 / 平台订单号 / SKU / 商品"
                        value={keyword}
                        onChange={(event) => { setKeyword(event.target.value); setPage(1); }}
                      />
                    </div>
                  </div>
                  <div className="pm-filter-actions">
                    <button type="button" className="pt-btn pt-btn--default" onClick={resetFilters}>重置</button>
                    <button
                      type="button"
                      className="pt-btn pt-btn--primary"
                      onClick={() => {
                        exportRecordsCsv(filtered);
                        notify('success', `已导出 ${filtered.length} 条出入库记录`);
                      }}
                    >
                      <Download size={14} />
                      <span>导出</span>
                    </button>
                  </div>
                </div>

                <div className="pm-table-wrap">
                  <table className="pt-table pm-table--io">
                    <thead>
                      <tr>
                        <th style={{ width: 156 }}>时间</th>
                        <th style={{ width: 68 }}>类型</th>
                        <th style={{ width: 104 }}>来源</th>
                        <th style={{ width: 158 }}>采购单号</th>
                        <th style={{ width: 152 }}>平台订单号</th>
                        <th style={{ width: 112 }}>平台SKU</th>
                        <th>商品信息</th>
                        <th className="is-right" style={{ width: 76 }}>本次数量</th>
                        <th className="is-right" style={{ width: 92 }}>累计 / 总量</th>
                        <th style={{ width: 92 }}>状态</th>
                        <th style={{ width: 96 }}>操作人</th>
                        <th style={{ width: 150 }}>备注</th>
                        <th style={{ width: 78 }}>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paged.length ? (
                        paged.map((record) => (
                          <tr key={record.id} className={`pt-row${record.reversed ? ' pm-reversed-row' : ''}`}>
                            <td>{record.time}</td>
                            <td>
                              <span className={`pm-tag ${record.type === 'inbound' ? 'pm-tag--blue' : 'pm-tag--warn'}`}>
                                {record.type === 'inbound' ? '入库' : '出库'}
                              </span>
                            </td>
                            <td>{record.source}</td>
                            <td>
                              <span
                                className="pt-copy-pill"
                                role="button"
                                tabIndex={0}
                                title="点击复制"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  copyValue(record.poNo);
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter' || event.key === ' ') {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    copyValue(record.poNo);
                                  }
                                }}
                              >
                                <span className="pt-copy-pill__text">{record.poNo}</span>
                                <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" />
                              </span>
                            </td>
                            <td>
                              {record.platformOrderNo ? (
                                <span
                                  className="pt-copy-pill"
                                  role="button"
                                  tabIndex={0}
                                  title="点击复制"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    copyValue(record.platformOrderNo);
                                  }}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault();
                                      event.stopPropagation();
                                      copyValue(record.platformOrderNo);
                                    }
                                  }}
                                >
                                  <span className="pt-copy-pill__text">{record.platformOrderNo}</span>
                                  <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" />
                                </span>
                              ) : (
                                <span className="pm-muted">-</span>
                              )}
                            </td>
                            <td>{record.platformSku}</td>
                            <td>
                              <div className="pm-goods pm-goods--compact">
                                <img className="pm-goods__img" src={record.image} alt="" referrerPolicy="no-referrer" />
                                <div className="pm-goods__main">
                                  <div className="pm-goods__title" title={record.title}>{record.title}</div>
                                </div>
                              </div>
                            </td>
                            <td className="is-right">{record.qty}</td>
                            <td className="is-right">{record.cumulative} / {record.total}</td>
                            <td>
                              {record.reversed ? (
                                <span className="pm-tag pm-tag--reversed">已撤销</span>
                              ) : (
                                <span className={`pm-tag ${record.status.startsWith('全部') ? 'pm-tag--success' : 'pm-tag--blue'}`}>
                                  {record.status}
                                </span>
                              )}
                            </td>
                            <td>{record.operator}</td>
                            <td>
                              <div className="pm-remark-clip" title={record.reversed ? `${record.remark}（撤销原因：${record.reverseReason || '-'}）` : record.remark}>
                                {record.reversed ? `${record.remark}（已撤销：${record.reverseReason || '-'}）` : record.remark}
                              </div>
                            </td>
                            <td>
                              {record.reversed ? (
                                <span className="pm-muted">-</span>
                              ) : (
                                <button type="button" className="pm-link-btn pm-link-btn--danger" onClick={() => setReverseTarget(record)}>
                                  撤销
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={13}>
                            <div className="pm-empty">
                              <div className="pm-empty__title">暂无符合条件的出入库记录</div>
                              <div className="pm-empty__desc">可调整筛选条件或点击重置</div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="pm-footer">
                  <div className="table-footer__pagination">
                    <Pagination
                      total={filtered.length}
                      page={safePage}
                      pageSize={pageSize}
                      onChange={(nextPage, nextSize) => { setPage(nextPage); setPageSize(nextSize); }}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            {tab === 'scan' ? (
              <div className="pm-io-scan-wrap">
                {!scanStarted ? (
                  <div className="pm-io-setup">
                    <div className="pm-io-setup__title">扫码出入库作业</div>
                    <div className="pm-io-setup__desc">
                      设置条码类型与作业类型后开始扫码；系统按条码匹配对应的采购执行或订单包裹，并自动带入可入库数量。
                    </div>
                    <div className="pm-field">
                      <label className="pm-required">条码类型</label>
                      <div className="pm-field__control">
                        <div className="pm-radio-group">
                          {(['domestic', 'po', 'platform'] as ScanBarcodeType[]).map((item) => (
                            <label
                              key={item}
                              className={`pm-radio${barcodeType === item ? ' is-checked' : ''}`}
                              onClick={() => setBarcodeType(item)}
                            >
                              <span className="pm-radio__dot" />
                              <span>{BARCODE_TYPE_LABELS[item]}</span>
                            </label>
                          ))}
                        </div>
                        <div className="pm-field__hint">
                          {barcodeType === 'domestic'
                            ? '扫描供应商发货的国内运单号，匹配对应采购执行（含国际物流车牌号）。'
                            : barcodeType === 'po'
                              ? '扫描 / 输入采购单号，一次性入库该采购单全部待入库商品。'
                              : '扫描 / 输入线上采购的平台订单号，匹配该订单下待入库商品。'}
                        </div>
                      </div>
                    </div>
                    <div className="pm-field">
                      <label className="pm-required">作业类型</label>
                      <div className="pm-field__control">
                        <div className="pm-radio-group">
                          {(['inbound', 'outbound'] as ScanType[]).map((item) => (
                            <label
                              key={item}
                              className={`pm-radio${scanType === item ? ' is-checked' : ''}`}
                              onClick={() => setScanType(item)}
                            >
                              <span className="pm-radio__dot" />
                              <span>{item === 'inbound' ? '入库' : '出库'}</span>
                            </label>
                          ))}
                        </div>
                        <div className="pm-field__hint">
                          {scanType === 'inbound'
                            ? '采购入库：扫码后更新采购明细的已入库数量与出入库记录，采购单全部入库后自动变为已完成。'
                            : '销售出库：扫描包裹条码或平台订单号登记出库，仅记录出库流水，不影响采购单状态。'}
                        </div>
                      </div>
                    </div>
                    {scanType === 'inbound' ? (
                      <div className="pm-field">
                        <label className="pm-required">入库方式</label>
                        <div className="pm-field__control">
                          <div className="pm-radio-group">
                            {(['auto', 'manual'] as InboundMode[]).map((item) => (
                              <label
                                key={item}
                                className={`pm-radio${inboundMode === item ? ' is-checked' : ''}`}
                                onClick={() => setInboundMode(item)}
                              >
                                <span className="pm-radio__dot" />
                                <span>{item === 'auto' ? '自动入库' : '手动入库'}</span>
                              </label>
                            ))}
                          </div>
                          <div className="pm-field__hint">
                            {inboundMode === 'auto'
                              ? '按本次匹配到的待入库数量直接入库并写入记录。'
                              : '扫码后弹窗确认本次实际入库数量，可处理分批到货、短少等情况。'}
                          </div>
                        </div>
                      </div>
                    ) : null}
                    <div className="pm-io-setup__actions">
                      <Btn
                        type="primary"
                        onClick={() => {
                          setScanStarted(true);
                          setScanInput('');
                          setScanError('');
                          setSessionIds([]);
                        }}
                      >
                        开始扫码作业
                      </Btn>
                    </div>
                  </div>
                ) : (
                  <div className="pm-io-work">
                    <div className="pm-io-work__head">
                      <div className="pm-io-work__title">
                        <button
                          type="button"
                          className="pm-back-btn"
                          onClick={() => {
                            setScanStarted(false);
                            setScanInput('');
                            setScanError('');
                          }}
                        >
                          <ArrowLeft size={14} />
                          返回设置
                        </button>
                        <span>{scanType === 'inbound' ? '扫码入库' : '扫码出库'}</span>
                        <span className="pm-tag pm-tag--gray">{BARCODE_TYPE_LABELS[barcodeType]}</span>
                        {scanType === 'inbound' ? (
                          <span className="pm-tag pm-tag--gray">{inboundMode === 'auto' ? '自动入库' : '手动入库'}</span>
                        ) : null}
                      </div>
                      <div className="pm-io-work__meta">
                        本次已处理 {sessionRecords.filter((item) => !item.reversed).length} 条记录
                      </div>
                    </div>
                    <div className="pm-scan-row">
                      <div className="pm-scan-input-wrap">
                        <input
                          className={`pm-input${scanError ? ' is-error' : ''}`}
                          autoFocus
                          placeholder={
                            scanType === 'inbound'
                              ? `请扫描或输入${BARCODE_TYPE_LABELS[barcodeType]}`
                              : '请扫描包裹条码或输入平台订单号'
                          }
                          value={scanInput}
                          onChange={(event) => { setScanInput(event.target.value); setScanError(''); }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') handleScan();
                          }}
                        />
                        <Btn type="primary" onClick={handleScan}>扫描</Btn>
                      </div>
                      {scanError ? <div className="pm-scan-error">{scanError}</div> : null}
                    </div>
                    <div className="pm-demo-chips">
                      <span className="pm-demo-chips__label">示例条码：</span>
                      {scanType === 'inbound'
                        ? inboundDemoCodes.map((item) => (
                            <button
                              key={item.code}
                              type="button"
                              className="pm-demo-chip"
                              title={item.hint}
                              onClick={() => {
                                setBarcodeType(inferBarcodeType(item.code));
                                setScanInput(item.code);
                                setScanError('');
                              }}
                            >
                              {item.code}
                              <span>{item.hint}</span>
                            </button>
                          ))
                        : OUTBOUND_DEMO_PACKAGES.map((item) => (
                            <button
                              key={item.code}
                              type="button"
                              className="pm-demo-chip"
                              title={`${item.title}（${item.total} 件，也可输入平台订单号 ${item.orderNo}）`}
                              onClick={() => {
                                setScanInput(item.code);
                                setScanError('');
                              }}
                            >
                              {item.code}
                              <span>{item.title}</span>
                            </button>
                          ))}
                    </div>
                    {workTable}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {manualInbound ? (
        <ScanInboundDialog
          po={manualInbound.po}
          defaultEntries={manualInbound.defaults}
          onClose={() => setManualInbound(null)}
          onSubmit={(entries) => {
            applyInbound(manualInbound.po, entries, manualInbound.code, `扫码入库（${manualInbound.code}）`);
            setManualInbound(null);
          }}
        />
      ) : null}

      {reverseTarget ? (
        <ReverseDialog record={reverseTarget} onClose={() => setReverseTarget(null)} onSubmit={(reason) => submitReverse(reverseTarget, reason)} />
      ) : null}

      <Toast toast={toast} />
    </div>
  );
}

function ScanInboundDialog({
  po,
  defaultEntries,
  onClose,
  onSubmit,
}: {
  po: PurchaseOrder;
  defaultEntries: { lineId: string; qty: number }[];
  onClose: () => void;
  onSubmit: (entries: { lineId: string; qty: number }[]) => void;
}) {
  const lines = defaultEntries
    .map((entry) => po.lines.find((line) => line.id === entry.lineId))
    .filter((line): line is DetailLine => !!line);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    defaultEntries.forEach((entry) => {
      init[entry.lineId] = String(entry.qty);
    });
    return init;
  });
  const [error, setError] = useState('');

  return (
    <Modal
      title="确认本次入库数量"
      width={600}
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn
            type="primary"
            onClick={() => {
              const entries: { lineId: string; qty: number }[] = [];
              for (const line of lines) {
                const stats = computeLineStats(po, line);
                const qty = Number(values[line.id]);
                if (!Number.isInteger(qty) || qty <= 0) {
                  setError(`请输入大于 0 的入库数量（${line.skuSpec}）`);
                  return;
                }
                if (qty > stats.pendingInboundQty) {
                  setError(`入库数量不能超过待入库数量（${line.skuSpec} 待入库 ${stats.pendingInboundQty} 件）`);
                  return;
                }
                entries.push({ lineId: line.id, qty });
              }
              onSubmit(entries);
            }}
          >
            确认入库
          </Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-info-box">
          采购单 <b>{po.no}</b> · 采购员 {po.creator}；请确认本次实际到货并入库的数量。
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
      </div>
    </Modal>
  );
}

function ReverseDialog({
  record,
  onClose,
  onSubmit,
}: {
  record: InOutRecord;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  return (
    <Modal
      title="撤销出入库记录"
      width={500}
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn
            type="primary"
            onClick={() => {
              if (!reason.trim()) {
                setError('请填写撤销原因');
                return;
              }
              onSubmit(reason.trim());
            }}
          >
            确认撤销
          </Btn>
        </div>
      }
    >
      <div className="pm-modal-form">
        <div className="pm-info-box">
          <b>{record.type === 'inbound' ? '入库' : '出库'}</b> · {record.poNo} · {record.title}（{record.platformSku}）× {record.qty}
        </div>
        <div className="pm-warn-box">
          {record.type === 'inbound'
            ? '撤销后该记录标记为已撤销，并从对应采购明细行扣减已入库数量；采购单状态会按实际数量重新计算（已完成可能回到采购中）。'
            : '撤销后仅将该条出库流水标记为已撤销，不影响采购单状态。'}
        </div>
        <div className="pm-field">
          <label className="pm-required">撤销原因</label>
          <div className="pm-field__control">
            <textarea
              className={`pm-textarea${error ? ' is-error' : ''}`}
              rows={3}
              placeholder="请填写撤销原因"
              value={reason}
              onChange={(event) => { setReason(event.target.value); setError(''); }}
            />
            {error ? <div className="pm-field__error">{error}</div> : null}
          </div>
        </div>
      </div>
    </Modal>
  );
}
