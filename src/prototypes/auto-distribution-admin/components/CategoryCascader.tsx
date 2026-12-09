import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface CategoryNode {
    label: string;
    children?: CategoryNode[];
}

export function CategoryCascader({
    options,
    value,
    onChange,
    width = 190,
}: {
    options: CategoryNode[];
    value: string[];
    onChange: (next: string[]) => void;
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
        setHoverPath(value);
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

    const choose = (path: string[]) => {
        onChange(path);
        setOpen(false);
    };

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
                    {value.length ? value.join(' / ') : '全部'}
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
                            onClick={() => choose([])}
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
                                            const selected =
                                                value.length === path.length &&
                                                path.every((segment, index) => value[index] === segment);
                                            return (
                                                <button
                                                    key={node.label}
                                                    type="button"
                                                    className={`ada-cascader-option ${active ? 'is-active' : ''} ${
                                                        selected ? 'is-selected' : ''
                                                    }`}
                                                    onMouseEnter={() => setHoverPath(path)}
                                                    onClick={() => choose(path)}
                                                >
                                                    <span>{node.label}</span>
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
