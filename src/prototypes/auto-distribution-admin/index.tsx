/**
 * @name 自动铺货 - 骆驼队长后台管理系统
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnnotationViewer } from '@axhub/annotation';
import type {
    AnnotationDirectoryRouteNode,
    AnnotationSourceDocument,
    AnnotationViewerOptions,
} from '@axhub/annotation';
import {
    Menu,
    MessageSquare,
    Search,
    Maximize2,
    Users,
    ClipboardCheck,
    Package,
} from 'lucide-react';
import './style.css';
import { DistProvider, useDist } from './store/store';
import { ToastHost } from './components/ui';
import { defineHashPageRoute, useHashPage } from '../../common/useHashPage';
import { DistributionTenantsPage } from './pages/distribution-tenants';
import { DistributionTenantAuditPage } from './pages/distribution-tenant-audit';
import { ProductPoolsPage } from './pages/product-pools';
import { ProductPoolBatchPage } from './pages/product-pool-batch';
import logoImage from './assets/logo.jpg';
import avatarImage from './assets/avatar.jpg';
import annotationSourceDocument from './annotation-source.json';

const TOP_NAV = ['首页', '租户', '系统管理', '会员中心', '物流', '运营', '自动铺货', '菜单及用户', '设置'];

const BOARD_GROUPS = [
    {
        title: '租户管理',
        items: [
            { id: 'distribution-tenants', label: '铺货租户', icon: <Users size={14} strokeWidth={1.7} /> },
            { id: 'distribution-tenant-audit', label: '铺货租户审核', icon: <ClipboardCheck size={14} strokeWidth={1.7} /> },
        ],
    },
    {
        title: '商品池管理',
        items: [{ id: 'product-pools', label: '商品池', icon: <Package size={14} strokeWidth={1.7} /> }],
    },
];

const PAGE_META: Record<string, { title: string; group: string }> = {
    'distribution-tenants': { title: '铺货租户', group: '租户管理' },
    'distribution-tenant-audit': { title: '铺货租户审核', group: '租户管理' },
    'product-pools': { title: '商品池', group: '商品池管理' },
    'product-pool-batch': { title: '商品池批次', group: '商品池管理' },
};

const ROUTE = defineHashPageRoute(
    [
        { id: 'distribution-tenants', title: '铺货租户', group: '租户管理' },
        { id: 'distribution-tenant-audit', title: '铺货租户审核', group: '租户管理' },
        { id: 'product-pools', title: '商品池', group: '商品池管理' },
        { id: 'product-pool-batch', title: '商品池批次', group: '商品池管理' },
    ],
    { defaultPageId: 'distribution-tenants' },
);

function Shell() {
    const { page, setPage } = useHashPage(ROUTE);
    const { state } = useDist();
    const [open, setOpen] = useState(false);
    const timerRef = useRef<number | null>(null);
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const meta = PAGE_META[page] || PAGE_META['distribution-tenants'];
    const batches = state.batches || [];
    const activeBatch = batches.find((item) => item.id === state.activeBatchId) || batches[0];
    const crumbs =
        page === 'product-pool-batch'
            ? ['自动铺货', '商品池管理', '商品池', activeBatch?.name || '批次详情']
            : ['自动铺货', meta.group, meta.title];

    const annotationOptions = useMemo<AnnotationViewerOptions>(
        () => ({
            showToolbar: true,
            toolbarEdge: 'right',
            emptyWhenNoData: true,
            currentPageId: page,
            onDirectoryRoute: (node: AnnotationDirectoryRouteNode) => {
                if (typeof node.route === 'string') setPage(node.route);
            },
        }),
        [page, setPage],
    );

    useEffect(() => {
        document.title = '自动铺货 - 骆驼队长后台管理系统';
    }, []);

    useEffect(() => {
        setOpen(false);
    }, [page]);

    useEffect(() => {
        const onDown = (event: MouseEvent) => {
            if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, []);

    const openMenu = () => {
        if (timerRef.current) window.clearTimeout(timerRef.current);
        setOpen(true);
    };

    const closeMenu = () => {
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => setOpen(false), 160);
    };

    return (
        <div className="ada-page">
            <header className="ada-header">
                <div className="ada-brand">
                    <img className="ada-logo" src={logoImage} alt="logo" />
                    <span className="ada-brand-text">后台管理系统</span>
                </div>
                <span className="ada-divider">|</span>
                <nav className="ada-nav">
                    {TOP_NAV.map((item) =>
                        item === '自动铺货' ? (
                            <div
                                key={item}
                                ref={wrapRef}
                                className="ada-nav-wrap"
                                onMouseEnter={openMenu}
                                onMouseLeave={closeMenu}
                            >
                                <button
                                    type="button"
                                    className="ada-nav-item is-active"
                                    aria-haspopup="true"
                                    aria-expanded={open}
                                    onClick={() => setOpen((prev) => !prev)}
                                >
                                    自动铺货
                                </button>
                                {open && (
                                    <div className="ada-mega" role="menu">
                                        {BOARD_GROUPS.map((group) => (
                                            <div key={group.title} className="ada-mega-group">
                                                <div className="ada-mega-group-title">{group.title}</div>
                                                <div className="ada-mega-items">
                                                    {group.items.map((item) => (
                                                        <button
                                                            key={item.id}
                                                            type="button"
                                                            role="menuitem"
                                                            className={`ada-mega-item ${
                                                                item.id === page ||
                                                                (item.id === 'product-pools' && page === 'product-pool-batch')
                                                                    ? 'is-active'
                                                                    : ''
                                                            }`}
                                                            onClick={() => setPage(item.id)}
                                                        >
                                                            <span className="ada-mega-icon">{item.icon}</span>
                                                            {item.label}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <span key={item} className="ada-nav-item is-static" title="非本原型范围">
                                {item}
                            </span>
                        ),
                    )}
                </nav>
                <div className="ada-header-right">
                    <button type="button" className="ada-icon-btn" title="菜单">
                        <Menu size={20} strokeWidth={1.6} />
                    </button>
                    <button type="button" className="ada-icon-btn" title="消息">
                        <MessageSquare size={19} strokeWidth={1.6} />
                    </button>
                    <button type="button" className="ada-icon-btn" title="搜索">
                        <Search size={20} strokeWidth={1.6} />
                    </button>
                    <button type="button" className="ada-icon-btn" title="全屏">
                        <Maximize2 size={19} strokeWidth={1.6} />
                    </button>
                    <div className="ada-avatar-wrap">
                        <img className="ada-avatar" src={avatarImage} alt="avatar" />
                        <span className="ada-caret">▾</span>
                    </div>
                </div>
            </header>

            <div className="ada-crumb-bar">
                {crumbs.map((crumb, index) => (
                    <React.Fragment key={`${crumb}-${index}`}>
                        {index > 0 && <span className="ada-crumb-sep">/</span>}
                        <span className={`ada-crumb ${index === crumbs.length - 1 ? 'is-current' : ''}`}>{crumb}</span>
                    </React.Fragment>
                ))}
            </div>

            <div className="ada-content">
                {page === 'distribution-tenant-audit' && <DistributionTenantAuditPage />}
                {page === 'product-pools' && <ProductPoolsPage onNavigate={setPage} />}
                {page === 'product-pool-batch' && <ProductPoolBatchPage onNavigate={setPage} />}
                {page !== 'distribution-tenant-audit' && page !== 'product-pools' && page !== 'product-pool-batch' && (
                    <DistributionTenantsPage />
                )}
            </div>

            <AnnotationViewer
                source={annotationSourceDocument as unknown as AnnotationSourceDocument}
                options={annotationOptions}
            />
        </div>
    );
}

export default function App() {
    useEffect(() => {
        const ensureOverlayZ = () => {
            const host = document.querySelector('#__axhub_annotation_host__');
            const root = host?.shadowRoot;
            if (!root) return false;
            if (root.querySelector('style[data-annotation-zfix]')) return true;
            const style = document.createElement('style');
            style.setAttribute('data-annotation-zfix', '');
            style.textContent = '#__axhub_annotation_overlay__ { z-index: 2147483647 !important; }';
            root.appendChild(style);
            return true;
        };
        ensureOverlayZ();
        const timer = window.setInterval(() => {
            if (ensureOverlayZ()) window.clearInterval(timer);
        }, 300);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        // Dialog/drawer portals mount on body; the annotation runtime needs a
        // nudge to recompute its foreground layer when overlays open or close.
        let frame = 0;
        let timer = 0;
        const refresh = () => {
            if (frame) window.cancelAnimationFrame(frame);
            if (timer) window.clearTimeout(timer);
            const run = () =>
                (window as unknown as { __AXHUB_ANNOTATION_RUNTIME__?: { refresh?: () => void } })
                    .__AXHUB_ANNOTATION_RUNTIME__?.refresh?.();
            frame = window.requestAnimationFrame(() => {
                frame = 0;
                run();
            });
            timer = window.setTimeout(() => {
                timer = 0;
                run();
            }, 120);
        };
        const observer = new MutationObserver(refresh);
        observer.observe(document.body, { childList: true });
        return () => {
            observer.disconnect();
            if (frame) window.cancelAnimationFrame(frame);
            if (timer) window.clearTimeout(timer);
        };
    }, []);

    return (
        <DistProvider>
            <Shell />
            <ToastHost />
        </DistProvider>
    );
}
