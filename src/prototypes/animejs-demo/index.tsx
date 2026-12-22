/** @name anime.js 动画实验室 */
import React, { useEffect, useRef } from 'react';
import { animate, stagger } from 'animejs';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import {
  BasicTweenDemo,
  CounterDemo,
  DraggableDemo,
  EasingDemo,
  FollowDemo,
  ScrollDemo,
  SplitTextDemo,
  SpringDemo,
  StaggerDemo,
  SvgDemo,
  TimelineDemo,
} from './demos';
import './style.css';

export default function AnimejsDemo() {
  const artRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    const floats = Array.from(art.querySelectorAll<HTMLElement>('.aj-float'));
    const anim = animate(floats, {
      y: [-7, 7],
      rotate: [-3, 3],
      duration: 2400,
      loop: true,
      alternate: true,
      ease: 'inOutSine',
      delay: stagger(160),
    });
    return () => {
      anim.revert();
    };
  }, []);

  return (
    <div className="aj-page">
      <header className="aj-topbar">
        <div className="aj-topbar-inner">
          <div className="aj-brand">
            <span className="aj-brand-mark">a</span>
            <div>
              <div className="aj-brand-name">anime.js 动画实验室</div>
              <div className="aj-brand-sub">常用特性交互演示 · 骆驼队长原型</div>
            </div>
          </div>
          <div className="aj-top-right">
            <span className="aj-pill aj-pill--accent">v5.1.0</span>
            <span className="aj-pill">MIT License</span>
            <a
              className="aj-link"
              href="https://github.com/juliangarnier/anime"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
              <ArrowUpRight size={13} style={{ marginLeft: 2 }} />
            </a>
          </div>
        </div>
      </header>

      <section className="aj-hero">
        <div className="aj-hero-inner">
          <div className="aj-hero-copy">
            <span className="aj-hero-eyebrow">
              <Sparkles size={14} />
              ANIME.JS · MOTION ENGINE
            </span>
            <h1 className="aj-hero-title">
              让界面<span className="aj-hero-accent">动起来</span>
            </h1>
            <p className="aj-hero-desc">
              已把 anime.js v5 安装为项目依赖，并用 11 个可交互的小演示覆盖最常用的动画能力：
              补间、缓动、交错、时间线、弹簧、拖拽、鼠标跟随、SVG 描边、文字拆分、数字滚动与滚动驱动。
              每个卡片都可以直接点击体验。
            </p>
            <div className="aj-hero-pills">
              <span className="aj-pill aj-pill--accent">11 个交互 Demo</span>
              <span className="aj-pill">零第三方依赖</span>
              <span className="aj-pill">ESM · TypeScript</span>
              <span className="aj-pill">React 18</span>
            </div>
          </div>
          <div className="aj-hero-art" ref={artRef}>
            <div className="aj-float aj-float--1" />
            <div className="aj-float aj-float--2" />
            <div className="aj-float aj-float--3">
              <i />
              <i />
              <i />
            </div>
            <div className="aj-float aj-float--4" />
          </div>
        </div>
      </section>

      <main className="aj-grid">
        <BasicTweenDemo />
        <EasingDemo />
        <StaggerDemo />
        <TimelineDemo />
        <SpringDemo />
        <DraggableDemo />
        <FollowDemo />
        <SvgDemo />
        <SplitTextDemo />
        <CounterDemo />
        <ScrollDemo />
      </main>

      <footer className="aj-footer">
        anime.js v5.1.0 · MIT License · 已安装为项目依赖（package.json → dependencies.animejs）
      </footer>
    </div>
  );
}
