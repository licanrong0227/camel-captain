import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface CategoryNode {
    label: string;
    children?: CategoryNode[];
}

const pathKey = (path: string[]) => path.join('\u0001');
const isUnder = (parent: string[], path: string[]) =>
    path.length >= parent.length && parent.every((segment, index) => path[index] === segment);

function findNode(options: CategoryNode[], path: string[]): CategoryNode | null {
    let level = options;
    let node: CategoryNode | null = null;
    for (const label of path) {
        node = level.find((item) => item.label === label) || null;
        if (!node) return null;
        level = node.children || [];
    }
    return node;
}

export function CategoryCascader({
    options,
    value,
    onChange,
    width = 190,
}: {
    options: CategoryNode[];
    value: string[][];
    onChange: (next: string[][]) => void;
    width?: number;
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
        setHoverPath(value[0] ?? []);
        setOpen(true);
    };

    const columns: CategoryNode[][] = [options];
    const chain: string[] = [];
    let level = 0;
    while (level < hoverPath.length) {
        const node = columns[level].find((item) => item.label === hoverPath[level]);
        if (!node) break;
        chain.push(node.label);
        level += 1;
        if (node.children?.length) {
            columns.push(node.children);
        } else {
            break;
        }
    }

    const isChecked = (path: string[]) =>
        value.some((selectedPath) => isUnder(selectedPath, path));

    const toggle = (path: string[]) => {
        const covering = value.find((selectedPath) => isUnder(selectedPath, path));
        if (!covering) {
            onChange([
                ...value.filter((selectedPath) => !isUnder(path, selectedPath)),
                path,
            ]);
            return;
        }
        if (pathKey(covering) === pathKey(path)) {
            onChange(value.filter((selectedPath) => pathKey(selectedPath) !== pathKey(covering)));
            return;
        }
        // 取消被上级覆盖的节点：用上级的其他分支替换上级选中
        const ancestor = findNode(options, covering);
        const next = value.filter((selectedPath) => pathKey(selectedPath) !== pathKey(covering));
        const branchLabel = path[covering.length];
        (ancestor?.children || []).forEach((child) => {
            if (child.label !== branchLabel) next.push([...covering, child.label]);
        });
        onChange(next);
    };

    const triggerText = value.length
        ? value.length === 1
            ? value[0].join(' / ')
            : `${value[0].join(' / ')} 等 ${value.length} 项`
        : '全部';

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                className="ada-cascader-trigger"
                style={{ width }}
                onClick={() => (open ? setOpen(false) : openPanel())}
            >
                <span className={value.length ? 'ada-cascader-value' : 'ada-placeholder'}>
                    {triggerText}
                </span>
                {value.length > 0 && (
                    <span
                        className="ada-cascader-clear"
                        onClick={(event) => {
                            event.stopPropagation();
                            onChange([]);
                        }}
                    >
                        ×
                    </span>
                )}
                <span className="ada-caret">▾</span>
            </button>
            {open &&
                pos &&
                createPortal(
                    <div
                        ref={panelRef}
                        className="ada-cascader-panel"
                        style={{ top: pos.top, left: pos.left, minWidth: pos.minWidth }}
                    >
                        <button
                            type="button"
                            className={`ada-cascader-all ${value.length === 0 ? 'is-selected' : ''}`}
                            onClick={() => onChange([])}
                        >
                            全部
                        </button>
                        <div className="ada-cascader-columns">
                            {columns.map((nodes, columnIndex) => {
                                const parentPath = chain.slice(0, columnIndex);
                                return (
                                    <div key={columnIndex} className="ada-cascader-column">
                                        {nodes.map((node) => {
                                            const path = [...parentPath, node.label];
                                            const active = hoverPath[columnIndex] === node.label;
                                            const checked = isChecked(path);
                                            return (
                                                <button
                                                    key={node.label}
                                                    type="button"
                                                    className={`ada-cascader-option ${active ? 'is-active' : ''} ${
                                                        checked ? 'is-checked' : ''
                                                    }`}
                                                    onMouseEnter={() => setHoverPath(path)}
                                                    onClick={() => toggle(path)}
                                                >
                                                    <span className="ada-cascader-option-main">
                                                        <span className="ada-cascader-check" />
                                                        <span>{node.label}</span>
                                                    </span>
                                                    {node.children?.length ? (
                                                        <span className="ada-cascader-arrow">›</span>
                                                    ) : null}
                                                </button>
                                            );
                                        })}
                                    </div>
                                );
                            })}
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
}
