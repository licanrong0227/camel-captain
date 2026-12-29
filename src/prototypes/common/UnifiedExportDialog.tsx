import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './unified-export-dialog.css';
import {
  EXPORT_FIELDS,
  EXPORT_FIELD_MAP,
  EXPORT_PAGE_CONFIGS,
  TOTAL_EXPORT_FIELD_COUNT,
  getExportPrimaryKey,
  getExportSource,
  type ExportFieldDef,
  type ExportSourceDef,
  type ExportSourcePage,
} from './unified-export-data';

export type ExportNotifyType = 'success' | 'warning' | 'error' | 'info';

export interface UnifiedExportDialogProps {
  open: boolean;
  /** 打开弹窗的页面，决定标题、提示文案、来源排序与主键字段 */
  sourcePage: ExportSourcePage;
  onClose: () => void;
  onNotify?: (type: ExportNotifyType, text: string) => void;
  /** 确认导出后触发；宿主应展示导出成功弹窗（ExportCreatedDialog），未传时回退为提示文案 */
  onExported?: () => void;
  /** 需要给标注锚点时传入，会写到弹窗根节点 data-annotation-id */
  annotationId?: string;
  initialDialog?: 'manage' | 'create-template';
  dialogToken?: number;
  /** 打开弹窗后自动选中并按此模版填充字段（如系统模板） */
  initialTemplate?: string;
}

type ExportTemplateScope = 'public' | 'sub';

const TEMPLATE_SCOPE_LABEL: Record<ExportTemplateScope, string> = {
  public: '公共',
  sub: '子账号',
};

interface ExportTemplate {
  name: string;
  scope: ExportTemplateScope;
  system?: boolean;
  fields: string[];
  headerOnly?: string[];
  labels?: Record<string, string>;
}

function resolveTemplateSelection(tpl: ExportTemplate, primaryKey: string): { selected: string[]; headerOnly: string[] } {
  const primaryName = EXPORT_FIELD_MAP[primaryKey]?.name;
  let placed = false;
  const keys: string[] = [];
  tpl.fields
    .filter((key) => EXPORT_FIELD_MAP[key])
    .forEach((key) => {
      if (EXPORT_FIELD_MAP[key].name === primaryName) {
        if (!placed) {
          keys.push(primaryKey);
          placed = true;
        }
        return;
      }
      keys.push(key);
    });
  const nextKeys = placed ? keys : [primaryKey, ...keys];
  const markKeys = (tpl.headerOnly ?? [])
    .map((key) => {
      if (nextKeys.includes(key)) return key;
      if (EXPORT_FIELD_MAP[key]?.name === primaryName && nextKeys.includes(primaryKey)) return primaryKey;
      return '';
    })
    .filter((key): key is string => !!key);
  return { selected: nextKeys, headerOnly: Array.from(new Set(markKeys)) };
}

const DEMO_TEMPLATES: ExportTemplate[] = [
  {
    name: '采购单数据导入模板',
    scope: 'public',
    system: true,
    fields: [
      '采购单跟踪|采购单号',
      '采购单跟踪|平台订单号',
      '采购单跟踪|线上产品编码',
      '采购单跟踪|SKU规格型号',
      '采购单跟踪|采购总额',
      '采购单跟踪|商品成本',
      '采购单跟踪|采购运费',
      '采购单跟踪|退款金额',
      '采购单跟踪|运费退费',
      '采购单跟踪|采购数量',
      '采购单跟踪|国内运单号',
      '采购单跟踪|采购产品规格',
      '采购单跟踪|采购渠道',
      '采购单跟踪|采购源链接',
      '采购单跟踪|供应商名称',
      '采购单跟踪|买手号',
      '采购单跟踪|采购账号',
      '采购单跟踪|备注',
    ],
  },
  {
    name: '手工采购单导入模板',
    scope: 'public',
    system: true,
    fields: [
      '采购单跟踪|采购单号',
      '采购单跟踪|平台订单号',
      '我的订单|线上产品编码',
      '我的订单|sku规格型号',
      '采购单跟踪|采购总额',
      '采购单跟踪|商品成本',
      '采购单跟踪|采购数量',
      '采购单跟踪|国内运单号',
      '采购单跟踪|采购产品规格',
      '采购单跟踪|采购渠道',
      '采购单跟踪|供应商名称',
      '我的订单|采购时间',
    ],
    headerOnly: [
      '采购单跟踪|采购单号',
      '采购单跟踪|采购总额',
      '采购单跟踪|商品成本',
      '采购单跟踪|采购数量',
      '采购单跟踪|国内运单号',
      '采购单跟踪|采购产品规格',
      '采购单跟踪|采购渠道',
      '采购单跟踪|供应商名称',
      '我的订单|采购时间',
    ],
  },
  {
    name: '采购成本模版',
    scope: 'public',
    fields: [
      '采购单跟踪|采购单号',
      '采购单跟踪|平台订单号',
      '采购单跟踪|采购渠道',
      '采购单跟踪|采购账号',
      '采购单跟踪|采购总额',
      '采购单跟踪|采购运费',
      '采购单跟踪|付款状态',
    ],
  },
  {
    name: '物流跟踪模版',
    scope: 'public',
    fields: [
      '采购单跟踪|采购单号',
      '采购单跟踪|国内运单号',
      '采购单跟踪|国内包裹状态',
      '采购单跟踪|国际运单号',
      '采购单跟踪|国际物流状态',
      '采购单跟踪|国际跟踪信息',
    ],
  },
  {
    name: '订单基础模版',
    scope: 'public',
    fields: [
      '我的订单|平台订单号',
      '我的订单|店铺名称',
      '我的订单|系统状态',
      '我的订单|平台状态',
      '我的订单|产品名称',
      '我的订单|数量',
      '我的订单|售价',
      '我的订单|销售额USD',
    ],
  },
];

const FIELD_KEYS_BY_SOURCE: Record<string, string[]> = EXPORT_FIELDS.reduce((acc, field) => {
  if (!acc[field.source]) acc[field.source] = [];
  acc[field.source].push(field.key);
  return acc;
}, {} as Record<string, string[]>);

function CaretIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M2.2 4.2L6 8l3.8-3.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
    </svg>
  );
}

function HandleIcon() {
  return (
    <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" aria-hidden="true">
      <circle cx="2.5" cy="2" r="1.2" />
      <circle cx="7.5" cy="2" r="1.2" />
      <circle cx="2.5" cy="7" r="1.2" />
      <circle cx="7.5" cy="7" r="1.2" />
      <circle cx="2.5" cy="12" r="1.2" />
      <circle cx="7.5" cy="12" r="1.2" />
    </svg>
  );
}

type CheckState = 'none' | 'checked' | 'indeterminate';

function CheckBox({
  state,
  label,
  onToggle,
}: {
  state: CheckState;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === 'indeterminate' ? 'mixed' : state === 'checked'}
      className="ued-check"
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
    >
      <span className={`ued-check-input${state === 'checked' ? ' is-checked' : state === 'indeterminate' ? ' is-indeterminate' : ''}`} />
      <span className="ued-check-label">{label}</span>
    </button>
  );
}

export default function UnifiedExportDialog({
  open,
  sourcePage,
  onClose,
  onNotify,
  onExported,
  annotationId,
  initialDialog,
  dialogToken,
  initialTemplate,
}: UnifiedExportDialogProps) {
  const config = EXPORT_PAGE_CONFIGS[sourcePage];
  const pageName = config.pageName;
  const primaryKey = getExportPrimaryKey(sourcePage);
  const title = `统一导出 - 当前来源: ${pageName}`;

  const [selected, setSelected] = useState<string[]>([primaryKey]);
  const [headerOnly, setHeaderOnly] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ [pageName]: true });
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const [templates, setTemplates] = useState<ExportTemplate[]>(DEMO_TEMPLATES);
  const [templateName, setTemplateName] = useState('');
  const [selectOpen, setSelectOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveMode, setSaveMode] = useState<'create' | 'edit'>('create');
  const [editTarget, setEditTarget] = useState('');
  const [saveName, setSaveName] = useState('');
  const [saveScope, setSaveScope] = useState<ExportTemplateScope>('public');
  const [saveError, setSaveError] = useState('');
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const dragIndexRef = useRef<number | null>(null);
  const selectRef = useRef<HTMLDivElement>(null);

  const notify = (type: ExportNotifyType, text: string) => {
    onNotify?.(type, text);
  };

  useEffect(() => {
    if (!open) return;
    const initialTpl = initialTemplate ? DEMO_TEMPLATES.find((item) => item.name === initialTemplate) : undefined;
    const resolved = initialTpl ? resolveTemplateSelection(initialTpl, primaryKey) : null;
    setSelected(resolved ? resolved.selected : [primaryKey]);
    setHeaderOnly(resolved ? resolved.headerOnly : []);
    setExpanded({ [pageName]: true });
    setCollapsedCats({});
    setTemplateName(initialTpl ? initialTpl.name : '');
    setSelectOpen(false);
    setManageOpen(false);
    setSaveOpen(false);
    setSaveMode('create');
    setEditTarget('');
    setSaveName('');
    setSaveScope('public');
    setSaveError('');
  }, [open, sourcePage, initialTemplate]);

  useEffect(() => {
    if (!open || !initialDialog) return;
    if (initialDialog === 'manage') {
      setSaveOpen(false);
      setManageOpen(true);
    } else {
      setManageOpen(false);
      setSaveMode('create');
      setSaveOpen(true);
    }
  }, [open, sourcePage, initialDialog, dialogToken]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (saveOpen) setSaveOpen(false);
      else if (manageOpen) setManageOpen(false);
      else if (selectOpen) setSelectOpen(false);
      else onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, saveOpen, manageOpen, selectOpen, onClose]);

  useEffect(() => {
    if (!selectOpen) return undefined;
    const onMouseDown = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) setSelectOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [selectOpen]);

  const orderedSources = useMemo(
    () =>
      config.sourceOrder
        .map((name) => getExportSource(name))
        .filter((src): src is ExportSourceDef => !!src),
    [config],
  );

  if (!open) return null;

  const checkState = (keys: string[]): CheckState => {
    const picked = keys.filter((key) => selected.includes(key)).length;
    if (picked === 0) return 'none';
    if (picked === keys.length) return 'checked';
    return 'indeterminate';
  };

  const toggleField = (key: string) => {
    if (key === primaryKey) return;
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    setHeaderOnly((prev) => prev.filter((k) => k !== key));
  };

  const toggleHeaderOnly = (key: string) => {
    setHeaderOnly((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const toggleKeys = (keys: string[]) => {
    const allSelected = keys.every((key) => selected.includes(key));
    if (allSelected) {
      const next = selected.filter((key) => !keys.includes(key) || key === primaryKey);
      setSelected(next);
      const keep = new Set(next);
      setHeaderOnly((marks) => marks.filter((key) => keep.has(key)));
    } else {
      setSelected((prev) => [...prev, ...keys.filter((key) => !prev.includes(key))]);
    }
  };

  const applyTemplate = (name: string) => {
    const tpl = templates.find((item) => item.name === name);
    if (!tpl) return;
    const resolved = resolveTemplateSelection(tpl, primaryKey);
    setSelected(resolved.selected);
    setHeaderOnly(resolved.headerOnly);
    setTemplateName(name);
  };

  const openCreateTemplate = () => {
    if (selected.length === 0) {
      notify('warning', '请至少选择一个导出字段');
      return;
    }
    setSaveMode('create');
    setEditTarget('');
    setSaveName('');
    setSaveScope('public');
    setSaveError('');
    setSaveOpen(true);
  };

  const openEditTemplate = (name: string) => {
    const tpl = templates.find((item) => item.name === name);
    if (tpl?.system) return;
    setSaveMode('edit');
    setEditTarget(name);
    setSaveName(name);
    setSaveScope(tpl?.scope ?? 'public');
    setSaveError('');
    setSaveOpen(true);
  };

  const saveSelectedTemplate = () => {
    if (!templateName) return;
    const target = templates.find((item) => item.name === templateName);
    if (target?.system) return;
    setTemplates((prev) =>
      prev.map((item) =>
        item.name === templateName
          ? { ...item, fields: selected.slice(), headerOnly: headerOnly.filter((key) => selected.includes(key)) }
          : item,
      ),
    );
    notify('success', '模版已更新');
  };

  const confirmNameDialog = () => {
    const name = saveName.trim();
    if (!name) {
      setSaveError('请输入模版名称');
      return;
    }
    if (templates.some((item) => item.name === name && (saveMode === 'create' || item.name !== editTarget))) {
      setSaveError('模版名称已存在');
      return;
    }
    if (saveMode === 'create') {
      setTemplates((prev) => [
        ...prev,
        {
          name,
          scope: saveScope,
          fields: selected.slice(),
          headerOnly: headerOnly.filter((key) => selected.includes(key)),
        },
      ]);
      setTemplateName(name);
      setSaveOpen(false);
      notify('success', '模版创建成功');
      return;
    }
    setTemplates((prev) =>
      prev.map((item) => (item.name === editTarget ? { ...item, name, scope: saveScope } : item)),
    );
    if (templateName === editTarget) setTemplateName(name);
    setSaveOpen(false);
    notify('success', '模版已修改');
  };

  const deleteTemplate = (name: string) => {
    const target = templates.find((item) => item.name === name);
    if (target?.system) return;
    setTemplates((prev) => prev.filter((item) => item.name !== name));
    if (templateName === name) setTemplateName('');
    notify('success', '模版已删除');
  };

  const confirmExport = () => {
    if (selected.length === 0) {
      notify('warning', '请至少选择一个导出字段');
      return;
    }
    onClose();
    if (onExported) onExported();
    else notify('success', '导出任务已创建，可前往任务管理器查看并下载');
  };

  const toggleSource = (name: string) => {
    setExpanded((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const toggleCategory = (key: string) => {
    setCollapsedCats((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const moveSelected = (from: number, to: number) => {
    if (from === to) return;
    setSelected((prev) => {
      const next = prev.slice();
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const renderChip = (key: string, name: string) => {
    const active = selected.includes(key);
    const locked = key === primaryKey;
    return (
      <button
        key={key}
        type="button"
        className={`ued-tag${active ? ' is-selected' : ''}${locked ? ' is-locked' : ''}`}
        aria-pressed={active}
        aria-disabled={locked}
        onClick={() => toggleField(key)}
      >
        {name}
      </button>
    );
  };

  const activeTemplate = templateName ? templates.find((item) => item.name === templateName) : undefined;
  const fieldLabel = (key: string, field: ExportFieldDef) => activeTemplate?.labels?.[key] || field.name;

  const dialogEl = (
    <div
      className="ued-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="ued-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        {...(annotationId ? { 'data-annotation-id': annotationId } : {})}
      >
        <div className="ued-header">
          <span className="ued-title">{title}</span>
          <button type="button" className="ued-close" aria-label="关闭" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div className="ued-body">
          <div className="ued-alert">
            <span className="ued-alert-icon" aria-hidden="true">!</span>
            <span className="ued-alert-text">
              导出将以 <b>{pageName}</b> 的当前筛选条件为准
            </span>
          </div>

          <div className="ued-toolbar">
            <div className={`ued-select${selectOpen ? ' is-open' : ''}${templateName ? ' has-value' : ''}`} ref={selectRef}>
              <button
                type="button"
                className={`ued-select-input${templateName ? '' : ' is-placeholder'}`}
                aria-haspopup="listbox"
                aria-expanded={selectOpen}
                onClick={() => setSelectOpen((prev) => !prev)}
              >
                {templateName || '-- 选择模版快速填充 --'}
              </button>
              {templateName ? (
                <button
                  type="button"
                  className="ued-select-clear"
                  aria-label="清空已选模版"
                  title="清空"
                  onClick={(event) => {
                    event.stopPropagation();
                    setTemplateName('');
                    setSelectOpen(false);
                  }}
                >
                  <ClearIcon />
                </button>
              ) : null}
              <span className="ued-select-caret" aria-hidden="true">
                <CaretIcon />
              </span>
              {selectOpen ? (
                <div className="ued-select-menu" role="listbox" aria-label="导出模版">
                  {templates.length === 0 ? (
                    <div className="ued-select-empty">无数据</div>
                  ) : (
                    templates.map((tpl) => (
                      <button
                        key={tpl.name}
                        type="button"
                        role="option"
                        aria-selected={templateName === tpl.name}
                        className={`ued-select-option${templateName === tpl.name ? ' is-active' : ''}`}
                        onClick={() => {
                          applyTemplate(tpl.name);
                          setSelectOpen(false);
                        }}
                      >
                        <span className="ued-option-name">{tpl.name}</span>
                        {tpl.system ? <span className="ued-system-tag">系统模板</span> : null}
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>
            <button type="button" className="ued-link" onClick={openCreateTemplate}>
              创建模版
            </button>
            <button type="button" className="ued-link" onClick={() => setManageOpen(true)}>
              管理模版
            </button>
            {templateName && !templates.find((item) => item.name === templateName)?.system ? (
              <button type="button" className="ued-link" onClick={saveSelectedTemplate}>
                保存模版
              </button>
            ) : null}
          </div>

          <div className="ued-panes">
            <div className="ued-pane">
              <div className="ued-pane-title" data-annotation-id="export-field-renames">可选字段（按来源分组）</div>
              <div className="ued-pane-content">
                {orderedSources.map((src) => {
                  const isCurrent = src.name === pageName;
                  const isOpen = !!expanded[src.name];
                  const sourceKeys = FIELD_KEYS_BY_SOURCE[src.name] ?? [];
                  const isFlat = src.groups.length === 1 && !src.groups[0].title;
                  return (
                    <div className="ued-group" key={src.name}>
                      <div className="ued-group-head" onClick={() => toggleSource(src.name)}>
                        <div className="ued-group-meta">
                          <span className={`ued-arrow${isOpen ? '' : ' is-collapsed'}`} aria-hidden="true">
                            <CaretIcon />
                          </span>
                          <span className="ued-source-name">{src.name}</span>
                          {isCurrent ? <span className="ued-badge">当前页</span> : null}
                          <span className="ued-count">{sourceKeys.length} 字段</span>
                        </div>
                        <CheckBox state={checkState(sourceKeys)} label="全选" onToggle={() => toggleKeys(sourceKeys)} />
                      </div>
                      {isOpen ? (
                        isFlat ? (
                          <div className="ued-group-body">
                            <div className="ued-tags">{src.groups[0].fields.map((name) => renderChip(`${src.name}|${name}`, name))}</div>
                          </div>
                        ) : (
                          <div className="ued-group-body">
                            <div className="ued-cats">
                              {src.groups.map((group, groupIndex) => {
                                const catKey = `${src.name}|${groupIndex}`;
                                const catOpen = !collapsedCats[catKey];
                                const keys = group.fields.map((name) => `${src.name}|${name}`);
                                return (
                                  <div className="ued-category" key={`${catKey}|${group.title}`}>
                                    <div className="ued-category-head" onClick={() => toggleCategory(catKey)}>
                                      <div className="ued-group-meta">
                                        <span className={`ued-arrow ued-arrow--tree${catOpen ? '' : ' is-collapsed'}`} aria-hidden="true">
                                          <CaretIcon />
                                        </span>
                                        <span className="ued-category-name">{group.title}</span>
                                        <span className="ued-count">{keys.length} 字段</span>
                                      </div>
                                      <CheckBox state={checkState(keys)} label="全选" onToggle={() => toggleKeys(keys)} />
                                    </div>
                                    {catOpen ? (
                                      <div className="ued-tags">{group.fields.map((name) => renderChip(`${src.name}|${name}`, name))}</div>
                                    ) : null}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="ued-pane">
              <div className="ued-pane-title">
                <span>已选字段（拖拽排序导出顺序）</span>
                <span className="ued-pane-hint">标记「仅表头」的字段只导出表头，不导出数据</span>
              </div>
              <div className="ued-pane-content">
                {selected.length === 0 ? (
                  <div className="ued-empty">请从左侧选择需要导出的字段</div>
                ) : (
                  selected.map((key, index) => {
                    const field: ExportFieldDef | undefined = EXPORT_FIELD_MAP[key];
                    if (!field) return null;
                    const isPrimary = key === primaryKey;
                    const isHeaderOnly = headerOnly.includes(key);
                    return (
                      <div
                        key={key}
                        className={`ued-selected${draggingKey === key ? ' is-dragging' : ''}${isHeaderOnly ? ' is-header-only' : ''}`}
                        draggable
                        onDragStart={(event) => {
                          dragIndexRef.current = index;
                          setDraggingKey(key);
                          event.dataTransfer.effectAllowed = 'move';
                          try {
                            event.dataTransfer.setData('text/plain', key);
                          } catch {
                            // 某些环境不支持 setData
                          }
                        }}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => {
                          event.preventDefault();
                          const from = dragIndexRef.current;
                          dragIndexRef.current = null;
                          setDraggingKey(null);
                          if (from !== null) moveSelected(from, index);
                        }}
                        onDragEnd={() => {
                          dragIndexRef.current = null;
                          setDraggingKey(null);
                        }}
                      >
                        <span className="ued-handle" aria-hidden="true">
                          <HandleIcon />
                        </span>
                        <span className="ued-index">{index + 1}</span>
                        <span className="ued-selected-source">{field.source}</span>
                        <span className="ued-selected-name">{fieldLabel(key, field)}</span>
                        <button
                          type="button"
                          className={`ued-header-only${isHeaderOnly ? ' is-active' : ''}`}
                          aria-pressed={isHeaderOnly}
                          title={isHeaderOnly ? '已标记仅导出表头，点击取消' : '标记后只导出表头，不导出数据'}
                          onClick={(event) => {
                            event.stopPropagation();
                            toggleHeaderOnly(key);
                          }}
                        >
                          仅表头
                        </button>
                        {isPrimary ? (
                          <span className="ued-primary-tag">主键</span>
                        ) : (
                          <button
                            type="button"
                            className="ued-remove"
                            title="移除"
                            aria-label={`移除 ${fieldLabel(key, field)}`}
                            onClick={() => toggleField(key)}
                          >
                            <ClearIcon />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="ued-footer">
          <span className="ued-footer-count">
            已选 {selected.length} / {TOTAL_EXPORT_FIELD_COUNT} 个字段
            {headerOnly.length > 0 ? `（其中 ${headerOnly.filter((key) => selected.includes(key)).length} 个仅导出表头）` : ''}
          </span>
          <div className="ued-footer-actions">
            <button type="button" className="ued-btn" onClick={onClose}>
              取消
            </button>
            <button type="button" className="ued-btn ued-btn--success" onClick={confirmExport}>
              确认导出
            </button>
          </div>
        </div>
      </div>

      {manageOpen ? (
        <div
          className="ued-manage-layer"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setManageOpen(false);
          }}
        >
          <div className="ued-manage-dialog" role="dialog" aria-modal="true" aria-label="管理模版">
            <div className="ued-header">
              <span className="ued-title">管理模版</span>
              <button type="button" className="ued-close" aria-label="关闭" onClick={() => setManageOpen(false)}>
                <CloseIcon />
              </button>
            </div>
            <div className="ued-body">
              <div className="ued-manage-table">
                <table>
                  <colgroup>
                    <col style={{ width: '300px' }} />
                    <col style={{ width: '100px' }} />
                    <col style={{ width: '132px' }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th className="ued-th ued-th--name">模版名称</th>
                      <th className="ued-th ued-th--scope">模板类型</th>
                      <th className="ued-th ued-th--op">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {templates.length === 0 ? (
                      <tr>
                        <td className="ued-td-empty" colSpan={3}>
                          暂无模版
                        </td>
                      </tr>
                    ) : (
                      templates.map((tpl) => (
                        <tr className="ued-manage-row" key={tpl.name}>
                          <td className="ued-td ued-td--name" title={tpl.name}>
                            <span className="ued-name-wrap">
                              <span className="ued-name-text">{tpl.name}</span>
                              {tpl.system ? <span className="ued-system-tag">系统模板</span> : null}
                            </span>
                          </td>
                          <td className="ued-td ued-td--scope">{TEMPLATE_SCOPE_LABEL[tpl.scope]}</td>
                          <td className="ued-td ued-td--op">
                            {tpl.system ? (
                              <span className="ued-op-disabled">-</span>
                            ) : (
                              <>
                                <button type="button" className="ued-op ued-op--edit" onClick={() => openEditTemplate(tpl.name)}>
                                  编辑
                                </button>
                                <button type="button" className="ued-op ued-op--del" onClick={() => deleteTemplate(tpl.name)}>
                                  删除
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="ued-manage-footer">
              <button type="button" className="ued-btn" onClick={() => setManageOpen(false)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {saveOpen ? (
        <div
          className="ued-manage-layer"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSaveOpen(false);
          }}
        >
          <div
            className="ued-manage-dialog ued-save-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={saveMode === 'edit' ? '编辑模版' : '创建模版'}
          >
            <div className="ued-header">
              <span className="ued-title">{saveMode === 'edit' ? '编辑模版' : '创建模版'}</span>
              <button type="button" className="ued-close" aria-label="关闭" onClick={() => setSaveOpen(false)}>
                <CloseIcon />
              </button>
            </div>
            <div className="ued-body">
              <div className="ued-save-field">
                <label className="ued-save-label" htmlFor="ued-save-name">模版名称</label>
                <input
                  id="ued-save-name"
                  type="text"
                  className={`ued-save-input${saveError ? ' is-error' : ''}`}
                  placeholder="请输入模版名称"
                  maxLength={30}
                  autoFocus
                  value={saveName}
                  onChange={(event) => {
                    setSaveName(event.target.value);
                    if (saveError) setSaveError('');
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') confirmNameDialog();
                  }}
                />
              </div>
              {saveError ? <div className="ued-save-error">{saveError}</div> : null}
              <div className="ued-save-field ued-save-field--scope">
                <span className="ued-save-label">模板类型</span>
                <div className="ued-scope-options" role="radiogroup" aria-label="模版类型">
                  {(['public', 'sub'] as ExportTemplateScope[]).map((scope) => (
                    <button
                      key={scope}
                      type="button"
                      role="radio"
                      aria-checked={saveScope === scope}
                      className={`ued-scope-option${saveScope === scope ? ' is-active' : ''}`}
                      onClick={() => setSaveScope(scope)}
                    >
                      {TEMPLATE_SCOPE_LABEL[scope]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="ued-scope-hint">
                <div>① 公共：所有子账号可见</div>
                <div>② 子账号：仅当前子账号可见</div>
              </div>
            </div>
            <div className="ued-manage-footer">
              <button type="button" className="ued-btn" onClick={() => setSaveOpen(false)}>
                取消
              </button>
              <button type="button" className="ued-btn ued-btn--primary" onClick={confirmNameDialog}>
                确定
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(dialogEl, document.body) : dialogEl;
}
