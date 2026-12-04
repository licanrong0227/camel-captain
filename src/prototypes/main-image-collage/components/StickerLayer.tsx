/**
 * 画布贴图（图标）层：插入后可在画布内拖动、等比缩放、旋转，四周位置与尺寸始终限制在画布内。
 * 画布坐标为 0..size（size 为画布边长），与模板格子共用同一坐标系。
 */

import React from 'react';

export type Sticker = {
  id: string;
  src: string;
  white: boolean;
  cx: number;
  cy: number;
  w: number;
  h: number;
  angle: number;
};

const MIN_SIZE = 40;

const stickerBBox = (s: Pick<Sticker, 'w' | 'h' | 'angle'>) => {
  const rad = (s.angle * Math.PI) / 180;
  const c = Math.abs(Math.cos(rad));
  const n = Math.abs(Math.sin(rad));
  return {
    halfW: (s.w * c + s.h * n) / 2,
    halfH: (s.w * n + s.h * c) / 2,
  };
};

const clampSticker = (s: Sticker, size: number): Sticker => {
  const maxW = (size * 0.98) / (Math.abs(Math.cos((s.angle * Math.PI) / 180)) + Math.abs(Math.sin((s.angle * Math.PI) / 180)));
  const w = Math.min(Math.max(s.w, MIN_SIZE), maxW);
  const h = (w / s.w) * s.h;
  const box = stickerBBox({ w, h, angle: s.angle });
  return {
    ...s,
    w,
    h,
    cx: Math.min(size - box.halfW, Math.max(box.halfW, s.cx)),
    cy: Math.min(size - box.halfH, Math.max(box.halfH, s.cy)),
  };
};

type DragState = {
  mode: 'move' | 'resize' | 'rotate';
  id: string;
  startX: number;
  startY: number;
  base: Sticker;
  startAngle: number;
  startDist: number;
};

export default function StickerLayer({
  stickers,
  selectedId,
  size,
  onSelect,
  onChange,
  onDelete,
}: {
  stickers: Sticker[];
  selectedId: string | null;
  size: number;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: Partial<Sticker>) => void;
  onDelete: (id: string) => void;
}) {
  const layerRef = React.useRef<HTMLDivElement>(null);
  const dragRef = React.useRef<DragState | null>(null);
  const [activeDragId, setActiveDragId] = React.useState<string | null>(null);
  const [hoverId, setHoverId] = React.useState<string | null>(null);
  const hoverTimerRef = React.useRef<number | null>(null);

  // 移出后延迟收起，避免从图标移动到旋转/缩放手柄的途中控件先消失
  const setHover = (id: string | null) => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (id) {
      setHoverId(id);
      return;
    }
    hoverTimerRef.current = window.setTimeout(() => setHoverId(null), 300);
  };

  React.useEffect(
    () => () => {
      if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
    },
    [],
  );

  const toCanvasPoint = (clientX: number, clientY: number) => {
    const el = layerRef.current;
    if (!el) return { x: 0, y: 0, scale: 1 };
    const rect = el.getBoundingClientRect();
    const scale = rect.width / size || 1;
    return { x: (clientX - rect.left) / scale, y: (clientY - rect.top) / scale, scale };
  };

  const startDrag = (e: React.PointerEvent, s: Sticker, mode: DragState['mode']) => {
    const p = toCanvasPoint(e.clientX, e.clientY);
    dragRef.current = {
      mode,
      id: s.id,
      startX: p.x,
      startY: p.y,
      base: s,
      startAngle: Math.atan2(p.y - s.cy, p.x - s.cx),
      startDist: Math.max(1, Math.hypot(p.x - s.cx, p.y - s.cy)),
    };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // 合成事件没有活动指针，忽略捕获失败
    }
    onSelect(s.id);
    setActiveDragId(s.id);
  };

  const handleMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const p = toCanvasPoint(e.clientX, e.clientY);
    const base = d.base;
    if (d.mode === 'move') {
      onChange(d.id, clampSticker({ ...base, cx: base.cx + (p.x - d.startX), cy: base.cy + (p.y - d.startY) }, size));
    } else if (d.mode === 'resize') {
      const dist = Math.max(1, Math.hypot(p.x - base.cx, p.y - base.cy));
      const nextW = Math.max(MIN_SIZE, base.w * (dist / d.startDist));
      const ratio = base.h / base.w;
      onChange(d.id, clampSticker({ ...base, w: nextW, h: nextW * ratio }, size));
    } else {
      const angle = Math.atan2(p.y - base.cy, p.x - base.cx);
      const deg = base.angle + ((angle - d.startAngle) * 180) / Math.PI;
      onChange(d.id, clampSticker({ ...base, angle: Math.round(deg * 10) / 10 }, size));
    }
  };

  const endDrag = () => {
    dragRef.current = null;
    setActiveDragId(null);
  };

  return (
    <div className="cp-stickers" ref={layerRef}>
      {stickers.map((s) => {
        const selected = s.id === selectedId;
        return (
          <div
            key={s.id}
            className={[
              'cp-sticker',
              selected || s.id === activeDragId ? 'is-selected' : '',
              hoverId === s.id ? 'is-hovered' : '',
              s.id === activeDragId ? 'is-dragging' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{
              left: s.cx,
              top: s.cy,
              width: s.w,
              height: s.h,
              transform: `translate(-50%, -50%) rotate(${s.angle}deg)`,
            }}
            onPointerEnter={() => setHover(s.id)}
            onPointerLeave={() => setHover(null)}
            onPointerDown={(e) => {
              e.stopPropagation();
              startDrag(e, s, 'move');
            }}
            onPointerMove={handleMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <img
              className={s.white ? 'cp-sticker__img cp-sticker__img--white' : 'cp-sticker__img'}
              src={s.src}
              alt=""
              draggable={false}
            />
            <button
              type="button"
              className="cp-sticker__del"
              aria-label="删除图标"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(s.id);
              }}
            >
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
            <span className="cp-sticker__rotate-line" />
            <span
              className="cp-sticker__rotate"
              title="拖拽旋转"
              onPointerDown={(e) => {
                e.stopPropagation();
                startDrag(e, s, 'rotate');
              }}
            />
            <span
              className="cp-sticker__resize"
              title="拖拽调整大小"
              onPointerDown={(e) => {
                e.stopPropagation();
                startDrag(e, s, 'resize');
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
