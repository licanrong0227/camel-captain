import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  animate,
  createAnimatable,
  createDraggable,
  createSpring,
  createTimeline,
  onScroll,
  stagger,
  svg,
  text,
} from 'animejs';
import type { Draggable, JSAnimation, TextSplitter, Timeline } from 'animejs';
import { Check, Pause, Play, RotateCcw } from 'lucide-react';

type DemoCardProps = {
  index: string;
  title: string;
  api: string;
  desc: string;
  code: string;
  wide?: boolean;
  children: React.ReactNode;
};

function DemoCard({ index, title, api, desc, code, wide, children }: DemoCardProps) {
  return (
    <section className={'aj-card' + (wide ? ' aj-card--wide' : '')}>
      <div className="aj-card-head">
        <span className="aj-index">{index}</span>
        <h3 className="aj-card-title">{title}</h3>
        <code className="aj-api">{api}</code>
      </div>
      <p className="aj-card-desc">{desc}</p>
      {children}
      <pre className="aj-code">
        <code>{code}</code>
      </pre>
    </section>
  );
}

/* ---------------- 01 基础补间 ---------------- */

export function BasicTweenDemo() {
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<JSAnimation | null>(null);

  const play = useCallback(() => {
    const stage = stageRef.current;
    const box = boxRef.current;
    if (!stage || !box) return;
    animRef.current?.revert();
    animRef.current = null;
    const travel = Math.max(0, stage.clientWidth - box.offsetWidth - 56);
    animRef.current = animate(box, {
      x: [
        { to: travel, duration: 900, ease: 'outExpo' },
        { to: 0, duration: 900, ease: 'inOutQuad' },
      ],
      rotate: [
        { to: 180, duration: 900, ease: 'outExpo' },
        { to: 360, duration: 900, ease: 'inOutQuad' },
      ],
      borderRadius: [
        { to: '50%', duration: 900, ease: 'outExpo' },
        { to: '16px', duration: 900, ease: 'inOutQuad' },
      ],
      backgroundColor: [
        { to: '#2A3142', duration: 900, ease: 'outExpo' },
        { to: '#FF7D29', duration: 900, ease: 'inOutQuad' },
      ],
      scale: [
        { to: 1.15, duration: 450, ease: 'outBack' },
        { to: 1, duration: 1350, ease: 'inOutQuad' },
      ],
    });
  }, []);

  useEffect(() => {
    play();
    return () => {
      animRef.current?.revert();
      animRef.current = null;
    };
  }, [play]);

  return (
    <DemoCard
      index="01"
      title="基础补间动画"
      api="animate()"
      desc="最常用的入口：给定目标元素和一组属性，anime 会同时补间位移、旋转、圆角、颜色与缩放。"
      code={`animate('.box', {
  x: [0, 220],
  rotate: 180,
  borderRadius: '50%',
  backgroundColor: '#FF7D29',
  scale: [1, 1.15, 1],
  duration: 900,
  ease: 'outExpo',
});`}
    >
      <div className="aj-stage" ref={stageRef}>
        <div className="aj-tween-guide" />
        <div className="aj-tween-box" ref={boxRef} />
      </div>
      <div className="aj-controls">
        <button type="button" className="aj-btn aj-btn--primary" onClick={play}>
          <RotateCcw size={14} />
          重播
        </button>
      </div>
    </DemoCard>
  );
}

/* ---------------- 02 缓动函数 ---------------- */

const EASINGS: Array<{ name: string; ease: string; color: string }> = [
  { name: 'linear', ease: 'linear', color: '#94A3B8' },
  { name: 'outQuad', ease: 'outQuad', color: '#3B82F6' },
  { name: 'outExpo', ease: 'outExpo', color: '#8B5CF6' },
  { name: 'outBack', ease: 'outBack', color: '#F5B301' },
  { name: 'outElastic', ease: 'outElastic(1, .5)', color: '#FF7D29' },
  { name: 'outBounce', ease: 'outBounce', color: '#19B37B' },
];

export function EasingDemo() {
  const listRef = useRef<HTMLDivElement>(null);
  const animsRef = useRef<JSAnimation[]>([]);

  const play = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    animsRef.current.forEach((anim) => anim.revert());
    animsRef.current = [];
    const rows = Array.from(list.querySelectorAll<HTMLElement>('.aj-ease-row'));
    rows.forEach((row, i) => {
      const track = row.querySelector<HTMLElement>('.aj-ease-track');
      const dot = row.querySelector<HTMLElement>('.aj-ease-dot');
      const config = EASINGS[i];
      if (!track || !dot || !config) return;
      const travel = Math.max(0, track.clientWidth - dot.offsetWidth);
      animsRef.current.push(
        animate(dot, {
          x: [0, travel],
          duration: 1400,
          ease: config.ease,
        }),
      );
    });
  }, []);

  useEffect(() => {
    play();
    return () => {
      animsRef.current.forEach((anim) => anim.revert());
      animsRef.current = [];
    };
  }, [play]);

  return (
    <DemoCard
      index="02"
      title="缓动函数对比"
      api="ease"
      desc="同一段位移、同一个时长，不同的缓动曲线带来完全不同的运动感受。只需修改 ease 字符串即可切换。"
      code={`animate('.dot', {
  x: [0, 240],
  duration: 1400,
  ease: 'outElastic(1, .5)',
});`}
    >
      <div className="aj-stage aj-ease-list" ref={listRef}>
        {EASINGS.map((item) => (
          <div className="aj-ease-row" key={item.name}>
            <span className="aj-ease-name">{item.name}</span>
            <div className="aj-ease-track">
              <span
                className="aj-ease-dot"
                style={{ backgroundColor: item.color }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="aj-controls">
        <button type="button" className="aj-btn aj-btn--primary" onClick={play}>
          <RotateCcw size={14} />
          重播对比
        </button>
      </div>
    </DemoCard>
  );
}

/* ---------------- 03 交错动画 ---------------- */

const STAGGER_PALETTE = [
  '#FF7D29',
  '#FF9B54',
  '#FFB27A',
  '#FFC79E',
  '#FFD9BF',
  '#F26F16',
  '#232A3B',
  '#3B82F6',
];

const STAGGER_CELLS = Array.from({ length: 24 }, (_, i) => ({
  color: STAGGER_PALETTE[i % STAGGER_PALETTE.length],
}));

const STAGGER_MODES: Array<{ label: string; from: 'first' | 'center' | 'random' }> = [
  { label: '顺序', from: 'first' },
  { label: '中心', from: 'center' },
  { label: '随机', from: 'random' },
];

export function StaggerDemo() {
  const gridRef = useRef<HTMLDivElement>(null);
  const [modeIndex, setModeIndex] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cells = Array.from(grid.querySelectorAll<HTMLElement>('.aj-cell'));
    const mode = STAGGER_MODES[modeIndex];
    const anim = animate(cells, {
      opacity: [0, 1],
      scale: [0.3, 1],
      y: [18, 0],
      rotate: [-24, 0],
      duration: 680,
      ease: 'outExpo',
      delay: stagger(34, { from: mode.from, grid: [8, 3] }),
    });
    return () => {
      anim.revert();
    };
  }, [modeIndex, tick]);

  const selectMode = (index: number) => {
    if (index === modeIndex) {
      setTick((t) => t + 1);
    } else {
      setModeIndex(index);
    }
  };

  return (
    <DemoCard
      index="03"
      title="交错动画 Stagger"
      api="stagger()"
      desc="对一组元素按顺序、中心或随机错开延迟，网格内 24 个方块依次入场。切换起点方式可以反复体验。"
      code={`animate('.cell', {
  scale: [0.3, 1],
  opacity: [0, 1],
  delay: stagger(34, {
    from: 'center',
    grid: [8, 3],
  }),
});`}
    >
      <div className="aj-stage">
        <div className="aj-stagger-wrap">
          <div className="aj-stagger-grid" ref={gridRef}>
            {STAGGER_CELLS.map((cell, i) => (
              <span
                className="aj-cell"
                key={i}
                style={{ backgroundColor: cell.color }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="aj-controls">
        <span className="aj-control-label">起点</span>
        <div className="aj-seg">
          {STAGGER_MODES.map((mode, i) => (
            <button
              type="button"
              key={mode.from}
              className={'aj-seg-btn' + (i === modeIndex ? ' aj-seg-btn--active' : '')}
              onClick={() => selectMode(i)}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="aj-btn"
          onClick={() => setTick((t) => t + 1)}
        >
          <RotateCcw size={14} />
          重播
        </button>
      </div>
    </DemoCard>
  );
}

/* ---------------- 04 时间线 ---------------- */

export function TimelineDemo() {
  const cardRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const tlRef = useRef<Timeline | null>(null);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const card = cardRef.current;
    const badge = badgeRef.current;
    const title = titleRef.current;
    const bar = barRef.current;
    const tag = tagRef.current;
    if (!card || !badge || !title || !bar || !tag) return;

    const tl = createTimeline({
      defaults: { duration: 620, ease: 'outExpo' },
      autoplay: false,
      onComplete: () => setPlaying(false),
    });

    tl.add(card, { opacity: [0, 1], y: [26, 0], scale: [0.94, 1] })
      .add(
        badge,
        {
          opacity: [0, 1],
          scale: [0, 1],
          rotate: [-100, 0],
          ease: createSpring({ stiffness: 260, damping: 14 }),
        },
        '-=260',
      )
      .add(title, { opacity: [0, 1], x: [-14, 0] }, '-=380')
      .add(bar, { opacity: [0, 1], scaleX: [0, 1] }, '-=340')
      .add(tag, { opacity: [0, 1], y: [10, 0] }, '-=360');

    tlRef.current = tl;
    setPlaying(true);
    tl.play();

    return () => {
      tlRef.current = null;
      tl.revert();
    };
  }, []);

  const togglePlay = () => {
    const tl = tlRef.current;
    if (!tl) return;
    if (playing) {
      tl.pause();
      setPlaying(false);
    } else {
      if (tl.progress >= 1) tl.restart();
      else tl.play();
      setPlaying(true);
    }
  };

  const replay = () => {
    const tl = tlRef.current;
    if (!tl) return;
    tl.restart();
    setPlaying(true);
  };

  return (
    <DemoCard
      index="04"
      title="时间线编排"
      api="createTimeline()"
      desc="把多个动画片段串联成时间线，用相对位置（例如 '-=260'）控制前后衔接，适合多步骤的界面动效。"
      code={`const tl = createTimeline({
  defaults: { duration: 620, ease: 'outExpo' },
  autoplay: false,
});
tl.add('.card', { opacity: [0, 1], y: [26, 0] })
  .add('.badge', { scale: [0, 1] }, '-=260')
  .add('.title', { opacity: [0, 1], x: [-14, 0] }, '-=380')
  .add('.bar', { scaleX: [0, 1] }, '-=340');`}
    >
      <div className="aj-stage aj-stage--center">
        <div className="aj-tl-card" ref={cardRef}>
          <div className="aj-tl-thumb" />
          <div className="aj-tl-body">
            <div className="aj-tl-title" ref={titleRef}>
              复古帆布斜挎包
            </div>
            <div className="aj-tl-line" />
            <div className="aj-tl-bar" ref={barRef} />
          </div>
          <span className="aj-tl-badge" ref={badgeRef}>
            <Check size={14} strokeWidth={3} />
          </span>
          <span className="aj-tl-tag" ref={tagRef}>
            已同步至 Shopify
          </span>
        </div>
      </div>
      <div className="aj-controls">
        <button
          type="button"
          className="aj-btn aj-btn--primary"
          onClick={togglePlay}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? '暂停' : '播放'}
        </button>
        <button type="button" className="aj-btn" onClick={replay}>
          <RotateCcw size={14} />
          重播
        </button>
      </div>
    </DemoCard>
  );
}

/* ---------------- 05 弹簧物理 ---------------- */

export function SpringDemo() {
  const stageRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const rippleRef = useRef<HTMLDivElement>(null);
  const ballAnimRef = useRef<JSAnimation | null>(null);
  const rippleAnimRef = useRef<JSAnimation | null>(null);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    const ball = ballRef.current;
    const ripple = rippleRef.current;
    if (!stage || !ball) return;
    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const x = px - rect.width / 2;
    const y = py - rect.height / 2;

    ballAnimRef.current = animate(ball, {
      x,
      y,
      ease: createSpring({ stiffness: 175, damping: 11 }),
    });

    if (ripple) {
      ripple.style.left = `${px}px`;
      ripple.style.top = `${py}px`;
      rippleAnimRef.current = animate(ripple, {
        scale: [0.45, 1.9],
        opacity: [0.65, 0],
        duration: 520,
        ease: 'outQuad',
      });
    }
  };

  useEffect(
    () => () => {
      ballAnimRef.current?.revert();
      ballAnimRef.current = null;
      rippleAnimRef.current?.revert();
      rippleAnimRef.current = null;
    },
    [],
  );

  return (
    <DemoCard
      index="05"
      title="弹簧物理"
      api="createSpring()"
      desc="以真实的弹簧参数（刚度、阻尼）驱动运动。点击舞台任意位置，小球会带一点回弹地弹过去。"
      code={`animate('.ball', {
  x: 120,
  y: -40,
  ease: createSpring({
    stiffness: 175,
    damping: 11,
  }),
});`}
    >
      <div className="aj-stage aj-stage--click" ref={stageRef} onClick={handleClick}>
        <div className="aj-spring-ripple" ref={rippleRef} />
        <div className="aj-spring-ball" ref={ballRef} />
        <div className="aj-hint">点击舞台任意位置</div>
      </div>
    </DemoCard>
  );
}

/* ---------------- 06 拖拽交互 ---------------- */

export function DraggableDemo() {
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Draggable | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const box = boxRef.current;
    if (!stage || !box) return;
    const drag = createDraggable(box, {
      container: stage,
      containerPadding: 10,
      releaseStiffness: 48,
      releaseDamping: 12,
      cursor: true,
    });
    dragRef.current = drag;
    return () => {
      dragRef.current = null;
      drag.revert();
    };
  }, []);

  const reset = () => {
    dragRef.current?.reset();
  };

  return (
    <DemoCard
      index="06"
      title="拖拽交互"
      api="createDraggable()"
      desc="给任意元素加上拖拽与回弹惯性。按住橙色方块拖动，松手后会以弹簧方式回到容器范围内。"
      code={`createDraggable('.box', {
  container: '.stage',
  containerPadding: 10,
  releaseStiffness: 48,
  releaseDamping: 12,
  cursor: true,
});`}
    >
      <div className="aj-stage aj-stage--drag" ref={stageRef}>
        <div className="aj-drag-box" ref={boxRef}>
          <span className="aj-drag-grip">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="aj-drag-label">拖我</span>
        </div>
      </div>
      <div className="aj-controls">
        <button type="button" className="aj-btn" onClick={reset}>
          <RotateCcw size={14} />
          复位
        </button>
      </div>
    </DemoCard>
  );
}

/* ---------------- 07 鼠标跟随 ---------------- */

export function FollowDemo() {
  const stageRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const trail1Ref = useRef<HTMLDivElement>(null);
  const trail2Ref = useRef<HTMLDivElement>(null);
  const moversRef = useRef<Array<ReturnType<typeof createAnimatable>>>([]);

  useEffect(() => {
    const orb = orbRef.current;
    const trail1 = trail1Ref.current;
    const trail2 = trail2Ref.current;
    if (!orb || !trail1 || !trail2) return;

    moversRef.current = [
      createAnimatable(orb, {
        x: { duration: 240, ease: 'outQuint' },
        y: { duration: 240, ease: 'outQuint' },
      }),
      createAnimatable(trail1, {
        x: { duration: 480, ease: 'outQuint' },
        y: { duration: 480, ease: 'outQuint' },
      }),
      createAnimatable(trail2, {
        x: { duration: 760, ease: 'outQuint' },
        y: { duration: 760, ease: 'outQuint' },
      }),
    ];

    return () => {
      moversRef.current.forEach((mover) => mover.revert());
      moversRef.current = [];
    };
  }, []);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    moversRef.current.forEach((mover) => {
      mover.x(x);
      mover.y(y);
    });
  };

  const handleLeave = () => {
    moversRef.current.forEach((mover) => {
      mover.x(0);
      mover.y(0);
    });
  };

  return (
    <DemoCard
      index="07"
      title="鼠标跟随"
      api="createAnimatable()"
      desc="三个元素用不同的缓动速度追同一个坐标，形成层次分明的跟随拖尾。移入舞台后移动鼠标即可体验。"
      code={`const orb = createAnimatable('.orb', {
  x: { duration: 240, ease: 'outQuint' },
  y: { duration: 240, ease: 'outQuint' },
});
stage.addEventListener('pointermove', (e) => {
  orb.x(e.clientX - cx);
  orb.y(e.clientY - cy);
});`}
    >
      <div
        className="aj-stage aj-stage--follow"
        ref={stageRef}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
      >
        <div className="aj-follow-trail aj-follow-trail--2" ref={trail2Ref} />
        <div className="aj-follow-trail aj-follow-trail--1" ref={trail1Ref} />
        <div className="aj-follow-orb" ref={orbRef} />
        <div className="aj-hint">在舞台内移动鼠标</div>
      </div>
    </DemoCard>
  );
}

/* ---------------- 08 SVG ---------------- */

const SVG_PATH =
  'M 40 128 C 96 128 104 128 146 128 C 198 128 196 54 246 54 C 296 54 288 128 334 128 C 370 128 384 94 404 60';

export function SvgDemo() {
  const pathRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGGElement>(null);
  const animsRef = useRef<JSAnimation[]>([]);

  const play = useCallback(() => {
    const path = pathRef.current;
    const dot = dotRef.current;
    if (!path || !dot) return;
    animsRef.current.forEach((anim) => anim.revert());
    animsRef.current = [];

    const drawable = svg.createDrawable(path);
    const { translateX, translateY, rotate } = svg.createMotionPath(path);

    animsRef.current.push(
      animate(drawable, {
        draw: ['0 0', '0 1'],
        duration: 2000,
        ease: 'inOutSine',
      }),
    );
    animsRef.current.push(
      animate(dot, {
        translateX,
        translateY,
        rotate,
        duration: 2000,
        ease: 'inOutSine',
      }),
    );
  }, []);

  useEffect(() => {
    play();
    return () => {
      animsRef.current.forEach((anim) => anim.revert());
      animsRef.current = [];
    };
  }, [play]);

  return (
    <DemoCard
      index="08"
      title="SVG 描边与路径跟随"
      api="svg"
      desc="让 SVG 路径像被画笔描出来一样生长，同时让节点沿同一条路径运动并自动旋转。"
      code={`const drawable = svg.createDrawable('.path');
animate(drawable, { draw: ['0 0', '0 1'], duration: 2000 });

const { translateX, translateY, rotate } = svg.createMotionPath('.path');
animate('.node', { translateX, translateY, rotate, duration: 2000 });`}
    >
      <div className="aj-stage">
        <svg className="aj-svg" viewBox="0 0 440 180">
          <path
            ref={pathRef}
            d={SVG_PATH}
            fill="none"
            stroke="#FF7D29"
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          <circle className="aj-svg-node" cx="40" cy="128" r="6" />
          <circle className="aj-svg-node" cx="146" cy="128" r="6" />
          <circle className="aj-svg-node" cx="246" cy="54" r="6" />
          <circle className="aj-svg-node" cx="404" cy="60" r="6" />
          <text className="aj-svg-label" x="40" y="152" textAnchor="middle">
            采集
          </text>
          <text className="aj-svg-label" x="146" y="152" textAnchor="middle">
            认领
          </text>
          <text className="aj-svg-label" x="246" y="38" textAnchor="middle">
            编辑
          </text>
          <text className="aj-svg-label" x="404" y="42" textAnchor="middle">
            发布
          </text>
          <g ref={dotRef}>
            <rect x="-9" y="-9" width="18" height="18" rx="6" fill="#232A3B" />
            <circle r="3.4" fill="#FF7D29" />
          </g>
        </svg>
      </div>
      <div className="aj-controls">
        <button type="button" className="aj-btn aj-btn--primary" onClick={play}>
          <RotateCcw size={14} />
          重播
        </button>
      </div>
    </DemoCard>
  );
}

/* ---------------- 09 文字拆分 ---------------- */

export function SplitTextDemo() {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const splitterRef = useRef<TextSplitter | null>(null);
  const animRef = useRef<JSAnimation | null>(null);

  const play = useCallback(() => {
    const title = titleRef.current;
    if (!title) return;
    animRef.current?.revert();
    animRef.current = null;
    if (!splitterRef.current) {
      splitterRef.current = text.splitText(title, { chars: true });
    }
    const chars = splitterRef.current.chars as HTMLElement[];
    if (!chars.length) return;
    animRef.current = animate(chars, {
      y: ['110%', '0%'],
      opacity: [0, 1],
      rotate: [12, 0],
      duration: 700,
      ease: 'outExpo',
      delay: stagger(55),
    });
  }, []);

  useEffect(() => {
    play();
    return () => {
      animRef.current?.revert();
      animRef.current = null;
      splitterRef.current?.revert();
      splitterRef.current = null;
    };
  }, [play]);

  return (
    <DemoCard
      index="09"
      title="文字拆分动画"
      api="text.splitText()"
      desc="把一行文字拆成单个字符，再配合 stagger 让每个字依次弹入。"
      code={`const splitter = text.splitText('.title', { chars: true });
animate(splitter.chars, {
  y: ['110%', '0%'],
  opacity: [0, 1],
  duration: 700,
  ease: 'outExpo',
  delay: stagger(55),
});`}
    >
      <div className="aj-stage">
        <div className="aj-split-box">
          <h2 className="aj-split-title" ref={titleRef}>
            让界面动起来
          </h2>
          <span className="aj-split-sub">text.splitText() + stagger()</span>
        </div>
      </div>
      <div className="aj-controls">
        <button type="button" className="aj-btn aj-btn--primary" onClick={play}>
          <RotateCcw size={14} />
          重播
        </button>
      </div>
    </DemoCard>
  );
}

/* ---------------- 10 数字滚动 ---------------- */

const COUNTER_TARGET = 12860;

export function CounterDemo() {
  const numRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const animsRef = useRef<JSAnimation[]>([]);

  const play = useCallback(() => {
    const num = numRef.current;
    const bar = barRef.current;
    if (!num || !bar) return;
    animsRef.current.forEach((anim) => anim.revert());
    animsRef.current = [];

    const counter = { value: 0 };
    num.textContent = '¥0';

    const numAnim = animate(counter, {
      value: COUNTER_TARGET,
      duration: 1800,
      ease: 'outExpo',
      onUpdate: () => {
        num.textContent = '¥' + Math.round(counter.value).toLocaleString('en-US');
      },
    });
    const barAnim = animate(bar, {
      scaleX: [0, 0.76],
      duration: 1800,
      ease: 'outExpo',
    });
    animsRef.current = [numAnim, barAnim];
  }, []);

  useEffect(() => {
    play();
    return () => {
      animsRef.current.forEach((anim) => anim.revert());
      animsRef.current = [];
    };
  }, [play]);

  return (
    <DemoCard
      index="10"
      title="数字滚动"
      api="onUpdate"
      desc="对普通 JavaScript 对象补间，在 onUpdate 里把数值写进界面，实现 KPI 数字滚动与进度条同步增长。"
      code={`const counter = { value: 0 };
animate(counter, {
  value: 12860,
  duration: 1800,
  ease: 'outExpo',
  onUpdate: () => {
    num.textContent = '¥' + Math.round(counter.value).toLocaleString();
  },
});`}
    >
      <div className="aj-stage aj-stage--center">
        <div className="aj-kpi-card">
          <div className="aj-kpi-top">
            <span className="aj-kpi-label">今日成交额</span>
            <span className="aj-kpi-trend">+18.6%</span>
          </div>
          <div className="aj-kpi-value" ref={numRef}>
            ¥0
          </div>
          <div className="aj-kpi-track">
            <div className="aj-kpi-fill" ref={barRef} />
          </div>
          <div className="aj-kpi-foot">
            <span>目标完成度</span>
            <span>76%</span>
          </div>
        </div>
      </div>
      <div className="aj-controls">
        <button type="button" className="aj-btn aj-btn--primary" onClick={play}>
          <RotateCcw size={14} />
          重播
        </button>
      </div>
    </DemoCard>
  );
}

/* ---------------- 11 滚动驱动 ---------------- */

const SCROLL_STEPS = [
  { index: '01', label: '采集商品', desc: '从来源平台抓取标题、图片与 SKU 信息' },
  { index: '02', label: '认领编辑', desc: 'AI 自动优化标题、主图与属性' },
  { index: '03', label: '翻译刊登', desc: '生成多语言内容并匹配类目属性' },
  { index: '04', label: '发布上架', desc: '一键发布到目标平台店铺' },
];

export function ScrollDemo() {
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<Array<HTMLDivElement | null>>([]);

  const update = useCallback((progress: number) => {
    const p = Math.min(1, Math.max(0, progress));
    if (numRef.current) {
      numRef.current.textContent = `${Math.round(p * 100)}%`;
    }
    const active = Math.min(
      SCROLL_STEPS.length - 1,
      Math.floor(p * SCROLL_STEPS.length),
    );
    stepsRef.current.forEach((el, i) => {
      if (!el) return;
      const done = p >= 1 || i < active;
      const isActive = !done && i === active;
      el.classList.toggle('aj-scroll-step--done', done);
      el.classList.toggle('aj-scroll-step--active', isActive);
    });
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    const content = contentRef.current;
    const track = trackRef.current;
    const fill = fillRef.current;
    const dot = dotRef.current;
    if (!box || !content || !track || !fill || !dot) return;

    update(0);
    const travel = Math.max(0, track.clientWidth - dot.offsetWidth);

    const fillAnim = animate(fill, {
      scaleX: [0, 1],
      ease: 'linear',
      autoplay: onScroll({
        container: box,
        target: content,
        enter: 'start start',
        leave: 'end end',
        sync: true,
        onUpdate: (self) => update(self.progress),
      }),
    });
    const dotAnim = animate(dot, {
      x: [0, travel],
      ease: 'linear',
      autoplay: onScroll({
        container: box,
        target: content,
        enter: 'start start',
        leave: 'end end',
        sync: true,
      }),
    });

    return () => {
      fillAnim.revert();
      dotAnim.revert();
    };
  }, [update]);

  return (
    <DemoCard
      wide
      index="11"
      title="滚动驱动动画"
      api="onScroll()"
      desc="动画进度不再由时间决定，而是跟随滚动位置变化。在下方框内滚动，进度条与步骤卡片会实时响应。"
      code={`animate('.fill', {
  scaleX: [0, 1],
  ease: 'linear',
  autoplay: onScroll({
    container: '.scroll-box',
    target: '.scroll-content',
    enter: 'start start',
    leave: 'end end',
    sync: true,
    onUpdate: (self) => update(self.progress),
  }),
});`}
    >
      <div className="aj-scroll-box" ref={boxRef}>
        <div className="aj-scroll-content" ref={contentRef}>
          <div className="aj-scroll-panel">
            <div className="aj-scroll-head">
              <span className="aj-scroll-caption">AI 铺货流程</span>
              <span className="aj-scroll-progress">
                进度
                <b ref={numRef}>0%</b>
              </span>
            </div>
            <div className="aj-scroll-track" ref={trackRef}>
              <div className="aj-scroll-fill" ref={fillRef} />
              <div className="aj-scroll-dot" ref={dotRef} />
            </div>
            <div className="aj-scroll-steps">
              {SCROLL_STEPS.map((step, i) => (
                <div
                  className="aj-scroll-step"
                  key={step.label}
                  ref={(el) => {
                    stepsRef.current[i] = el;
                  }}
                >
                  <span className="aj-scroll-step-index">{step.index}</span>
                  <span className="aj-scroll-step-label">{step.label}</span>
                  <span className="aj-scroll-step-desc">{step.desc}</span>
                </div>
              ))}
            </div>
            <div className="aj-scroll-note">在框内向下滚动，观察进度条与步骤变化</div>
          </div>
        </div>
      </div>
    </DemoCard>
  );
}
