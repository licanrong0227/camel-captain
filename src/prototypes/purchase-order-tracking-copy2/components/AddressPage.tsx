import React, { useEffect, useMemo, useRef, useState } from 'react';
import '../address.css';
import { Plus, Pencil, Trash2, Info } from 'lucide-react';
import { TopBar } from './TopBar';
import regionsJson from '../data/regions.json';

interface RegionNode {
  code: string;
  name: string;
  children?: RegionNode[];
}

interface AddressItem {
  id: number;
  fullName: string;
  mobile: string;
  phone: string;
  postCode: string;
  provinceText: string;
  cityText: string;
  areaText: string;
  address: string;
  isDefault: boolean;
  remark: string;
}

interface AddressForm {
  fullName: string;
  provinceText: string;
  cityText: string;
  areaText: string;
  address: string;
  mobile: string;
  phone: string;
  postCode: string;
  remark: string;
  isDefault: boolean;
}

type FormErrors = Partial<Record<'fullName' | 'provinceText' | 'address' | 'mobile', string>>;

interface ToastState {
  id: number;
  type: 'success' | 'error';
  text: string;
}

const REGIONS = regionsJson as unknown as RegionNode[];

const INITIAL_ADDRESSES: AddressItem[] = [
  {
    id: 14,
    fullName: '测试收货地址',
    mobile: '13588888888',
    phone: '',
    postCode: '',
    provinceText: '广东省',
    cityText: '深圳市',
    areaText: '罗湖区',
    address: '测试收货地址',
    isDefault: true,
    remark: '',
  },
];

const EMPTY_FORM: AddressForm = {
  fullName: '',
  provinceText: '',
  cityText: '',
  areaText: '',
  address: '',
  mobile: '',
  phone: '',
  postCode: '',
  remark: '',
  isDefault: false,
};

function formFromAddress(item: AddressItem): AddressForm {
  return {
    fullName: item.fullName,
    provinceText: item.provinceText,
    cityText: item.cityText,
    areaText: item.areaText,
    address: item.address,
    mobile: item.mobile,
    phone: item.phone,
    postCode: item.postCode,
    remark: item.remark,
    isDefault: item.isDefault,
  };
}

function AddressDialog({
  mode,
  initial,
  onClose,
  onSubmit,
}: {
  mode: 'add' | 'edit';
  initial: AddressForm;
  onClose: () => void;
  onSubmit: (form: AddressForm) => void;
}) {
  const [form, setForm] = useState<AddressForm>({ ...initial });
  const [errors, setErrors] = useState<FormErrors>({});
  const [cascaderOpen, setCascaderOpen] = useState(false);
  const [activeProvince, setActiveProvince] = useState(initial.provinceText);
  const [activeCity, setActiveCity] = useState(initial.cityText);
  const cascaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (cascaderRef.current && !cascaderRef.current.contains(event.target as Node)) {
        setCascaderOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const provinceNode = useMemo(
    () => REGIONS.find((p) => p.name === activeProvince) || null,
    [activeProvince],
  );
  const cityNode = useMemo(
    () => provinceNode?.children?.find((c) => c.name === activeCity) || null,
    [provinceNode, activeCity],
  );

  const patchForm = (patch: Partial<AddressForm>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const clearError = (key: keyof FormErrors) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const selectRegion = (province: RegionNode, city: RegionNode, area: RegionNode) => {
    patchForm({ provinceText: province.name, cityText: city.name, areaText: area.name });
    setActiveProvince(province.name);
    setActiveCity(city.name);
    clearError('provinceText');
    setCascaderOpen(false);
  };

  const handleSave = () => {
    const nextErrors: FormErrors = {};
    if (!form.fullName.trim()) nextErrors.fullName = '请输入姓名';
    if (!form.provinceText || !form.cityText || !form.areaText) nextErrors.provinceText = '请选择省/市/区';
    if (!form.address.trim()) nextErrors.address = '请输入详细地址';
    if (!form.mobile.trim()) nextErrors.mobile = '请输入电话';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit({
      ...form,
      fullName: form.fullName.trim(),
      address: form.address.trim(),
      mobile: form.mobile.trim(),
      phone: form.phone.trim(),
      postCode: form.postCode.trim(),
      remark: form.remark.trim(),
    });
  };

  const regionDisplay = [form.provinceText, form.cityText, form.areaText].filter(Boolean).join(' / ');

  return (
    <div className="addr-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={mode === 'add' ? '新增收货地址' : '编辑收货地址'} className="addr-modal">
        <div className="addr-modal__header">
          <span className="addr-modal__title">{mode === 'add' ? '新增收货地址' : '编辑收货地址'}</span>
          <button type="button" className="addr-modal__close" aria-label="Close" onClick={onClose}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              <path d="M2 2l10 10M12 2L2 12" />
            </svg>
          </button>
        </div>
        <div className="addr-modal__body">
          <div className="addr-form-item is-required">
            <label className="addr-form-label">姓名</label>
            <div className="addr-form-content">
              <input
                className={`addr-input${errors.fullName ? ' is-error' : ''}`}
                type="text"
                placeholder="请输入姓名"
                value={form.fullName}
                onChange={(e) => { patchForm({ fullName: e.target.value }); clearError('fullName'); }}
              />
              {errors.fullName ? <div className="addr-form-error">{errors.fullName}</div> : null}
            </div>
          </div>

          <div className="addr-form-item is-required">
            <label className="addr-form-label">省/市/区</label>
            <div className="addr-form-content">
              <div className="addr-cascader" ref={cascaderRef}>
                <div
                  className={`addr-cascader-input${errors.provinceText ? ' is-error' : ''}${cascaderOpen ? ' is-open' : ''}`}
                  onClick={() => setCascaderOpen((prev) => !prev)}
                >
                  <input
                    className="addr-input"
                    type="text"
                    readOnly
                    placeholder="请选择省/市/区"
                    value={regionDisplay}
                  />
                  <svg className="addr-cascader-arrow" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2.5 4.5L6 8l3.5-3.5" />
                  </svg>
                </div>
                {cascaderOpen ? (
                  <div className="addr-cascader-panel">
                    <div className="addr-cascader-col">
                      {REGIONS.map((province) => (
                        <div
                          key={province.code}
                          className={`addr-cascader-node${activeProvince === province.name ? ' is-active' : ''}`}
                          onMouseEnter={() => { setActiveProvince(province.name); }}
                          onClick={() => { setActiveProvince(province.name); setActiveCity(''); }}
                        >
                          <span>{province.name}</span>
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3.5 1.5L7 5l-3.5 3.5" />
                          </svg>
                        </div>
                      ))}
                    </div>
                    <div className="addr-cascader-col">
                      {(provinceNode?.children || []).map((city) => (
                        <div
                          key={city.code}
                          className={`addr-cascader-node${activeCity === city.name ? ' is-active' : ''}`}
                          onMouseEnter={() => { setActiveCity(city.name); }}
                        >
                          <span>{city.name}</span>
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3.5 1.5L7 5l-3.5 3.5" />
                          </svg>
                        </div>
                      ))}
                    </div>
                    <div className="addr-cascader-col">
                      {(cityNode?.children || []).map((area) => (
                        <div
                          key={area.code}
                          className={`addr-cascader-node${form.areaText === area.name && form.cityText === activeCity ? ' is-selected' : ''}`}
                          onClick={() => {
                            if (provinceNode && cityNode) selectRegion(provinceNode, cityNode, area);
                          }}
                        >
                          <span>{area.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
              {errors.provinceText ? <div className="addr-form-error">{errors.provinceText}</div> : null}
            </div>
          </div>

          <div className="addr-form-item is-required">
            <label className="addr-form-label">详细地址</label>
            <div className="addr-form-content">
              <textarea
                className={`addr-textarea${errors.address ? ' is-error' : ''}`}
                rows={2}
                placeholder="请输入详细地址"
                value={form.address}
                onChange={(e) => { patchForm({ address: e.target.value }); clearError('address'); }}
              />
              {errors.address ? <div className="addr-form-error">{errors.address}</div> : null}
            </div>
          </div>

          <div className="addr-form-row">
            <div className="addr-form-item is-required">
              <label className="addr-form-label">电话</label>
              <div className="addr-form-content">
                <input
                  className={`addr-input${errors.mobile ? ' is-error' : ''}`}
                  type="text"
                  placeholder="请输入电话"
                  value={form.mobile}
                  onChange={(e) => { patchForm({ mobile: e.target.value }); clearError('mobile'); }}
                />
                {errors.mobile ? <div className="addr-form-error">{errors.mobile}</div> : null}
              </div>
            </div>
            <div className="addr-form-item">
              <label className="addr-form-label">固定电话</label>
              <div className="addr-form-content">
                <input
                  className="addr-input"
                  type="text"
                  placeholder="请输入固定电话"
                  value={form.phone}
                  onChange={(e) => patchForm({ phone: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="addr-form-item">
            <label className="addr-form-label">邮编</label>
            <div className="addr-form-content">
              <input
                className="addr-input"
                type="text"
                placeholder="请输入邮编"
                value={form.postCode}
                onChange={(e) => patchForm({ postCode: e.target.value })}
              />
            </div>
          </div>

          <div className="addr-form-item">
            <label className="addr-form-label">备注</label>
            <div className="addr-form-content">
              <textarea
                className="addr-textarea"
                rows={2}
                placeholder="请输入备注"
                value={form.remark}
                onChange={(e) => patchForm({ remark: e.target.value })}
              />
            </div>
          </div>

          <div className="addr-form-item addr-form-item--check">
            <label className="addr-checkbox">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => patchForm({ isDefault: e.target.checked })}
              />
              <span className="addr-checkbox__box">
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 6.2l2.6 2.6L10 3.4" />
                </svg>
              </span>
              <span>设为默认地址</span>
            </label>
          </div>
        </div>
        <div className="addr-modal__footer">
          <button type="button" className="addr-btn addr-btn--default" onClick={onClose}>取消</button>
          <button type="button" className="addr-btn addr-btn--primary" onClick={handleSave}>保存</button>
        </div>
      </div>
    </div>
  );
}

export default function AddressPage({ onNavigate }: { onNavigate: (title: string) => void }) {
  const [addresses, setAddresses] = useState<AddressItem[]>(INITIAL_ADDRESSES);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [dialog, setDialog] = useState<null | { mode: 'add' | 'edit'; id?: number }>(null);
  const [deleteTarget, setDeleteTarget] = useState<AddressItem | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = (type: ToastState['type'], text: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), type, text });
    toastTimer.current = window.setTimeout(() => setToast(null), 2500);
  };

  useEffect(() => () => { if (toastTimer.current) window.clearTimeout(toastTimer.current); }, []);

  const editingItem = dialog?.mode === 'edit' ? addresses.find((item) => item.id === dialog.id) : undefined;

  const handleSubmit = (form: AddressForm) => {
    if (dialog?.mode === 'edit' && dialog.id != null) {
      setAddresses((prev) => prev.map((item) => {
        if (item.id === dialog.id) return { ...item, ...form };
        return form.isDefault ? { ...item, isDefault: false } : item;
      }));
      notify('success', '保存成功');
    } else {
      const nextId = addresses.reduce((max, item) => Math.max(max, item.id), 0) + 1;
      setAddresses((prev) => [
        ...(form.isDefault ? prev.map((item) => ({ ...item, isDefault: false })) : prev),
        { id: nextId, ...form },
      ]);
      notify('success', '新增成功');
    }
    setDialog(null);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setAddresses((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    if (expandedId === deleteTarget.id) setExpandedId(null);
    setDeleteTarget(null);
    notify('success', '删除成功');
  };

  return (
    <div className="hd-page pt-page">
      <TopBar activeMenu="采购" onNavigate={onNavigate} />
      <div className="pt-body">
        <div className="pt-breadcrumb">
          <span className="crumb-link">采购</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-link">采购管理</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">收货地址管理</span>
        </div>

        <div className="addr-card">
          <div className="addr-notice" role="note">
            <Info size={16} className="addr-notice__icon" aria-hidden="true" />
            <span className="addr-notice__text">
              <strong>采购收货地址</strong>
              这里的收货地址用于接收采购商品；维护好收货地址后，采购时可快速选择这里维护好的地址。
            </span>
          </div>
          <div className="addr-toolbar">
            <button type="button" className="addr-toolbar-btn" onClick={() => setDialog({ mode: 'add' })}>
              <Plus size={13} strokeWidth={2.2} />
              <span>新增收货地址</span>
            </button>
            <button type="button" className="addr-toolbar-btn" onClick={() => notify('error', '请先授权采购账号')}>
              <span>同步1688地址</span>
            </button>
          </div>

          <div className="addr-table-wrap">
            <table className="addr-table">
              <colgroup>
                <col style={{ width: 200 }} />
                <col style={{ width: 411 }} />
                <col style={{ width: 160 }} />
                <col />
              </colgroup>
              <thead>
                <tr>
                  <th>姓名</th>
                  <th>省/市/区</th>
                  <th>联系方式</th>
                  <th>地址</th>
                </tr>
              </thead>
              <tbody>
                {addresses.map((item) => {
                  const expanded = expandedId === item.id;
                  const region = [item.provinceText, item.cityText, item.areaText].filter(Boolean).join('/');
                  const contact = item.mobile || item.phone || '-';
                  return (
                    <React.Fragment key={item.id}>
                      <tr
                        className={`addr-row${expanded ? ' is-expanded' : ''}`}
                        onClick={() => setExpandedId((prev) => (prev === item.id ? null : item.id))}
                      >
                        <td>{item.fullName}</td>
                        <td>{region}</td>
                        <td>{contact}</td>
                        <td>{item.address}</td>
                      </tr>
                      {expanded ? (
                        <tr className="addr-expand-row">
                          <td colSpan={4}>
                            <div className="addr-expand-actions">
                              <button
                                type="button"
                                className="addr-row-btn addr-row-btn--edit"
                                onClick={(e) => { e.stopPropagation(); setDialog({ mode: 'edit', id: item.id }); }}
                              >
                                <Pencil size={12} />
                                <span>编辑</span>
                              </button>
                              <button
                                type="button"
                                className="addr-row-btn addr-row-btn--delete"
                                onClick={(e) => { e.stopPropagation(); setDeleteTarget(item); }}
                              >
                                <Trash2 size={12} />
                                <span>删除</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </React.Fragment>
                  );
                })}
                {addresses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="addr-empty">暂无收货地址</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
            <div className="addr-total">共 {addresses.length} 条</div>
          </div>
        </div>
      </div>

      {dialog ? (
        <AddressDialog
          mode={dialog.mode}
          initial={dialog.mode === 'edit' && editingItem ? formFromAddress(editingItem) : EMPTY_FORM}
          onClose={() => setDialog(null)}
          onSubmit={handleSubmit}
        />
      ) : null}

      {deleteTarget ? (
        <div className="addr-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setDeleteTarget(null); }}>
          <div role="dialog" aria-modal="true" aria-label="提示" className="addr-confirm">
            <div className="addr-confirm__header">
              <span className="addr-confirm__title">提示</span>
              <button type="button" className="addr-modal__close" aria-label="Close" onClick={() => setDeleteTarget(null)}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                  <path d="M2 2l10 10M12 2L2 12" />
                </svg>
              </button>
            </div>
            <div className="addr-confirm__content">
              <span className="addr-confirm__icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.3 3.6L2.2 17.4A2 2 0 0 0 3.9 20.4h16.2a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0z" />
                  <path d="M12 9v4M12 16h.01" />
                </svg>
              </span>
              <p>确定要删除这条地址吗？</p>
            </div>
            <div className="addr-confirm__footer">
              <button type="button" className="addr-btn addr-btn--sm" onClick={() => setDeleteTarget(null)}>取消</button>
              <button type="button" className="addr-btn addr-btn--sm addr-btn--primary" onClick={confirmDelete}>确定</button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div key={toast.id} className={`addr-message${toast.type === 'error' ? ' is-error' : ' is-success'}`} role="alert">
          <span className="addr-message__icon">{toast.type === 'error' ? '✕' : '✓'}</span>
          <span>{toast.text}</span>
        </div>
      ) : null}
    </div>
  );
}

