import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type CategoryTreeNode = {
  label: string;
  value?: string;
  children?: CategoryTreeNode[];
};

const isLeaf = (node: CategoryTreeNode) => !node.children || node.children.length === 0;

const samePath = (a: string[], b: string[]) => a.length === b.length && a.every((part, i) => part === b[i]);

const leafValuesOf = (node: CategoryTreeNode): string[] => (
  node.children && node.children.length > 0
    ? node.children.flatMap(leafValuesOf)
    : node.value ? [node.value] : []
);

const labelOfValue = (nodes: CategoryTreeNode[], value: string): string => {
  for (const node of nodes) {
    if (node.value === value) return node.label;
    if (node.children) {
      const found = labelOfValue(node.children, value);
      if (found) return found;
    }
  }
  return value;
};

export function CategoryCascader(props: {
  options: CategoryTreeNode[];
  value: string[] | null;
  onChange: (next: string[] | null) => void;
  width?: number;
  placeholder?: string;
  leafOnly?: boolean;
  allLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; minWidth: number } | null>(null);
  const [hoverPath, setHoverPath] = useState<string[]>([]);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleScroll = (event: Event) => {
      if (panelRef.current && event.target instanceof Node && panelRef.current.contains(event.target)) return;
      setOpen(false);
    };
    const handleResize = () => setOpen(false);
    document.addEventListener('mousedown', handleDown, true);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleDown, true);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [open]);

  const openPanel = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      top: rect.bottom + 4,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 500)),
      minWidth: rect.width,
    });
    setHoverPath(props.value ? [...props.value] : []);
    setOpen(true);
  };

  const columns: CategoryTreeNode[][] = [props.options];
  let level = 0;
  while (level < hoverPath.length) {
    const node = columns[level].find((item) => item.label === hoverPath[level]);
    if (!node || isLeaf(node)) break;
    columns.push(node.children!);
    level += 1;
  }

  const select = (path: string[]) => {
    props.onChange(path);
    setOpen(false);
  };

  const onPick = (node: CategoryTreeNode, path: string[]) => {
    if (props.leafOnly && !isLeaf(node)) {
      setHoverPath(path);
      return;
    }
    select(path);
  };

  const triggerText = props.value ? props.value.join(' / ') : '';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`bcp-cascader-trigger${open ? ' is-open' : ''}`}
        style={{ width: props.width }}
        title={triggerText || undefined}
        onClick={() => (open ? setOpen(false) : openPanel())}
      >
        <span className={triggerText ? 'bcp-cascader-value' : 'bcp-cascader-placeholder'}>
          {triggerText || props.placeholder || '请选择'}
        </span>
        {props.value ? (
          <span
            className="bcp-cascader-clear"
            aria-label="清空"
            onClick={(event) => {
              event.stopPropagation();
              props.onChange(null);
            }}
          >
            ×
          </span>
        ) : null}
        <svg className="bcp-cascader-caret" width="12" height="12" viewBox="0 0 12 12">
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && pos
        ? createPortal(
          <div
            ref={panelRef}
            className="bcp-cascader-panel"
            style={{ top: pos.top, left: pos.left, minWidth: pos.minWidth }}
          >
            {props.leafOnly ? null : (
              <button
                type="button"
                className={`bcp-cascader-all${props.value ? '' : ' is-selected'}`}
                onClick={() => {
                  props.onChange(null);
                  setOpen(false);
                }}
              >
                {props.allLabel || '全部类目'}
              </button>
            )}
            <div className="bcp-cascader-columns">
              {columns.map((nodes, columnIndex) => {
                const parentPath = hoverPath.slice(0, columnIndex);
                return (
                  <div key={columnIndex} className="bcp-cascader-column">
                    {nodes.map((node) => {
                      const path = [...parentPath, node.label];
                      const active = hoverPath[columnIndex] === node.label;
                      const selected = props.value ? samePath(props.value, path) : false;
                      return (
                        <button
                          key={node.label}
                          type="button"
                          className={`bcp-cascader-option${active ? ' is-active' : ''}${selected ? ' is-selected' : ''}`}
                          onMouseEnter={() => setHoverPath(path)}
                          onClick={() => onPick(node, path)}
                        >
                          <span className="bcp-cascader-option-label">{node.label}</span>
                          {isLeaf(node) ? null : <span className="bcp-cascader-arrow">›</span>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>,
          document.body,
        )
        : null}
    </>
  );
}

export function CategoryCascaderMulti(props: {
  options: CategoryTreeNode[];
  values: string[];
  onChange: (next: string[]) => void;
  width?: number;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; minWidth: number } | null>(null);
  const [hoverPath, setHoverPath] = useState<string[]>([]);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleScroll = (event: Event) => {
      if (panelRef.current && event.target instanceof Node && panelRef.current.contains(event.target)) return;
      setOpen(false);
    };
    const handleResize = () => setOpen(false);
    document.addEventListener('mousedown', handleDown, true);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleDown, true);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [open]);

  const openPanel = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      top: rect.bottom + 4,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 500)),
      minWidth: rect.width,
    });
    setHoverPath([]);
    setOpen(true);
  };

  const columns: CategoryTreeNode[][] = [props.options];
  let level = 0;
  while (level < hoverPath.length) {
    const node = columns[level].find((item) => item.label === hoverPath[level]);
    if (!node || isLeaf(node)) break;
    columns.push(node.children!);
    level += 1;
  }

  const allValues = props.options.flatMap(leafValuesOf);
  const allChecked = allValues.length > 0 && allValues.every((value) => props.values.includes(value));
  const someChecked = props.values.length > 0 && !allChecked;

  const toggle = (leaves: string[]) => {
    const everyOn = leaves.length > 0 && leaves.every((value) => props.values.includes(value));
    props.onChange(everyOn
      ? props.values.filter((value) => !leaves.includes(value))
      : Array.from(new Set([...props.values, ...leaves])));
  };

  const triggerText = props.values.length === 0
    ? ''
    : props.values.length === 1
      ? labelOfValue(props.options, props.values[0])
      : `${labelOfValue(props.options, props.values[0])} 等 ${props.values.length} 项`;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`bcp-cascader-trigger${open ? ' is-open' : ''}`}
        style={{ width: props.width }}
        title={triggerText || undefined}
        onClick={() => (open ? setOpen(false) : openPanel())}
      >
        <span className={triggerText ? 'bcp-cascader-value' : 'bcp-cascader-placeholder'}>
          {triggerText || props.placeholder || '请选择'}
        </span>
        {props.values.length > 0 ? (
          <span
            className="bcp-cascader-clear"
            aria-label="清空"
            onClick={(event) => {
              event.stopPropagation();
              props.onChange([]);
            }}
          >
            ×
          </span>
        ) : null}
        <svg className="bcp-cascader-caret" width="12" height="12" viewBox="0 0 12 12">
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && pos
        ? createPortal(
          <div
            ref={panelRef}
            className="bcp-cascader-panel"
            style={{ top: pos.top, left: pos.left, minWidth: pos.minWidth }}
          >
            <div className="bcp-cascader-multi-head">
              <button type="button" className="bcp-cascader-checkrow" onClick={() => toggle(allValues)}>
                <span className={`bcp-cascader-box${allChecked ? ' is-on' : ''}${someChecked ? ' is-mixed' : ''}`}>
                  {allChecked ? '✓' : someChecked ? '–' : ''}
                </span>
                全选
              </button>
              <span className="bcp-cascader-multi-count">已选 {props.values.length} 个类目</span>
            </div>
            <div className="bcp-cascader-columns">
              {columns.map((nodes, columnIndex) => {
                const parentPath = hoverPath.slice(0, columnIndex);
                return (
                  <div key={columnIndex} className="bcp-cascader-column">
                    {nodes.map((node) => {
                      const path = [...parentPath, node.label];
                      const active = hoverPath[columnIndex] === node.label;
                      const leaves = leafValuesOf(node);
                      const onCount = leaves.filter((value) => props.values.includes(value)).length;
                      const on = leaves.length > 0 && onCount === leaves.length;
                      const mixed = onCount > 0 && !on;
                      return (
                        <button
                          key={node.label}
                          type="button"
                          className={`bcp-cascader-option${active ? ' is-active' : ''}${on ? ' is-selected' : ''}`}
                          onMouseEnter={() => setHoverPath(path)}
                          onClick={() => {
                            if (!isLeaf(node)) setHoverPath(path);
                            toggle(leaves);
                          }}
                        >
                          <span className="bcp-cascader-option-main">
                            <span className={`bcp-cascader-box${on ? ' is-on' : ''}${mixed ? ' is-mixed' : ''}`}>
                              {on ? '✓' : mixed ? '–' : ''}
                            </span>
                            <span className="bcp-cascader-option-label">{node.label}</span>
                          </span>
                          {isLeaf(node) ? null : <span className="bcp-cascader-arrow">›</span>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>,
          document.body,
        )
        : null}
    </>
  );
}
