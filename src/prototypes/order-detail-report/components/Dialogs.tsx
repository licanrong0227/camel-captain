import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, CircleCheck, CircleX, GripVertical, Move, RefreshCw } from 'lucide-react';
import { COLUMN_GROUPS, COLUMN_DEF_MAP, cloneConfig, makeDefaultConfig, type ColumnConfig } from './columns';

export function CheckBox({
  checked,
  indeterminate,
  disabled,
  onChange,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <span
      className={`odr-checkbox${checked || indeterminate ? ' is-checked' : ''}${indeterminate ? ' is-indeterminate' : ''}${
        disabled ? ' is-disabled' : ''
      }`}
      onClick={(event) => {
        event.stopPropagation();
        if (!disabled) onChange();
      }}
    >
      {indeterminate ? (
        <span className="odr-checkbox-dash" />
      ) : checked ? (
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
          <path d="M2 6.2L4.8 9L10 3.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
    </span>
  );
}

function Modal({
  open,
  width,
  title,
  onClose,
  children,
  footer,
  nested,
  bodyClass,
}: {
  open: boolean;
  width: number;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  nested?: boolean;
  bodyClass?: string;
}) {
  if (!open) return null;
  return (
    <div
      className={`odr-modal-mask${nested ? ' is-nested' : ''}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="odr-modal" style={{ width }} role="dialog" aria-modal="true">
        <div className="odr-modal-head">
          <span className="odr-modal-title">{title}</span>
          <button type="button" className="odr-modal-close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </div>
        <div className={`odr-modal-body${bodyClass ? ` ${bodyClass}` : ''}`}>{children}</div>
        {footer ? <div className="odr-modal-footer">{footer}</div> : null}
      </div>
    </div>
  );
}

// ===== 列表设置编辑页 =====
export function ColumnSettingDialog({
  open,
  config,
  onClose,
  onConfirm,
}: {
  open: boolean;
  config: ColumnConfig;
  onClose: () => void;
  onConfirm: (config: ColumnConfig) => void;
}) {
  const [draft, setDraft] = useState<ColumnConfig>(() => cloneConfig(config));
  const dragRef = useRef<{ groupKey: string; index: number } | null>(null);

  useEffect(() => {
    if (open) setDraft(cloneConfig(config));
  }, [open, config]);

  const updateGroup = (groupKey: string, updater: (items: { key: string; visible: boolean }[]) => { key: string; visible: boolean }[]) => {
    setDraft((prev) => prev.map((g) => (g.groupKey === groupKey ? { ...g, items: updater(g.items) } : g)));
  };

  const toggleItem = (groupKey: string, key: string) => {
    if (COLUMN_DEF_MAP[key]?.locked) return;
    updateGroup(groupKey, (items) => items.map((it) => (it.key === key ? { ...it, visible: !it.visible } : it)));
  };

  const toggleGroupAll = (groupKey: string) => {
    const group = draft.find((g) => g.groupKey === groupKey);
    if (!group) return;
    const allVisible = group.items.every((it) => it.visible || COLUMN_DEF_MAP[it.key]?.locked);
    updateGroup(groupKey, (items) => items.map((it) => (COLUMN_DEF_MAP[it.key]?.locked ? it : { ...it, visible: !allVisible })));
  };

  const setAll = (visible: boolean) => {
    setDraft(makeDefaultConfig().map((g) => ({ ...g, items: g.items.map((it) => (COLUMN_DEF_MAP[it.key]?.locked ? { ...it, visible: true } : { ...it, visible })) })));
  };

  const handleDrop = (groupKey: string, targetIndex: number) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || drag.groupKey !== groupKey || drag.index === targetIndex) return;
    updateGroup(groupKey, (items) => {
      const next = [...items];
      const [moved] = next.splice(drag.index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  return (
    <Modal
      open={open}
      width={1240}
      title="列表设置编辑页"
      onClose={onClose}
      bodyClass="odr-colsetting-body"
      footer={
        <>
          <button type="button" className="odr-btn odr-btn-outline" onClick={() => { onConfirm(cloneConfig(draft)); onClose(); }}>
            确认
          </button>
          <button type="button" className="odr-btn odr-btn-outline" onClick={onClose}>
            取消
          </button>
        </>
      }
    >
      <div className="odr-colsetting-box">
        {draft.map((group) => {
          const meta = COLUMN_GROUPS.find((g) => g.key === group.groupKey);
          if (!meta) return null;
          const editable = group.items.filter((it) => !COLUMN_DEF_MAP[it.key]?.locked);
          const allVisible = editable.every((it) => it.visible);
          const someVisible = editable.some((it) => it.visible);
          return (
            <div className="odr-config-card" key={group.groupKey}>
              <div className="odr-config-card-head">
                <Move size={13} className="odr-drag-icon" />
                <CheckBox checked={allVisible} indeterminate={!allVisible && someVisible} onChange={() => toggleGroupAll(group.groupKey)} />
                <span className="odr-config-card-title">{meta.configTitle}</span>
              </div>
              <div className="odr-config-allrow">
                <CheckBox checked={allVisible} indeterminate={!allVisible && someVisible} onChange={() => toggleGroupAll(group.groupKey)} />
                <span>全选信息</span>
              </div>
              <div className="odr-config-items">
                {group.items.map((item, index) => {
                  const def = COLUMN_DEF_MAP[item.key];
                  if (!def) return null;
                  return (
                    <div
                      key={item.key}
                      className={`odr-config-item${def.locked ? ' is-locked' : ''}`}
                      draggable
                      onDragStart={() => {
                        dragRef.current = { groupKey: group.groupKey, index };
                      }}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        handleDrop(group.groupKey, index);
                      }}
                    >
                      <Move size={13} className="odr-drag-icon" />
                      <CheckBox checked={item.visible} disabled={def.locked} onChange={() => toggleItem(group.groupKey, item.key)} />
                      <span>{def.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="odr-colsetting-actions">
        <button type="button" className="odr-pill-btn" onClick={() => setAll(true)}>
          <CircleCheck size={14} />
          <span>全选所有列</span>
        </button>
        <button
          type="button"
          className="odr-pill-btn"
          onClick={() =>
            setDraft(
              makeDefaultConfig().map((g) => ({
                ...g,
                items: g.items.map((it) => ({ ...it, visible: true })),
              })),
            )
          }
        >
          <RefreshCw size={14} />
          <span>重置默认配置</span>
        </button>
        <button type="button" className="odr-pill-btn" onClick={() => setAll(false)}>
          <CircleX size={14} />
          <span>清空全部勾选</span>
        </button>
      </div>
    </Modal>
  );
}

// ===== 统一导出 =====
type ExportField = { id: string; label: string; locked?: boolean };
type ExportCategory = { key: string; label: string; fields: ExportField[] };
type ExportSource = { key: string; label: string; current?: boolean; total: number; categories: ExportCategory[] };

function padFields(prefix: string, names: string[], total: number): ExportField[] {
  const list: ExportField[] = names.slice(0, total).map((label, i) => ({ id: `${prefix}:${i}`, label }));
  for (let i = list.length; i < total; i += 1) {
    list.push({ id: `${prefix}:${i}`, label: `扩展字段 ${i + 1}` });
  }
  return list;
}

const EXPORT_SOURCES: ExportSource[] = [
  {
    key: 'order_report',
    label: '订单明细报表',
    current: true,
    total: 22,
    categories: [
      {
        key: 'base',
        label: '基础信息',
        fields: [
          { id: 'cur:system_id', label: '系统ID' },
          { id: 'cur:order_no', label: '订单号', locked: true },
          { id: 'cur:store_name', label: '店铺名称' },
          { id: 'cur:order_status', label: '订单状态' },
          { id: 'cur:is_makeup_order', label: '订单标记' },
        ],
      },
      {
        key: 'amount',
        label: '金额信息',
        fields: [
          { id: 'cur:goods_count', label: '销量' },
          { id: 'cur:order_amount', label: '订单金额' },
          { id: 'cur:actual_price', label: '实收金额' },
          { id: 'cur:commission_amount', label: '佣金金额' },
          { id: 'cur:gateway_fee', label: '支付手续费' },
          { id: 'cur:goods_cost', label: '采购成本' },
          { id: 'cur:logistic_cost', label: '物流成本' },
        ],
      },
      { key: 'time', label: '时间节点', fields: [{ id: 'cur:order_date', label: '下单时间' }] },
      {
        key: 'status',
        label: '状态/物流',
        fields: [
          { id: 'cur:purchase_status', label: '采购状态' },
          { id: 'cur:delivery_status', label: '发货状态' },
          { id: 'cur:on_net_status', label: '上网状态' },
          { id: 'cur:no_new_track_days', label: '轨迹断更天数' },
          { id: 'cur:delivery_no', label: '国际运单号' },
          { id: 'cur:intl_status', label: '国际物流状态' },
          { id: 'cur:purchase_order_no', label: '采购订单号' },
          { id: 'cur:purchase_shipping_no', label: '采购运单号' },
          { id: 'cur:package_status', label: '国内包裹状态' },
        ],
      },
    ],
  },
  {
    key: 'my_orders',
    label: '我的订单',
    total: 52,
    categories: [
      {
        key: 'base',
        label: '基础信息',
        fields: padFields('my_orders_base', ['系统ID', '订单号', '平台', '店铺名称', '订单状态', '订单标记', '买家账号', '买家姓名', '收件国家', '收件人', '联系电话', '邮编'], 12),
      },
      { key: 'amount', label: '金额信息', fields: padFields('my_orders_amount', ['销量', '订单金额', '实收金额', '佣金金额', '支付手续费', '采购成本', '物流成本', '利润', '汇率', '币种'], 10) },
      { key: 'time', label: '时间节点', fields: padFields('my_orders_time', ['下单时间', '付款时间', '审核时间', '采购时间', '单号时间', '发货时间', '出库时间', '上网时间', '截止时间', '完成时间'], 10) },
      { key: 'status', label: '状态/物流', fields: padFields('my_orders_status', ['采购状态', '发货状态', '上网状态', '轨迹断更天数', '国际运单号', '国际物流状态', '国内快递单号', '国内快递状态', '物流渠道', '是否妥投', '是否取消', '取消原因'], 12) },
      { key: 'buyer', label: '买家/店铺', fields: padFields('my_orders_buyer', ['买家留言', '卖家备注', '店铺ID', '店铺别名', '运营人员', '分组', '标签', '来源'], 8) },
    ],
  },
  {
    key: 'claim_center',
    label: '认领中心',
    total: 20,
    categories: [
      { key: 'base', label: '基础信息', fields: padFields('claim_base', ['系统ID', '订单号', '店铺名称', '商品名称', 'SKU', '数量', '来源平台', '采集时间'], 8) },
      { key: 'claim', label: '认领信息', fields: padFields('claim_info', ['认领状态', '认领人', '认领时间', '认领店铺', '发布状态', '发布失败原因'], 6) },
      { key: 'publish', label: '发布信息', fields: padFields('claim_publish', ['发布平台', '发布账号', '发布商品ID', '发布时间', '发布状态', '备注'], 6) },
    ],
  },
  {
    key: 'my_products',
    label: '我的商品',
    total: 14,
    categories: [
      { key: 'base', label: '基础信息', fields: padFields('prod_base', ['商品ID', '商品标题', '平台', '店铺名称', '类目', '商品状态'], 6) },
      { key: 'price', label: '价格库存', fields: padFields('prod_price', ['SKU', '售价', '库存', '销量'], 4) },
      { key: 'logistics', label: '物流信息', fields: padFields('prod_log', ['重量', '尺寸', '运费模板', '备货天数'], 4) },
    ],
  },
  {
    key: 'purchase_track',
    label: '采购单跟踪',
    total: 29,
    categories: [
      { key: 'base', label: '基础信息', fields: padFields('pur_base', ['采购单号', '平台订单号', '供应商', '采购状态', '采购金额', '下单时间', '付款时间', '备注'], 8) },
      { key: 'purchase', label: '采购信息', fields: padFields('pur_info', ['商品名称', 'SKU', '数量', '单价', '实付金额', '运费', '优惠金额', '支付方式', '发票号', '采购员'], 10) },
      { key: 'logistics', label: '物流信息', fields: padFields('pur_log', ['国内快递单号', '快递公司', '发货时间', '揽收时间', '运输状态', '签收时间', '签收状态', '异常原因', '国际运单号', '国际物流状态', '入库状态'], 11) },
    ],
  },
  {
    key: 'intl_track',
    label: '国际物流轨迹',
    total: 20,
    categories: [
      { key: 'waybill', label: '运单信息', fields: padFields('intl_wb', ['运单号', '订单号', '物流渠道', '目的国家', '收件人', '联系电话', '发货时间', '预计送达'], 8) },
      { key: 'track', label: '轨迹信息', fields: padFields('intl_tr', ['物流状态', '上网时间', '上网状态', '最新轨迹时间', '最新轨迹描述', '妥投时间', '签收人', '轨迹断更天数', '运输天数', '异常标记', '最后更新时间', '数据来源'], 12) },
    ],
  },
];

const EXPORT_FIELD_MAP: Record<string, { field: ExportField; sourceLabel: string }> = {};
EXPORT_SOURCES.forEach((source) => {
  source.categories.forEach((cat) => {
    cat.fields.forEach((field) => {
      EXPORT_FIELD_MAP[field.id] = { field, sourceLabel: source.label };
    });
  });
});
const EXPORT_TOTAL_FIELDS = EXPORT_SOURCES.reduce((sum, s) => sum + s.total, 0);
const LOCKED_FIELD_ID = 'cur:order_no';

type ExportTemplate = { name: string; fields: string[] };

export function ExportDialog({
  open,
  onClose,
  toast,
}: {
  open: boolean;
  onClose: () => void;
  toast: (message: string) => void;
}) {
  const [selected, setSelected] = useState<string[]>([LOCKED_FIELD_ID]);
  const [expandedSources, setExpandedSources] = useState<Set<string>>(new Set(['order_report']));
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set(['order_report:base', 'order_report:amount', 'order_report:time', 'order_report:status']));
  const [templates, setTemplates] = useState<ExportTemplate[]>([]);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [subDialog, setSubDialog] = useState<null | 'save' | 'manage'>(null);
  const [templateName, setTemplateName] = useState('');
  const dragIndexRef = useRef<number | null>(null);
  const templateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setSelected([LOCKED_FIELD_ID]);
      setExpandedSources(new Set(['order_report']));
      setExpandedCats(new Set(['order_report:base', 'order_report:amount', 'order_report:time', 'order_report:status']));
      setTemplateMenuOpen(false);
      setSubDialog(null);
    }
  }, [open]);

  useEffect(() => {
    if (!templateMenuOpen) return undefined;
    const handler = (event: MouseEvent) => {
      if (templateRef.current && !templateRef.current.contains(event.target as Node)) setTemplateMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [templateMenuOpen]);

  const toggleField = (id: string, locked?: boolean) => {
    if (locked) return;
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleCategory = (cat: ExportCategory) => {
    const ids = cat.fields.map((f) => f.id);
    const editable = ids.filter((id) => id !== LOCKED_FIELD_ID);
    const allSelected = editable.every((id) => selected.includes(id));
    setSelected((prev) => {
      if (allSelected) return prev.filter((id) => !editable.includes(id) || id === LOCKED_FIELD_ID);
      const next = [...prev];
      ids.forEach((id) => {
        if (!next.includes(id)) next.push(id);
      });
      return next;
    });
  };

  const toggleSource = (source: ExportSource) => {
    const allIds = source.categories.flatMap((c) => c.fields.map((f) => f.id));
    const editable = allIds.filter((id) => id !== LOCKED_FIELD_ID);
    const allSelected = editable.length > 0 && editable.every((id) => selected.includes(id));
    setSelected((prev) => {
      if (allSelected) return prev.filter((id) => !editable.includes(id) || id === LOCKED_FIELD_ID);
      const next = [...prev];
      allIds.forEach((id) => {
        if (!next.includes(id)) next.push(id);
      });
      return next;
    });
  };

  const selectedItems = useMemo(
    () => selected.map((id) => ({ id, ...EXPORT_FIELD_MAP[id] })).filter((item) => item.field),
    [selected],
  );

  const applyTemplate = (tpl: ExportTemplate) => {
    const valid = tpl.fields.filter((id) => EXPORT_FIELD_MAP[id]);
    const next = valid.includes(LOCKED_FIELD_ID) ? valid : [LOCKED_FIELD_ID, ...valid];
    setSelected(next);
    setTemplateMenuOpen(false);
    toast(`已填充模版：${tpl.name}`);
  };

  const saveTemplate = () => {
    const name = templateName.trim();
    if (!name) {
      toast('请输入模版名称');
      return;
    }
    setTemplates((prev) => {
      const exists = prev.some((t) => t.name === name);
      if (exists) return prev.map((t) => (t.name === name ? { name, fields: [...selected] } : t));
      return [...prev, { name, fields: [...selected] }];
    });
    toast('保存成功');
    setSubDialog(null);
    setTemplateName('');
  };

  const handleDropSelected = (targetIndex: number) => {
    const from = dragIndexRef.current;
    dragIndexRef.current = null;
    if (from == null || from === targetIndex) return;
    setSelected((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  return (
    <>
      <Modal
        open={open}
        width={1050}
        title="统一导出 - 当前来源: 订单明细报表"
        onClose={onClose}
        bodyClass="odr-export-body"
        footer={
          <div className="odr-export-footer">
            <span className="odr-export-count">
              已选 {selected.length} / {EXPORT_TOTAL_FIELDS} 个字段
            </span>
            <div className="odr-export-actions">
              <button type="button" className="odr-btn odr-btn-outline" onClick={onClose}>
                取消
              </button>
              <button type="button" className="odr-btn odr-btn-outline" onClick={() => { setTemplateName(''); setSubDialog('save'); }}>
                保存为模版
              </button>
              <button
                type="button"
                className="odr-btn odr-btn-green"
                onClick={() => {
                  toast('导出任务已创建，可前往任务管理器查看（演示）');
                  onClose();
                }}
              >
                确认导出
              </button>
            </div>
          </div>
        }
      >
        <div className="odr-export-alert">
          <span className="odr-export-alert-icon">!</span>
          <span>
            导出将以 <strong>订单明细报表</strong> 的当前筛选条件为准
          </span>
        </div>
        <div className="odr-export-template-row">
          <div className="odr-select odr-template-select" ref={templateRef}>
            <button type="button" className={`odr-select-trigger${templateMenuOpen ? ' is-open' : ''}`} onClick={() => setTemplateMenuOpen((v) => !v)}>
              <span className="odr-select-placeholder">{templates.length ? '-- 选择模版快速填充 --' : '-- 选择模版快速填充 --'}</span>
              <ChevronDown className="odr-select-caret" size={14} strokeWidth={1.8} />
            </button>
            {templateMenuOpen ? (
              <div className="odr-dropdown-panel odr-template-menu">
                {templates.length === 0 ? (
                  <div className="odr-template-empty">暂无模版</div>
                ) : (
                  templates.map((tpl) => (
                    <div key={tpl.name} className="odr-option" onClick={() => applyTemplate(tpl)}>
                      {tpl.name}
                      <span className="odr-template-count">{tpl.fields.length} 个字段</span>
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </div>
          <button type="button" className="odr-link-btn" onClick={() => setSubDialog('manage')}>
            管理模版
          </button>
        </div>

        <div className="odr-export-panes">
          <div className="odr-export-pane">
            <div className="odr-export-pane-head">可选字段（按来源分组）</div>
            <div className="odr-export-pane-body">
              {EXPORT_SOURCES.map((source) => {
                const sourceExpanded = expandedSources.has(source.key);
                const allIds = source.categories.flatMap((c) => c.fields.map((f) => f.id));
                const editable = allIds.filter((id) => id !== LOCKED_FIELD_ID);
                const allSelected = editable.length > 0 && editable.every((id) => selected.includes(id));
                const someSelected = allIds.some((id) => selected.includes(id));
                return (
                  <div className={`odr-source-block${source.current ? ' is-current' : ''}`} key={source.key}>
                    <div
                      className="odr-source-head"
                      onClick={() =>
                        setExpandedSources((prev) => {
                          const next = new Set(prev);
                          if (next.has(source.key)) next.delete(source.key);
                          else next.add(source.key);
                          return next;
                        })
                      }
                    >
                      {sourceExpanded ? <ChevronDown size={14} className="odr-src-chevron" /> : <ChevronRight size={14} className="odr-src-chevron" />}
                      <span className="odr-source-title">{source.label}</span>
                      {source.current ? <span className="odr-current-tag">当前页</span> : null}
                      <span className="odr-source-count">{source.total} 字段</span>
                      <span
                        className="odr-source-selectall"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleSource(source);
                        }}
                      >
                        <CheckBox checked={allSelected} indeterminate={!allSelected && someSelected} onChange={() => toggleSource(source)} />
                        <span>全选</span>
                      </span>
                    </div>
                    {sourceExpanded ? (
                      <div className="odr-source-body">
                        {source.categories.map((cat) => {
                          const catKey = `${source.key}:${cat.key}`;
                          const catExpanded = expandedCats.has(catKey) || expandedCats.has(cat.key);
                          const editableCat = cat.fields.map((f) => f.id).filter((id) => id !== LOCKED_FIELD_ID);
                          const catAll = editableCat.every((id) => selected.includes(id));
                          const catSome = cat.fields.some((f) => selected.includes(f.id));
                          return (
                            <div className="odr-cat-block" key={catKey}>
                              <div
                                className="odr-cat-head"
                                onClick={() =>
                                  setExpandedCats((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(catKey)) next.delete(catKey);
                                    else next.add(catKey);
                                    return next;
                                  })
                                }
                              >
                                {catExpanded ? <ChevronDown size={13} className="odr-src-chevron" /> : <ChevronRight size={13} className="odr-src-chevron" />}
                                <span className="odr-cat-title">{cat.label}</span>
                                <span className="odr-cat-count">{cat.fields.length} 字段</span>
                                <span
                                  className="odr-cat-selectall"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    toggleCategory(cat);
                                  }}
                                >
                                  <CheckBox checked={catAll} indeterminate={!catAll && catSome} onChange={() => toggleCategory(cat)} />
                                  <span>全选</span>
                                </span>
                              </div>
                              {catExpanded ? (
                                <div className="odr-chip-wrap">
                                  {cat.fields.map((field) => {
                                    const isSelected = selected.includes(field.id);
                                    return (
                                      <button
                                        type="button"
                                        key={field.id}
                                        className={`odr-field-chip${isSelected ? ' is-selected' : ''}${field.locked ? ' is-locked' : ''}`}
                                        onClick={() => toggleField(field.id, field.locked)}
                                        title={field.locked ? '主键字段，默认选中' : undefined}
                                      >
                                        {field.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="odr-export-pane">
            <div className="odr-export-pane-head">已选字段（拖拽排序导出顺序）</div>
            <div className="odr-export-pane-body">
              {selectedItems.length === 0 ? (
                <div className="odr-selected-empty">请在左侧选择需要导出的字段</div>
              ) : (
                selectedItems.map((item, index) => (
                  <div
                    key={item.id}
                    className="odr-selected-row"
                    draggable
                    onDragStart={() => {
                      dragIndexRef.current = index;
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      handleDropSelected(index);
                    }}
                  >
                    <GripVertical size={14} className="odr-selected-grip" />
                    <span className="odr-selected-index">{index + 1}</span>
                    <span className="odr-selected-source-tag">{item.sourceLabel}</span>
                    <span className="odr-selected-name">{item.field.label}</span>
                    {item.field.locked ? <span className="odr-primary-tag">主键</span> : null}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={subDialog === 'save'}
        width={420}
        title="保存为模版"
        nested
        onClose={() => setSubDialog(null)}
        footer={
          <>
            <button type="button" className="odr-btn odr-btn-outline" onClick={() => setSubDialog(null)}>
              取消
            </button>
            <button type="button" className="odr-btn odr-btn-primary" onClick={saveTemplate}>
              保存
            </button>
          </>
        }
      >
        <div className="odr-form-row">
          <label>模版名称</label>
          <input
            className="odr-input"
            value={templateName}
            placeholder="请输入模版名称"
            maxLength={30}
            onChange={(event) => setTemplateName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') saveTemplate();
            }}
          />
        </div>
      </Modal>

      <Modal
        open={subDialog === 'manage'}
        width={520}
        title="管理模版"
        nested
        onClose={() => setSubDialog(null)}
        footer={
          <button type="button" className="odr-btn odr-btn-outline" onClick={() => setSubDialog(null)}>
            关闭
          </button>
        }
      >
        {templates.length === 0 ? (
          <div className="odr-template-manage-empty">暂无模版</div>
        ) : (
          <div className="odr-template-manage-table">
            <div className="odr-template-manage-row is-head">
              <span>模版名称</span>
              <span>字段数</span>
              <span>操作</span>
            </div>
            {templates.map((tpl) => (
              <div className="odr-template-manage-row" key={tpl.name}>
                <span>{tpl.name}</span>
                <span>{tpl.fields.length}</span>
                <span>
                  <button
                    type="button"
                    className="odr-link-btn"
                    onClick={() => {
                      applyTemplate(tpl);
                      setSubDialog(null);
                    }}
                  >
                    使用
                  </button>
                  <button
                    type="button"
                    className="odr-link-btn is-danger"
                    onClick={() => {
                      setTemplates((prev) => prev.filter((t) => t.name !== tpl.name));
                      toast('模版已删除');
                    }}
                  >
                    删除
                  </button>
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}

// ===== 导入物流成本 =====
export function ImportCostDialog({
  open,
  onClose,
  toast,
}: {
  open: boolean;
  onClose: () => void;
  toast: (message: string) => void;
}) {
  const [fileName, setFileName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setFileName('');
  }, [open]);

  return (
    <Modal
      open={open}
      width={400}
      title="导入物流成本"
      onClose={onClose}
      bodyClass="odr-import-body"
      footer={
        <>
          <button type="button" className="odr-btn odr-btn-outline" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="odr-btn odr-btn-primary"
            onClick={() => {
              if (!fileName) {
                toast('请选择Excel文件');
                return;
              }
              toast('导入成功');
              onClose();
            }}
          >
            导入
          </button>
        </>
      }
    >
      <div className="odr-import-row">
        <button type="button" className="odr-btn odr-btn-primary odr-import-pick" onClick={() => inputRef.current?.click()}>
          选择Excel文件
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".xls,.xlsx"
          style={{ display: 'none' }}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) setFileName(file.name);
            event.target.value = '';
          }}
        />
        {fileName ? <span className="odr-import-filename">{fileName}</span> : null}
      </div>
    </Modal>
  );
}
