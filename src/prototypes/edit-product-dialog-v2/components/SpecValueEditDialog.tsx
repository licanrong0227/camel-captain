/**
 * 编辑规格值内容弹窗：输入框 + 一键清空 + 取消/确定；非自定义规格支持从系统规格值中选择。
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import './spec-value-edit.css';
import type { SystemSpecOption } from './SystemSpecValueDialog';

export default function SpecValueEditDialog({
  value,
  error,
  systemOptions,
  existing = [],
  onChange,
  onClear,
  onClose,
  onConfirm,
}: {
  value: string;
  error: string | null;
  systemOptions?: SystemSpecOption[];
  existing?: string[];
  onChange: (next: string) => void;
  onClear: () => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef(onClose);
  const confirmRef = useRef(onConfirm);
  closeRef.current = onClose;
  confirmRef.current = onConfirm;
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const openRef = useRef(false);
  openRef.current = open;

  const pickerEnabled = Boolean(systemOptions && systemOptions.length > 0);
  const keyword = value.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!systemOptions) return [];
    if (!typed || !keyword) return systemOptions;
    return systemOptions.filter(
      (option) =>
        option.name.toLowerCase().includes(keyword) ||
        option.cn.toLowerCase().includes(keyword),
    );
  }, [systemOptions, keyword, typed]);
  const exactMatch = Boolean(
    systemOptions?.some((option) => option.name.toLowerCase() === keyword),
  );
  const canCreate =
    pickerEnabled && typed && keyword.length > 0 && !exactMatch && !/[一-龥]/.test(value);
  const isExisting = (name: string) =>
    existing.some((item) => item.trim().toLowerCase() === name.toLowerCase());

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (openRef.current) {
          setOpen(false);
          return;
        }
        closeRef.current();
      }
      if (event.key === 'Enter' && !event.isComposing) confirmRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pick = (name: string) => {
    onChange(name);
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div className="sve-mask">
      <div className="sve-dialog" role="dialog" aria-modal="true" aria-label="编辑规格值内容">
        <header className="sve-head">
          <h3 className="sve-title">编辑规格值内容</h3>
          <span className="sve-count">{value.length}/40</span>
          <button type="button" className="sve-close" aria-label="关闭" onClick={onClose}>
            <X size={16} />
          </button>
        </header>

        <div className="sve-body">
          <div className="sve-field">
            <input
              ref={inputRef}
              className={pickerEnabled ? 'sve-input sve-input--picker' : 'sve-input'}
              placeholder={pickerEnabled ? '选择系统规格值，或输入自定义规格值' : '请输入规格值'}
              maxLength={40}
              value={value}
              aria-label="规格值内容"
              onClick={() => {
                if (!pickerEnabled) return;
                setTyped(false);
                setOpen(true);
              }}
              onChange={(event) => {
                onChange(event.target.value);
                if (!pickerEnabled) return;
                setTyped(true);
                setOpen(true);
              }}
            />
            {pickerEnabled && (
              <button
                type="button"
                className="sve-caret"
                aria-label="选择系统规格值"
                aria-expanded={open}
                onClick={() => {
                  setTyped(false);
                  setOpen((prev) => !prev);
                }}
              >
                <ChevronDown size={12} />
              </button>
            )}
            {pickerEnabled && open && (
              <>
                <span className="sve-catcher" onClick={() => setOpen(false)} />
                <div className="sve-panel" role="listbox" aria-label="系统规格值">
                  {filtered.map((option) => {
                    const added = isExisting(option.name);
                    const active = option.name.toLowerCase() === keyword;
                    return (
                      <button
                        key={option.name}
                        type="button"
                        role="option"
                        aria-selected={active}
                        disabled={added}
                        className={
                          `sve-option${active ? ' is-active' : ''}${added ? ' is-disabled' : ''}`
                        }
                        onClick={() => pick(option.name)}
                      >
                        {(option.hex || option.swatch) && (
                          <span
                            className={
                              option.swatch ? `sve-swatch is-${option.swatch}` : 'sve-swatch'
                            }
                            style={option.hex ? { background: option.hex } : undefined}
                            aria-hidden="true"
                          />
                        )}
                        <span className="sve-option__en">{option.name}</span>
                        <span className="sve-option__cn">{option.cn}</span>
                        {added && <span className="sve-option__added">已添加</span>}
                      </button>
                    );
                  })}
                  {canCreate && (
                    <button
                      type="button"
                      className="sve-option sve-option--create"
                      onClick={() => setOpen(false)}
                    >
                      以自定义规格值保存「{value.trim()}」
                    </button>
                  )}
                  {filtered.length === 0 && !canCreate && (
                    <div className="sve-empty">没有匹配的系统规格值</div>
                  )}
                </div>
              </>
            )}
          </div>
          <div className="sve-actions">
            <button type="button" className="sve-clear" onClick={onClear}>
              一键清空
            </button>
          </div>
          {error && <p className="sve-error">{error}</p>}
        </div>

        <footer className="sve-foot">
          <button type="button" className="sve-btn" onClick={onClose}>
            取消
          </button>
          <button type="button" className="sve-btn sve-btn--primary" onClick={onConfirm}>
            确定
          </button>
        </footer>
      </div>
    </div>
  );
}
