import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  HS_CODES,
  HS_DATA_UPDATED_AT,
  HS_TREE,
  getCodePath,
  getNode,
  type HsCode,
  type HsTreeNode,
} from './hs-codes';

const PAGE_SIZE = 20;

const NODE_INDEX = new Map<string, HsTreeNode>();
(function walk(nodes: HsTreeNode[]) {
  nodes.forEach((node) => {
    NODE_INDEX.set(node.id, node);
    walk(node.children);
  });
})(HS_TREE);

function IconClose() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M4.2 3.1 8 6.9l3.8-3.8 1.1 1.1L9.1 8l3.8 3.8-1.1 1.1L8 9.1l-3.8 3.8-1.1-1.1L6.9 8 3.1 4.2z"
        fill="currentColor"
      />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
      <path
        d="M9.2 8.1a3.7 3.7 0 1 0-1.1 1.1l2.3 2.3a.8.8 0 0 0 1.1-1.1zM6.1 9.2a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2z"
        fill="currentColor"
      />
    </svg>
  );
}

function IconCaret({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
      <path
        d={open ? 'M2.5 3.5 5 6l2.5-2.5' : 'M3.5 2.5 6 5 3.5 7.5'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconEmpty() {
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
      <rect x="8" y="10" width="32" height="28" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 18h32M16 26h9M16 31h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="34" cy="33" r="7" fill="#fff" stroke="currentColor" strokeWidth="2" />
      <path d="m39 38 3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function nodeContains(node: HsTreeNode, code: HsCode) {
  switch (node.level) {
    case 'section':
      return code.sectionId === node.id;
    case 'chapter':
      return code.chapterId === node.id;
    case 'heading':
      return code.headingId === node.id;
    case 'subheading':
      return code.subheadingId === node.id;
    default:
      return false;
  }
}

function tokenize(input: string) {
  return input
    .toLowerCase()
    .split(/[\s,，、/\\()（）]+/u)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 || /[\u4e00-\u9fa5]/.test(token));
}

function codeMatches(code: HsCode, tokens: string[]) {
  if (!tokens.length) return false;
  const haystack = `${code.code} ${code.nameCn} ${code.nameEn} ${code.aliases.join(' ')}`.toLowerCase();
  return tokens.some((token) => haystack.includes(token));
}

export function findFirstHsCodeByKeyword(keyword: string): HsCode | null {
  const tokens = tokenize(keyword);
  if (!tokens.length) return null;
  return HS_CODES.find((code) => code.status === 'valid' && codeMatches(code, tokens)) ?? null;
}

function filterTree(nodes: HsTreeNode[], keyword: string): HsTreeNode[] {
  const query = keyword.trim().toLowerCase();
  if (!query) return nodes;
  const walk = (node: HsTreeNode): HsTreeNode | null => {
    const selfMatch = node.label.toLowerCase().includes(query) || node.code.toLowerCase().includes(query);
    const children = node.children.map(walk).filter((item): item is HsTreeNode => Boolean(item));
    if (selfMatch) return node;
    if (children.length) return { ...node, children };
    return null;
  };
  return nodes.map(walk).filter((item): item is HsTreeNode => Boolean(item));
}

function renderPathBranch(nodes: HsTreeNode[]): React.ReactNode {
  if (!nodes.length) return null;
  const [head, ...rest] = nodes;
  return (
    <div className="mobd-hs-path__branch" key={head.id}>
      <div className="mobd-hs-path__node">{head.label}</div>
      {rest.length ? <div className="mobd-hs-path__children">{renderPathBranch(rest)}</div> : null}
    </div>
  );
}

type HsCodeDialogProps = {
  open: boolean;
  initialKeyword: string;
  onClose: () => void;
  onImport: (code: HsCode) => void;
};

export function HsCodeDialog({ open, initialKeyword, onClose, onImport }: HsCodeDialogProps) {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [query, setQuery] = useState(initialKeyword.trim());
  const [activeNode, setActiveNode] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [treeFilter, setTreeFilter] = useState('');
  const [browseAll, setBrowseAll] = useState(false);
  const [hideExpired, setHideExpired] = useState(true);
  const [page, setPage] = useState(1);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [detailCode, setDetailCode] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setKeyword(initialKeyword);
    setQuery(initialKeyword.trim());
    setActiveNode(null);
    setExpanded(new Set());
    setTreeFilter('');
    setBrowseAll(false);
    setHideExpired(true);
    setPage(1);
    setSelectedCode(null);
    setDetailCode(null);
    window.setTimeout(() => searchRef.current?.focus(), 0);
  }, [open, initialKeyword]);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(keyword.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    setPage(1);
    setSelectedCode(null);
    setDetailCode(null);
  }, [query, activeNode, hideExpired]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (detailCode) setDetailCode(null);
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, detailCode, onClose]);

  const matched = useMemo(() => {
    if (query) {
      const tokens = tokenize(query);
      return HS_CODES.filter((code) => codeMatches(code, tokens));
    }
    if (activeNode) {
      const node = NODE_INDEX.get(activeNode);
      return node ? HS_CODES.filter((code) => nodeContains(node, code)) : [];
    }
    if (browseAll) return HS_CODES;
    return [];
  }, [query, activeNode, browseAll]);

  const list = useMemo(
    () => (hideExpired ? matched.filter((code) => code.status === 'valid') : matched),
    [matched, hideExpired],
  );

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pageCodes = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selected = selectedCode ? HS_CODES.find((code) => code.code === selectedCode) ?? null : null;
  const detail = detailCode ? HS_CODES.find((code) => code.code === detailCode) ?? null : null;
  const visibleTree = useMemo(() => filterTree(HS_TREE, treeFilter), [treeFilter]);

  if (!open) return null;

  const selectNode = (id: string | null) => {
    setActiveNode(id);
    setBrowseAll(id === null);
    setKeyword('');
    setQuery('');
    if (id) {
      setExpanded((current) => {
        const next = new Set(current);
        next.add(id);
        return next;
      });
    }
  };

  const toggleNode = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const importSelected = () => {
    if (!selected || selected.status !== 'valid') return;
    onImport(selected);
  };

  const metaLeft = query
    ? `搜索：${query}`
    : activeNode
      ? `分类：${getNode(activeNode)?.label ?? ''}`
      : '全部分类';

  const renderNode = (node: HsTreeNode, depth: number) => {
    const hasChildren = node.children.length > 0;
    const isOpen = treeFilter.trim() ? true : expanded.has(node.id);
    const current = activeNode === node.id;
    return (
      <div key={node.id} className="mobd-hs-node-wrap">
        <div
          className={`mobd-hs-node${current ? ' is-current' : ''}`}
          style={{ paddingLeft: 6 + depth * 14 }}
          onClick={() => selectNode(node.id)}
          title={node.label}
        >
          {hasChildren ? (
            <button
              type="button"
              className={`mobd-hs-node__caret${isOpen ? ' is-open' : ''}`}
              aria-label={isOpen ? '收起' : '展开'}
              onClick={(event) => {
                event.stopPropagation();
                toggleNode(node.id);
              }}
            >
              <IconCaret open={isOpen} />
            </button>
          ) : (
            <span className="mobd-hs-node__caret" aria-hidden="true" />
          )}
          <span className="mobd-hs-node__label">{node.label}</span>
        </div>
        {hasChildren && isOpen ? node.children.map((child) => renderNode(child, depth + 1)) : null}
      </div>
    );
  };

  return createPortal(
    <div
      className="mobd-hs-mask mobd-portal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="mobd-hs" role="dialog" aria-modal="true" aria-label="查询海关编码">
        <header className="mobd-hs__header">
          <h3 className="mobd-hs__title">查询海关编码</h3>
          <button type="button" className="mobd-hs__close" aria-label="关闭" onClick={onClose}>
            <IconClose />
          </button>
        </header>
        <div className="mobd-hs__body">
          <aside className="mobd-hs__tree">
            <div className="mobd-hs__tree-head">
              <input
                className="mobd-hs__tree-filter"
                type="text"
                value={treeFilter}
                placeholder="筛选章节 / 品目"
                onChange={(event) => setTreeFilter(event.target.value)}
              />
            </div>
            <div className="mobd-hs__tree-scroll">
              <div
                className={`mobd-hs-node mobd-hs-node--root${!activeNode && !query && browseAll ? ' is-current' : ''}`}
                onClick={() => selectNode(null)}
              >
                <span className="mobd-hs-node__caret" aria-hidden="true" />
                <span className="mobd-hs-node__label">全部编码</span>
              </div>
              {visibleTree.map((node) => renderNode(node, 0))}
            </div>
          </aside>
          <div className="mobd-hs__main">
            <div className="mobd-hs__toolbar">
              <label className="mobd-hs__search">
                <IconSearch />
                <input
                  ref={searchRef}
                  type="text"
                  value={keyword}
                  placeholder="输入商品编码 / 中文名称 / 英文名称"
                  onChange={(event) => {
                    const value = event.target.value;
                    setKeyword(value);
                    setBrowseAll(false);
                    if (value.trim()) setActiveNode(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      setQuery(keyword.trim());
                    }
                  }}
                />
                {keyword ? (
                  <button
                    type="button"
                    className="mobd-hs__search-clear"
                    aria-label="清空"
                    onClick={() => {
                      setKeyword('');
                      setQuery('');
                      searchRef.current?.focus();
                    }}
                  >
                    ×
                  </button>
                ) : null}
              </label>
              <label className="mobd-hs__switch">
                <input
                  type="checkbox"
                  checked={hideExpired}
                  onChange={(event) => setHideExpired(event.target.checked)}
                />
                <span>隐藏过期编码</span>
              </label>
            </div>
            <div className="mobd-hs__meta">
              <span className="mobd-hs__meta-scope">{metaLeft}</span>
              <span>共 {list.length} 条</span>
            </div>
            <div className="mobd-hs__table-frame">
              {list.length ? (
                <table className="mobd-hs__table">
                  <colgroup>
                    <col style={{ width: 42 }} />
                    <col style={{ width: 128 }} />
                    <col />
                    <col style={{ width: 92 }} />
                    <col style={{ width: 104 }} />
                    <col style={{ width: 92 }} />
                    <col style={{ width: 92 }} />
                    <col style={{ width: 64 }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th className="mobd-hs__col-radio" aria-label="选择" />
                      <th>商品编码</th>
                      <th>商品名称</th>
                      <th>计量单位</th>
                      <th className="mobd-hs__col-num">出口退税率</th>
                      <th>监管条件</th>
                      <th>检验检疫</th>
                      <th className="mobd-hs__col-act">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageCodes.map((code) => {
                      const expired = code.status === 'expired';
                      const isSelected = selectedCode === code.code;
                      return (
                        <tr
                          key={code.code}
                          className={`${isSelected ? 'is-selected' : ''}${expired ? ' is-expired' : ''}`}
                          aria-selected={isSelected}
                          onClick={() => {
                            if (!expired) setSelectedCode(code.code);
                          }}
                          onDoubleClick={() => {
                            if (!expired) onImport(code);
                          }}
                        >
                          <td className="mobd-hs__col-radio">
                            <span
                              className={`mobd-hs__radio${isSelected ? ' is-checked' : ''}`}
                              aria-hidden="true"
                            />
                          </td>
                          <td className="mobd-hs__col-code">{code.code}</td>
                          <td>
                            <span className="mobd-hs__name-cell">
                              <span className="mobd-hs__name" title={`${code.nameCn} / ${code.nameEn}`}>
                                {code.nameCn}
                              </span>
                              {expired ? <span className="mobd-hs__tag">过期</span> : null}
                            </span>
                          </td>
                          <td>{code.unit}</td>
                          <td className="mobd-hs__col-num">{code.exportRebate}</td>
                          <td>{code.regulatory}</td>
                          <td>{code.inspection}</td>
                          <td className="mobd-hs__col-act">
                            <button
                              type="button"
                              className="mobd-hs__detail-link"
                              onClick={(event) => {
                                event.stopPropagation();
                                setDetailCode(code.code);
                              }}
                            >
                              详情
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="mobd-hs__empty">
                  <IconEmpty />
                  <span>
                    {query || activeNode || browseAll
                      ? '未找到相关编码，试试编码前 4 位或更短关键词'
                      : '输入商品编码或名称搜索，或从左侧按分类查找'}
                  </span>
                </div>
              )}
            </div>
            {totalPages > 1 ? (
              <div className="mobd-hs__pager">
                <span>
                  第 {page} / {totalPages} 页
                </span>
                <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
                  上一页
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  下一页
                </button>
              </div>
            ) : null}
            <footer className="mobd-hs__footer">
              <span className="mobd-hs__updated">数据更新于 {HS_DATA_UPDATED_AT}</span>
              <span className="mobd-hs__selected">
                {selected ? `已选 ${selected.code} ${selected.nameCn}` : '未选择编码'}
              </span>
              <div className="mobd-hs__footer-actions">
                <button type="button" className="mobd-btn mobd-btn--default" onClick={onClose}>
                  取消
                </button>
                <button
                  type="button"
                  className="mobd-btn mobd-btn--primary"
                  disabled={!selected}
                  onClick={importSelected}
                >
                  导入
                </button>
              </div>
            </footer>
          </div>
          {detail ? (
            <>
              <div
                className="mobd-hs__drawer-mask"
                aria-hidden="true"
                onClick={() => setDetailCode(null)}
              />
              <aside className="mobd-hs__detail" aria-label="编码详情">
              <header className="mobd-hs__detail-header">
                <span>编码详情</span>
                <button
                  type="button"
                  className="mobd-hs__detail-close"
                  aria-label="关闭详情"
                  onClick={() => setDetailCode(null)}
                >
                  <IconClose />
                </button>
              </header>
              <div className="mobd-hs__detail-body">
                <div className="mobd-hs__detail-head">
                  <div className="mobd-hs__detail-code">{detail.code}</div>
                  <div className="mobd-hs__detail-name">{detail.nameCn}</div>
                  {detail.status === 'expired' ? <span className="mobd-hs__tag">过期</span> : null}
                </div>
                <h4>基本信息</h4>
                <dl>
                  <dt>商品编码</dt>
                  <dd>{detail.code}</dd>
                  <dt>商品名称</dt>
                  <dd>{detail.nameCn}</dd>
                  <dt>英文名称</dt>
                  <dd>{detail.nameEn}</dd>
                  <dt>商品描述</dt>
                  <dd>{detail.description}</dd>
                  <dt>编码状态</dt>
                  <dd>{detail.status === 'expired' ? '过期' : '正常'}</dd>
                  <dt>更新时间</dt>
                  <dd>{detail.updatedAt}</dd>
                </dl>
                <h4>税率信息</h4>
                <dl>
                  <dt>计量单位</dt>
                  <dd>{detail.unit}</dd>
                  <dt>出口税率</dt>
                  <dd>{detail.exportRate}</dd>
                  <dt>出口退税率</dt>
                  <dd>{detail.exportRebate}</dd>
                  <dt>出口暂定税率</dt>
                  <dd>{detail.exportTempRate}</dd>
                  <dt>增值税率</dt>
                  <dd>{detail.vatRate}</dd>
                  <dt>最惠国税率</dt>
                  <dd>{detail.mfnRate}</dd>
                  <dt>进口暂定税率</dt>
                  <dd>{detail.importTempRate}</dd>
                  <dt>进口普通税率</dt>
                  <dd>{detail.importGeneralRate}</dd>
                  <dt>消费税率</dt>
                  <dd>{detail.consumptionRate}</dd>
                </dl>
                <h4>申报要素</h4>
                <ol className="mobd-hs__elements">
                  {detail.elements.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ol>
                <h4>监管条件</h4>
                <p className="mobd-hs__plain">{detail.regulatory}</p>
                <h4>检验检疫类别</h4>
                <p className="mobd-hs__plain">{detail.inspection}</p>
                <h4>所属章节</h4>
                <div className="mobd-hs__path">{renderPathBranch(getCodePath(detail))}</div>
                <h4>CIQ 代码</h4>
                <div className="mobd-hs__ciq">
                  {detail.ciq.map((item) => (
                    <span key={item.code}>
                      <code>{item.code}</code> {item.name}
                    </span>
                  ))}
                </div>
              </div>
            </aside>
            </>
          ) : null}
        </div>
      </section>
    </div>,
    document.body,
  );
}
