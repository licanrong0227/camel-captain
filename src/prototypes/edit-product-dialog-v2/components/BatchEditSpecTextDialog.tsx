/**
 * 批量编辑规格值弹窗：按线上「批量编辑文本」还原的五种批量改值方式。
 */

import React, { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import './batch-edit-spec-text.css';

export type BatchTextSpecKey = 'color' | 'option';

export type AppendPart = {
  position: 'prefix' | 'suffix';
  kind: 'custom' | 'seq';
  text: string;
  start: number;
};

export type BatchTextPayload =
  | { mode: 'trim'; scopes: BatchTextSpecKey[] }
  | { mode: 'delete'; scopes: BatchTextSpecKey[]; keywords: string[] }
  | { mode: 'replace'; scopes: BatchTextSpecKey[]; rules: { from: string; to: string }[] }
  | { mode: 'append'; scopes: BatchTextSpecKey[]; parts: AppendPart[] }
  | { mode: 'clear'; scopes: BatchTextSpecKey[] };

type Mode = BatchTextPayload['mode'];
type Rule = { from: string; to: string };

type AppendSide = {
  on: boolean;
  kind: 'custom' | 'seq';
  text: string;
  start: string;
};

const MODE_LIST: { mode: Mode; label: string }[] = [
  { mode: 'trim', label: '删除超出的字符' },
  { mode: 'delete', label: '删除名称中的' },
  { mode: 'replace', label: '查找替换' },
  { mode: 'append', label: '追加文本' },
  { mode: 'clear', label: '清空规格属性名称' },
];

function AppendSideField({
  title,
  side,
  onChange,
}: {
  title: string;
  side: AppendSide;
  onChange: (next: AppendSide) => void;
}) {
  return (
    <div className="bv-append-side">
      <div className="bv-append-row">
        <label className={side.on ? 'bv-check is-checked' : 'bv-check'}>
          <input type="checkbox" checked={side.on} onChange={() => onChange({ ...side, on: !side.on })} />
          <span className="bv-check__box" />
          <span className="bv-check__label">{title}</span>
        </label>
      </div>
      {side.on && (
        <>
          <div className="bv-append-row bv-append-row--indent">
            <label className={side.kind === 'custom' ? 'bv-radio is-checked' : 'bv-radio'}>
              <input
                type="radio"
                name={`bv-append-${title}`}
                checked={side.kind === 'custom'}
                onChange={() => onChange({ ...side, kind: 'custom' })}
              />
              <span className="bv-radio__dot" />
              <span className="bv-radio__label">自定义</span>
            </label>
            <label className={side.kind === 'seq' ? 'bv-radio is-checked' : 'bv-radio'}>
              <input
                type="radio"
                name={`bv-append-${title}`}
                checked={side.kind === 'seq'}
                onChange={() => onChange({ ...side, kind: 'seq' })}
              />
              <span className="bv-radio__dot" />
              <span className="bv-radio__label">自增长</span>
            </label>
          </div>
          <div className="bv-append-row bv-append-row--indent">
            {side.kind === 'custom' ? (
              <input
                className="bv-input"
                value={side.text}
                placeholder={`输入后将自动勾选${title}`}
                onChange={(event) => onChange({ ...side, on: true, text: event.target.value })}
              />
            ) : (
              <span className="bv-step">
                <button
                  type="button"
                  aria-label="减少起始数字"
                  onClick={() => {
                    const next = Math.max(0, (Number(side.start) || 0) - 1);
                    onChange({ ...side, start: String(next) });
                  }}
                >
                  −
                </button>
                <input
                  value={side.start}
                  inputMode="numeric"
                  onChange={(event) => onChange({ ...side, start: event.target.value })}
                />
                <button
                  type="button"
                  aria-label="增加起始数字"
                  onClick={() => onChange({ ...side, start: String((Number(side.start) || 0) + 1) })}
                >
                  +
                </button>
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function BatchEditSpecTextDialog({
  specs,
  onClose,
  onConfirm,
  onToast,
}: {
  specs: { key: BatchTextSpecKey; label: string }[];
  onClose: () => void;
  onConfirm: (payload: BatchTextPayload) => void;
  onToast: (message: string) => void;
}) {
  const [mode, setMode] = useState<Mode>('trim');
  const [keywords, setKeywords] = useState('');
  const [rules, setRules] = useState<Rule[]>([{ from: '', to: '' }]);
  const [prefix, setPrefix] = useState<AppendSide>({
    on: true,
    kind: 'custom',
    text: '',
    start: '0',
  });
  const [suffix, setSuffix] = useState<AppendSide>({
    on: false,
    kind: 'seq',
    text: '',
    start: '0',
  });
  const [scopes, setScopes] = useState<BatchTextSpecKey[]>(() => specs.map((spec) => spec.key));
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleScope = (key: BatchTextSpecKey) => {
    setScopes((list) => (list.includes(key) ? list.filter((item) => item !== key) : [...list, key]));
  };

  const updateRule = (index: number, patch: Partial<Rule>) => {
    setRules((list) => list.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)));
  };

  const parseSide = (side: AppendSide): Pick<AppendPart, 'kind' | 'text' | 'start'> | null => {
    if (!side.on) return null;
    if (side.kind === 'custom') {
      if (!side.text.trim()) return null;
      return { kind: 'custom', text: side.text, start: 0 };
    }
    const start = Number(side.start);
    if (!Number.isInteger(start) || start < 0) return null;
    return { kind: 'seq', text: '', start };
  };

  const confirm = () => {
    if (scopes.length === 0) {
      onToast('请选择生效的规格');
      return;
    }
    if (mode === 'delete') {
      const list = keywords
        .split(/\r?\n/)
        .map((item) => item.trim())
        .filter(Boolean);
      if (list.length === 0) {
        onToast('请输入要删除的关键词');
        return;
      }
      onConfirm({ mode: 'delete', scopes, keywords: list });
      return;
    }
    if (mode === 'replace') {
      const list = rules.map((rule) => ({ from: rule.from.trim(), to: rule.to.trim() }));
      if (list.every((rule) => !rule.from && !rule.to)) {
        onToast('请填写查找规则');
        return;
      }
      if (list.some((rule) => !rule.from && rule.to)) {
        onToast('请填写查找词');
        return;
      }
      onConfirm({ mode: 'replace', scopes, rules: list.filter((rule) => rule.from) });
      return;
    }
    if (mode === 'append') {
      if (!prefix.on && !suffix.on) {
        onToast('请勾选增加前缀或增加后缀');
        return;
      }
      const parts: AppendPart[] = [];
      const prefixPart = parseSide(prefix);
      if (prefix.on && !prefixPart) {
        onToast(prefix.kind === 'custom' ? '请输入前缀内容' : '请填写前缀起始数字');
        return;
      }
      const suffixPart = parseSide(suffix);
      if (suffix.on && !suffixPart) {
        onToast(suffix.kind === 'custom' ? '请输入后缀内容' : '请填写后缀起始数字');
        return;
      }
      if (prefixPart) parts.push({ ...prefixPart, position: 'prefix' });
      if (suffixPart) parts.push({ ...suffixPart, position: 'suffix' });
      onConfirm({ mode: 'append', scopes, parts });
      return;
    }
    if (mode === 'clear') {
      onConfirm({ mode: 'clear', scopes });
      return;
    }
    onConfirm({ mode: 'trim', scopes });
  };

  return (
    <div className="bv-mask">
      <div className="bv-dialog" role="dialog" aria-modal="true" aria-label="批量编辑规格值">
        <header className="bv-head">
          <h3 className="bv-title">批量编辑规格值</h3>
          <button type="button" className="bv-close" aria-label="关闭" onClick={onClose}>
            <X size={16} />
          </button>
        </header>

        <div className="bv-body">
          <div className="bv-modes" role="radiogroup">
            {MODE_LIST.map((item) => (
              <div key={item.mode} className="bv-mode">
                <label className={mode === item.mode ? 'bv-radio is-checked' : 'bv-radio'}>
                  <input
                    type="radio"
                    name="bv-mode"
                    checked={mode === item.mode}
                    onChange={() => setMode(item.mode)}
                  />
                  <span className="bv-radio__dot" />
                  <span className="bv-radio__label">{item.label}</span>
                </label>

                {item.mode === 'delete' && mode === 'delete' && (
                  <div className="bv-panel">
                    <textarea
                      className="bv-textarea"
                      rows={5}
                      placeholder="输入多个关键词用换行分割"
                      value={keywords}
                      onChange={(event) => setKeywords(event.target.value)}
                    />
                  </div>
                )}

                {item.mode === 'replace' && mode === 'replace' && (
                  <div className="bv-panel">
                    {rules.map((rule, index) => (
                      <div className="bv-rule" key={index}>
                        <input
                          className="bv-input"
                          placeholder="查找词"
                          value={rule.from}
                          onChange={(event) => updateRule(index, { from: event.target.value })}
                        />
                        <input
                          className="bv-input"
                          placeholder="替换词"
                          value={rule.to}
                          onChange={(event) => updateRule(index, { to: event.target.value })}
                        />
                        {rules.length > 1 && (
                          <button
                            type="button"
                            className="bv-rule__del"
                            aria-label="删除规则"
                            onClick={() => setRules((list) => list.filter((_, i) => i !== index))}
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      className="bv-add-rule"
                      onClick={() => setRules((list) => [...list, { from: '', to: '' }])}
                    >
                      <Plus size={12} />
                      新增规则
                    </button>
                  </div>
                )}

                {item.mode === 'append' && mode === 'append' && (
                  <div className="bv-panel bv-panel--append">
                    <AppendSideField title="增加前缀" side={prefix} onChange={setPrefix} />
                    <AppendSideField title="增加后缀" side={suffix} onChange={setSuffix} />
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="bv-scope bv-scope--global">
            <span className="bv-scope__label">生效规格</span>
            <div className="bv-scope__options" role="group" aria-label="生效规格">
              {specs.map((spec) => (
                <label
                  key={spec.key}
                  className={scopes.includes(spec.key) ? 'bv-check is-checked' : 'bv-check'}
                >
                  <input
                    type="checkbox"
                    checked={scopes.includes(spec.key)}
                    onChange={() => toggleScope(spec.key)}
                  />
                  <span className="bv-check__box" />
                  <span className="bv-check__label">{spec.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <footer className="bv-foot">
          <button type="button" className="bv-btn" onClick={onClose}>
            取消
          </button>
          <button type="button" className="bv-btn bv-btn--primary" onClick={confirm}>
            确定
          </button>
        </footer>
      </div>
    </div>
  );
}
