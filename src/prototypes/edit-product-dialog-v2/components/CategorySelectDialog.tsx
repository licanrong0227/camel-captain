/**
 * 类目选择弹窗：按线上「更改类目」交互还原，关键词查找 + 级联列 + 取消/确定。
 */

import React, { useEffect, useState } from 'react';
import { Check, ChevronRight, Search, Trash2, X } from 'lucide-react';
import './category-select.css';
import { categoryLeafPaths, categoryTree, type CategoryNode } from './category-data';

const nodesAt = (path: string[]): CategoryNode[] => {
  let nodes = categoryTree;
  for (const segment of path) {
    const found = nodes.find((node) => node.label === segment);
    if (!found || !found.children) return [];
    nodes = found.children;
  }
  return nodes;
};

const parseValue = (value: string): string[] => {
  const parts = value
    .split(/\s*[<>]\s*/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (!parts.length) return [];
  let nodes = categoryTree;
  for (let index = 0; index < parts.length; index += 1) {
    const found = nodes.find((node) => node.label === parts[index]);
    if (!found) return [];
    if (index < parts.length - 1) {
      if (!found.children) return [];
      nodes = found.children;
    }
  }
  return parts;
};

const renderHighlight = (text: string, keyword: string): React.ReactNode => {
  if (!keyword) return text;
  const lowerText = text.toLowerCase();
  const lowerKeyword = keyword.toLowerCase();
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const hit = lowerText.indexOf(lowerKeyword, cursor);
    if (hit < 0) {
      nodes.push(text.slice(cursor));
      break;
    }
    if (hit > cursor) nodes.push(text.slice(cursor, hit));
    nodes.push(
      <span className="epcat-hl" key={hit}>
        {text.slice(hit, hit + keyword.length)}
      </span>,
    );
    cursor = hit + keyword.length;
  }
  return nodes;
};

export default function CategorySelectDialog({
  value,
  onClose,
  onConfirm,
}: {
  value: string;
  onClose: () => void;
  onConfirm: (path: string[]) => void;
}) {
  const initialPath = parseValue(value);
  const [selected, setSelected] = useState<string[]>(initialPath);
  const [openPath, setOpenPath] = useState<string[]>(initialPath.slice(0, -1));
  const [keyword, setKeyword] = useState('');
  const [search, setSearch] = useState<{ keyword: string; paths: string[][] } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const columnCount = (() => {
    if (!openPath.length) return 1;
    const siblings = nodesAt(openPath.slice(0, -1));
    const last = siblings.find((node) => node.label === openPath[openPath.length - 1]);
    return openPath.length + (last?.children?.length ? 1 : 0);
  })();

  const runSearch = () => {
    const kw = keyword.trim();
    if (!kw) {
      setSearch(null);
      return;
    }
    const lower = kw.toLowerCase();
    setSearch({
      keyword: kw,
      paths: categoryLeafPaths.filter((path) =>
        path.some((segment) => segment.toLowerCase().includes(lower)),
      ),
    });
  };

  const handleNode = (node: CategoryNode, parentPath: string[]) => {
    const nodePath = [...parentPath, node.label];
    if (node.children && node.children.length) {
      setOpenPath(nodePath);
      return;
    }
    setOpenPath(parentPath);
    setSelected(nodePath);
  };

  const confirm = () => {
    if (!selected.length) {
      onClose();
      return;
    }
    onConfirm(selected);
  };

  return (
    <div
      className="epcat-mask"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="epcat-dialog" role="dialog" aria-modal="true" aria-label="类目选择">
        <div className="epcat-head">
          <span className="epcat-title">类目选择</span>
          <button type="button" className="epcat-close" aria-label="关闭" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="epcat-body">
          <div className="epcat-searchbar">
            <span className="epcat-searchfield">
              <Search size={14} className="epcat-searchicon" />
              <input
                value={keyword}
                placeholder="请输入关键词查找"
                onChange={(event) => setKeyword(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing) runSearch();
                }}
              />
            </span>
            <button type="button" className="epcat-searchbtn" onClick={runSearch}>
              查找
            </button>
          </div>

          {search ? (
            <div className="epcat-results">
              <div className="epcat-results-head">
                <span>已为您找到 {search.paths.length} 个类目</span>
                <button
                  type="button"
                  className="epcat-results-clear"
                  aria-label="清除查找结果"
                  onClick={() => setSearch(null)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              {search.paths.length ? (
                <div className="epcat-results-list">
                  {search.paths.map((path) => (
                    <button
                      type="button"
                      className="epcat-result"
                      key={path.join('/')}
                      onClick={() => setSelected(path)}
                    >
                      {path.map((segment, index) => (
                        <React.Fragment key={segment}>
                          {index > 0 && ' > '}
                          {renderHighlight(segment, search.keyword)}
                        </React.Fragment>
                      ))}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="epcat-empty">未找到相关类目</div>
              )}
            </div>
          ) : (
            <div className="epcat-cascader">
              {Array.from({ length: columnCount }).map((_, depth) => {
                const parentPath = openPath.slice(0, depth);
                return (
                  <div className="epcat-col" key={depth}>
                    {nodesAt(parentPath).map((node) => {
                      const nodePath = [...parentPath, node.label];
                      const isOpen = openPath[depth] === node.label;
                      const isChosen =
                        nodePath.length === selected.length &&
                        nodePath.every((segment, index) => selected[index] === segment);
                      return (
                        <div
                          role="menuitem"
                          key={node.label}
                          className={`epcat-node${isOpen ? ' is-path' : ''}${isChosen ? ' is-chosen' : ''}`}
                          onClick={() => handleNode(node, parentPath)}
                        >
                          {isChosen && <Check size={14} className="epcat-check" />}
                          <span className="epcat-label">{node.label}</span>
                          {node.children && node.children.length ? (
                            <ChevronRight size={14} className="epcat-arrow" />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="epcat-foot">
          <button type="button" className="epcat-btn" onClick={onClose}>
            取消
          </button>
          <button type="button" className="epcat-btn epcat-btn--primary" onClick={confirm}>
            确定
          </button>
        </div>
      </div>
    </div>
  );
}
