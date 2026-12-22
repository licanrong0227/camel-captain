import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Plus, X } from 'lucide-react';
import { AVAILABLE_CATEGORY_TREE as CATEGORY_TREE } from '../store/data';
import type { CategoryNode } from '../store/data';
import { CheckBox } from './controls';

export interface SelectedCategory {
    ids: string[];
    labels: string[];
}

function findPath(nodes: CategoryNode[], id: string, ids: string[] = [], labels: string[] = []): SelectedCategory | null {
    for (const node of nodes) {
        const nextIds = [...ids, node.id];
        const nextLabels = [...labels, node.name];
        if (node.id === id) return { ids: nextIds, labels: nextLabels };
        if (node.children) {
            const found = findPath(node.children, id, nextIds, nextLabels);
            if (found) return found;
        }
    }
    return null;
}

function findNode(nodes: CategoryNode[], id: string): CategoryNode | undefined {
    for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children) {
            const found = findNode(node.children, id);
            if (found) return found;
        }
    }
    return undefined;
}

function isPrefix(a: string[], b: string[]) {
    return a.length <= b.length && a.every((value, index) => value === b[index]);
}

// 父级已全选时取消其中某个节点：保留父级下其余分支
function keepExcept(node: CategoryNode, target: string[], ids: string[], labels: string[]): SelectedCategory[] {
    const result: SelectedCategory[] = [];
    for (const child of node.children || []) {
        const childIds = [...ids, child.id];
        const childLabels = [...labels, child.name];
        if (childIds.length === target.length && isPrefix(childIds, target)) continue;
        if (isPrefix(childIds, target)) {
            result.push(...keepExcept(child, target, childIds, childLabels));
            continue;
        }
        result.push({ ids: childIds, labels: childLabels });
    }
    return result;
}

export function CategorySelect({
    value,
    onChange,
    error,
}: {
    value: SelectedCategory[];
    onChange: (value: SelectedCategory[]) => void;
    error?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [expanded, setExpanded] = useState<string[]>([]);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const triggerRef = useRef<HTMLDivElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const update = () => {
            const rect = triggerRef.current?.getBoundingClientRect();
            if (!rect) return;
            const width = Math.min(620, window.innerWidth - 32);
            const height = 330;
            const left = Math.max(16, Math.min(rect.left, window.innerWidth - width - 16));
            const top = rect.bottom + height + 16 > window.innerHeight ? Math.max(16, rect.top - height - 8) : rect.bottom + 8;
            setPosition({ top, left });
        };
        update();
        const onDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
            setOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        window.addEventListener('resize', update);
        window.addEventListener('scroll', update, true);
        return () => {
            document.removeEventListener('mousedown', onDown);
            window.removeEventListener('resize', update);
            window.removeEventListener('scroll', update, true);
        };
    }, [open]);

    const columns: CategoryNode[][] = [CATEGORY_TREE];
    const first = expanded[0] ? findNode(CATEGORY_TREE, expanded[0]) : undefined;
    if (first?.children?.length) columns.push(first.children);
    const second = expanded[1] ? findNode(CATEGORY_TREE, expanded[1]) : undefined;
    if (second?.children?.length) columns.push(second.children);

    const toggle = (path: SelectedCategory) => {
        const self = value.some((item) => item.ids.length === path.ids.length && isPrefix(path.ids, item.ids));
        if (self) {
            onChange(value.filter((item) => !isPrefix(path.ids, item.ids)));
            return;
        }
        const covering = value
            .filter((item) => item.ids.length < path.ids.length && isPrefix(item.ids, path.ids))
            .sort((a, b) => b.ids.length - a.ids.length)[0];
        if (covering) {
            const node = findNode(CATEGORY_TREE, covering.ids[covering.ids.length - 1]);
            if (node) {
                onChange([...value.filter((item) => item !== covering), ...keepExcept(node, path.ids, covering.ids, covering.labels)]);
            }
            return;
        }
        onChange([...value.filter((item) => !isPrefix(path.ids, item.ids)), path]);
    };

    return (
        <div className={`ad-cat-select${error ? ' is-error' : ''}`} ref={triggerRef}>
            <div className={`ad-cat-trigger${open ? ' is-open' : ''}`} onClick={() => setOpen((current) => !current)}>
                {value.map((item) => (
                    <span className="ad-cat-chip" key={item.ids.join('/')}>
                        <span className="ad-cat-chip-text">{item.labels.join(' / ')}</span>
                        <span
                            className="ad-cat-chip-close"
                            onClick={(event) => {
                                event.stopPropagation();
                                onChange(value.filter((current) => current.ids.join('/') !== item.ids.join('/')));
                            }}
                        >
                            <X size={10} strokeWidth={2.5} />
                        </span>
                    </span>
                ))}
                {value.length === 0 && <span className="ad-cat-placeholder">请选择类目，可多选</span>}
                <span className="ad-cat-add">
                    <Plus size={12} /> 选择类目
                </span>
            </div>

            {open &&
                createPortal(
                    <div
                        className="ad-cat-panel"
                        ref={panelRef}
                        style={{ top: position.top, left: position.left, width: Math.min(620, window.innerWidth - 32) }}
                    >
                        <div className="ad-cat-columns">
                            {columns.map((nodes, level) => (
                                <div className="ad-cat-column" key={level}>
                                    {nodes.map((node) => {
                                        const path = findPath(CATEGORY_TREE, node.id);
                                        if (!path) return null;
                                        const self = value.some(
                                            (item) => item.ids.length === path.ids.length && isPrefix(path.ids, item.ids),
                                        );
                                        const covered = value.some(
                                            (item) => item.ids.length < path.ids.length && isPrefix(item.ids, path.ids),
                                        );
                                        const partial =
                                            !self &&
                                            !covered &&
                                            value.some((item) => path.ids.length < item.ids.length && isPrefix(path.ids, item.ids));
                                        const hasChildren = Boolean(node.children?.length);
                                        return (
                                            <div
                                                key={node.id}
                                                className={`ad-cat-row${expanded[level] === node.id ? ' is-active' : ''}`}
                                                onClick={() => {
                                                    if (hasChildren) {
                                                        setExpanded(expanded.slice(0, level).concat(node.id));
                                                    } else {
                                                        toggle(path);
                                                    }
                                                }}
                                            >
                                                <span
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        toggle(path);
                                                    }}
                                                >
                                                    <CheckBox checked={self || covered} partial={partial} />
                                                </span>
                                                <span className="ad-cat-name">{node.name}</span>
                                                {hasChildren ? <ChevronRight size={13} className="ad-cat-arrow" /> : null}
                                            </div>
                                        );
                                    })}
                                </div>
                            ))}
                        </div>
                        <div className="ad-cat-foot">
                            <span className="ad-muted">勾选父级包含其下全部子类；已选 {value.length} 个</span>
                            <span className="ad-cat-foot-actions">
                                <button type="button" className="ad-text-btn" onClick={() => onChange([])}>
                                    清空
                                </button>
                                <button type="button" className="ad-text-btn is-primary" onClick={() => setOpen(false)}>
                                    完成
                                </button>
                            </span>
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
