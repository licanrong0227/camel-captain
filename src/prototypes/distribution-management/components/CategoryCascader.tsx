import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';
import {
  CATEGORY_PATHS,
  CATEGORY_TREE,
  categoryKey,
  collectLeaves,
  type CategoryNode,
} from '../data/categories';

function highlight(text: string, word: string) {
  if (!word) return <>{text}</>;
  const parts = text.split(word);
  return (
    <>
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {part}
          {index < parts.length - 1 ? <em>{word}</em> : null}
        </React.Fragment>
      ))}
    </>
  );
}

export function CategoryCascader({
  value,
  onChange,
  width = 284,
  placeholder = '请选择经营类目',
}: {
  value: string[][];
  onChange: (next: string[][]) => void;
  width?: number;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string[]>([]);
  const [hover, setHover] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const place = () => {
    const trigger = rootRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const panelHeight = 300;
    const panelWidth = Math.min(query.trim() ? 300 : 520, window.innerWidth - 16);
    const top = rect.bottom + 4 + panelHeight > window.innerHeight
      ? Math.max(8, rect.top - panelHeight - 4)
      : rect.bottom + 4;
    setPos({ top, left: Math.max(8, Math.min(rect.left, window.innerWidth - panelWidth - 8)) });
  };

  useEffect(() => {
    if (!open) return undefined;
    place();
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
      setQuery('');
    };
    const onScroll = (event: Event) => {
      if (panelRef.current?.contains(event.target as Node)) return;
      const trigger = rootRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        setOpen(false);
        return;
      }
      place();
    };
    document.addEventListener('mousedown', onDown, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', place);
    return () => {
      document.removeEventListener('mousedown', onDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', place);
    };
  }, [open, query]);

  const checkedKeys = useMemo(() => new Set(value.map(categoryKey)), [value]);
  const word = query.trim();
  const matches = word ? CATEGORY_PATHS.filter((path) => path.some((segment) => segment.includes(word))) : [];

  const columns: CategoryNode[][] = [CATEGORY_TREE];
  expanded.forEach((label, index) => {
    const node = columns[index]?.find((item) => item.label === label);
    if (node?.children.length) columns.push(node.children);
  });

  const togglePath = (path: string[]) => {
    const key = categoryKey(path);
    onChange(checkedKeys.has(key) ? value.filter((item) => categoryKey(item) !== key) : [...value, path]);
  };

  const toggleLeaves = (leaves: string[][]) => {
    const keys = new Set(leaves.map(categoryKey));
    const hit = leaves.filter((path) => checkedKeys.has(categoryKey(path))).length;
    onChange(hit === leaves.length
      ? value.filter((path) => !keys.has(categoryKey(path)))
      : [...value.filter((path) => !keys.has(categoryKey(path))), ...leaves]);
  };

  return (
    <div
      className={`dm-cascader${open ? ' is-open' : ''}`}
      style={{ width }}
      ref={rootRef}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div
        className="dm-cascader-trigger"
        onClick={() => {
          if (open) {
            setOpen(false);
            setQuery('');
          } else {
            place();
            setOpen(true);
          }
        }}
      >
        <span className="dm-cascader-tags">
          {value.slice(0, 1).map((path) => {
            const key = categoryKey(path);
            return (
              <span className="dm-cascader-tag" key={key} title={key}>
                <span className="dm-cascader-tag-text">{path[path.length - 1]}</span>
                <i
                  className="dm-cascader-tag-close"
                  onClick={(event) => {
                    event.stopPropagation();
                    onChange(value.filter((item) => categoryKey(item) !== key));
                  }}
                >
                  <X size={10} strokeWidth={3} />
                </i>
              </span>
            );
          })}
          {value.length > 1 ? <span className="dm-cascader-tag is-count">+{value.length - 1}</span> : null}
          <input
            className="dm-cascader-input"
            value={query}
            placeholder={value.length ? '' : placeholder}
            onClick={(event) => event.stopPropagation()}
            onFocus={() => {
              if (!open) {
                place();
                setOpen(true);
              }
            }}
            onChange={(event) => {
              setQuery(event.target.value);
              if (!open) {
                place();
                setOpen(true);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Backspace' && !query && value.length) {
                onChange(value.slice(0, -1));
              }
            }}
          />
        </span>
        <span className="dm-cascader-suffix">
          {hover && value.length ? (
            <i
              className="dm-cascader-clear"
              aria-label="清空"
              onClick={(event) => {
                event.stopPropagation();
                onChange([]);
              }}
            >
              <X size={10} strokeWidth={3} />
            </i>
          ) : (
            <ChevronDown size={12} />
          )}
        </span>
      </div>

      {open && pos ? createPortal(
        <div
          ref={panelRef}
          className={`dm-cascader-panel${word ? ' is-search' : ''}`}
          style={{ position: 'fixed', top: pos.top, left: pos.left }}
          onMouseDown={(event) => event.preventDefault()}
        >
          {word ? (
            matches.length ? (
              <ul className="dm-cascader-suggest">
                {matches.map((path) => {
                  const key = categoryKey(path);
                  const checked = checkedKeys.has(key);
                  return (
                    <li
                      key={key}
                      className={`dm-cascader-suggest-item${checked ? ' is-checked' : ''}`}
                      onClick={() => togglePath(path)}
                    >
                      <span className="dm-cascader-suggest-text">{highlight(key, word)}</span>
                      <span className={`dm-cas-check${checked ? ' is-checked' : ''}`}>{checked ? <Check size={10} strokeWidth={3} /> : null}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="dm-cascader-empty">无匹配数据</div>
            )
          ) : (
            <div className="dm-cascader-columns">
              {columns.map((nodes, depth) => (
                <ul className="dm-cascader-menu" key={depth}>
                  {nodes.map((node) => {
                    const isLeaf = node.children.length === 0;
                    const path = [...expanded.slice(0, depth), node.label];
                    const leaves = isLeaf ? [path] : collectLeaves(node.children, path);
                    const hit = leaves.filter((item) => checkedKeys.has(categoryKey(item))).length;
                    const checked = isLeaf ? hit === 1 : hit === leaves.length;
                    const indeterminate = !isLeaf && hit > 0 && hit < leaves.length;
                    const active = expanded[depth] === node.label;
                    return (
                      <li
                        key={node.label}
                        className={`dm-cascader-node${checked ? ' is-checked' : ''}${active ? ' is-active' : ''}`}
                        onClick={() => {
                          if (isLeaf) togglePath(path);
                          else setExpanded([...expanded.slice(0, depth), node.label]);
                        }}
                      >
                        <span
                          className="dm-cascader-node-check"
                          onClick={(event) => {
                            event.stopPropagation();
                            if (isLeaf) togglePath(path);
                            else toggleLeaves(leaves);
                          }}
                        >
                          <span className={`dm-cas-check${checked ? ' is-checked' : ''}${indeterminate ? ' is-indeterminate' : ''}`}>
                            {checked ? <Check size={10} strokeWidth={3} /> : null}
                          </span>
                        </span>
                        <span className="dm-cascader-node-label" title={categoryKey(path)}>{node.label}</span>
                        {isLeaf ? null : <span className="dm-cascader-node-arrow">›</span>}
                      </li>
                    );
                  })}
                </ul>
              ))}
            </div>
          )}
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
