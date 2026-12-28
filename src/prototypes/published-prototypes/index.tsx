/**
 * @name 原型发布地址
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PUBLISHED_TREE, TreeNode } from './tree';
import './style.css';

const PUBLISH_URL_PREFIX = 'https://licanrong0227.github.io/camel-captain/';
const OPEN_PARAM = 'open';
const SIDEBAR_WIDTH_KEY = 'pp-sidebar-width';
const DEFAULT_SIDEBAR_WIDTH = 256;
const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 480;

interface LeafInfo {
  id: string;
  title: string;
}

const LEAF_MAP = new Map<string, LeafInfo>();

function collectLeaves(nodes: TreeNode[]) {
  for (const node of nodes) {
    if ('children' in node) {
      collectLeaves(node.children);
    } else {
      LEAF_MAP.set(node.id, node);
    }
  }
}
collectLeaves(PUBLISHED_TREE);

function getPublishedUrl(id: string): string {
  return `${PUBLISH_URL_PREFIX}${id}/`;
}

function readOpenId(): string {
  const id = new URLSearchParams(window.location.search).get(OPEN_PARAM) || '';
  return LEAF_MAP.has(id) ? id : '';
}

function writeOpenId(id: string) {
  const params = new URLSearchParams(window.location.search);
  params.set(OPEN_PARAM, id);
  const next = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState(null, '', next);
}

function readSidebarWidth(): number {
  try {
    const value = Number(window.localStorage.getItem(SIDEBAR_WIDTH_KEY));
    if (Number.isFinite(value) && value >= MIN_SIDEBAR_WIDTH && value <= MAX_SIDEBAR_WIDTH) {
      return value;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SIDEBAR_WIDTH;
}

function filterTree(nodes: TreeNode[], keyword: string): TreeNode[] {
  if (!keyword) return nodes;
  const result: TreeNode[] = [];
  for (const node of nodes) {
    if ('children' in node) {
      const children = filterTree(node.children, keyword);
      if (children.length > 0) {
        result.push({ title: node.title, children });
      }
    } else if (node.title.toLowerCase().includes(keyword)) {
      result.push(node);
    }
  }
  return result;
}

function findAncestorKeys(nodes: TreeNode[], id: string, parentKey = ''): string[] | null {
  for (const node of nodes) {
    if ('children' in node) {
      const key = parentKey ? `${parentKey}/${node.title}` : node.title;
      const found = findAncestorKeys(node.children, id, key);
      if (found) return [key, ...found];
    } else if (node.id === id) {
      return [];
    }
  }
  return null;
}

function treeContains(nodes: TreeNode[], id: string): boolean {
  return nodes.some((node) =>
    'children' in node ? treeContains(node.children, id) : node.id === id,
  );
}

function HighlightLabel({ text, keyword }: { text: string; keyword: string }) {
  if (!keyword) {
    return <span className="pp-tree__label">{text}</span>;
  }
  const lowerText = text.toLowerCase();
  const lowerKey = keyword.toLowerCase();
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let index = lowerText.indexOf(lowerKey);
  while (index !== -1) {
    if (index > cursor) {
      parts.push(text.slice(cursor, index));
    }
    parts.push(
      <em key={index} className="pp-tree__match">
        {text.slice(index, index + keyword.length)}
      </em>,
    );
    cursor = index + keyword.length;
    index = lowerText.indexOf(lowerKey, cursor);
  }
  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }
  return <span className="pp-tree__label">{parts}</span>;
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`pp-tree__chevron${open ? ' is-open' : ''}`}
      viewBox="0 0 12 12"
      width="12"
      height="12"
      aria-hidden="true"
    >
      <path d="M4.5 2.5 8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FolderIcon({ open }: { open: boolean }) {
  return (
    <svg className="pp-tree__icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      {open ? (
        <>
          <path d="M2 12V4.3C2 3.6 2.6 3 3.3 3h2.8l1.3 1.5h4.9c.7 0 1.3.6 1.3 1.3v.7" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M2.3 13h10.2c.55 0 1.03-.37 1.18-.9l1.1-4.25c.15-.6-.3-1.15-.92-1.15H4.3c-.55 0-1.03.37-1.18.9L2.3 13Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        </>
      ) : (
        <path d="M2 4.3C2 3.6 2.6 3 3.3 3h2.8l1.3 1.5h5.3c.7 0 1.3.6 1.3 1.3v5.9c0 .7-.6 1.3-1.3 1.3H3.3C2.6 13 2 12.4 2 11.7V4.3Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function FileIcon() {
  return (
    <svg className="pp-tree__icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3.8 2h5.4l3 3v9H3.8V2Z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M9 2v3.2h3.2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

function SidebarToggleIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <rect x="2" y="2.5" width="12" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6 2.5v11" fill="none" stroke="currentColor" strokeWidth="1.3" />
      {collapsed && <path d="M8.6 6.2 10.6 8l-2 1.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg className="pp-search__icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <circle cx="7" cy="7" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="m10.2 10.2 3 3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function LocateIcon() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
      <circle cx="8" cy="8" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 1.6v2.6M8 11.8v2.6M1.6 8h2.6M11.8 8h2.6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="8" cy="8" r="1" fill="currentColor" />
    </svg>
  );
}

function LoadingSpinner() {
  return (
    <span className="pp-spinner" aria-hidden="true">
      {Array.from({ length: 12 }).map((_, i) => (
        <i
          key={i}
          style={{
            transform: `rotate(${i * 30}deg)`,
            animationDelay: `${(i / 12).toFixed(3)}s`,
          }}
        />
      ))}
    </span>
  );
}

interface TreeBranchProps {
  nodes: TreeNode[];
  depth: number;
  parentKey: string;
  collapsed: Set<string>;
  keyword: string;
  openId: string;
  flashing: boolean;
  activeRef: React.MutableRefObject<HTMLButtonElement | null>;
  onToggleFolder: (key: string) => void;
  onSelect: (id: string) => void;
}

function TreeBranch({
  nodes,
  depth,
  parentKey,
  collapsed,
  keyword,
  openId,
  flashing,
  activeRef,
  onToggleFolder,
  onSelect,
}: TreeBranchProps) {
  return (
    <>
      {nodes.map((node) => {
        if ('children' in node) {
          const key = parentKey ? `${parentKey}/${node.title}` : node.title;
          const isOpen = !collapsed.has(key);
          return (
            <div key={key} className="pp-tree__group">
              <button
                type="button"
                className="pp-tree__row pp-tree__row--folder"
                style={{ paddingLeft: 12 + depth * 14 }}
                onClick={() => onToggleFolder(key)}
                aria-expanded={isOpen}
              >
                <ChevronIcon open={isOpen} />
                <FolderIcon open={isOpen} />
                <span className="pp-tree__label">{node.title}</span>
              </button>
              {isOpen && (
                <TreeBranch
                  nodes={node.children}
                  depth={depth + 1}
                  parentKey={key}
                  collapsed={collapsed}
                  keyword={keyword}
                  openId={openId}
                  flashing={flashing}
                  activeRef={activeRef}
                  onToggleFolder={onToggleFolder}
                  onSelect={onSelect}
                />
              )}
            </div>
          );
        }
        const active = node.id === openId;
        return (
          <button
            key={node.id}
            type="button"
            ref={active ? activeRef : undefined}
            className={`pp-tree__row pp-tree__row--leaf${active ? ' is-active' : ''}${active && flashing ? ' is-flash' : ''}`}
            style={{ paddingLeft: 12 + depth * 14 + 16 }}
            onClick={() => onSelect(node.id)}
            title={node.title}
          >
            <FileIcon />
            <HighlightLabel text={node.title} keyword={keyword} />
          </button>
        );
      })}
    </>
  );
}

export default function PublishedPrototypesPage() {
  const [openId, setOpenId] = useState<string>(() => readOpenId());
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [keyword, setKeyword] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => readSidebarWidth());
  const [resizing, setResizing] = useState(false);
  const [locateTick, setLocateTick] = useState(0);
  const [flashing, setFlashing] = useState(false);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const copyTimerRef = useRef<number>();
  const flashTimerRef = useRef<number>();
  const widthRef = useRef(sidebarWidth);
  widthRef.current = sidebarWidth;

  const openUrl = useMemo(() => (openId ? getPublishedUrl(openId) : ''), [openId]);
  const openTitle = openId ? LEAF_MAP.get(openId)?.title || openId : '';
  const trimmedKeyword = keyword.trim().toLowerCase();
  const visibleTree = useMemo(
    () => filterTree(PUBLISHED_TREE, trimmedKeyword),
    [trimmedKeyword],
  );

  useEffect(() => {
    const onPopState = () => {
      setOpenId(readOpenId());
      setLoading(true);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [openId]);

  useEffect(() => {
    if (locateTick === 0) return;
    activeRef.current?.scrollIntoView({ block: 'center' });
    setFlashing(true);
    window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFlashing(false), 900);
  }, [locateTick]);

  useEffect(() => {
    return () => {
      window.clearTimeout(copyTimerRef.current);
      window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const handleToggleFolder = useCallback((key: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const handleSelect = useCallback((id: string) => {
    setOpenId(id);
    setLoading(true);
    setCopied(false);
    writeOpenId(id);
  }, []);

  const handleKeywordChange = (value: string) => {
    setKeyword(value);
    setCollapsed(new Set());
  };

  const handleResetSearch = () => {
    setKeyword('');
    setCollapsed(new Set());
  };

  const handleLocate = () => {
    if (!openId) return;
    const pathKeys = findAncestorKeys(PUBLISHED_TREE, openId) || [];
    if (trimmedKeyword && !treeContains(visibleTree, openId)) {
      setKeyword('');
    }
    if (pathKeys.length > 0) {
      setCollapsed((prev) => {
        if (pathKeys.every((key) => !prev.has(key))) return prev;
        const next = new Set(prev);
        pathKeys.forEach((key) => next.delete(key));
        return next;
      });
    }
    setLocateTick((tick) => tick + 1);
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;
    setResizing(true);
    const onMove = (ev: MouseEvent) => {
      const next = Math.min(
        MAX_SIDEBAR_WIDTH,
        Math.max(MIN_SIDEBAR_WIDTH, startWidth + ev.clientX - startX),
      );
      widthRef.current = next;
      setSidebarWidth(next);
    };
    const onUp = () => {
      setResizing(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      try {
        window.localStorage.setItem(SIDEBAR_WIDTH_KEY, String(widthRef.current));
      } catch {
        // ignore storage errors
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleCopy = async () => {
    if (!openUrl) return;
    try {
      await navigator.clipboard.writeText(openUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = openUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`pp-app${resizing ? ' pp-app--resizing' : ''}`}>
      <header className="pp-topbar">
        <div className="pp-topbar__left">
          <button
            type="button"
            className="pp-sidebar-toggle"
            onClick={() => setSidebarHidden((prev) => !prev)}
            title={sidebarHidden ? '显示目录' : '隐藏目录'}
            aria-label={sidebarHidden ? '显示目录' : '隐藏目录'}
            aria-pressed={sidebarHidden}
          >
            <SidebarToggleIcon collapsed={sidebarHidden} />
          </button>
          <h1 className="pp-topbar__title">原型发布地址</h1>
        </div>
        <button
          type="button"
          className={`pp-copy-btn${copied ? ' is-copied' : ''}`}
          onClick={handleCopy}
          disabled={!openId}
          title={openId ? `复制 ${openUrl}` : '请先从左侧选择原型'}
        >
          {copied ? '已复制' : '复制链接'}
        </button>
      </header>
      <div className="pp-body">
        {!sidebarHidden && (
          <>
            <aside className="pp-sidebar" style={{ width: sidebarWidth }} aria-label="原型目录">
              <div className="pp-sidebar__search">
                <div className="pp-search">
                  <SearchIcon />
                  <input
                    type="text"
                    className="pp-search__input"
                    value={keyword}
                    onChange={(e) => handleKeywordChange(e.target.value)}
                    placeholder="搜索原型名称"
                    aria-label="搜索原型名称"
                  />
                  {keyword && (
                    <button
                      type="button"
                      className="pp-search__clear"
                      onClick={handleResetSearch}
                      aria-label="清空搜索"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className="pp-locate-btn"
                  onClick={handleLocate}
                  disabled={!openId}
                  title={openId ? `定位到当前原型：${openTitle}` : '请先选择原型'}
                  aria-label="定位到当前原型"
                >
                  <LocateIcon />
                </button>
              </div>
              <div className="pp-tree-scroll">
                {visibleTree.length === 0 ? (
                  <div className="pp-tree-empty">没有找到名称包含「{keyword.trim()}」的原型</div>
                ) : (
                  <TreeBranch
                    nodes={visibleTree}
                    depth={0}
                    parentKey=""
                    collapsed={collapsed}
                    keyword={trimmedKeyword}
                    openId={openId}
                    flashing={flashing}
                    activeRef={activeRef}
                    onToggleFolder={handleToggleFolder}
                    onSelect={handleSelect}
                  />
                )}
              </div>
            </aside>
            <div
              className={`pp-resize-handle${resizing ? ' is-active' : ''}`}
              onMouseDown={handleResizeStart}
              role="separator"
              aria-orientation="vertical"
              aria-label="调整目录栏宽度"
            />
          </>
        )}
        <main className="pp-main">
          {openId ? (
            <>
              <iframe
                key={openId}
                className="pp-frame"
                src={openUrl}
                title={openTitle}
                onLoad={() => setLoading(false)}
              />
              {loading && (
                <div className="pp-frame-loading">
                  <LoadingSpinner />
                  <span>加载中…</span>
                </div>
              )}
            </>
          ) : (
            <div className="pp-empty-state">
              <div className="pp-empty-state__title">从左侧目录选择原型</div>
              <div className="pp-empty-state__desc">点击目录中的原型，在右侧直接预览已发布页面</div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
