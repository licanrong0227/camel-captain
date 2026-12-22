import React, { useMemo, useState } from 'react';
import { Download, Plus, RefreshCw, Search } from 'lucide-react';
import { ClearableInput, Modal, SeCheckbox, Select, Tag, useToast } from '../components/ui';
import {
  formatDate,
  INVOICE_ORDERS_INITIAL,
  INVOICE_TITLE_KINDS,
  INVOICE_TYPE_OPTIONS,
  InvoiceOrder,
  InvoiceTitle,
} from '../data';

type InvoiceTab = 'manage' | 'download' | 'title';

interface DownloadRecord {
  id: string;
  invoiceNo: string;
  title: string;
  amount: string;
  date: string;
  status: string;
  remark: string;
}

interface TitleForm {
  kind: string;
  name: string;
  taxNo: string;
  bank: string;
  account: string;
  address: string;
  invoiceType: string;
  email: string;
  phone: string;
  isDefault: boolean;
}

const EMPTY_TITLE_FORM: TitleForm = {
  kind: '企业',
  name: '',
  taxNo: '',
  bank: '',
  account: '',
  address: '',
  invoiceType: '增值税普通发票',
  email: '',
  phone: '',
  isDefault: false,
};

function downloadInvoice(record: DownloadRecord) {
  const clean = (text: string) =>
    text.replace(/[^\x20-\x7e]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const lines = [
    `Invoice No: ${clean(record.invoiceNo)}`,
    `Title: ${clean(record.title)}`,
    `Amount: ${clean(record.amount)}`,
    `Date: ${clean(record.date)}`,
  ];
  const content = `BT /F1 12 Tf 40 780 Td 20 TL ${lines
    .map((line, index) => `${index === 0 ? '' : 'T* '}(${line}) Tj`)
    .join(' ')} ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 820] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `发票_${record.invoiceNo}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ProfileInvoicePage() {
  const showToast = useToast();
  const [tab, setTab] = useState<InvoiceTab>('manage');

  const [orders, setOrders] = useState<InvoiceOrder[]>(INVOICE_ORDERS_INITIAL);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceTitleId, setInvoiceTitleId] = useState('');
  const [invoiceType, setInvoiceType] = useState('增值税普通发票');
  const [invoiceEmail, setInvoiceEmail] = useState('');
  const [invoiceErrors, setInvoiceErrors] = useState<{ title?: string; email?: string }>({});
  const [invoiceSaving, setInvoiceSaving] = useState(false);

  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [downloadSelected, setDownloadSelected] = useState<string[]>([]);
  const [downloadDate, setDownloadDate] = useState('');
  const [downloadTitle, setDownloadTitle] = useState('');
  const [appliedDownload, setAppliedDownload] = useState({ date: '', title: '' });

  const [titles, setTitles] = useState<InvoiceTitle[]>([]);
  const [titleModalOpen, setTitleModalOpen] = useState(false);
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [titleForm, setTitleForm] = useState<TitleForm>(EMPTY_TITLE_FORM);
  const [titleErrors, setTitleErrors] = useState<Partial<Record<keyof TitleForm, string>>>({});

  const defaultTitle = titles.find((title) => title.isDefault);
  const allOrdersChecked = orders.length > 0 && orders.every((order) => selectedOrders.includes(order.orderNo));
  const ordersSomeChecked = orders.some((order) => selectedOrders.includes(order.orderNo));

  const filteredDownloads = useMemo(() => {
    let list = downloads;
    if (appliedDownload.date) {
      list = list.filter((record) => record.date === appliedDownload.date);
    }
    if (appliedDownload.title.trim()) {
      const keyword = appliedDownload.title.trim().toLowerCase();
      list = list.filter((record) => record.title.toLowerCase().includes(keyword));
    }
    return list;
  }, [downloads, appliedDownload]);

  const downloadAllChecked =
    filteredDownloads.length > 0 && filteredDownloads.every((record) => downloadSelected.includes(record.id));

  const openInvoiceModal = () => {
    if (selectedOrders.length === 0) {
      showToast('请先选择需要开票的订单', 'warning');
      return;
    }
    const preferred = defaultTitle || titles[0];
    setInvoiceTitleId(preferred ? preferred.id : '');
    setInvoiceType(preferred?.invoiceType || '增值税普通发票');
    setInvoiceEmail(preferred?.email || '');
    setInvoiceErrors({});
    setInvoiceModalOpen(true);
  };

  const submitInvoice = () => {
    const next: { title?: string; email?: string } = {};
    const targetTitle = titles.find((title) => title.id === invoiceTitleId);
    if (!targetTitle) next.title = titles.length === 0 ? '请先在「发票抬头」中添加抬头' : '请选择发票抬头';
    if (!invoiceEmail.trim()) next.email = '请输入接收邮箱';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invoiceEmail.trim())) next.email = '请输入正确的邮箱地址';
    setInvoiceErrors(next);
    if (Object.keys(next).length > 0 || !targetTitle) return;
    setInvoiceSaving(true);
    window.setTimeout(() => {
      const today = formatDate();
      const targetOrders = orders.filter((order) => selectedOrders.includes(order.orderNo));
      const amount = targetOrders
        .reduce((sum, order) => sum + (Number(order.invoiceable) || 0), 0)
        .toFixed(2);
      const record: DownloadRecord = {
        id: `inv-${Date.now()}`,
        invoiceNo: `FP${today.replace(/-/g, '')}${String(downloads.length + 1).padStart(4, '0')}`,
        title: targetTitle.name,
        amount,
        date: today,
        status: '已开具',
        remark: '',
      };
      setDownloads((prev) => [record, ...prev]);
      setOrders((prev) =>
        prev.map((order) =>
          selectedOrders.includes(order.orderNo)
            ? { ...order, title: targetTitle.name, status: '已开票', invoice: '是' }
            : order,
        ),
      );
      setInvoiceSaving(false);
      setInvoiceModalOpen(false);
      setSelectedOrders([]);
      showToast('开票成功');
    }, 400);
  };

  const openAddTitle = () => {
    setEditingTitleId(null);
    setTitleForm({ ...EMPTY_TITLE_FORM, isDefault: titles.length === 0 });
    setTitleErrors({});
    setTitleModalOpen(true);
  };

  const openEditTitle = (title: InvoiceTitle) => {
    setEditingTitleId(title.id);
    setTitleForm({
      kind: title.kind,
      name: title.name,
      taxNo: title.taxNo,
      bank: title.bank,
      account: title.account,
      address: title.address,
      invoiceType: title.invoiceType,
      email: title.email,
      phone: title.phone,
      isDefault: title.isDefault,
    });
    setTitleErrors({});
    setTitleModalOpen(true);
  };

  const updateTitleForm = (patch: Partial<TitleForm>, errorKey?: keyof TitleForm) => {
    setTitleForm((prev) => ({ ...prev, ...patch }));
    if (errorKey) setTitleErrors((prev) => ({ ...prev, [errorKey]: undefined }));
  };

  const saveTitle = () => {
    const next: Partial<Record<keyof TitleForm, string>> = {};
    if (!titleForm.name.trim()) next.name = '请输入抬头名称';
    if (!titleForm.invoiceType) next.invoiceType = '请选择发票类型';
    if (!titleForm.email.trim()) next.email = '请输入接收邮箱';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(titleForm.email.trim())) next.email = '请输入正确的邮箱地址';
    setTitleErrors(next);
    if (Object.keys(next).length > 0) return;

    const payload = {
      kind: titleForm.kind,
      name: titleForm.name.trim(),
      taxNo: titleForm.taxNo.trim() || '-',
      bank: titleForm.bank.trim() || '-',
      account: titleForm.account.trim() || '-',
      address: titleForm.address.trim() || '-',
      invoiceType: titleForm.invoiceType,
      email: titleForm.email.trim(),
      phone: titleForm.phone.trim() || '-',
    };

    if (editingTitleId) {
      setTitles((prev) =>
        prev.map((title) =>
          title.id === editingTitleId
            ? { ...title, ...payload, isDefault: titleForm.isDefault || title.isDefault }
            : titleForm.isDefault
              ? { ...title, isDefault: false }
              : title,
        ),
      );
      if (titleForm.isDefault) {
        setTitles((prev) => prev.map((title) => ({ ...title, isDefault: title.id === editingTitleId })));
      }
      setTitleModalOpen(false);
      showToast('修改成功');
      return;
    }

    const newTitle: InvoiceTitle = {
      id: `title-${Date.now()}`,
      ...payload,
      isDefault: titleForm.isDefault || titles.length === 0,
    };
    setTitles((prev) =>
      newTitle.isDefault ? [...prev.map((title) => ({ ...title, isDefault: false })), newTitle] : [...prev, newTitle],
    );
    setTitleModalOpen(false);
    showToast('添加成功');
  };

  const setDefaultTitle = (id: string) => {
    setTitles((prev) => prev.map((title) => ({ ...title, isDefault: title.id === id })));
    showToast('设置成功');
  };

  const removeTitle = (id: string) => {
    setTitles((prev) => {
      const removed = prev.find((title) => title.id === id);
      const rest = prev.filter((title) => title.id !== id);
      if (removed?.isDefault && rest.length > 0) {
        return rest.map((title, index) => (index === 0 ? { ...title, isDefault: true } : title));
      }
      return rest;
    });
    showToast('删除成功');
  };

  const summary = defaultTitle
    ? {
        kind: defaultTitle.kind || '-',
        name: defaultTitle.name || '-',
        taxNo: defaultTitle.taxNo || '-',
        bank: defaultTitle.bank || '-',
        account: defaultTitle.account || '-',
        address: defaultTitle.address || '-',
        invoiceType: defaultTitle.invoiceType || '-',
        email: defaultTitle.email || '-',
        phone: defaultTitle.phone || '-',
        isDefault: defaultTitle.isDefault ? '是' : '否',
      }
    : {
        kind: '-',
        name: '-',
        taxNo: '-',
        bank: '-',
        account: '-',
        address: '-',
        invoiceType: '-',
        email: '-',
        phone: '-',
        isDefault: '否',
      };

  return (
    <div className="se-card se-profile-panel">
      <div className="se-line-tabs">
        <button type="button" className={`se-line-tab ${tab === 'manage' ? 'is-active' : ''}`} onClick={() => setTab('manage')}>
          发票管理
        </button>
        <button
          type="button"
          className={`se-line-tab ${tab === 'download' ? 'is-active' : ''}`}
          onClick={() => setTab('download')}
        >
          发票下载
        </button>
        <button type="button" className={`se-line-tab ${tab === 'title' ? 'is-active' : ''}`} onClick={() => setTab('title')}>
          发票抬头
        </button>
      </div>

      {tab === 'manage' ? (
        <div className="se-invoice-body">
          <div className="se-inline-toolbar">
            <button type="button" className="se-btn se-btn--primary" onClick={openInvoiceModal}>
              批量开票
            </button>
          </div>
          <div className="se-table-scroll">
            <table className="se-table se-data-table">
              <thead>
                <tr>
                  <th className="se-th--check" style={{ width: 46 }}>
                    <SeCheckbox
                      checked={allOrdersChecked}
                      indeterminate={!allOrdersChecked && ordersSomeChecked}
                      onChange={(next) => setSelectedOrders(next ? orders.map((order) => order.orderNo) : [])}
                    />
                  </th>
                  <th>订单号</th>
                  <th>发票抬头</th>
                  <th>订单类型</th>
                  <th>订单状态</th>
                  <th>订单时间</th>
                  <th>订单数</th>
                  <th>交易金额</th>
                  <th>是否开票</th>
                  <th>可开票金额</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr className="se-empty-row">
                    <td colSpan={10}>
                      <div className="se-empty">暂无数据</div>
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.orderNo}>
                      <td className="se-td--check">
                        <SeCheckbox
                          checked={selectedOrders.includes(order.orderNo)}
                          onChange={(next) =>
                            setSelectedOrders((prev) =>
                              next ? [...prev, order.orderNo] : prev.filter((item) => item !== order.orderNo),
                            )
                          }
                        />
                      </td>
                      <td>{order.orderNo}</td>
                      <td>{order.title || '-'}</td>
                      <td>{order.type}</td>
                      <td>{order.status}</td>
                      <td>{order.time}</td>
                      <td>{order.count}</td>
                      <td>{order.amount}</td>
                      <td>{order.invoice}</td>
                      <td>{order.invoiceable}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="se-inline-total">共 {orders.length} 条</div>
        </div>
      ) : null}

      {tab === 'download' ? (
        <div className="se-invoice-body">
          <div className="se-inline-filter">
            <div className="se-query-item se-query-item--labeled">
              <span className="se-query-label">开票日期</span>
              <input
                className="se-form-input se-date-input"
                type="date"
                value={downloadDate}
                onChange={(event) => setDownloadDate(event.target.value)}
              />
            </div>
            <div className="se-query-item se-query-item--labeled">
              <span className="se-query-label">抬头</span>
              <ClearableInput
                value={downloadTitle}
                onChange={setDownloadTitle}
                placeholder="请输入抬头"
                width={180}
                onEnter={() => setAppliedDownload({ date: downloadDate, title: downloadTitle })}
              />
            </div>
            <button
              type="button"
              className="se-btn se-btn--primary"
              onClick={() => setAppliedDownload({ date: downloadDate, title: downloadTitle })}
            >
              <Search size={13} strokeWidth={2} />
              搜索
            </button>
            <button
              type="button"
              className="se-btn"
              onClick={() => {
                setDownloadDate('');
                setDownloadTitle('');
                setAppliedDownload({ date: '', title: '' });
              }}
            >
              <RefreshCw size={13} strokeWidth={2} />
              重置
            </button>
          </div>

          <div className="se-table-scroll">
            <table className="se-table se-data-table">
              <thead>
                <tr>
                  <th className="se-th--check" style={{ width: 46 }}>
                    <SeCheckbox
                      checked={downloadAllChecked}
                      indeterminate={
                        !downloadAllChecked && filteredDownloads.some((record) => downloadSelected.includes(record.id))
                      }
                      onChange={(next) =>
                        setDownloadSelected(next ? filteredDownloads.map((record) => record.id) : [])
                      }
                    />
                  </th>
                  <th>发票号码</th>
                  <th>抬头</th>
                  <th>金额</th>
                  <th>开票日期</th>
                  <th>开票状态</th>
                  <th>备注</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredDownloads.length === 0 ? (
                  <tr className="se-empty-row">
                    <td colSpan={8}>
                      <div className="se-empty">暂无数据</div>
                    </td>
                  </tr>
                ) : (
                  filteredDownloads.map((record) => (
                    <tr key={record.id}>
                      <td className="se-td--check">
                        <SeCheckbox
                          checked={downloadSelected.includes(record.id)}
                          onChange={(next) =>
                            setDownloadSelected((prev) =>
                              next ? [...prev, record.id] : prev.filter((item) => item !== record.id),
                            )
                          }
                        />
                      </td>
                      <td>{record.invoiceNo}</td>
                      <td>{record.title}</td>
                      <td>{record.amount}</td>
                      <td>{record.date}</td>
                      <td>
                        <Tag type="success">{record.status}</Tag>
                      </td>
                      <td>{record.remark || '-'}</td>
                      <td>
                        <button
                          type="button"
                          className="se-link-btn"
                          onClick={() => {
                            downloadInvoice(record);
                            showToast('下载成功');
                          }}
                        >
                          <Download size={12} strokeWidth={2} />
                          下载
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="se-inline-total">共 {filteredDownloads.length} 条</div>
        </div>
      ) : null}

      {tab === 'title' ? (
        <div className="se-invoice-body">
          <div className="se-invoice-summary-card">
            <div className="se-invoice-summary-grid">
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">抬头类型</span>
                <span className="se-invoice-summary-value">{summary.kind}</span>
              </div>
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">名称</span>
                <span className="se-invoice-summary-value">{summary.name}</span>
              </div>
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">税号</span>
                <span className="se-invoice-summary-value">{summary.taxNo}</span>
              </div>
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">开户银行</span>
                <span className="se-invoice-summary-value">{summary.bank}</span>
              </div>
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">银行账号</span>
                <span className="se-invoice-summary-value">{summary.account}</span>
              </div>
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">注册地址</span>
                <span className="se-invoice-summary-value">{summary.address}</span>
              </div>
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">发票类型</span>
                <span className="se-invoice-summary-value">{summary.invoiceType}</span>
              </div>
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">接收邮箱</span>
                <span className="se-invoice-summary-value">{summary.email}</span>
              </div>
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">注册固定电话</span>
                <span className="se-invoice-summary-value">{summary.phone}</span>
              </div>
              <div className="se-invoice-summary-item">
                <span className="se-invoice-summary-label">默认发票</span>
                <span className="se-invoice-summary-value">{summary.isDefault}</span>
              </div>
            </div>
          </div>

          <div className="se-inline-toolbar se-inline-toolbar--between">
            <div className="se-section-title se-section-title--inline">抬头列表</div>
            <button type="button" className="se-btn se-btn--primary" onClick={openAddTitle}>
              <Plus size={13} strokeWidth={2} />
              添加抬头
            </button>
          </div>

          <div className="se-table-scroll">
            <table className="se-table se-data-table">
              <thead>
                <tr>
                  <th>抬头名称</th>
                  <th>类型</th>
                  <th>默认</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {titles.length === 0 ? (
                  <tr className="se-empty-row">
                    <td colSpan={4}>
                      <div className="se-empty">暂无数据</div>
                    </td>
                  </tr>
                ) : (
                  titles.map((title) => (
                    <tr key={title.id}>
                      <td>{title.name}</td>
                      <td>{title.kind}</td>
                      <td>{title.isDefault ? <Tag type="primary">默认</Tag> : '否'}</td>
                      <td>
                        <div className="se-row-actions">
                          {!title.isDefault ? (
                            <button type="button" className="se-link-btn" onClick={() => setDefaultTitle(title.id)}>
                              设为默认
                            </button>
                          ) : null}
                          <button type="button" className="se-link-btn" onClick={() => openEditTitle(title)}>
                            编辑
                          </button>
                          <button type="button" className="se-link-btn se-link-btn--danger" onClick={() => removeTitle(title.id)}>
                            删除
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* ===================== 确认开票信息弹窗 ===================== */}
      {invoiceModalOpen ? (
        <Modal
          title="确认开票信息"
          width={520}
          maskClosable={false}
          onClose={() => {
            if (!invoiceSaving) setInvoiceModalOpen(false);
          }}
          footer={
            <>
              <button
                type="button"
                className="se-btn"
                disabled={invoiceSaving}
                onClick={() => setInvoiceModalOpen(false)}
              >
                取消
              </button>
              <button type="button" className="se-btn se-btn--primary" disabled={invoiceSaving} onClick={submitInvoice}>
                {invoiceSaving ? '提交中...' : '确认开票'}
              </button>
            </>
          }
        >
          <div className="se-form se-form--dialog">
            <div className="se-form-item">
              <label className="se-form-label">开票订单</label>
              <div className="se-form-content">
                <div className="se-readonly-box">{selectedOrders.join('、')}</div>
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">发票抬头</label>
              <div className="se-form-content">
                <Select
                  value={invoiceTitleId}
                  options={titles.map((title) => ({ label: `${title.name}（${title.kind}）`, value: title.id }))}
                  placeholder={titles.length === 0 ? '请先添加发票抬头' : '请选择发票抬头'}
                  onChange={(value) => {
                    const nextId = String(value);
                    setInvoiceTitleId(nextId);
                    const found = titles.find((title) => title.id === nextId);
                    if (found) {
                      setInvoiceType(found.invoiceType);
                      if (!invoiceEmail) setInvoiceEmail(found.email);
                    }
                    setInvoiceErrors((prev) => ({ ...prev, title: undefined }));
                  }}
                  style={{ width: '100%' }}
                />
                {invoiceErrors.title ? <div className="se-form-error">{invoiceErrors.title}</div> : null}
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">发票类型</label>
              <div className="se-form-content">
                <Select
                  value={invoiceType}
                  options={INVOICE_TYPE_OPTIONS}
                  onChange={(value) => setInvoiceType(String(value))}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">接收邮箱</label>
              <div className="se-form-content">
                <ClearableInput
                  value={invoiceEmail}
                  onChange={(value) => {
                    setInvoiceEmail(value);
                    if (invoiceErrors.email) setInvoiceErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="请输入接收邮箱"
                  width="100%"
                />
                {invoiceErrors.email ? <div className="se-form-error">{invoiceErrors.email}</div> : null}
              </div>
            </div>
          </div>
        </Modal>
      ) : null}

      {/* ===================== 添加/编辑发票抬头弹窗 ===================== */}
      {titleModalOpen ? (
        <Modal
          title={editingTitleId ? '编辑发票抬头' : '添加发票抬头'}
          width={560}
          maskClosable={false}
          onClose={() => setTitleModalOpen(false)}
          footer={
            <>
              <button type="button" className="se-btn" onClick={() => setTitleModalOpen(false)}>
                取消
              </button>
              <button type="button" className="se-btn se-btn--primary" onClick={saveTitle}>
                保存
              </button>
            </>
          }
        >
          <div className="se-form se-form--dialog">
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">抬头类型</label>
              <div className="se-form-content">
                <Select
                  value={titleForm.kind}
                  options={INVOICE_TITLE_KINDS}
                  onChange={(value) => updateTitleForm({ kind: String(value) })}
                  style={{ width: '100%' }}
                />
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">抬头名称</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={titleForm.name}
                  placeholder="请输入抬头名称"
                  onChange={(event) => updateTitleForm({ name: event.target.value }, 'name')}
                />
                {titleErrors.name ? <div className="se-form-error">{titleErrors.name}</div> : null}
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label">税号</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={titleForm.taxNo}
                  placeholder="请输入税号"
                  onChange={(event) => updateTitleForm({ taxNo: event.target.value })}
                />
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label">开户银行</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={titleForm.bank}
                  placeholder="请输入开户银行"
                  onChange={(event) => updateTitleForm({ bank: event.target.value })}
                />
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label">银行账号</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={titleForm.account}
                  placeholder="请输入银行账号"
                  onChange={(event) => updateTitleForm({ account: event.target.value })}
                />
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label">注册地址</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={titleForm.address}
                  placeholder="请输入注册地址"
                  onChange={(event) => updateTitleForm({ address: event.target.value })}
                />
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">发票类型</label>
              <div className="se-form-content">
                <Select
                  value={titleForm.invoiceType}
                  options={INVOICE_TYPE_OPTIONS}
                  onChange={(value) => updateTitleForm({ invoiceType: String(value) }, 'invoiceType')}
                  style={{ width: '100%' }}
                />
                {titleErrors.invoiceType ? <div className="se-form-error">{titleErrors.invoiceType}</div> : null}
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label se-form-label--required">接收邮箱</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={titleForm.email}
                  placeholder="请输入接收邮箱"
                  onChange={(event) => updateTitleForm({ email: event.target.value }, 'email')}
                />
                {titleErrors.email ? <div className="se-form-error">{titleErrors.email}</div> : null}
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label">注册固定电话</label>
              <div className="se-form-content">
                <input
                  className="se-form-input"
                  value={titleForm.phone}
                  placeholder="请输入注册固定电话"
                  onChange={(event) => updateTitleForm({ phone: event.target.value })}
                />
              </div>
            </div>
            <div className="se-form-item">
              <label className="se-form-label">默认发票</label>
              <div className="se-form-content se-form-content--check">
                <SeCheckbox
                  checked={titleForm.isDefault}
                  disabled={editingTitleId ? titles.find((title) => title.id === editingTitleId)?.isDefault : false}
                  onChange={(next) => updateTitleForm({ isDefault: next })}
                  label="设为默认发票抬头"
                />
              </div>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
