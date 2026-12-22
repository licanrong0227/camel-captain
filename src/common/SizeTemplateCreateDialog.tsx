import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, X } from 'lucide-react';
import './size-template-create.css';

export type SizeTemplateCreated = {
  templateName: string;
  className: string;
};

type ColSpec = {
  id: string;
  name: string;
  unit: string;
  required?: boolean;
  range?: boolean;
};

type RowSpec = { id: string; name: string };

type SizeClassDef = {
  id: string;
  name: string;
  cols: ColSpec[];
  rows: RowSpec[];
  base: Record<string, number>;
  step: number;
};

type CellValue = { val1: string; val2: string };

const namedRows = (prefix: string, names: string[]): RowSpec[] =>
  names.map((name, index) => ({ id: `${prefix}-${index}`, name }));

const TOP_CLASS: SizeClassDef = {
  id: 'top',
  name: '上装',
  cols: [
    { id: 'bust', name: '胸围', unit: 'cm', required: true, range: true },
    { id: 'length', name: '衣长', unit: 'cm', required: true },
    { id: 'shoulder', name: '肩宽', unit: 'cm' },
    { id: 'sleeve', name: '袖长', unit: 'cm' },
  ],
  rows: namedRows('top', ['S', 'M', 'L', 'XL', '2XL', '3XL']),
  base: { 胸围: 88, 衣长: 66, 肩宽: 42, 袖长: 20 },
  step: 2,
};

const PANTS_CLASS: SizeClassDef = {
  id: 'pants',
  name: '裤子',
  cols: [
    { id: 'waist', name: '腰围', unit: 'cm', required: true },
    { id: 'hip', name: '臀围', unit: 'cm', required: true },
    { id: 'pantsLength', name: '裤长', unit: 'cm' },
  ],
  rows: namedRows('pants', ['28', '29', '30', '31', '32', '33']),
  base: { 腰围: 72, 臀围: 96, 裤长: 100 },
  step: 2,
};

const SHOE_CLASS: SizeClassDef = {
  id: 'shoes',
  name: '运动鞋',
  cols: [
    { id: 'footLength', name: '脚长', unit: 'mm', required: true },
    { id: 'footWidth', name: '脚宽', unit: 'mm' },
  ],
  rows: namedRows('shoe', ['35', '36', '37', '38', '39', '40']),
  base: { 脚长: 225, 脚宽: 90 },
  step: 5,
};

const BAG_CLASS: SizeClassDef = {
  id: 'bag',
  name: '箱包',
  cols: [
    { id: 'bagLength', name: '长', unit: 'cm', required: true },
    { id: 'bagWidth', name: '宽', unit: 'cm', required: true },
    { id: 'bagHeight', name: '高', unit: 'cm' },
  ],
  rows: namedRows('bag', ['均码', '小号', '中号', '大号']),
  base: { 长: 40, 宽: 30, 高: 15 },
  step: 2,
};

const PHONE_CLASS: SizeClassDef = {
  id: 'phone',
  name: '手机',
  cols: [
    { id: 'phoneLength', name: '长', unit: 'mm', required: true },
    { id: 'phoneWidth', name: '宽', unit: 'mm', required: true },
    { id: 'phoneThickness', name: '厚', unit: 'mm' },
  ],
  rows: namedRows('phone', ['均码']),
  base: { 长: 160, 宽: 75, 厚: 8 },
  step: 1,
};

function classesFor(categoryName: string): SizeClassDef[] {
  if (/手机/.test(categoryName)) return [PHONE_CLASS];
  if (/鞋/.test(categoryName)) return [SHOE_CLASS];
  if (/包/.test(categoryName)) return [BAG_CLASS];
  return [TOP_CLASS, PANTS_CLASS];
}

function requiredColIds(cls: SizeClassDef): string[] {
  return cls.cols.filter((col) => col.required).map((col) => col.id);
}

function defaultRowIds(cls: SizeClassDef): string[] {
  return cls.rows.slice(0, 3).map((row) => row.id);
}

function seedValues(cls: SizeClassDef, colIds: string[], rowIds: string[]): Record<string, CellValue> {
  const values: Record<string, CellValue> = {};
  const rows = cls.rows.filter((row) => rowIds.includes(row.id));
  const cols = cls.cols.filter((col) => colIds.includes(col.id));
  rows.forEach((row, rowIndex) => {
    cols.forEach((col) => {
      const base = cls.base[col.name] ?? 10;
      const value = base + rowIndex * cls.step;
      values[`${row.id}|${col.id}`] = {
        val1: String(value),
        val2: col.range ? String(value + 2) : '',
      };
    });
  });
  return values;
}

const isCellNumber = (value: string) => /^\d+(\.\d{1,2})?$/.test(value.trim());

export default function SizeTemplateCreateDialog({
  open,
  shopName,
  categoryName,
  onClose,
  onCreate,
}: {
  open: boolean;
  shopName: string;
  categoryName: string;
  onClose: () => void;
  onCreate: (created: SizeTemplateCreated) => void;
}) {
  const classes = useMemo(() => classesFor(categoryName), [categoryName]);
  const [classId, setClassId] = useState(classes[0].id);
  const [classOpen, setClassOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [errorStart, setErrorStart] = useState('');
  const [errorEnd, setErrorEnd] = useState('');
  const [colIds, setColIds] = useState<string[]>(requiredColIds(classes[0]));
  const [rowIds, setRowIds] = useState<string[]>(defaultRowIds(classes[0]));
  const [customRows, setCustomRows] = useState<RowSpec[]>([]);
  const [customAdding, setCustomAdding] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customError, setCustomError] = useState('');
  const [values, setValues] = useState<Record<string, CellValue>>(() =>
    seedValues(classes[0], requiredColIds(classes[0]), defaultRowIds(classes[0])),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [cellErrors, setCellErrors] = useState<Record<string, string>>({});

  const cls = classes.find((item) => item.id === classId) ?? classes[0];

  useEffect(() => {
    if (!open) return;
    const first = classes[0];
    setClassId(first.id);
    setClassOpen(false);
    setTemplateName('');
    setErrorStart('');
    setErrorEnd('');
    setColIds(requiredColIds(first));
    setRowIds(defaultRowIds(first));
    setCustomRows([]);
    setCustomAdding(false);
    setCustomName('');
    setCustomError('');
    setValues(seedValues(first, requiredColIds(first), defaultRowIds(first)));
    setErrors({});
    setCellErrors({});
  }, [open, classes]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const visibleRows: RowSpec[] = [
    ...cls.rows.filter((row) => rowIds.includes(row.id)),
    ...customRows,
  ];
  const visibleCols = cls.cols.filter((col) => colIds.includes(col.id));
  const customIds = new Set(customRows.map((row) => row.id));

  const chooseClass = (next: SizeClassDef) => {
    const nextColIds = requiredColIds(next);
    const nextRowIds = defaultRowIds(next);
    setClassId(next.id);
    setClassOpen(false);
    setColIds(nextColIds);
    setRowIds(nextRowIds);
    setCustomRows([]);
    setValues(seedValues(next, nextColIds, nextRowIds));
    setErrors({});
    setCellErrors({});
  };

  const toggleCol = (col: ColSpec) => {
    if (col.required) return;
    setColIds((prev) => (
      prev.includes(col.id) ? prev.filter((id) => id !== col.id) : [...prev, col.id]
    ));
    setErrors({});
  };

  const toggleRow = (row: RowSpec) => {
    setRowIds((prev) => (
      prev.includes(row.id) ? prev.filter((id) => id !== row.id) : [...prev, row.id]
    ));
    setErrors({});
  };

  const addCustom = () => {
    const name = customName.trim();
    if (!name) {
      setCustomError('请输入自定义尺码名称');
      return;
    }
    const existing = [...cls.rows, ...customRows].map((row) => row.name.toLowerCase());
    if (existing.includes(name.toLowerCase())) {
      setCustomError('自定义尺码不能与已有尺码重复');
      return;
    }
    setCustomRows((prev) => [...prev, { id: `custom-${Date.now()}`, name }]);
    setCustomName('');
    setCustomAdding(false);
    setCustomError('');
  };

  const removeCustom = (row: RowSpec) => {
    setCustomRows((prev) => prev.filter((item) => item.id !== row.id));
    setValues((prev) => {
      const next: Record<string, CellValue> = {};
      Object.entries(prev).forEach(([key, cell]) => {
        if (!key.startsWith(`${row.id}|`)) next[key] = cell;
      });
      return next;
    });
    setCellErrors({});
  };

  const setCell = (key: string, field: 'val1' | 'val2', value: string) => {
    setValues((prev) => {
      const current = prev[key] ?? { val1: '', val2: '' };
      return { ...prev, [key]: { ...current, [field]: value } };
    });
    if (cellErrors[key]) {
      const next = { ...cellErrors };
      delete next[key];
      setCellErrors(next);
    }
  };

  const submit = () => {
    const nextErrors: Record<string, string> = {};
    const nextCellErrors: Record<string, string> = {};
    const name = templateName.trim();
    if (!name) nextErrors.name = '请输入模板名称';

    const start = errorStart.trim();
    const end = errorEnd.trim();
    if (start || end) {
      if (!start || !end) {
        nextErrors.error = '尺码误差的起始值和结束值需同时填写';
      } else if (!isCellNumber(start) || !isCellNumber(end)) {
        nextErrors.error = '尺码误差请输入 0~5 的数字';
      } else if (Number(start) < 0 || Number(start) > 5 || Number(end) < 0 || Number(end) > 5) {
        nextErrors.error = '尺码误差需在 0~5 之间';
      } else if (Number(start) > Number(end)) {
        nextErrors.error = '起始值不能大于结束值';
      }
    }

    if (visibleRows.length === 0) nextErrors.rows = '请至少选择一个尺码';

    visibleRows.forEach((row) => {
      visibleCols.forEach((col) => {
        const key = `${row.id}|${col.id}`;
        const cell = values[key] ?? { val1: '', val2: '' };
        const val1 = cell.val1.trim();
        const val2 = col.range ? cell.val2.trim() : '';
        if (!isCellNumber(val1) || (col.range && !isCellNumber(val2))) {
          nextCellErrors[key] = '请填写数值';
        } else if (col.range && Number(val2) < Number(val1)) {
          nextCellErrors[key] = '结束值应不小于起始值';
        }
      });
    });

    setErrors(nextErrors);
    setCellErrors(nextCellErrors);
    if (
      Object.keys(nextErrors).length > 0
      || Object.keys(nextCellErrors).length > 0
    ) {
      return;
    }

    onCreate({ templateName: name, className: cls.name });
  };

  return createPortal(
    <div className="stc-mask">
      <div className="stc-dialog" role="dialog" aria-modal="true" aria-label="新建尺码模板">
        <header className="stc-head">
          <h3 className="stc-title">新建尺码模板</h3>
          <button type="button" className="stc-close" aria-label="关闭" onClick={onClose}>
            <X size={16} />
          </button>
        </header>

        <div className="stc-body">
          <section className="stc-card">
            <div className="stc-card__title">基础信息</div>
            <div className="stc-form">
              <div className="stc-field">
                <span className="stc-label is-required">店铺</span>
                <span className="stc-content">
                  <input className="stc-input" value={shopName} disabled aria-label="店铺" />
                </span>
              </div>
              <div className="stc-field">
                <span className="stc-label is-required">发布类目</span>
                <span className="stc-content">
                  <input className="stc-input" value={categoryName} disabled aria-label="发布类目" />
                </span>
              </div>
              <div className="stc-field">
                <span className="stc-label is-required">尺码表类型</span>
                <span className="stc-content">
                  <span className={classOpen ? 'stc-select is-open' : 'stc-select'}>
                    <button
                      type="button"
                      className="stc-select__trigger"
                      aria-haspopup="listbox"
                      aria-expanded={classOpen}
                      onClick={() => setClassOpen((prev) => !prev)}
                    >
                      {cls.name}
                      <ChevronDown size={12} />
                    </button>
                    {classOpen && (
                      <>
                        <span className="stc-select__catcher" onClick={() => setClassOpen(false)} />
                        <div className="stc-select__panel" role="listbox">
                          {classes.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={item.id === cls.id}
                              className={`stc-select__opt${item.id === cls.id ? ' is-active' : ''}`}
                              onClick={() => chooseClass(item)}
                            >
                              {item.name}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </span>
                </span>
              </div>
              <div className="stc-field">
                <span className="stc-label is-required">模板名称</span>
                <span className="stc-content">
                  <input
                    className={`stc-input${errors.name ? ' is-error' : ''}`}
                    placeholder="请输入模板名称"
                    maxLength={40}
                    value={templateName}
                    onChange={(event) => {
                      setTemplateName(event.target.value);
                      if (errors.name) setErrors(({ name: _name, ...rest }) => rest);
                    }}
                  />
                  {errors.name && <span className="stc-error">{errors.name}</span>}
                </span>
              </div>
              <div className="stc-field stc-field--full">
                <span className="stc-label">尺码误差</span>
                <span className="stc-content">
                  <input
                    className={`stc-input stc-input--num${errors.error ? ' is-error' : ''}`}
                    placeholder="起始值"
                    inputMode="decimal"
                    value={errorStart}
                    onChange={(event) => setErrorStart(event.target.value)}
                  />
                  <span className="stc-sep">~</span>
                  <input
                    className={`stc-input stc-input--num${errors.error ? ' is-error' : ''}`}
                    placeholder="结束值"
                    inputMode="decimal"
                    value={errorEnd}
                    onChange={(event) => setErrorEnd(event.target.value)}
                  />
                  <span className="stc-inline-hint">选填，范围 0~5</span>
                  {errors.error && <span className="stc-error">{errors.error}</span>}
                </span>
              </div>
            </div>
          </section>

          <section className="stc-card">
            <div className="stc-card__title">
              尺码表结构
              <span className="stc-card__hint">必填测量项由类目尺码表固定，不可取消</span>
            </div>
            <div className="stc-chips-block">
              <div className="stc-chips-label">测量项（列）</div>
              <div className="stc-chips">
                {cls.cols.map((col) => {
                  const on = colIds.includes(col.id);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      className={`stc-chip${on ? ' is-on' : ''}${col.required ? ' is-locked' : ''}`}
                      onClick={() => toggleCol(col)}
                    >
                      <span className="stc-chip__tick">{on ? '✓' : '+'}</span>
                      {col.name}
                      {col.range && <em className="stc-chip__tag">区间</em>}
                      {col.required && <b className="stc-chip__req">*</b>}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="stc-chips-block">
              <div className="stc-chips-label">尺码（行）</div>
              <div className="stc-chips">
                {cls.rows.map((row) => {
                  const on = rowIds.includes(row.id);
                  return (
                    <button
                      key={row.id}
                      type="button"
                      className={`stc-chip${on ? ' is-on' : ''}`}
                      onClick={() => toggleRow(row)}
                    >
                      <span className="stc-chip__tick">{on ? '✓' : '+'}</span>
                      {row.name}
                    </button>
                  );
                })}
                {customRows.map((row) => (
                  <span key={row.id} className="stc-chip is-on is-custom">
                    {row.name}
                    <span className="stc-chip__tag">自定义</span>
                    <button
                      type="button"
                      className="stc-chip__x"
                      aria-label={`删除${row.name}`}
                      onClick={() => removeCustom(row)}
                    >
                      ×
                    </button>
                  </span>
                ))}
                {!customAdding && (
                  <button
                    type="button"
                    className="stc-chip stc-chip--add"
                    onClick={() => setCustomAdding(true)}
                  >
                    ＋ 自定义尺码
                  </button>
                )}
              </div>
              {customAdding && (
                <div className="stc-custom-form">
                  <div className="stc-custom-row">
                    <input
                      className={`stc-input stc-input--num${customError ? ' is-error' : ''}`}
                      placeholder="如 4XL"
                      autoFocus
                      value={customName}
                      onChange={(event) => {
                        setCustomName(event.target.value);
                        if (customError) setCustomError('');
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          addCustom();
                        }
                      }}
                    />
                    <button type="button" className="stc-btn stc-btn--primary stc-btn--sm" onClick={addCustom}>
                      添加
                    </button>
                    <button
                      type="button"
                      className="stc-btn stc-btn--sm"
                      onClick={() => {
                        setCustomAdding(false);
                        setCustomName('');
                        setCustomError('');
                      }}
                    >
                      取消
                    </button>
                  </div>
                  {customError && <span className="stc-error">{customError}</span>}
                </div>
              )}
              {errors.rows && <span className="stc-error">{errors.rows}</span>}
            </div>
          </section>

          <section className="stc-card">
            <div className="stc-card__title">
              尺码表
              <span className="stc-card__hint">数值最多两位小数；区间列需填写起止值</span>
            </div>
            <div className="stc-table-wrap">
              <table className="stc-table">
                <thead>
                  <tr>
                    <th>尺码</th>
                    {visibleCols.map((col) => (
                      <th key={col.id}>
                        {col.name}
                        {col.required && <b className="stc-chip__req">*</b>}
                        <span className="stc-table__sub">{col.range ? '区间值' : `单值 ${col.unit}`}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.length === 0 || visibleCols.length === 0 ? (
                    <tr>
                      <td colSpan={visibleCols.length + 1}>
                        <div className="stc-empty">请先选择测量项和尺码</div>
                      </td>
                    </tr>
                  ) : visibleRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        {row.name}
                        {customIds.has(row.id) && <span className="stc-custom-tag">自定义</span>}
                      </td>
                      {visibleCols.map((col) => {
                        const key = `${row.id}|${col.id}`;
                        const cell = values[key] ?? { val1: '', val2: '' };
                        return (
                          <td key={col.id}>
                            {col.range ? (
                              <span className="stc-cell-pair">
                                <input
                                  className={`stc-cell${cellErrors[key] ? ' is-error' : ''}`}
                                  inputMode="decimal"
                                  aria-label={`${row.name}${col.name}起始值`}
                                  value={cell.val1}
                                  onChange={(event) => setCell(key, 'val1', event.target.value)}
                                />
                                <span>~</span>
                                <input
                                  className={`stc-cell${cellErrors[key] ? ' is-error' : ''}`}
                                  inputMode="decimal"
                                  aria-label={`${row.name}${col.name}结束值`}
                                  value={cell.val2}
                                  onChange={(event) => setCell(key, 'val2', event.target.value)}
                                />
                              </span>
                            ) : (
                              <input
                                className={`stc-cell${cellErrors[key] ? ' is-error' : ''}`}
                                inputMode="decimal"
                                aria-label={`${row.name}${col.name}`}
                                value={cell.val1}
                                onChange={(event) => setCell(key, 'val1', event.target.value)}
                              />
                            )}
                            {cellErrors[key] && <span className="stc-cell-error">{cellErrors[key]}</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {Object.keys(cellErrors).length > 0 && (
              <div className="stc-error stc-error--block">尺码表存在未填写或格式错误的单元格，请检查标红项</div>
            )}
          </section>
        </div>

        <footer className="stc-foot">
          <button type="button" className="stc-btn" onClick={onClose}>取消</button>
          <button type="button" className="stc-btn stc-btn--primary" onClick={submit}>创建模板</button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
