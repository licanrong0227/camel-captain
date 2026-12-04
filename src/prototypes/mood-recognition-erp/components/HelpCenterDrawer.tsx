import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, ExternalLink, Search, X } from 'lucide-react';
import {
    FLAT_SECTIONS,
    HELP_META,
    HELP_MODULES,
    getSection,
    getSectionModule,
    sanitizeHelpHtml,
    sectionSearchText,
    sectionTitle,
    type HelpAction,
    type HelpContent,
    type HelpTable,
} from '../helpCenter';

interface HelpCenterDrawerProps {
    open: boolean;
    sectionId: string;
    onSelect: (id: string) => void;
    onClose: () => void;
    onAction: (action: HelpAction) => void;
}

function Html({ html, className = 'hc-html' }: { html: string; className?: string }) {
    return <div className={className} dangerouslySetInnerHTML={{ __html: sanitizeHelpHtml(html) }} />;
}

function Table({ table }: { table: HelpTable }) {
    return (
        <div className="hc-table-wrap">
            <table className="hc-table">
                <thead>
                    <tr>{table.headers.map((header) => <th key={header}>{header}</th>)}</tr>
                </thead>
                <tbody>
                    {table.rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                            {row.map((cell, cellIndex) => (
                                <td key={cellIndex} dangerouslySetInnerHTML={{ __html: sanitizeHelpHtml(cell) }} />
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function ContentBody({ content }: { content: HelpContent }) {
    return (
        <div className="hc-content">
            {content.text ? <Html html={content.text} /> : null}
            {content.table ? <Table table={content.table} /> : null}
            {content.callout ? (
                <div className={`hc-callout is-${content.callout.type || 'info'}`}>
                    <Html html={content.callout.text} />
                </div>
            ) : null}
            {content.h4 ? <h4>{content.h4}</h4> : null}
            {content.h4intro ? <Html html={content.h4intro} /> : null}
            {content.table2 ? <Table table={content.table2} /> : null}
            {content.h4_2 ? <h4>{content.h4_2}</h4> : null}
            {content.h4_2intro ? <Html html={content.h4_2intro} /> : null}
            {content.list?.length ? (
                <ul>{content.list.map((item) => <li key={item}>{item}</li>)}</ul>
            ) : null}
            {content.h4_3 ? <h4>{content.h4_3}</h4> : null}
            {content.h4_3intro ? <Html html={content.h4_3intro} /> : null}
            {content.h4_4 ? <h4>{content.h4_4}</h4> : null}
            {content.h4_4intro ? <Html html={content.h4_4intro} /> : null}
        </div>
    );
}

export function HelpCenterDrawer({ open, sectionId, onSelect, onClose, onAction }: HelpCenterDrawerProps) {
    const [query, setQuery] = useState('');
    const [openModules, setOpenModules] = useState<Set<string>>(() => new Set(['demo']));
    const contentRef = useRef<HTMLDivElement | null>(null);

    const section = getSection(sectionId);
    const module = getSectionModule(section);
    const prev = FLAT_SECTIONS[section.index - 1];
    const next = FLAT_SECTIONS[section.index + 1];

    const results = useMemo(() => {
        const keyword = query.trim().toLowerCase();
        if (!keyword) return [];
        return FLAT_SECTIONS.filter((item) => (
            item.title.toLowerCase().includes(keyword)
            || sectionSearchText(item).toLowerCase().includes(keyword)
        )).slice(0, 40);
    }, [query]);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    useEffect(() => {
        if (!open) return;
        setOpenModules((prevSet) => {
            const nextSet = new Set(prevSet);
            nextSet.add('demo');
            nextSet.add(section.moduleId);
            return nextSet;
        });
    }, [open, section.moduleId, sectionId]);

    useEffect(() => {
        contentRef.current?.scrollTo(0, 0);
        const timer = window.setTimeout(() => {
            document.querySelector<HTMLElement>('[data-hc-active="true"]')?.scrollIntoView({ block: 'nearest' });
        }, 60);
        return () => window.clearTimeout(timer);
    }, [sectionId, open]);

    const selectSection = (id: string) => {
        setQuery('');
        onSelect(id);
    };

    const toggleModule = (id: string) => {
        setOpenModules((prevSet) => {
            const nextSet = new Set(prevSet);
            if (nextSet.has(id)) nextSet.delete(id);
            else nextSet.add(id);
            return nextSet;
        });
    };

    if (!open) return null;

    return (
        <div className="hc-overlay" data-mood-ignore onMouseDown={onClose}>
            <aside className="hc-drawer" onMouseDown={(event) => event.stopPropagation()} aria-label="帮助中心">
                <div className="hc-head">
                    <div className="hc-head-title">
                        <BookOpen size={16} />
                        <b>帮助中心</b>
                        <span>内容来自 camelcaptainbi.com</span>
                    </div>
                    <button type="button" className="hc-close" onClick={onClose} aria-label="关闭帮助中心">
                        <X size={16} />
                    </button>
                </div>

                <div className="hc-body">
                    <div className="hc-nav">
                        <label className="hc-search">
                            <Search size={13} />
                            <input
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="搜索章节或全文…"
                            />
                        </label>

                        <div className="hc-nav-scroll">
                            {query.trim() ? (
                                <div className="hc-results">
                                    <span className="hc-results-count">找到 {results.length} 条</span>
                                    {results.map((item) => (
                                        <button key={item.id} type="button" onClick={() => selectSection(item.id)}>
                                            <b>{item.title}</b>
                                            <em>{item.moduleName}</em>
                                        </button>
                                    ))}
                                    {!results.length ? <p className="hc-empty">没有匹配的章节，换个关键词试试。</p> : null}
                                </div>
                            ) : (
                                HELP_MODULES.map((item) => {
                                    const expanded = openModules.has(item.id);
                                    const activeInModule = section.moduleId === item.id;
                                    return (
                                        <div className={`hc-module ${activeInModule ? 'is-active' : ''}`} key={item.id}>
                                            <button type="button" className="hc-module-head" onClick={() => toggleModule(item.id)}>
                                                <span className="hc-module-icon">{item.icon}</span>
                                                <span className="hc-module-name">{item.name}</span>
                                                <em>{item.sections.length}</em>
                                                {item.demo ? <i>演示</i> : null}
                                                <ChevronDown size={13} className={expanded ? 'is-open' : ''} />
                                            </button>
                                            {expanded ? (
                                                <div className="hc-sections">
                                                    {item.sections.map((entry) => (
                                                        <button
                                                            key={entry.id}
                                                            type="button"
                                                            data-hc-active={entry.id === section.id ? 'true' : undefined}
                                                            className={entry.id === section.id ? 'is-active' : ''}
                                                            onClick={() => selectSection(entry.id)}
                                                        >
                                                            <span>{entry.title}</span>
                                                            {entry.demo ? <i>演示</i> : null}
                                                        </button>
                                                    ))}
                                                </div>
                                            ) : null}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <div className="hc-main" ref={contentRef}>
                        <div className="hc-breadcrumb">
                            <span>帮助中心</span>
                            <i>/</i>
                            <button
                                type="button"
                                onClick={() => setOpenModules((prevSet) => {
                                    const nextSet = new Set(prevSet);
                                    nextSet.add(module.id);
                                    return nextSet;
                                })}
                            >
                                {module.name}
                            </button>
                            <i>/</i>
                            <b>{section.title}</b>
                        </div>

                        <article className="hc-article">
                            <div className="hc-kicker">
                                <span>{module.icon} {module.name}</span>
                                {module.demo ? <em className="hc-demo">演示补充</em> : <em>帮助中心原文</em>}
                            </div>
                            <h1>{section.title}</h1>
                            <div className="hc-meta">
                                {HELP_META.title} · v{HELP_META.version}
                                {section.demo ? ' · 本次演示新增' : ''}
                            </div>

                            <ContentBody content={section.content} />

                            {section.actions?.length ? (
                                <div className="hc-actions">
                                    <div>
                                        <b>演示操作</b>
                                        <span>这些按钮只在本次演示生效，用于把流程跑通。</span>
                                    </div>
                                    <div className="hc-action-btns">
                                        {section.actions.map((action) => (
                                            <button key={action.label} type="button" onClick={() => onAction(action.action)}>
                                                {action.label}
                                            </button>
                                        ))}
                                    </div>
                                    {section.actions.some((action) => action.note) ? (
                                        <em>{section.actions.find((action) => action.note)?.note}</em>
                                    ) : null}
                                </div>
                            ) : null}

                            {section.related?.length ? (
                                <div className="hc-related">
                                    <span>相关帮助</span>
                                    {section.related.map((item) => (
                                        <button key={item.sectionId} type="button" onClick={() => selectSection(item.sectionId)}>
                                            {sectionTitle(item.sectionId) || item.label}
                                            <ChevronRight size={12} />
                                        </button>
                                    ))}
                                </div>
                            ) : null}

                            <div className="hc-pager">
                                {prev ? (
                                    <button type="button" onClick={() => selectSection(prev.id)}>
                                        <ChevronLeft size={13} />
                                        <span><em>上一章</em>{prev.title}</span>
                                    </button>
                                ) : <span />}
                                {next ? (
                                    <button type="button" onClick={() => selectSection(next.id)}>
                                        <span><em>下一章</em>{next.title}</span>
                                        <ChevronRight size={13} />
                                    </button>
                                ) : <span />}
                            </div>
                        </article>
                    </div>
                </div>

                <div className="hc-foot">
                    <span>帮助内容取自 camelcaptainbi.com/help.html；「演示补充」为本 demo 新增的发布页说明。</span>
                    <a href="https://www.camelcaptainbi.com/help.html?from=app#display" target="_blank" rel="noreferrer">
                        打开原帮助中心 <ExternalLink size={12} />
                    </a>
                </div>
            </aside>
        </div>
    );
}
