/**
 * @name 主图拼图配置
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';

import './style.css';
import logoImage from './assets/logo.jpg';
import avatarImage from './assets/avatar.jpg';

/* ===== 图标 ===== */
type IconProps = { size?: number; stroke?: number };

function IconCaretDown({ size = 8, stroke = 2 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function IconClose({ size = 16, stroke = 1.8 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function IconSearch({ size = 14, stroke = 2 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function IconMenu({ size = 18, stroke = 1.8 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function IconChat({ size = 18, stroke = 1.8 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.9 8.9 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z" />
    </svg>
  );
}

function IconFullscreen({ size = 18, stroke = 1.8 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}

function IconCheck({ size = 10, stroke = 3 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function IconPlus({ size = 12, stroke = 2.2 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function IconArrowRight({ size = 12, stroke = 1.8 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

/* ===== 内置拼图版式 ===== */
type Rect = { x: number; y: number; w: number; h: number };
type Layout = { key: string; count: number; name: string; cells: Rect[] };
type Row = { flex?: number; cells: { flex?: number }[] };

const makeRow = (...flex: number[]): Row => ({
  flex: Math.max(...flex),
  cells: flex.map((f) => ({ flex: f })),
});

function rowsToRects(rows: Row[]): Rect[] {
  const rowFlex = rows.map((r) => r.flex ?? Math.max(...r.cells.map((c) => c.flex ?? 1)));
  const total = rowFlex.reduce((sum, f) => sum + f, 0);
  const rects: Rect[] = [];
  let y = 0;
  rows.forEach((r, ri) => {
    const h = rowFlex[ri] / total;
    const cellFlex = r.cells.map((c) => c.flex ?? 1);
    const totalCell = cellFlex.reduce((sum, f) => sum + f, 0);
    let x = 0;
    r.cells.forEach((_, ci) => {
      const w = cellFlex[ci] / totalCell;
      rects.push({ x, y, w, h });
      x += w;
    });
    y += h;
  });
  return rects;
}

function gridRects(rows: number, cols: number, x0: number, y0: number, w: number, h: number): Rect[] {
  const rects: Rect[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      rects.push({ x: x0 + (w * c) / cols, y: y0 + (h * r) / rows, w: w / cols, h: h / rows });
    }
  }
  return rects;
}

const layout = (key: string, name: string, cells: Rect[]): Layout => ({ key, name, count: cells.length, cells });

const LAYOUTS: Layout[] = [
  layout('4-1', '左大图 + 右三竖排', [
    { x: 0, y: 0, w: 0.64, h: 1 },
    ...gridRects(3, 1, 0.64, 0, 0.36, 1),
  ]),
  layout('7-1', '2 + 3 + 2 布局', rowsToRects([makeRow(1, 1), makeRow(1, 1, 1), makeRow(1, 1)])),
  layout('7-2', '1 + 3 + 3 布局', rowsToRects([makeRow(1), makeRow(1, 1, 1), makeRow(1, 1, 1)])),
  layout('7-3', '3 + 2 + 2 布局', rowsToRects([makeRow(1, 1, 1), makeRow(1, 1), makeRow(1, 1)])),
  layout('7-4', '左大图 + 右三竖排 + 底部三横', [
    { x: 0, y: 0, w: 0.76, h: 0.72 },
    ...gridRects(3, 1, 0.76, 0, 0.24, 0.72),
    { x: 0, y: 0.72, w: 1 / 3, h: 0.28 },
    { x: 1 / 3, y: 0.72, w: 1 / 3, h: 0.28 },
    { x: 2 / 3, y: 0.72, w: 1 / 3, h: 0.28 },
  ]),
  layout('8-2', '1 + 3 + 4 布局', rowsToRects([makeRow(1), makeRow(1, 1, 1), makeRow(1, 1, 1, 1)])),
  layout('8-3', '3 + 2 + 3 布局', rowsToRects([makeRow(1, 1, 1), makeRow(1, 1), makeRow(1, 1, 1)])),
  layout('9-1', '三行三列', gridRects(3, 3, 0, 0, 1, 1)),
  layout('9-2', '1 + 2 + 3 + 3 布局', rowsToRects([makeRow(1), makeRow(1, 1), makeRow(1, 1, 1), makeRow(1, 1, 1)])),
  layout('11-1', '上两大图 + 下 3×3', [
    { x: 0, y: 0, w: 0.52, h: 0.36 },
    { x: 0.52, y: 0, w: 0.48, h: 0.36 },
    ...gridRects(3, 3, 0, 0.36, 1, 0.64),
  ]),
  layout('14-1', '上两大图 + 下 4×3', [
    { x: 0, y: 0, w: 0.52, h: 0.36 },
    { x: 0.52, y: 0, w: 0.48, h: 0.36 },
    ...gridRects(4, 3, 0, 0.36, 1, 0.64),
  ]),
  layout('16-1', '上 2×2 + 下 3×4', [
    ...gridRects(2, 2, 0, 0, 1, 0.5),
    ...gridRects(3, 4, 0, 0.5, 1, 0.5),
  ]),
  layout('19-1', '左通栏 + 右 2×3 + 下 3×4', [
    { x: 0, y: 0, w: 0.4, h: 0.44 },
    ...gridRects(3, 2, 0.4, 0, 0.6, 0.44),
    ...gridRects(3, 4, 0, 0.44, 1, 0.56),
  ]),
  layout('20-1', '上 2×2 + 下 4×4', [
    ...gridRects(2, 2, 0, 0, 1, 0.5),
    ...gridRects(4, 4, 0, 0.5, 1, 0.5),
  ]),
  layout('23-1', '左通栏 + 右 2×3 + 下 4×4', [
    { x: 0, y: 0, w: 0.4, h: 0.44 },
    ...gridRects(3, 2, 0.4, 0, 0.6, 0.44),
    ...gridRects(4, 4, 0, 0.44, 1, 0.56),
  ]),
];

const LAYOUT_MAP = new Map(LAYOUTS.map((item) => [item.key, item]));

/* ===== 自定义版式（1:1 画布，12×12 网格坐标） ===== */
type CustomCell = { id: string; x: number; y: number; w: number; h: number };
type CustomConfig = { cells: CustomCell[] };

const GRID_SIZE = 24;
const GRID_AREA = GRID_SIZE * GRID_SIZE;

const customArea = (cells: CustomCell[]) => cells.reduce((sum, cell) => sum + cell.w * cell.h, 0);


let customCellSeq = 0;
const newCustomCellId = () => {
  customCellSeq += 1;
  return `cell-${customCellSeq}`;
};

const rectOverlap = (a: CustomCell, b: CustomCell) => (
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
);

const cellOverlaps = (rect: CustomCell, cells: CustomCell[], ignoreId?: string) => (
  cells.some((cell) => cell.id !== ignoreId && rectOverlap(rect, cell))
);

const findFreeSpot = (cells: CustomCell[], w: number, h: number): { x: number; y: number } | null => {
  for (let y = 0; y <= GRID_SIZE - h; y += 1) {
    for (let x = 0; x <= GRID_SIZE - w; x += 1) {
      if (!cellOverlaps({ id: '__probe__', x, y, w, h }, cells)) return { x, y };
    }
  }
  return null;
};

const clampInt = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function layoutToCustomCells(layout: Layout): CustomCell[] {
  const xs = Array.from(new Set(layout.cells.flatMap((cell) => [cell.x, cell.x + cell.w]))).sort((a, b) => a - b);
  const ys = Array.from(new Set(layout.cells.flatMap((cell) => [cell.y, cell.y + cell.h]))).sort((a, b) => a - b);
  const toUnit = (value: number) => Math.round(value * GRID_SIZE);
  const xMap = new Map(xs.map((value) => [value, toUnit(value)]));
  const yMap = new Map(ys.map((value) => [value, toUnit(value)]));
  return layout.cells.map((cell) => {
    const x = xMap.get(cell.x) ?? 0;
    const right = xMap.get(cell.x + cell.w) ?? GRID_SIZE;
    const y = yMap.get(cell.y) ?? 0;
    const bottom = yMap.get(cell.y + cell.h) ?? GRID_SIZE;
    return {
      id: newCustomCellId(),
      x,
      y,
      w: Math.max(1, right - x),
      h: Math.max(1, bottom - y),
    };
  });
}

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

type DragState =
  | {
    mode: 'move';
    startX: number;
    startY: number;
    startCells: CustomCell[];
    clickedId: string;
    additive: boolean;
    wasSelected: boolean;
    moved: boolean;
  }
  | {
    mode: 'resize';
    startX: number;
    startY: number;
    start: CustomCell;
    handle: ResizeHandle;
  };

type MarqueeState = {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  additive: boolean;
  baseSelection: string[];
};

function CustomCanvas({
  config,
  size,
  interactive = false,
  selectedIds = [],
  onChange,
  onSelectionChange,
  showLabels = false,
}: {
  config: CustomConfig;
  size: number;
  interactive?: boolean;
  selectedIds?: string[];
  onChange?: (cells: CustomCell[]) => void;
  onSelectionChange?: (ids: string[]) => void;
  showLabels?: boolean;
}) {
  const [draggingIds, setDraggingIds] = useState<string[]>([]);
  const [marquee, setMarquee] = useState<MarqueeState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const marqueeRef = useRef<MarqueeState | null>(null);
  const canvasRef = useRef<HTMLSpanElement | null>(null);
  const unit = size / GRID_SIZE;

  const beginCellPointer = (event: React.PointerEvent<HTMLElement>, cell: CustomCell) => {
    if (!interactive || !onChange) return;
    if ((event.target as HTMLElement).dataset.handle) return;
    event.preventDefault();
    event.stopPropagation();

    const isSelected = selectedIds.includes(cell.id);
    const additive = event.ctrlKey || event.metaKey || event.shiftKey;
    let nextSelection = selectedIds;
    if (event.ctrlKey || event.metaKey) {
      nextSelection = isSelected ? selectedIds.filter((id) => id !== cell.id) : [...selectedIds, cell.id];
    } else if (event.shiftKey) {
      nextSelection = isSelected ? selectedIds : [...selectedIds, cell.id];
    } else if (!isSelected) {
      nextSelection = [cell.id];
    }
    if (nextSelection !== selectedIds) onSelectionChange?.(nextSelection);
    if (!nextSelection.includes(cell.id)) return;

    const startCells = config.cells.filter((item) => nextSelection.includes(item.id));
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      mode: 'move',
      startX: event.clientX,
      startY: event.clientY,
      startCells,
      clickedId: cell.id,
      additive,
      wasSelected: isSelected,
      moved: false,
    };
    setDraggingIds(nextSelection);
  };

  const beginResize = (
    event: React.PointerEvent<HTMLElement>,
    cell: CustomCell,
    handle: ResizeHandle,
  ) => {
    if (!interactive || !onChange) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      mode: 'resize',
      startX: event.clientX,
      startY: event.clientY,
      start: { ...cell },
      handle,
    };
    setDraggingIds([cell.id]);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || !onChange) return;
    const dx = Math.round((event.clientX - drag.startX) / unit);
    const dy = Math.round((event.clientY - drag.startY) / unit);

    if (drag.mode === 'move') {
      if (dx === 0 && dy === 0) return;
      drag.moved = true;
      const minX = Math.min(...drag.startCells.map((cell) => cell.x));
      const maxRight = Math.max(...drag.startCells.map((cell) => cell.x + cell.w));
      const minY = Math.min(...drag.startCells.map((cell) => cell.y));
      const maxBottom = Math.max(...drag.startCells.map((cell) => cell.y + cell.h));
      const moveX = clampInt(dx, -minX, GRID_SIZE - maxRight);
      const moveY = clampInt(dy, -minY, GRID_SIZE - maxBottom);
      if (moveX === 0 && moveY === 0) return;

      const movingIds = new Set(drag.startCells.map((cell) => cell.id));
      const moved = drag.startCells.map((cell) => ({ ...cell, x: cell.x + moveX, y: cell.y + moveY }));
      const others = config.cells.filter((cell) => !movingIds.has(cell.id));
      if (moved.some((cell) => others.some((other) => rectOverlap(cell, other)))) return;
      const byId = new Map(moved.map((cell) => [cell.id, cell]));
      onChange(config.cells.map((cell) => byId.get(cell.id) ?? cell));
      return;
    }

    const start = drag.start;
    const next: CustomCell = { ...start };
    const right = start.x + start.w;
    const bottom = start.y + start.h;
    const east = drag.handle.includes('e');
    const west = drag.handle.includes('w');
    const south = drag.handle.includes('s');
    const north = drag.handle.includes('n');

    if (east) next.w = clampInt(start.w + dx, 1, GRID_SIZE - start.x);
    if (west) {
      const x = clampInt(start.x + dx, 0, right - 1);
      next.x = x;
      next.w = right - x;
    }
    if (south) next.h = clampInt(start.h + dy, 1, GRID_SIZE - start.y);
    if (north) {
      const y = clampInt(start.y + dy, 0, bottom - 1);
      next.y = y;
      next.h = bottom - y;
    }

    const current = config.cells.find((cell) => cell.id === start.id);
    if (!current || (current.x === next.x && current.y === next.y && current.w === next.w && current.h === next.h)) return;
    if (cellOverlaps(next, config.cells, start.id)) return;
    onChange(config.cells.map((cell) => (cell.id === start.id ? next : cell)));
  };

  const endPointer = () => {
    const drag = dragRef.current;
    if (
      drag?.mode === 'move'
      && !drag.moved
      && !drag.additive
      && drag.wasSelected
      && selectedIds.length > 1
    ) {
      onSelectionChange?.([drag.clickedId]);
    }
    dragRef.current = null;
    setDraggingIds([]);
  };

  const startMarquee = (event: React.PointerEvent<HTMLSpanElement>) => {
    if (!interactive || !onSelectionChange) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    event.preventDefault();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const state: MarqueeState = {
      startX: x,
      startY: y,
      currentX: x,
      currentY: y,
      additive: event.ctrlKey || event.metaKey || event.shiftKey,
      baseSelection: [...selectedIds],
    };
    marqueeRef.current = state;
    setMarquee(state);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const resolveMarqueeSelection = (state: MarqueeState, x2: number, y2: number) => {
    const left = Math.min(state.startX, x2);
    const right = Math.max(state.startX, x2);
    const top = Math.min(state.startY, y2);
    const bottom = Math.max(state.startY, y2);
    if (right - left < 3 || bottom - top < 3) {
      return state.additive ? state.baseSelection : [];
    }
    const area: CustomCell = {
      id: '__marquee__',
      x: (left / size) * GRID_SIZE,
      y: (top / size) * GRID_SIZE,
      w: ((right - left) / size) * GRID_SIZE,
      h: ((bottom - top) / size) * GRID_SIZE,
    };
    const hits = config.cells.filter((cell) => rectOverlap(area, cell)).map((cell) => cell.id);
    return state.additive ? Array.from(new Set([...state.baseSelection, ...hits])) : hits;
  };

  const moveMarquee = (event: React.PointerEvent<HTMLSpanElement>) => {
    const current = marqueeRef.current;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!current || !rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const next: MarqueeState = {
      ...current,
      currentX: x,
      currentY: y,
    };
    marqueeRef.current = next;
    setMarquee(next);
    if (!onSelectionChange) return;
    const nextSelection = resolveMarqueeSelection(next, x, y);
    const unchanged = nextSelection.length === selectedIds.length
      && nextSelection.every((id) => selectedIds.includes(id));
    if (!unchanged) onSelectionChange(nextSelection);
  };

  const endMarquee = (event: React.PointerEvent<HTMLSpanElement>) => {
    const current = marqueeRef.current;
    if (!current) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    marqueeRef.current = null;
    setMarquee(null);
    if (!rect || !onSelectionChange) return;

    const x2 = event.clientX - rect.left;
    const y2 = event.clientY - rect.top;
    onSelectionChange(resolveMarqueeSelection(current, x2, y2));
  };

  const cancelMarquee = () => {
    marqueeRef.current = null;
    setMarquee(null);
  };

  const marqueeBox = marquee ? {
    left: Math.min(marquee.startX, marquee.currentX),
    top: Math.min(marquee.startY, marquee.currentY),
    width: Math.abs(marquee.currentX - marquee.startX),
    height: Math.abs(marquee.currentY - marquee.startY),
  } : null;

  const canvasNode = (
    <span
      ref={canvasRef}
      className={
        'ccx-custom-canvas'
        + (showLabels ? ' is-grid' : '')
        + (interactive ? ' is-interactive' : '')
      }
      style={{ width: size, height: size }}
    >
      {config.cells.map((cell) => {
        const selected = selectedIds.includes(cell.id);
        const showCellLabel = showLabels
          && (size * cell.w) / GRID_SIZE >= 30
          && (size * cell.h) / GRID_SIZE >= 18;
        return (
          <span
            key={cell.id}
            className={
              'ccx-custom-cell'
              + (selected ? ' is-selected' : '')
              + (interactive ? ' is-clickable' : '')
              + (draggingIds.includes(cell.id) ? ' is-dragging' : '')
            }
            style={{
              left: `calc(${(cell.x / GRID_SIZE) * 100}% + 1px)`,
              top: `calc(${(cell.y / GRID_SIZE) * 100}% + 1px)`,
              width: `calc(${(cell.w / GRID_SIZE) * 100}% - 2px)`,
              height: `calc(${(cell.h / GRID_SIZE) * 100}% - 2px)`,
            }}
            title={showLabels ? `${cell.w}×${cell.h} 格` : undefined}
            onPointerDown={(event) => beginCellPointer(event, cell)}
            onPointerMove={handlePointerMove}
            onPointerUp={endPointer}
            onPointerCancel={endPointer}
          >
            {showCellLabel ? <span className="ccx-custom-cell__label">{cell.w}×{cell.h}</span> : null}
            {interactive && selected && selectedIds.length === 1 ? (
              <>
                {(() => {
                  const handles: ResizeHandle[] = ['nw', 'ne', 'sw', 'se'];
                  if ((size * cell.w) / GRID_SIZE >= 32) handles.push('n', 's');
                  if ((size * cell.h) / GRID_SIZE >= 32) handles.push('e', 'w');
                  return handles.map((handle) => (
                    <span
                      key={handle}
                      className={`ccx-custom-handle ccx-custom-handle--${handle}`}
                      data-handle={handle}
                      onPointerDown={(event) => beginResize(event, cell, handle)}
                      onPointerMove={handlePointerMove}
                      onPointerUp={endPointer}
                      onPointerCancel={endPointer}
                    />
                  ));
                })()}
              </>
            ) : null}
          </span>
        );
      })}
      {marqueeBox ? (
        <span
          className="ccx-marquee"
          style={{
            left: marqueeBox.left,
            top: marqueeBox.top,
            width: marqueeBox.width,
            height: marqueeBox.height,
          }}
        />
      ) : null}
    </span>
  );

  if (!interactive) return canvasNode;

  return (
    <span
      className="ccx-canvas-hit"
      onPointerDown={startMarquee}
      onPointerMove={moveMarquee}
      onPointerUp={endMarquee}
      onPointerCancel={cancelMarquee}
    >
      {canvasNode}
    </span>
  );
}

/* ===== 商品类目 ===== */
const CATEGORY_SEP = ' / ';

type CatNode = { label: string; children?: CatNode[] };

const CATEGORY_PATHS: string[][] = [
  ['箱包及箱包辅料', '时装包', '单肩包'],
  ['箱包及箱包辅料', '时装包', '斜挎包'],
  ['箱包及箱包辅料', '时装包', '手提包'],
  ['箱包及箱包辅料', '功能箱包', '双肩包'],
  ['箱包及箱包辅料', '功能箱包', '胸包'],
  ['箱包及箱包辅料', '功能箱包', '腰包'],
  ['箱包及箱包辅料', '功能箱包', '旅行包'],
  ['箱包及箱包辅料', '功能箱包', '商务包'],
  ['箱包及箱包辅料', '箱包配件', '钥匙包'],
  ['箱包及箱包辅料', '箱包配件', '卡包'],
  ['箱包及箱包辅料', '箱包配件', '钱包'],
  ['箱包及箱包辅料', '旅行箱', '拉杆箱'],
  ['鞋', '男鞋', '休闲鞋'],
  ['鞋', '男鞋', '正装鞋'],
  ['鞋', '女鞋', '凉鞋'],
  ['鞋', '女鞋', '单鞋'],
  ['服配', '帽子', '棒球帽'],
  ['服配', '帽子', '渔夫帽'],
  ['服配', '腰带', '皮带'],
];

const CATEGORY_TREE: CatNode[] = CATEGORY_PATHS.reduce((roots: CatNode[], path) => {
  let level = roots;
  path.forEach((label) => {
    let node = level.find((item) => item.label === label);
    if (!node) {
      node = { label, children: [] };
      level.push(node);
    }
    level = node.children as CatNode[];
  });
  return roots;
}, []);

function collectLeafPaths(nodes: CatNode[], prefix: string[] = []): string[][] {
  return nodes.flatMap((node) => {
    const path = [...prefix, node.label];
    return node.children && node.children.length ? collectLeafPaths(node.children, path) : [path];
  });
}

const CATEGORY_LEAVES = collectLeafPaths(CATEGORY_TREE);

const categoryPath = (key: string) => key.split(CATEGORY_SEP);
const categoryLeafName = (key: string) => categoryPath(key).pop() ?? key;

const CP = (...segments: string[]) => segments.join(CATEGORY_SEP);

/* ===== 模板数据 ===== */
type TemplateKind = 'builtin' | 'custom';

type CollageTemplate = {
  id: string;
  name: string;
  kind: TemplateKind;
  layoutKey: string;
  custom: CustomConfig | null;
  count: number;
  categories: string[];
  loop: boolean;
  enabled: boolean;
  updatedAt: string;
};

const SEED_META: Record<string, { categories: string[]; loop: boolean; updatedAt: string }> = {
  '4-1': {
    categories: [CP('箱包及箱包辅料', '箱包配件', '钱包'), CP('箱包及箱包辅料', '箱包配件', '卡包')],
    loop: true,
    updatedAt: '2026-11-30 18:20',
  },
  '7-1': { categories: [], loop: false, updatedAt: '2026-11-24 10:12' },
  '7-2': { categories: [], loop: false, updatedAt: '2026-11-24 10:12' },
  '7-3': { categories: [], loop: false, updatedAt: '2026-11-24 10:12' },
  '7-4': {
    categories: [CP('箱包及箱包辅料', '功能箱包', '双肩包'), CP('箱包及箱包辅料', '时装包', '手提包')],
    loop: true,
    updatedAt: '2026-11-30 18:20',
  },
  '8-2': { categories: [], loop: false, updatedAt: '2026-11-24 10:12' },
  '8-3': { categories: [], loop: false, updatedAt: '2026-11-24 10:12' },
  '9-1': { categories: [CP('箱包及箱包辅料', '功能箱包', '商务包')], loop: false, updatedAt: '2026-11-26 15:40' },
  '9-2': { categories: [], loop: false, updatedAt: '2026-11-24 10:12' },
  '11-1': {
    categories: [
      CP('箱包及箱包辅料', '时装包', '单肩包'),
      CP('箱包及箱包辅料', '时装包', '斜挎包'),
      CP('箱包及箱包辅料', '功能箱包', '双肩包'),
    ],
    loop: true,
    updatedAt: '2026-11-29 09:36',
  },
  '14-1': {
    categories: [CP('箱包及箱包辅料', '时装包', '手提包'), CP('箱包及箱包辅料', '时装包', '单肩包')],
    loop: true,
    updatedAt: '2026-11-29 09:36',
  },
  '16-1': {
    categories: [CP('箱包及箱包辅料', '功能箱包', '双肩包'), CP('箱包及箱包辅料', '功能箱包', '胸包')],
    loop: true,
    updatedAt: '2026-11-29 09:36',
  },
  '19-1': {
    categories: [CP('箱包及箱包辅料', '时装包', '手提包'), CP('箱包及箱包辅料', '旅行箱', '拉杆箱')],
    loop: true,
    updatedAt: '2026-11-29 09:36',
  },
  '20-1': {
    categories: [CP('箱包及箱包辅料', '功能箱包', '腰包'), CP('箱包及箱包辅料', '功能箱包', '旅行包')],
    loop: true,
    updatedAt: '2026-11-29 09:36',
  },
  '23-1': {
    categories: [CP('箱包及箱包辅料', '时装包', '斜挎包'), CP('服配', '帽子', '棒球帽')],
    loop: true,
    updatedAt: '2026-11-29 09:36',
  },
};

const INITIAL_TEMPLATES: CollageTemplate[] = [
  ...LAYOUTS.map((item) => {
    const meta = SEED_META[item.key];
    return {
      id: `tpl-${item.key}`,
      name: item.name,
      kind: 'builtin' as const,
      layoutKey: item.key,
      custom: null,
      count: item.count,
      categories: meta.categories,
      loop: meta.loop,
      enabled: true,
      updatedAt: meta.updatedAt,
    };
  }),
  {
    id: 'tpl-custom-1',
    name: '九格混排',
    kind: 'custom',
    layoutKey: '',
    custom: {
      cells: [
        { id: 'seed-1', x: 0, y: 0, w: 12, h: 12 },
        { id: 'seed-2', x: 12, y: 0, w: 6, h: 12 },
        { id: 'seed-3', x: 18, y: 0, w: 6, h: 12 },
        { id: 'seed-4', x: 12, y: 12, w: 6, h: 12 },
        { id: 'seed-5', x: 18, y: 12, w: 6, h: 12 },
        { id: 'seed-6', x: 0, y: 12, w: 6, h: 6 },
        { id: 'seed-7', x: 6, y: 12, w: 6, h: 6 },
        { id: 'seed-8', x: 0, y: 18, w: 6, h: 6 },
        { id: 'seed-9', x: 6, y: 18, w: 6, h: 6 },
      ],
    },
    count: 9,
    categories: [],
    loop: false,
    enabled: true,
    updatedAt: '2026-11-30 16:05',
  },
];

const pad2 = (n: number) => String(n).padStart(2, '0');
const formatNow = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
};

const defaultCustom = (): CustomConfig => ({ cells: [] });

/* ===== 通用控件 ===== */
function LayoutThumb({ cells, className }: { cells: Rect[]; className?: string }) {
  return (
    <span className={className ?? 'ccx-thumb'}>
      {cells.map((cell, index) => (
        <span
          key={index}
          className="ccx-thumb__cell"
          style={{
            left: `calc(${cell.x * 100}% + 1px)`,
            top: `calc(${cell.y * 100}% + 1px)`,
            width: `calc(${cell.w * 100}% - 2px)`,
            height: `calc(${cell.h * 100}% - 2px)`,
          }}
        />
      ))}
    </span>
  );
}

function Switch({ checked, onChange, ariaLabel }: { checked: boolean; onChange: () => void; ariaLabel: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      className={checked ? 'ccx-switch is-on' : 'ccx-switch'}
      onClick={onChange}
    >
      <span className="ccx-switch__knob" />
    </button>
  );
}

function HelpTip({ text }: { text: string }) {
  return (
    <span className="ccx-help-wrap" tabIndex={0} aria-label={text}>
      <span className="ccx-help">?</span>
      <span className="ccx-help-bubble" role="tooltip">{text}</span>
    </span>
  );
}

function CheckMark({ state }: { state: 'off' | 'on' | 'part' }) {
  return (
    <span className={`ccx-check is-${state}`}>
      {state === 'on' ? <IconCheck /> : null}
      {state === 'part' ? <span className="ccx-check__dash" /> : null}
    </span>
  );
}

type SelectOption = { value: string; label: string };

function Select({
  value,
  options,
  onChange,
  placeholder = '全部',
  width = 140,
}: {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const current = options.find((item) => item.value === value);

  return (
    <div className="ccx-select" style={{ width }} ref={wrapRef}>
      <button
        type="button"
        className={open ? 'ccx-select__trigger is-open' : 'ccx-select__trigger'}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className={current ? 'ccx-select__value' : 'ccx-select__value is-placeholder'}>
          {current ? current.label : placeholder}
        </span>
        <IconCaretDown size={7} />
      </button>
      {open ? (
        <div className="ccx-select__menu" role="listbox">
          {options.map((item) => (
            <button
              type="button"
              key={item.value}
              role="option"
              aria-selected={item.value === value}
              className={item.value === value ? 'ccx-select__option is-active' : 'ccx-select__option'}
              onClick={() => {
                onChange(item.value);
                setOpen(false);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function RadioButton({ checked, label, onClick }: { checked: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      className={checked ? 'ccx-radio is-checked' : 'ccx-radio'}
      onClick={onClick}
    >
      <span className="ccx-radio__dot" />
      <span>{label}</span>
    </button>
  );
}

function Modal({
  title,
  width = 640,
  onClose,
  children,
  footer,
}: {
  title: string;
  width?: number;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="ccx-mask">
      <div className="ccx-modal" role="dialog" aria-modal="true" aria-label={title} style={{ width }}>
        <div className="ccx-modal__head">
          <h3 className="ccx-modal__title">{title}</h3>
          <button type="button" className="ccx-modal__close" aria-label="关闭" onClick={onClose}>
            <IconClose />
          </button>
        </div>
        <div className="ccx-modal__body">{children}</div>
        <div className="ccx-modal__foot">{footer}</div>
      </div>
    </div>
  );
}

/* ===== 类目级联 ===== */
function HighlightWord({ text, word }: { text: string; word: string }) {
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

function nodeLeafKeys(node: CatNode, prefix: string[]): string[] {
  const path = [...prefix, node.label];
  if (!node.children || node.children.length === 0) return [path.join(CATEGORY_SEP)];
  return node.children.flatMap((child) => nodeLeafKeys(child, path));
}

function CategoryCascader({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string[]>(() => {
    const first = value[0];
    return first ? categoryPath(first).slice(0, -1) : [];
  });

  const selected = new Set(value);
  const word = query.trim();

  const toggleLeaf = (key: string) => {
    onChange(selected.has(key) ? value.filter((item) => item !== key) : [...value, key]);
  };

  const toggleNode = (keys: string[]) => {
    if (keys.every((key) => selected.has(key))) {
      onChange(value.filter((key) => !keys.includes(key)));
      return;
    }
    onChange(Array.from(new Set([...value, ...keys])));
  };

  const columns: CatNode[][] = [CATEGORY_TREE];
  expanded.forEach((label, depth) => {
    const node = columns[depth].find((item) => item.label === label);
    if (node?.children?.length) columns.push(node.children);
  });

  const matches = word
    ? CATEGORY_LEAVES.filter((path) => path.some((segment) => segment.includes(word)))
    : [];

  return (
    <div className="ccx-cas">
      <div className="ccx-cas__search">
        <IconSearch />
        <input
          type="text"
          value={query}
          placeholder="搜索类目名称"
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <p className="ccx-cas__tip">勾选上级类目会同步选中其下全部末级类目</p>

      {word ? (
        <div className="ccx-cas__suggestions">
          {matches.length ? matches.map((path) => {
            const key = path.join(CATEGORY_SEP);
            const checked = selected.has(key);
            return (
              <button
                type="button"
                key={key}
                className={checked ? 'ccx-cas__suggestion is-checked' : 'ccx-cas__suggestion'}
                onClick={() => toggleLeaf(key)}
              >
                <CheckMark state={checked ? 'on' : 'off'} />
                <span className="ccx-cas__suggestion-label">
                  <HighlightWord text={key} word={word} />
                </span>
              </button>
            );
          }) : <div className="ccx-empty">没有匹配的类目</div>}
        </div>
      ) : (
        <div className="ccx-cas__panel">
          {columns.map((nodes, depth) => (
            <div className="ccx-cas__col" key={depth}>
              {nodes.map((node) => {
                const isLeaf = !node.children || node.children.length === 0;
                const path = [...expanded.slice(0, depth), node.label];
                const leafKeys = isLeaf ? [path.join(CATEGORY_SEP)] : nodeLeafKeys(node, path.slice(0, -1));
                const hit = leafKeys.filter((key) => selected.has(key)).length;
                const checked = leafKeys.length > 0 && hit === leafKeys.length;
                const indeterminate = !checked && hit > 0;
                const active = expanded[depth] === node.label;
                return (
                  <div
                    key={node.label}
                    role="menuitem"
                    tabIndex={0}
                    className={
                      'ccx-cas__node'
                      + (active ? ' is-active' : '')
                      + (checked ? ' is-checked' : '')
                      + (indeterminate ? ' is-partial' : '')
                    }
                    onClick={() => {
                      if (isLeaf) {
                        toggleLeaf(leafKeys[0]);
                      } else {
                        setExpanded([...expanded.slice(0, depth), node.label]);
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== 'Enter' && event.key !== ' ') return;
                      event.preventDefault();
                      if (isLeaf) toggleLeaf(leafKeys[0]);
                      else setExpanded([...expanded.slice(0, depth), node.label]);
                    }}
                  >
                    <span
                      className="ccx-cas__check"
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleNode(leafKeys);
                      }}
                    >
                      <CheckMark state={checked ? 'on' : indeterminate ? 'part' : 'off'} />
                    </span>
                    <span className="ccx-cas__label" title={node.label}>{node.label}</span>
                    {!isLeaf ? <span className="ccx-cas__arrow"><IconArrowRight /></span> : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      <div className="ccx-cas__selected">
        <span className="ccx-cas__selected-label">已选类目</span>
        <div className="ccx-cas__tags">
          {value.length ? value.map((key) => (
            <span className="ccx-tag ccx-tag--closable" key={key} title={key}>
              <span>{categoryLeafName(key)}</span>
              <button
                type="button"
                className="ccx-tag__close"
                aria-label={`移除 ${categoryLeafName(key)}`}
                onClick={() => onChange(value.filter((item) => item !== key))}
              >
                ×
              </button>
            </span>
          )) : <span className="ccx-muted">未选择</span>}
        </div>
      </div>
    </div>
  );
}

/* ===== 顶部运营菜单 ===== */
const NAV_TABS = ['首页', '租户', '系统管理', '会员中心', '物流', '运营', '菜单及用户', '设置'];

const OPS_GROUPS: { label: string; items: { label: string; active?: boolean }[] }[] = [
  { label: '帮助中心', items: [{ label: '帮助中心' }] },
  { label: '公告', items: [{ label: '公告' }, { label: '公告审核' }] },
  { label: '会员报表', items: [{ label: '客户报表' }, { label: '订单报表' }, { label: '销售报表' }] },
  { label: '拼图配置', items: [{ label: '主图拼图配置', active: true }] },
];

/* ===== 弹窗表单状态 ===== */
type EditorState = {
  id?: string;
  name: string;
  kind: TemplateKind;
  layoutKey: string;
  custom: CustomConfig;
  categories: string[];
  loop: boolean;
  enabled: boolean;
  selectedCellIds: string[];
};

/* ===== 页面 ===== */
export default function Prototype() {
  const [templates, setTemplates] = useState<CollageTemplate[]>(INITIAL_TEMPLATES);
  const [keyword, setKeyword] = useState('');
  const [countFilter, setCountFilter] = useState('');
  const [loopFilter, setLoopFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [opsOpen, setOpsOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorError, setEditorError] = useState('');
  const [customHint, setCustomHint] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [importLayoutKey, setImportLayoutKey] = useState('');
  const [pickerMode, setPickerMode] = useState<'import' | 'select'>('import');

  const [catTarget, setCatTarget] = useState<{ type: 'row'; id: string } | { type: 'editor' } | null>(null);
  const [catDraft, setCatDraft] = useState<string[]>([]);

  const [deleteTarget, setDeleteTarget] = useState<CollageTemplate | null>(null);

  useEffect(() => () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
  }, []);

  const openOps = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    setOpsOpen(true);
  };

  const closeOps = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => setOpsOpen(false), 140);
  };

  const countOptions = useMemo(() => (
    Array.from(new Set(templates.map((item) => item.count))).sort((a, b) => a - b)
  ), [templates]);

  const filtered = useMemo(() => {
    const kw = keyword.trim();
    return templates.filter((item) => {
      if (kw && !item.name.includes(kw)) return false;
      if (countFilter && item.count !== Number(countFilter)) return false;
      if (loopFilter === 'on' && !item.loop) return false;
      if (loopFilter === 'off' && item.loop) return false;
      if (statusFilter === 'on' && !item.enabled) return false;
      if (statusFilter === 'off' && item.enabled) return false;
      return true;
    });
  }, [templates, keyword, countFilter, loopFilter, statusFilter]);

  const resetFilters = () => {
    setKeyword('');
    setCountFilter('');
    setLoopFilter('');
    setStatusFilter('');
  };

  const openCreate = () => {
    const custom = defaultCustom();
    setEditor({
      name: '',
      kind: 'builtin',
      layoutKey: '9-1',
      custom,
      categories: [],
      loop: false,
      enabled: true,
      selectedCellIds: [],
    });
    setEditorError('');
    setCustomHint('');
    setImportOpen(false);
    setImportLayoutKey('');
  };

  const openEdit = (item: CollageTemplate) => {
    const isCustom = item.kind === 'custom';
    const custom = item.custom
      ? { cells: item.custom.cells.map((cell) => ({ ...cell })) }
      : defaultCustom();
    setEditor({
      id: item.id,
      name: item.name,
      kind: item.kind,
      layoutKey: isCustom ? '9-1' : item.layoutKey,
      custom,
      categories: [...item.categories],
      loop: item.loop,
      enabled: item.enabled,
      selectedCellIds: isCustom && custom.cells[0] ? [custom.cells[0].id] : [],
    });
    setEditorError('');
    setCustomHint('');
    setImportOpen(false);
    setImportLayoutKey('');
  };

  const saveEditor = () => {
    if (!editor) return;
    const name = editor.name.trim();
    if (!name) {
      setEditorError('请输入模板名称');
      return;
    }
    const custom: CustomConfig = {
      cells: editor.custom.cells.map((cell) => ({ ...cell })),
    };
    const currentLayout = LAYOUT_MAP.get(editor.layoutKey) ?? LAYOUTS[0];
    const isCustom = editor.kind === 'custom';
    if (isCustom) {
      const area = customArea(custom.cells);
      if (area < GRID_AREA) {
        setCustomHint(`画布还有 ${GRID_AREA - area} 格未覆盖，请拖动格子铺满后保存`);
        return;
      }
    }
    const count = isCustom ? custom.cells.length : currentLayout.count;

    if (editor.id) {
      setTemplates((prev) => prev.map((item) => (
        item.id === editor.id
          ? {
            ...item,
            name,
            kind: editor.kind,
            layoutKey: isCustom ? '' : currentLayout.key,
            custom: isCustom ? custom : null,
            count,
            categories: editor.categories,
            loop: editor.loop,
            enabled: editor.enabled,
            updatedAt: formatNow(),
          }
          : item
      )).sort((a, b) => a.count - b.count || a.name.localeCompare(b.name)));
    } else {
      const next: CollageTemplate = {
        id: `tpl-${Date.now()}`,
        name,
        kind: editor.kind,
        layoutKey: isCustom ? '' : currentLayout.key,
        custom: isCustom ? custom : null,
        count,
        categories: editor.categories,
        loop: editor.loop,
        enabled: editor.enabled,
        updatedAt: formatNow(),
      };
      setTemplates((prev) => [...prev, next].sort((a, b) => a.count - b.count || a.name.localeCompare(b.name)));
    }
    setEditor(null);
    setEditorError('');
    setCustomHint('');
  };

  const toggleLoop = (id: string) => {
    setTemplates((prev) => prev.map((item) => (item.id === id ? { ...item, loop: !item.loop, updatedAt: formatNow() } : item)));
  };

  const toggleEnabled = (id: string) => {
    setTemplates((prev) => prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled, updatedAt: formatNow() } : item)));
  };

  const openRowCategories = (item: CollageTemplate) => {
    setCatTarget({ type: 'row', id: item.id });
    setCatDraft([...item.categories]);
  };

  const openEditorCategories = () => {
    if (!editor) return;
    setCatTarget({ type: 'editor' });
    setCatDraft([...editor.categories]);
  };

  const confirmCategories = () => {
    if (!catTarget) return;
    if (catTarget.type === 'row') {
      const rowId = catTarget.id;
      setTemplates((prev) => prev.map((item) => (
        item.id === rowId ? { ...item, categories: catDraft, updatedAt: formatNow() } : item
      )));
    } else {
      setEditor((prev) => (prev ? { ...prev, categories: catDraft } : prev));
    }
    setCatTarget(null);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setTemplates((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const applyCustomCells = (cells: CustomCell[], selectedCellIds: string[]) => {
    setEditor((prev) => (prev ? {
      ...prev,
      custom: { cells },
      selectedCellIds,
    } : prev));
    setCustomHint('');
  };

  const updateCustomCells = (cells: CustomCell[]) => {
    setEditor((prev) => (prev ? {
      ...prev,
      custom: { cells },
      selectedCellIds: prev.selectedCellIds.filter((id) => cells.some((cell) => cell.id === id)),
    } : prev));
    setCustomHint('');
  };

  const changeSelection = (ids: string[]) => {
    setEditor((prev) => (prev ? { ...prev, selectedCellIds: ids } : prev));
  };

  const switchTemplateKind = (kind: TemplateKind) => {
    setEditor((prev) => (prev ? { ...prev, kind } : prev));
    setCustomHint('');
  };

  const confirmTemplatePicker = () => {
    if (!editor || !importLayoutKey) return;
    const layout = LAYOUT_MAP.get(importLayoutKey);
    if (!layout) return;
    if (pickerMode === 'select') {
      setEditor((prev) => (prev ? { ...prev, layoutKey: layout.key } : prev));
    } else {
      const cells = layoutToCustomCells(layout);
      setEditor((prev) => (prev ? {
        ...prev,
        kind: 'custom',
        custom: { cells },
        selectedCellIds: cells[0] ? [cells[0].id] : [],
      } : prev));
    }
    setImportOpen(false);
    setImportLayoutKey('');
    setCustomHint('');
  };

  const addCustomCell = () => {
    if (!editor) return;
    if (customArea(editor.custom.cells) >= GRID_AREA) {
      setCustomHint('画布已铺满，不能再添加格子');
      return;
    }
    for (const size of [6, 4, 3, 2, 1]) {
      const spot = findFreeSpot(editor.custom.cells, size, size);
      if (spot) {
        const nextCell: CustomCell = { id: newCustomCellId(), x: spot.x, y: spot.y, w: size, h: size };
        applyCustomCells([...editor.custom.cells, nextCell], [nextCell.id]);
        return;
      }
    }
    setCustomHint('画布没有合适的空位，请拖小或移动现有格子后再添加');
  };

  const copyCustomCells = () => {
    if (!editor) return;
    const selectedSet = new Set(editor.selectedCellIds);
    const selected = editor.custom.cells.filter((cell) => selectedSet.has(cell.id));
    if (selected.length === 0) return;

    const deltas: { dx: number; dy: number }[] = [];
    for (let dy = -GRID_SIZE; dy <= GRID_SIZE; dy += 1) {
      for (let dx = -GRID_SIZE; dx <= GRID_SIZE; dx += 1) {
        if (dx !== 0 || dy !== 0) deltas.push({ dx, dy });
      }
    }
    deltas.sort((a, b) => (
      Math.abs(a.dx) + Math.abs(a.dy) - (Math.abs(b.dx) + Math.abs(b.dy))
      || a.dy - b.dy
      || a.dx - b.dx
    ));

    for (const delta of deltas) {
      const moved = selected.map((cell) => ({ ...cell, x: cell.x + delta.dx, y: cell.y + delta.dy }));
      if (moved.some((cell) => cell.x < 0 || cell.y < 0 || cell.x + cell.w > GRID_SIZE || cell.y + cell.h > GRID_SIZE)) continue;
      if (moved.some((cell) => editor.custom.cells.some((existing) => rectOverlap(cell, existing)))) continue;
      const copies = moved.map((cell) => ({ ...cell, id: newCustomCellId() }));
      applyCustomCells([...editor.custom.cells, ...copies], copies.map((cell) => cell.id));
      return;
    }

    setCustomHint('画布没有空位，无法复制选中的格子，请先缩小或删除其他格子');
  };

  const removeCustomCells = () => {
    if (!editor || editor.selectedCellIds.length === 0) return;
    const selectedSet = new Set(editor.selectedCellIds);
    applyCustomCells(editor.custom.cells.filter((cell) => !selectedSet.has(cell.id)), []);
  };

  const clearCustomCells = () => {
    if (!editor) return;
    applyCustomCells([], []);
  };

  const editorLayout = editor ? LAYOUT_MAP.get(editor.layoutKey) ?? LAYOUTS[0] : null;
  const editorArea = editor ? customArea(editor.custom.cells) : 0;

  const renderThumb = (item: CollageTemplate) => {
    if (item.kind === 'custom' && item.custom) {
      return (
        <span className="ccx-thumb ccx-thumb--custom">
          <CustomCanvas config={item.custom} size={40} />
        </span>
      );
    }
    const current = LAYOUT_MAP.get(item.layoutKey);
    return current ? <LayoutThumb cells={current.cells} /> : null;
  };

  return (
    <div className="ccx-app">
      <header className="ccx-navbar">
        <div className="ccx-brand">
          <img className="ccx-logo" src={logoImage} alt="骆驼队长" />
          <span className="ccx-brand-text">后台管理系统</span>
        </div>
        <span className="ccx-nav-divider">|</span>
        <nav className="ccx-nav-menu" aria-label="一级导航">
          {NAV_TABS.map((tab) => (
            tab === '运营' ? (
              <div
                className="ccx-ops-wrap"
                key={tab}
                onMouseEnter={openOps}
                onMouseLeave={closeOps}
              >
                <button
                  type="button"
                  className="ccx-nav-item is-active"
                  aria-haspopup="true"
                  aria-expanded={opsOpen}
                  onClick={openOps}
                >
                  运营
                </button>
                {opsOpen ? (
                  <div className="ccx-ops-panel">
                    {OPS_GROUPS.map((group) => (
                      <div className="ccx-ops-group" key={group.label}>
                        <div className="ccx-ops-group__label">{group.label}</div>
                        <div className="ccx-ops-group__items">
                          {group.items.map((item) => (
                            <button
                              type="button"
                              key={item.label}
                              className={item.active ? 'ccx-ops-item is-active' : 'ccx-ops-item'}
                              onClick={() => setOpsOpen(false)}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <span className="ccx-nav-item" key={tab}>{tab}</span>
            )
          ))}
        </nav>
        <div className="ccx-nav-right">
          <button type="button" className="ccx-nav-icon" aria-label="菜单"><IconMenu /></button>
          <button type="button" className="ccx-nav-icon" aria-label="消息"><IconChat /></button>
          <button type="button" className="ccx-nav-icon" aria-label="搜索"><IconSearch size={18} /></button>
          <button type="button" className="ccx-nav-icon" aria-label="全屏"><IconFullscreen /></button>
          <div className="ccx-avatar-wrap">
            <img className="ccx-avatar" src={avatarImage} alt="账号头像" />
            <span className="ccx-avatar-caret"><IconCaretDown size={10} stroke={1.6} /></span>
          </div>
        </div>
      </header>

      <div className="ccx-breadcrumb-bar">
        <span className="ccx-crumb">运营</span>
        <span className="ccx-crumb-sep">/</span>
        <span className="ccx-crumb">拼图配置</span>
        <span className="ccx-crumb-sep">/</span>
        <span className="ccx-crumb is-current">主图拼图配置</span>
      </div>

      <main className="ccx-main">
        <section className="ccx-card">
          <div className="ccx-toolbar">
            <div className="ccx-filters">
              <input
                className="ccx-input ccx-input--keyword"
                type="text"
                value={keyword}
                placeholder="搜索模板名称"
                onChange={(event) => setKeyword(event.target.value)}
              />
              <Select
                value={countFilter}
                onChange={setCountFilter}
                width={130}
                options={[
                  { value: '', label: '全部张数' },
                  ...countOptions.map((count) => ({ value: String(count), label: `${count} 张` })),
                ]}
              />
              <Select
                value={loopFilter}
                onChange={setLoopFilter}
                width={150}
                options={[
                  { value: '', label: '循环刊登：全部' },
                  { value: 'on', label: '循环刊登：已关联' },
                  { value: 'off', label: '循环刊登：未关联' },
                ]}
              />
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                width={130}
                options={[
                  { value: '', label: '全部状态' },
                  { value: 'on', label: '启用' },
                  { value: 'off', label: '停用' },
                ]}
              />
              <button type="button" className="ccx-btn ccx-btn--plain" onClick={resetFilters}>重置</button>
            </div>
            <button type="button" className="ccx-btn ccx-btn--warning" onClick={openCreate}>
              <IconPlus />
              <span>新增模板</span>
            </button>
          </div>

          <div className="ccx-table-wrap">
            <table className="ccx-table">
              <thead>
                <tr>
                  <th className="col-template">模板</th>
                  <th className="col-category">
                    推荐类目
                    <HelpTip text="商品类目匹配时，该模板会出现在主图拼图左侧的推荐列表中" />
                  </th>
                  <th className="col-status">
                    状态
                    <HelpTip text="停用后，主图拼图与循环刊登都不展示该模板" />
                  </th>
                  <th className="col-loop">
                    循环刊登
                    <HelpTip text="开启后，该模板会出现在「更新发布 › 随机首图拼图」的可选模板中" />
                  </th>
                  <th className="col-updated">更新时间</th>
                  <th className="col-actions">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const names = item.categories.map(categoryLeafName);
                  const shown = names.slice(0, 2);
                  const rest = names.length - shown.length;
                  return (
                    <tr key={item.id} className={item.enabled ? undefined : 'is-off'}>
                      <td>
                        <div className="ccx-template">
                          {renderThumb(item)}
                          <div className="ccx-template__info">
                            <span className="ccx-template__name" title={item.name}>{item.name}</span>
                            <span className="ccx-template__meta">
                              {item.count} {item.kind === 'custom' ? '格 · 自定义排版' : '张'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="ccx-category-cell">
                          <div className="ccx-tags" title={item.categories.length ? item.categories.join('、') : undefined}>
                            {shown.length ? shown.map((name, index) => (
                              <span className="ccx-tag" key={`${name}-${index}`} title={item.categories[index]}>{name}</span>
                            )) : (
                              <span className="ccx-muted">未配置</span>
                            )}
                            {rest > 0 ? <span className="ccx-tag ccx-tag--more">+{rest}</span> : null}
                          </div>
                          <button type="button" className="ccx-link" onClick={() => openRowCategories(item)}>设置</button>
                        </div>
                      </td>
                      <td>
                        <div className="ccx-loop-cell">
                          <Switch
                            checked={item.enabled}
                            ariaLabel={`${item.name} 启用状态`}
                            onChange={() => toggleEnabled(item.id)}
                          />
                          <span className={item.enabled ? 'ccx-status-label is-on' : 'ccx-status-label'}>
                            {item.enabled ? '启用' : '停用'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="ccx-loop-cell">
                          <Switch
                            checked={item.loop}
                            ariaLabel={`${item.name} 关联循环刊登`}
                            onChange={() => toggleLoop(item.id)}
                          />
                          <span className={item.loop ? 'ccx-loop-label is-on' : 'ccx-loop-label'}>
                            {item.loop ? '已关联' : '未关联'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="ccx-time">{item.updatedAt}</span>
                      </td>
                      <td>
                        <div className="ccx-row-actions">
                          <button type="button" className="ccx-link" onClick={() => openEdit(item)}>编辑</button>
                          <span className="ccx-row-actions__sep" />
                          <button type="button" className="ccx-link ccx-link--danger" onClick={() => setDeleteTarget(item)}>删除</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="ccx-empty">暂无符合条件的模板</div>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {editor ? (
        <Modal
          title={editor.id ? '编辑模板' : '新增模板'}
          width={720}
          onClose={() => setEditor(null)}
          footer={(
            <>
              <button type="button" className="ccx-btn ccx-btn--plain" onClick={() => setEditor(null)}>取消</button>
              <button type="button" className="ccx-btn ccx-btn--primary" onClick={saveEditor}>确定</button>
            </>
          )}
        >
          <div className="ccx-form">
            <div className="ccx-form__row">
              <label className="ccx-form__label"><i className="ccx-required">*</i>模板名称</label>
              <div className="ccx-form__control">
                <input
                  className={editorError ? 'ccx-input is-error' : 'ccx-input'}
                  style={{ width: 320 }}
                  type="text"
                  maxLength={20}
                  value={editor.name}
                  placeholder="请输入模板名称，最多 20 个字"
                  onChange={(event) => {
                    setEditor((prev) => (prev ? { ...prev, name: event.target.value } : prev));
                    if (editorError) setEditorError('');
                  }}
                />
                {editorError ? <p className="ccx-form__error">{editorError}</p> : null}
              </div>
            </div>

            <div className="ccx-form__row">
              <label className="ccx-form__label">模板类型</label>
              <div className="ccx-form__control">
                <div className="ccx-radio-group" role="radiogroup" aria-label="模板类型">
                  <RadioButton
                    checked={editor.kind === 'builtin'}
                    label="内置模板"
                    onClick={() => switchTemplateKind('builtin')}
                  />
                  <RadioButton
                    checked={editor.kind === 'custom'}
                    label="自定义模板"
                    onClick={() => switchTemplateKind('custom')}
                  />
                </div>
              </div>
            </div>

            {editor.kind === 'builtin' ? (
              <>
                <div className="ccx-form__row">
                  <label className="ccx-form__label">模板版式</label>
                  <div className="ccx-form__control">
                    <button
                      type="button"
                      className="ccx-layout-trigger"
                      onClick={() => {
                        setPickerMode('select');
                        setImportLayoutKey(editor.layoutKey);
                        setImportOpen(true);
                      }}
                    >
                      <LayoutThumb cells={(editorLayout ?? LAYOUTS[0]).cells} className="ccx-thumb ccx-layout-trigger__thumb" />
                      <span className="ccx-layout-trigger__info">
                        <span className="ccx-layout-trigger__name">
                          {(editorLayout ?? LAYOUTS[0]).count} 张 · {(editorLayout ?? LAYOUTS[0]).name}
                        </span>
                        <span className="ccx-layout-trigger__hint">点击更换内置模板</span>
                      </span>
                      <span className="ccx-layout-trigger__action">选择模板</span>
                    </button>
                    <p className="ccx-form__hint">从 15 套内置模板中选择一套作为当前模板版式。</p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="ccx-form__row">
                  <label className="ccx-form__label">画布格子</label>
                  <div className="ccx-form__control">
                    <div className="ccx-canvas-toolbar">
                      <div className="ccx-canvas-meta">
                        <span className="ccx-inline-label">已添加 {editor.custom.cells.length} 个格子</span>
                        <span className={editorArea === GRID_AREA ? 'ccx-fill-tag is-full' : 'ccx-fill-tag'}>
                          已覆盖 {editorArea}/{GRID_AREA} 格
                        </span>
                        {editor.selectedCellIds.length ? (
                          <span className="ccx-select-tag">已选 {editor.selectedCellIds.length} 个</span>
                        ) : null}
                      </div>
                      <div className="ccx-canvas-actions">
                        <button
                          type="button"
                          className="ccx-btn ccx-btn--plain ccx-btn--sm"
                          onClick={() => {
                            setPickerMode('import');
                            setImportLayoutKey('');
                            setImportOpen(true);
                          }}
                        >
                          从内置模板导入
                        </button>
                        <button
                          type="button"
                          className="ccx-btn ccx-btn--plain ccx-btn--sm"
                          onClick={addCustomCell}
                          disabled={editorArea >= GRID_AREA}
                        >
                          <IconPlus />
                          <span>添加格子</span>
                        </button>
                        <button
                          type="button"
                          className="ccx-btn ccx-btn--plain ccx-btn--sm"
                          onClick={copyCustomCells}
                          disabled={editor.selectedCellIds.length === 0}
                        >
                          复制
                        </button>
                        <button
                          type="button"
                          className="ccx-link ccx-link--danger"
                          onClick={removeCustomCells}
                          disabled={editor.selectedCellIds.length === 0}
                        >
                          删除选中
                        </button>
                        <button
                          type="button"
                          className="ccx-link ccx-link--danger"
                          onClick={clearCustomCells}
                          disabled={editor.custom.cells.length === 0}
                        >
                          清空画布
                        </button>
                      </div>
                    </div>

                    <div className="ccx-custom-stage">
                      <CustomCanvas
                        config={editor.custom}
                        size={300}
                        interactive
                        showLabels
                        selectedIds={editor.selectedCellIds}
                        onSelectionChange={changeSelection}
                        onChange={updateCustomCells}
                      />
                    </div>

                    {customHint ? <p className="ccx-form__error">{customHint}</p> : null}
                    {editorArea < GRID_AREA ? (
                      <p className="ccx-form__warn">画布还有 {GRID_AREA - editorArea} 格未覆盖，需铺满后才能保存。</p>
                    ) : null}
                    <p className="ccx-form__hint">画布固定 1:1，按 24×24 网格吸附；点击格子选中，按住 Ctrl/⌘ 点选，或在画布内外空白处拖拽框选多个；拖动整组移动，单选后可拖四边或四角缩放。</p>
                  </div>
                </div>
              </>
            )}

            <div className="ccx-form__row">
              <label className="ccx-form__label">推荐类目</label>
              <div className="ccx-form__control">
                <div className="ccx-form__inline">
                  <div
                    className="ccx-tags ccx-tags--form"
                    title={editor.categories.length ? editor.categories.map(categoryLeafName).join('、') : undefined}
                  >
                    {editor.categories.length ? (
                      <>
                        {editor.categories.slice(0, 2).map((key, index) => (
                          <span className="ccx-tag" key={`${key}-${index}`} title={key}>{categoryLeafName(key)}</span>
                        ))}
                        {editor.categories.length > 2 ? (
                          <span className="ccx-tag ccx-tag--more">+{editor.categories.length - 2}</span>
                        ) : null}
                      </>
                    ) : <span className="ccx-muted">未配置</span>}
                  </div>
                  <button type="button" className="ccx-btn ccx-btn--plain ccx-btn--sm" onClick={openEditorCategories}>选择类目</button>
                </div>
                <p className="ccx-form__hint">商品类目匹配时，该模板会出现在主图拼图左侧的推荐列表中；不配置则只在普通模板列表中展示。</p>
              </div>
            </div>

            <div className="ccx-form__row">
              <label className="ccx-form__label">关联循环刊登</label>
              <div className="ccx-form__control">
                <div className="ccx-form__inline">
                  <Switch
                    checked={editor.loop}
                    ariaLabel="关联循环刊登"
                    onChange={() => setEditor((prev) => (prev ? { ...prev, loop: !prev.loop } : prev))}
                  />
                  <span className="ccx-loop-label is-plain">{editor.loop ? '已关联' : '未关联'}</span>
                </div>
                <p className="ccx-form__hint">开启后，该模板会出现在「更新发布 › 随机首图拼图」的可选模板中。</p>
              </div>
            </div>

            <div className="ccx-form__row">
              <label className="ccx-form__label">启用状态</label>
              <div className="ccx-form__control">
                <div className="ccx-form__inline">
                  <Switch
                    checked={editor.enabled}
                    ariaLabel="启用状态"
                    onChange={() => setEditor((prev) => (prev ? { ...prev, enabled: !prev.enabled } : prev))}
                  />
                  <span className="ccx-status-label is-plain">{editor.enabled ? '启用' : '停用'}</span>
                </div>
                <p className="ccx-form__hint">停用后，主图拼图与循环刊登都不展示该模板。</p>
              </div>
            </div>
          </div>
        </Modal>
      ) : null}

      {editor && importOpen ? (
        <Modal
          title={pickerMode === 'select' ? '选择内置模板' : '从内置模板导入'}
          width={760}
          onClose={() => {
            setImportOpen(false);
            setImportLayoutKey('');
          }}
          footer={(
            <>
              <button
                type="button"
                className="ccx-btn ccx-btn--plain"
                onClick={() => {
                  setImportOpen(false);
                  setImportLayoutKey('');
                }}
              >
                取消
              </button>
              <button
                type="button"
                className="ccx-btn ccx-btn--primary"
                disabled={!importLayoutKey}
                onClick={confirmTemplatePicker}
              >
                {pickerMode === 'select' ? '确定' : '确定导入'}
              </button>
            </>
          )}
        >
          <p className="ccx-import-hint">
            {pickerMode === 'select'
              ? '选择一套内置模板作为当前模板版式，确定后更新模板版式。'
              : '选择一套内置模板导入到当前画布，导入会覆盖当前内容；新建自定义模板默认是空白画布。'}
          </p>
          <div className="ccx-import-grid">
            {LAYOUTS.map((item) => (
              <button
                type="button"
                key={item.key}
                className={importLayoutKey === item.key ? 'ccx-import-card is-active' : 'ccx-import-card'}
                aria-pressed={importLayoutKey === item.key}
                onClick={() => setImportLayoutKey(item.key)}
              >
                <LayoutThumb cells={item.cells} className="ccx-thumb ccx-import-thumb" />
                <span className="ccx-import-name">{item.count} 张 · {item.name}</span>
              </button>
            ))}
          </div>
        </Modal>
      ) : null}

      {catTarget ? (
        <Modal
          title="配置推荐类目"
          width={740}
          onClose={() => setCatTarget(null)}
          footer={(
            <>
              <span className="ccx-selected-count">已选 {catDraft.length} 个类目</span>
              <button type="button" className="ccx-btn ccx-btn--plain" onClick={() => setCatTarget(null)}>取消</button>
              <button type="button" className="ccx-btn ccx-btn--primary" onClick={confirmCategories}>确定</button>
            </>
          )}
        >
          <CategoryCascader value={catDraft} onChange={setCatDraft} />
        </Modal>
      ) : null}

      {deleteTarget ? (
        <Modal
          title="提示"
          width={420}
          onClose={() => setDeleteTarget(null)}
          footer={(
            <>
              <button type="button" className="ccx-btn ccx-btn--plain" onClick={() => setDeleteTarget(null)}>取消</button>
              <button type="button" className="ccx-btn ccx-btn--primary" onClick={confirmDelete}>确定</button>
            </>
          )}
        >
          <p className="ccx-confirm-text">
            确定删除模板「{deleteTarget.name}」吗？删除后主图拼图与循环刊登中都不再展示该模板。
          </p>
        </Modal>
      ) : null}
    </div>
  );
}
