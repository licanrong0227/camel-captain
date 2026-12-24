/**
 * @name 我的订单 · 拆单合单
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnnotationViewer, useProtoDevState, type AnnotationSourceDocument } from '@axhub/annotation';
import annotationSourceDocument from './annotation-source.json';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Flag,
  HelpCircle,
  Loader2,
  MoreHorizontal,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Truck,
  Upload,
  UserPen,
  ClipboardList,
} from 'lucide-react';
import './style.css';
import { TopBar } from './components/TopBar';
import { OrderTable, MARK_TAGS } from './components/OrderTable';
import { SelectBox } from './components/SelectBox';
import { SplitDialog } from './components/SplitDialog';
import { MergeDialog, type MergeTrackChoice } from './components/MergeDialog';
import { SplitOriginDialog, ChannelDialog, ZipDialog, PurchaseInfoDialog, ImportSourceDialog } from './components/Dialogs';
import UnifiedExportDialog from '../common/UnifiedExportDialog';
import { EXPORT_PAGE_KEYS, type ExportSourcePage } from '../common/unified-export-data';
import ExportCreatedDialog from '../common/ExportCreatedDialog';
import { OrderDetailDialog } from './components/OrderDetailDialog';
import { BatchDeclareDialog } from '../my-order-batch-declare/BatchDeclareDialog';
import {
  ActiveFiltersBar,
  AdvancedFilterDialog,
  createEmptyAdvFilter,
  isAdvancedFilterActive,
  matchesAdvancedFilter,
  type AdvFilterValues,
} from './components/AdvancedFilterDialog';
import {
  OrderConfigDialog,
  createDefaultOrderConfig,
  type OrderConfigValues,
} from './components/OrderConfigDialog';
import { ToastHost, ConfirmDialog, Copyable, type ToastState, type ToastType } from './components/ui';
import {
  TABS,
  createInitialOrders,
  findOrderProduct,
  appendProductPurchase,
  buildBlocks,
  summarizePurchase,
  isHighRiskOrder,
  orderLogisticsStage,
  orderSubmittedToPlatform,
  orderPaymentStage,
  sumQty,
  sumSales,
  isOrderMergedRow,
  validateMergePackageRows,
  genMergePackageNo,
  genSplitPackageId,
  genSyntheticOrderId,
  cloneBuyer,
  cloneOrderShallow,
  cloneProductWithQty,
  type Order,
  type OrderBlock,
  type OrderRowRef,
  type Product,
  type PurchaseRecord,
  type TabKey,
} from './data/orders';

interface ConfirmState {
  title: string;
  content: React.ReactNode;
  confirmText?: string;
  onConfirm: () => void;
}

type SortMode = 'default' | 'payDesc' | 'payAsc' | 'amountDesc';

const SORT_OPTIONS: { key: SortMode; label: string }[] = [
  { key: 'default', label: '默认排序' },
  { key: 'payDesc', label: '付款时间从新到旧' },
  { key: 'payAsc', label: '付款时间从旧到新' },
  { key: 'amountDesc', label: '销售额从高到低' },
];

const SEARCH_FIELDS = ['平台订单号', '采购平台订单号', '线上产品编号'];
const PLATFORM_OPTIONS = ['全部平台', 'DHgate'];

const SUB_CHIPS: Partial<Record<TabKey, { key: string; label: string }[]>> = {
  new: [
    { key: 'all', label: '全部' },
    { key: 'high', label: '高风险' },
    { key: 'normal', label: '非高风险' },
  ],
  picking: [
    { key: 'all', label: '全部' },
    { key: 'none', label: '未采购' },
    { key: 'doing', label: '采购中' },
    { key: 'done', label: '已采购' },
  ],
  warehouse: [
    { key: 'all', label: '全部' },
    { key: 'submitted', label: '已提交平台' },
    { key: 'unsubmitted', label: '未提交平台' },
  ],
  shipping: [
    { key: 'all', label: '全部' },
    { key: 'noInfo', label: '未查询到物流信息' },
    { key: 'received', label: '物流商已收货' },
    { key: 'transit', label: '运输中' },
    { key: 'overdue', label: '运输过久' },
    { key: 'failed', label: '投递失败' },
    { key: 'pickup', label: '到达待取' },
  ],
  completed: [
    { key: 'all', label: '全部' },
    { key: 'pending', label: '待请款' },
    { key: 'success', label: '请款成功' },
    { key: 'failed', label: '请款失败' },
  ],
};

const LOGISTICS_STAGE_KEYS: Record<string, string> = {
  未查询到物流信息: 'noInfo',
  物流商已收货: 'received',
  运输中: 'transit',
  运输过久: 'overdue',
  投递失败: 'failed',
  到达待取: 'pickup',
};

const PAYMENT_STAGE_KEYS: Record<string, string> = {
  待请款: 'pending',
  请款成功: 'success',
  请款失败: 'failed',
};

function blockPurchaseStage(block: OrderBlock): string {
  let purchased = 0;
  let remaining = 0;
  block.rows.forEach((row) => {
    row.order.products.forEach((product) => {
      const summary = summarizePurchase(product);
      purchased += summary.purchased;
      remaining += summary.remaining;
    });
  });
  if (purchased <= 0) return 'none';
  if (remaining > 0) return 'doing';
  return 'done';
}

function classifySubStatus(tab: TabKey, block: OrderBlock): string {
  switch (tab) {
    case 'new':
      return isHighRiskOrder(block.main) ? 'high' : 'normal';
    case 'picking':
      return blockPurchaseStage(block);
    case 'warehouse':
      return orderSubmittedToPlatform(block.main) ? 'submitted' : 'unsubmitted';
    case 'shipping':
      return LOGISTICS_STAGE_KEYS[orderLogisticsStage(block.main)] || 'transit';
    case 'completed':
      return PAYMENT_STAGE_KEYS[orderPaymentStage(block.main)] || 'pending';
    default:
      return 'all';
  }
}

function sortTime(order: Order): string {
  return order.times.pay && order.times.pay !== '-' ? order.times.pay : order.times.create === '-' ? '' : order.times.create;
}

function updateRowOrder(orders: Order[], row: OrderRowRef, updater: (o: Order) => Order): Order[] {
  if (row.kind === 'merge-member') {
    return orders.map((o) =>
      o.id === row.groupMainId
        ? { ...o, mergedOrders: (o.mergedOrders || []).map((m) => (m.id === row.order.id ? updater(m) : m)) }
        : o,
    );
  }
  if (row.kind === 'split-child') {
    return orders.map((o) =>
      o.id === row.groupMainId
        ? { ...o, childOrders: (o.childOrders || []).map((c) => (c.id === row.order.id ? updater(c) : c)) }
        : o,
    );
  }
  return orders.map((o) => (o.id === row.order.id ? updater(o) : o));
}

function findOrderEverywhere(orders: Order[], orderId: number): Order | null {
  for (const order of orders) {
    if (order.id === orderId) return order;
    if (order.childOrders) {
      const hit = findOrderEverywhere(order.childOrders, orderId);
      if (hit) return hit;
    }
    if (order.mergedOrders) {
      const hit = findOrderEverywhere(order.mergedOrders, orderId);
      if (hit) return hit;
    }
  }
  return null;
}

function patchOrderTree(orders: Order[], orderId: number, updater: (order: Order) => Order): Order[] {
  return orders.map((order) => {
    if (order.id === orderId) return updater(order);
    let next = order;
    if (order.childOrders?.some((child) => child.id === orderId)) {
      next = {
        ...next,
        childOrders: next.childOrders!.map((child) => (child.id === orderId ? updater(child) : child)),
      };
    }
    if (order.mergedOrders?.some((member) => member.id === orderId)) {
      next = {
        ...next,
        mergedOrders: next.mergedOrders!.map((member) => (member.id === orderId ? updater(member) : member)),
      };
    }
    return next;
  });
}

function removeRow(orders: Order[], row: OrderRowRef): Order[] {
  if (row.kind === 'merge-main' || row.kind === 'split-original' || row.kind === 'normal') {
    return orders.filter((o) => o.id !== row.order.id);
  }
  if (row.kind === 'merge-member') {
    return orders.map((o) => {
      if (o.id !== row.groupMainId) return o;
      const rest = (o.mergedOrders || []).filter((m) => m.id !== row.order.id);
      if (rest.length === 0) return { ...o, mergedOrders: undefined, mergeStatus: 0, packageNo: undefined };
      return { ...o, mergedOrders: rest };
    });
  }
  return orders.flatMap((o) => {
    if (o.id !== row.groupMainId) return [o];
    const rest = (o.childOrders || []).filter((c) => c.id !== row.order.id);
    if (rest.length === 0) return [];
    return [{ ...o, childOrders: rest }];
  });
}

function pageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const list: (number | '...')[] = [1];
  if (current > 4) list.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p += 1) list.push(p);
  if (current < total - 3) list.push('...');
  list.push(total);
  return list;
}

const EXPORT_SOURCE_PAGE_FALLBACK: ExportSourcePage = 'my-order';

function resolveExportSourcePage(value: unknown): ExportSourcePage {
  return typeof value === 'string' && (EXPORT_PAGE_KEYS as string[]).includes(value)
    ? (value as ExportSourcePage)
    : EXPORT_SOURCE_PAGE_FALLBACK;
}

export default function MyOrderSplitMergePage() {
  const [orders, setOrders] = useState<Order[]>(() => createInitialOrders());
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [platform, setPlatform] = useState(PLATFORM_OPTIONS[0]);
  const [storeFilter, setStoreFilter] = useState('全部店铺');
  const [subStatus, setSubStatus] = useState('all');
  const [noTrackingOnly, setNoTrackingOnly] = useState(false);
  const [submitPlatformFilter, setSubmitPlatformFilter] = useState('');
  const [requestPaymentFilter, setRequestPaymentFilter] = useState('');
  const [searchField, setSearchField] = useState(SEARCH_FIELDS[0]);
  const [keyword, setKeyword] = useState('');
  const [advOpen, setAdvOpen] = useState(false);
  const [advFilter, setAdvFilter] = useState<AdvFilterValues>(() => createEmptyAdvFilter());
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [sortOpen, setSortOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [orderConfig, setOrderConfig] = useState<OrderConfigValues>(() => createDefaultOrderConfig());
  const [syncLoading, setSyncLoading] = useState(false);
  const [importSourceOpen, setImportSourceOpen] = useState(false);
  const protoState = useProtoDevState<Record<string, unknown>>();
  const exportSourcePage = resolveExportSourcePage(protoState.export_source_page);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportCreatedOpen, setExportCreatedOpen] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [expandedProducts, setExpandedProducts] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpText, setJumpText] = useState('');

  const [moreOpen, setMoreOpen] = useState(false);
  const [batchMarkOpen, setBatchMarkOpen] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);
  const toastSeq = useRef(0);

  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [splitOrder, setSplitOrder] = useState<Order | null>(null);
  const [mergeRows, setMergeRows] = useState<OrderRowRef[]>([]);
  const [detailRow, setDetailRow] = useState<OrderRowRef | null>(null);
  const [declareOpen, setDeclareOpen] = useState(false);
  const [originParentId, setOriginParentId] = useState<number | null>(null);
  const [channelTarget, setChannelTarget] = useState<{ rows: OrderRowRef[]; current: string } | null>(null);
  const [zipOpen, setZipOpen] = useState(false);
  const [purchaseTarget, setPurchaseTarget] = useState<{ orderId: number; productIndex: number } | null>(null);
  const purchaseProduct = purchaseTarget
    ? findOrderProduct(orders, purchaseTarget.orderId, purchaseTarget.productIndex)
    : null;
  const syncTimer = useRef<number | null>(null);

  const notify = useCallback((type: ToastType, text: string) => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, type, text });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const handleCopy = useCallback(
    (value: string) => {
      notify('success', `已复制 ${value}`);
    },
    [notify],
  );

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    },
    [],
  );

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.filter-sort-wrap')) setSortOpen(false);
      if (!target.closest('.batch-more-wrap')) setMoreOpen(false);
      if (!target.closest('.batch-mark-wrap')) setBatchMarkOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const allBlocks = useMemo(() => buildBlocks(orders), [orders]);
  const allRows = useMemo(() => allBlocks.flatMap((b) => b.rows), [allBlocks]);
  const storeNames = useMemo(() => Array.from(new Set(orders.map((o) => o.storeName))), [orders]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allBlocks.length };
    TABS.forEach((t) => {
      if (t.key !== 'all') counts[t.key] = 0;
    });
    allBlocks.forEach((b) => {
      const key = b.main.statusKey;
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [allBlocks]);

  const baseFilteredBlocks = useMemo(
    () =>
      allBlocks.filter((b) => {
        if (activeTab !== 'all' && b.main.statusKey !== activeTab) return false;
        if (platform !== '全部平台' && platform !== 'DHgate') return false;
        if (storeFilter !== '全部店铺' && b.main.storeName !== storeFilter) return false;
        const kw = keyword.trim().toLowerCase();
        if (kw) {
          const hit = b.rows.some((row) => {
            if (searchField === '线上产品编号') {
              return row.order.products.some((p) =>
                `${p.itemCode} ${p.localPair} ${p.skuCode}`.toLowerCase().includes(kw),
              );
            }
            return `${row.order.platOrderNo || ''} ${row.order.packageNo || ''} ${row.order.id}`
              .toLowerCase()
              .includes(kw);
          });
          if (!hit) return false;
        }
        if (isAdvancedFilterActive(advFilter) && !matchesAdvancedFilter(b, advFilter)) return false;
        return true;
      }),
    [allBlocks, activeTab, platform, storeFilter, keyword, searchField, advFilter],
  );

  const activeSubChips = SUB_CHIPS[activeTab];

  const subCounts = useMemo(() => {
    if (!activeSubChips) return {} as Record<string, number>;
    const counts: Record<string, number> = { all: baseFilteredBlocks.length };
    baseFilteredBlocks.forEach((b) => {
      const key = classifySubStatus(activeTab, b);
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [baseFilteredBlocks, activeTab, activeSubChips]);

  const filteredBlocks = useMemo(() => {
    let list = baseFilteredBlocks.filter((b) => {
      if (activeSubChips && subStatus !== 'all' && classifySubStatus(activeTab, b) !== subStatus) {
        return false;
      }
      if (activeTab === 'picking' && noTrackingOnly) {
        if (b.rows.some((row) => (row.order.logistics.deliveryNos || []).some(Boolean))) return false;
      }
      if (activeTab === 'warehouse' && submitPlatformFilter) {
        const submitted = orderSubmittedToPlatform(b.main);
        if (submitPlatformFilter === '已提交' && !submitted) return false;
        if (submitPlatformFilter === '未提交' && submitted) return false;
      }
      if (activeTab === 'completed' && requestPaymentFilter) {
        const order = b.main;
        const stage = orderPaymentStage(order);
        const requested = Boolean(order.applyRequested) || stage !== '待请款';
        if (requestPaymentFilter === '未请款' && requested) return false;
        if (requestPaymentFilter === '已请款' && !requested) return false;
        if (requestPaymentFilter === '可请款' && !(order.statusKey === 'completed' && stage === '待请款')) {
          return false;
        }
        if (requestPaymentFilter === '不可请款' && !(order.statusKey === 'completed' && stage !== '待请款')) {
          return false;
        }
      }
      return true;
    });
    if (sortMode === 'payDesc') {
      list = [...list].sort((a, b) => sortTime(b.main).localeCompare(sortTime(a.main)));
    } else if (sortMode === 'payAsc') {
      list = [...list].sort((a, b) => {
        const ta = sortTime(a.main);
        const tb = sortTime(b.main);
        if (!ta) return 1;
        if (!tb) return -1;
        return ta.localeCompare(tb);
      });
    } else if (sortMode === 'amountDesc') {
      list = [...list].sort((a, b) => b.main.salesUsd - a.main.salesUsd);
    }
    return list;
  }, [
    baseFilteredBlocks,
    activeSubChips,
    activeTab,
    subStatus,
    noTrackingOnly,
    submitPlatformFilter,
    requestPaymentFilter,
    sortMode,
  ]);

  // 标注运行时 1.0.19 的 :host 重置会把标注层压到弹窗遮罩下方，这里在宿主 shadowRoot 内补规则把标注层抬高
  useEffect(() => {
    const ensureAnnotationLayer = () => {
      const host = document.getElementById('__axhub_annotation_host__');
      const root = host?.shadowRoot;
      if (!root || root.getElementById('annotation-host-layer-fix')) return Boolean(root);
      const style = document.createElement('style');
      style.id = 'annotation-host-layer-fix';
      style.textContent =
        ':host { all: initial !important; display: block !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important; pointer-events: none !important; }';
      root.appendChild(style);
      return true;
    };
    if (ensureAnnotationLayer()) return undefined;
    const timer = window.setInterval(() => {
      if (ensureAnnotationLayer()) window.clearInterval(timer);
    }, 200);
    const observer = new MutationObserver(() => {
      ensureAnnotationLayer();
    });
    observer.observe(document.documentElement, { childList: true });
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, []);

  const totalPages = Math.max(1, Math.ceil(filteredBlocks.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageBlocks = filteredBlocks.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    setPage(1);
  }, [
    activeTab,
    platform,
    storeFilter,
    keyword,
    searchField,
    advFilter,
    sortMode,
    pageSize,
    subStatus,
    noTrackingOnly,
    submitPlatformFilter,
    requestPaymentFilter,
  ]);

  const selectedRows = useMemo(() => allRows.filter((r) => selectedIds.has(r.order.id)), [allRows, selectedIds]);
  const selectedCount = selectedRows.length;

  const clearSelection = () => setSelectedIds(new Set());

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (ids: number[]) => {
    setSelectedIds((prev) => {
      const allSelected = ids.length > 0 && ids.every((id) => prev.has(id));
      const next = new Set(prev);
      if (allSelected) ids.forEach((id) => next.delete(id));
      else ids.forEach((id) => next.add(id));
      return next;
    });
  };

  const toggleExpand = (id: number) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const toggleProducts = (key: string, next: boolean) => {
    setExpandedProducts((prev) => ({ ...prev, [key]: next }));
  };

  const resetSubFilters = () => {
    setSubStatus('all');
    setNoTrackingOnly(false);
    setSubmitPlatformFilter('');
    setRequestPaymentFilter('');
  };

  const handleTabChange = (key: TabKey) => {
    setActiveTab(key);
    resetSubFilters();
    clearSelection();
    setExpandedId(null);
    setPage(1);
  };

  const resetFilters = () => {
    setActiveTab('all');
    setPlatform(PLATFORM_OPTIONS[0]);
    setStoreFilter('全部店铺');
    resetSubFilters();
    setSearchField(SEARCH_FIELDS[0]);
    setKeyword('');
    setAdvFilter(createEmptyAdvFilter());
    setAdvOpen(false);
    setSortMode('default');
    setSortOpen(false);
    clearSelection();
    setExpandedId(null);
    setPage(1);
  };

  const handleSync = () => {
    if (syncLoading) return;
    setSyncLoading(true);
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => {
      setSyncLoading(false);
      notify('success', '店铺订单同步完成');
    }, 800);
  };

  const commitJump = () => {
    const n = parseInt(jumpText.replace(/[^\d]/g, ''), 10);
    if (!Number.isNaN(n)) {
      setPage(Math.min(totalPages, Math.max(1, n)));
    }
    setJumpText('');
  };

  // ----- 拆包 -----
  const handleSplitClick = (row: OrderRowRef) => {
    const o = row.order;
    if (row.kind === 'split-child') {
      notify('error', '子单不支持拆包');
      return;
    }
    if (o.childOrders && o.childOrders.length > 0) {
      notify('error', '该订单已拆包，无法再次拆包');
      return;
    }
    if (o.statusKey === 'shipping') {
      notify('error', '货品已发出，无法拆包');
      return;
    }
    if (o.statusKey === 'warehouse' && o.times.outbound !== '-') {
      notify('error', '订单已出库，无法拆包');
      return;
    }
    if (o.logistics.trackSubmitted) {
      notify('error', '运单号已提交到平台，无法拆包');
      return;
    }
    if (sumQty(o.products) < 2) {
      notify('warning', '订单商品不足以拆成多个包裹');
      return;
    }
    setSplitOrder(o);
  };

  const handleSplitConfirm = (
    packages: { products: { product: Product; qty: number }[]; deliveryNos: string[] }[],
  ) => {
    if (!splitOrder) return;
    const parent = splitOrder;
    const children: Order[] = packages.map((pkg) => {
      const products = pkg.products.map((item) => cloneProductWithQty(item.product, item.qty));
      const sales = sumSales(products);
      return {
        id: genSyntheticOrderId(),
        platOrderNo: parent.platOrderNo,
        tags: parent.statusKey === 'shipping' ? ['已发货'] : ['等待发货'],
        statusKey: parent.statusKey,
        storeId: parent.storeId,
        storeName: parent.storeName,
        products,
        buyer: cloneBuyer(parent.buyer),
        times: { ...parent.times },
        warnings: { ...parent.warnings },
        logistics: {
          provider: parent.logistics.provider,
          deliveryNos: [...pkg.deliveryNos],
          trackSubmitted: false,
        },
        salesUsd: sales,
        incomeUsd: 0,
        packageNo: genSplitPackageId(),
        splitParentId: parent.id,
      };
    });
    setOrders((prev) =>
      prev.map((o) =>
        o.id === parent.id
          ? { ...o, childOrders: children, logistics: { ...o.logistics, deliveryNos: [] } }
          : o,
      ),
    );
    setExpandedProducts((prev) => {
      const next = { ...prev };
      delete next[`order-${parent.id}`];
      return next;
    });
    setSplitOrder(null);
    setExpandedId(null);
    clearSelection();
    notify('success', '拆包成功');
  };

  const handleCancelSplit = (parent: Order) => {
    const childTracks = (parent.childOrders || [])
      .map((child) => ({ child, nos: child.logistics.deliveryNos.filter(Boolean) }))
      .filter((item) => item.nos.length > 0);
    setConfirmState({
      title: '取消拆包',
      content: (
        <>
          <div>确定取消该订单的拆包吗？</div>
          {childTracks.length > 0 ? (
            <div className="cancel-split-tracks">
              <div className="cancel-split-tracks-tip">
                以下子单已申请运单号，未发货的运单号可在其他运单中复用，点击可复制：
              </div>
              {childTracks.map(({ child, nos }) => {
                const shipped =
                  child.tags.includes('已发货') || child.tags.includes('已签收') || child.statusKey === 'completed';
                return (
                  <div className="cancel-split-track-row" key={child.id}>
                    <span className="cancel-split-track-pkg">包裹 ID {child.packageNo || '-'}</span>
                    <span className={`o-tag ${shipped ? 'o-tag--success' : 'o-tag--warn'}`}>
                      {shipped ? '已发货' : '未发货'}
                    </span>
                    <span className="cancel-split-track-nos">
                      {nos.map((no) => (
                        <Copyable key={no} value={no} className="cancel-split-track-no" onCopied={handleCopy}>
                          {no}
                        </Copyable>
                      ))}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : null}
        </>
      ),
      onConfirm: () => {
        setOrders((prev) => prev.map((o) => (o.id === parent.id ? { ...o, childOrders: undefined } : o)));
        setOriginParentId(null);
        setExpandedId(null);
        clearSelection();
        notify('success', '取消拆包成功');
      },
    });
  };

  const originParent = useMemo(
    () => orders.find((o) => o.id === originParentId && o.childOrders && o.childOrders.length > 0) || null,
    [orders, originParentId],
  );

  const handleViewOrder = (row: OrderRowRef) => {
    if (row.kind === 'split-child' && row.groupMainId != null) {
      setOriginParentId(row.groupMainId);
      return;
    }
    setDetailRow(row);
  };

  const liveDetailRow = useMemo<OrderRowRef | null>(() => {
    if (!detailRow) return null;
    const fresh = findOrderEverywhere(orders, detailRow.order.id);
    return fresh ? { ...detailRow, order: fresh } : null;
  }, [detailRow, orders]);

  const handleUpdateOrder = useCallback((orderId: number, updater: (order: Order) => Order) => {
    setOrders((prev) => patchOrderTree(prev, orderId, updater));
  }, []);

  const handleOpenPurchaseFromDetail = (orderId: number, productIndex: number) => {
    setDetailRow(null);
    setPurchaseTarget({ orderId, productIndex });
  };

  const handleOpenOrigin = (row: OrderRowRef) => {
    if (row.kind === 'split-child' && row.groupMainId != null) setOriginParentId(row.groupMainId);
  };

  // ----- 合包 -----
  const handleBatchMerge = () => {
    const rows = selectedRows;
    if (rows.length === 0) return;
    const err = validateMergePackageRows(rows);
    if (err) {
      notify('error', err);
      return;
    }
    setMergeRows(rows);
  };

  const handleMergeConfirm = (selectedOrders: Order[], choice: MergeTrackChoice) => {
    if (selectedOrders.length === 0) return;
    const mainOrder = selectedOrders[0];
    const memberIds = new Set(selectedOrders.slice(1).map((o) => o.id));
    const members = selectedOrders.slice(1).map<Order>((o) => ({
      ...cloneOrderShallow(o),
      mergeStatus: 2,
      mergedParentId: mainOrder.id,
    }));
    const packageNo = genMergePackageNo();
    const mergedMain: Order = {
      ...cloneOrderShallow(mainOrder),
      mergeStatus: 2,
      packageNo,
      mergedOrders: members,
      logistics: {
        ...mainOrder.logistics,
        deliveryNos: choice.deliveryNo ? [choice.deliveryNo] : [],
        trackSubmitted: false,
      },
    };
    setOrders((prev) => prev.filter((o) => !memberIds.has(o.id)).map((o) => (o.id === mainOrder.id ? mergedMain : o)));
    setMergeRows([]);
    setExpandedId(null);
    clearSelection();
    notify('success', '合包成功');
  };

  const handleBatchUnmerge = () => {
    const mergedSelected = selectedRows.filter(isOrderMergedRow);
    if (mergedSelected.length === 0) {
      notify('warning', '请选择已合包的订单');
      return;
    }
    const count = mergedSelected.length;
    setConfirmState({
      title: '解除合包',
      content: `确定解除选中的 ${count} 个合包订单吗？`,
      onConfirm: () => {
        const mainIds = Array.from(
          new Set(mergedSelected.map((r) => (r.kind === 'merge-member' ? r.groupMainId : r.order.id))),
        );
        setOrders((prev) =>
          prev.flatMap((o) => {
            if (!mainIds.includes(o.id) || !o.mergedOrders || o.mergedOrders.length === 0) return [o];
            const restoredMain: Order = {
              ...cloneOrderShallow(o),
              mergeStatus: 0,
              packageNo: undefined,
              mergedOrders: undefined,
            };
            const members = o.mergedOrders.map<Order>((m) => ({
              ...cloneOrderShallow(m),
              mergeStatus: 0,
              mergedParentId: undefined,
            }));
            return [restoredMain, ...members];
          }),
        );
        setExpandedId(null);
        clearSelection();
        notify('success', '解除合包成功');
      },
    });
  };

  // ----- 行内其他动作 -----
  const handleRouteAudit = (_row: OrderRowRef) => {
    notify('success', '已提交线路审核');
  };

  const handleEditChannel = (row: OrderRowRef) => {
    setChannelTarget({ rows: [row], current: row.order.logistics.provider });
  };

  const handleToggleMark = (row: OrderRowRef, tag: string) => {
    setOrders((prev) =>
      updateRowOrder(prev, row, (o) => ({
        ...o,
        tags: o.tags.includes(tag) ? o.tags.filter((t) => t !== tag) : [...o.tags, tag],
      })),
    );
    notify('success', '已更新订单标记');
  };

  const handleVoid = (row: OrderRowRef) => {
    setConfirmState({
      title: '作废订单',
      content: '确定作废该订单吗？作废后订单将移入已作废列表。',
      onConfirm: () => {
        setOrders((prev) =>
          updateRowOrder(prev, row, (o) => ({ ...o, statusKey: 'void', tags: ['已作废'] })),
        );
        setExpandedId(null);
        notify('success', '订单已作废');
      },
    });
  };

  const handleDeleteRow = (row: OrderRowRef) => {
    setOrders((prev) => removeRow(prev, row));
    setSelectedIds((prev) => {
      if (!prev.has(row.order.id)) return prev;
      const next = new Set(prev);
      next.delete(row.order.id);
      return next;
    });
    if (row.kind === 'split-child' && row.groupMainId === originParentId) setOriginParentId(null);
    if (expandedId === row.order.id) setExpandedId(null);
    notify('success', '删除成功');
  };

  const handleViewPurchase = (orderId: number, productIndex: number) => {
    setPurchaseTarget({ orderId, productIndex });
  };

  const handlePurchase = (record: PurchaseRecord) => {
    if (!purchaseTarget) return;
    const target = purchaseTarget;
    setOrders((prev) => appendProductPurchase(prev, target.orderId, target.productIndex, record));
  };

  // ----- 批量动作 -----
  const applyChannel = (provider: string) => {
    const rows = channelTarget?.rows || [];
    if (rows.length > 0) {
      setOrders((prev) => {
        let next = prev;
        rows.forEach((row) => {
          next = updateRowOrder(next, row, (o) => ({ ...o, logistics: { ...o.logistics, provider } }));
        });
        return next;
      });
    }
    setChannelTarget(null);
    notify('success', rows.length > 1 ? `已修改 ${rows.length} 个订单的物流渠道` : '物流渠道已修改');
  };

  const applyBatchMark = (tag: string) => {
    const rows = selectedRows;
    if (rows.length === 0) return;
    const allHave = rows.every((r) => r.order.tags.includes(tag));
    setOrders((prev) => {
      let next = prev;
      rows.forEach((row) => {
        next = updateRowOrder(next, row, (o) => ({
          ...o,
          tags: allHave ? o.tags.filter((t) => t !== tag) : o.tags.includes(tag) ? o.tags : [...o.tags, tag],
        }));
      });
      return next;
    });
    setBatchMarkOpen(false);
    notify('success', `已更新 ${rows.length} 个订单的标记`);
  };

  const applyZip = (zip: string) => {
    const rows = selectedRows;
    setOrders((prev) => {
      let next = prev;
      rows.forEach((row) => {
        next = updateRowOrder(next, row, (o) => ({
          ...o,
          buyer: { ...o.buyer, zip, postalcode: zip },
        }));
      });
      return next;
    });
    setZipOpen(false);
    notify('success', `已修改 ${rows.length} 个订单的买家邮编`);
  };

  const handleBatchDelete = () => {
    const rows = selectedRows;
    const count = rows.length;
    setMoreOpen(false);
    if (count === 0) return;
    setConfirmState({
      title: '删除订单',
      content: `确定删除选中的 ${count} 个订单吗？`,
      confirmText: '删除',
      onConfirm: () => {
        setOrders((prev) => {
          let next = prev;
          rows.forEach((row) => {
            next = removeRow(next, row);
          });
          return next;
        });
        clearSelection();
        setExpandedId(null);
        notify('success', '删除成功');
      },
    });
  };

  const batchDisabled = selectedCount === 0;
  const currentSortLabel = SORT_OPTIONS.find((s) => s.key === sortMode)?.label || '默认排序';
  const firstSelectedZip = selectedRows[0]?.order.buyer.zip || '';

  return (
    <div className="hd-page mo-page">
      <TopBar activeMenu="交易" />
      <div className="mo-body">
        <div className="mo-breadcrumb">
          <span className="crumb-link">交易</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-link">订单管理</span>
          <span className="crumb-sep">/</span>
          <span className="crumb-current">我的订单</span>
        </div>

        <div className="mo-tabs">
          {TABS.map((tab) => {
            const active = tab.key === activeTab;
            return (
              <button
                type="button"
                key={tab.key}
                className={`mo-tab${active ? ' is-active' : ''}`}
                onClick={() => handleTabChange(tab.key)}
              >
                {active ? <span className="mo-tab-dot" /> : null}
                <span>{tab.label}</span>
                <span className="mo-tab-count">({tabCounts[tab.key] || 0})</span>
              </button>
            );
          })}
        </div>

        {activeSubChips ? (
          <div className="mo-subfilter">
            <div className="mo-subfilter-chips" role="tablist" aria-label="页签子状态筛选">
              {activeSubChips.map((chip) => {
                const active = subStatus === chip.key;
                return (
                  <button
                    type="button"
                    key={chip.key}
                    role="tab"
                    aria-selected={active}
                    className={`mo-subchip${active ? ' is-active' : ''}`}
                    onClick={() => {
                      setSubStatus(chip.key);
                      if (activeTab === 'warehouse') setSubmitPlatformFilter('');
                      if (activeTab === 'completed') setRequestPaymentFilter('');
                      clearSelection();
                      setExpandedId(null);
                    }}
                  >
                    <span>{chip.label}</span>
                    <span className="mo-subchip-num">{subCounts[chip.key] ?? 0}</span>
                  </button>
                );
              })}
            </div>
            {activeTab === 'picking' ? (
              <div className="mo-subcontrol mo-subcheck">
                <label className="mo-subcheck-label">
                  <input
                    type="checkbox"
                    checked={noTrackingOnly}
                    onChange={(event) => {
                      setNoTrackingOnly(event.target.checked);
                      clearSelection();
                      setExpandedId(null);
                    }}
                  />
                  <span>展示未申请运单号的订单</span>
                </label>
                <span
                  className="mo-subtip"
                  tabIndex={0}
                  role="img"
                  aria-label="勾选后只展示没有申请过运单号的订单"
                >
                  <HelpCircle size={14} />
                  <span className="mo-subtip-bubble" role="tooltip">
                    勾选后只展示没有申请过运单号的订单
                  </span>
                </span>
              </div>
            ) : null}
            {activeTab === 'warehouse' ? (
              <div className="mo-subcontrol">
                <span className="filter-label">提交平台状态</span>
                <SelectBox
                  value={submitPlatformFilter}
                  options={['已提交', '未提交']}
                  onChange={(value) => {
                    setSubmitPlatformFilter(value);
                    setSubStatus('all');
                    clearSelection();
                    setExpandedId(null);
                  }}
                  placeholder="提交平台状态"
                  allowClear
                  width={132}
                />
              </div>
            ) : null}
            {activeTab === 'completed' ? (
              <div className="mo-subcontrol">
                <span className="filter-label">请款状态</span>
                <SelectBox
                  value={requestPaymentFilter}
                  options={['未请款', '已请款', '可请款', '不可请款']}
                  onChange={(value) => {
                    setRequestPaymentFilter(value);
                    setSubStatus('all');
                    clearSelection();
                    setExpandedId(null);
                  }}
                  placeholder="请款状态"
                  allowClear
                  width={124}
                />
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="mo-filter-card">
          <div className="filter-item">
            <span className="filter-label">平台名称</span>
            <SelectBox value={platform} options={PLATFORM_OPTIONS} onChange={setPlatform} width={128} />
          </div>
          <div className="filter-item">
            <span className="filter-label">店铺名称</span>
            <SelectBox
              value={storeFilter}
              options={['全部店铺', ...storeNames]}
              onChange={setStoreFilter}
              width={168}
            />
          </div>
          <div className="filter-item filter-item--search">
            <span className="filter-label">订单检索</span>
            <SelectBox value={searchField} options={SEARCH_FIELDS} onChange={setSearchField} width={118} />
            <input
              className="mo-input filter-search-input"
              value={keyword}
              placeholder="输入或粘贴订单号"
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="mo-btn mo-btn--primary filter-action"
            onClick={() => setPage(1)}
          >
            <Search size={14} />
            <span>搜索</span>
          </button>
          <button type="button" className="mo-btn filter-action" onClick={resetFilters}>
            <RotateCcw size={14} />
            <span>重置</span>
          </button>
          <button
            type="button"
            className="mo-btn mo-btn--primary filter-action"
            onClick={() => setAdvOpen(true)}
          >
            <span>高级筛选</span>
          </button>
          <div className="filter-sort-wrap">
            <button
              type="button"
              className={`mo-btn filter-action${sortMode !== 'default' ? ' is-active' : ''}`}
              onClick={() => setSortOpen((v) => !v)}
            >
              <ArrowDownUp size={14} />
              <span>排序</span>
            </button>
            {sortOpen ? (
              <div className="filter-popover sort-popover">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    type="button"
                    key={opt.key}
                    className={`popover-item${sortMode === opt.key ? ' is-active' : ''}`}
                    onClick={() => {
                      setSortMode(opt.key);
                      setSortOpen(false);
                    }}
                  >
                    <span>{opt.label}</span>
                    {sortMode === opt.key ? <span className="popover-dot" /> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button type="button" className="mo-btn filter-action" onClick={handleSync} disabled={syncLoading}>
            {syncLoading ? <Loader2 size={14} className="mo-spin" /> : <RefreshCw size={14} />}
            <span>{syncLoading ? '同步中…' : '同步店铺订单'}</span>
          </button>
          <button type="button" className="mo-btn filter-action" onClick={() => setImportSourceOpen(true)}>
            <Upload size={14} />
            <span>导入货源</span>
          </button>
          <button type="button" className="mo-btn filter-action" onClick={() => setExportOpen(true)}>
            <Download size={14} />
            <span>导出</span>
          </button>
          <button
            type="button"
            className="mo-btn filter-settings-btn"
            onClick={() => setConfigOpen(true)}
          >
            <Settings size={14} />
            <span>设置</span>
          </button>
        </div>

        {isAdvancedFilterActive(advFilter) ? (
          <ActiveFiltersBar value={advFilter} onChange={setAdvFilter} />
        ) : null}

        <div className="mo-table-card">
          <OrderTable
            blocks={pageBlocks}
            selectedIds={selectedIds}
            expandedId={expandedId}
            expandedProducts={expandedProducts}
            onToggleSelect={toggleSelect}
            onToggleAll={toggleSelectAll}
            onToggleExpand={toggleExpand}
            onToggleProducts={toggleProducts}
            onSplit={handleSplitClick}
            onCancelSplit={(row) => handleCancelSplit(row.parentOrder || row.order)}
            onViewOrder={handleViewOrder}
            onOpenOrigin={handleOpenOrigin}
            onCopy={handleCopy}
            onVoid={handleVoid}
            onDelete={handleDeleteRow}
            onRouteAudit={handleRouteAudit}
            onEditChannel={handleEditChannel}
            onToggleMark={handleToggleMark}
            onViewPurchase={handleViewPurchase}
            showPurchaseWarning={orderConfig.purchaseWarning}
            showShipWarning={orderConfig.shipWarning}
            autoCollapseProducts={orderConfig.autoCollapse}
          />
        </div>

        <div className="mo-batch-bar">
          <div className={`batch-count${selectedCount > 0 ? ' is-active' : ''}`}>已选 {selectedCount} 项</div>
          <div className="batch-actions">
            <button
              type="button"
              className="batch-btn"
              disabled={batchDisabled}
              onClick={handleBatchMerge}
            >
              <PackagePlus size={13} />
              <span>合包</span>
            </button>
            <button
              type="button"
              className="batch-btn"
              disabled={batchDisabled}
              onClick={handleBatchUnmerge}
            >
              <PackageMinus size={13} />
              <span>解除合包</span>
            </button>
            <button
              type="button"
              className="batch-btn"
              disabled={batchDisabled}
              onClick={() => notify('success', `已为 ${selectedCount} 个订单提交出库`)}
            >
              <PackageCheck size={13} />
              <span>一键出库</span>
            </button>
            <button
              type="button"
              className="batch-btn"
              disabled={batchDisabled}
              onClick={() => setDeclareOpen(true)}
            >
              <ClipboardList size={13} />
              <span>处理申报信息</span>
            </button>
            <button
              type="button"
              className="batch-btn"
              disabled={batchDisabled}
              onClick={() => notify('success', `已发起 ${selectedCount} 个订单的买家信息修改`)}
            >
              <UserPen size={13} />
              <span>修改买家信息</span>
            </button>
            <button
              type="button"
              className="batch-btn"
              disabled={batchDisabled}
              onClick={() => {
                if (selectedRows.length === 0) return;
                setChannelTarget({
                  rows: selectedRows,
                  current: selectedRows[0].order.logistics.provider,
                });
              }}
            >
              <Truck size={13} />
              <span>修改物流渠道</span>
            </button>
            <button
              type="button"
              className="batch-btn"
              disabled={batchDisabled}
              onClick={() => notify('success', `已提交 ${selectedCount} 个订单到平台`)}
            >
              <Send size={13} />
              <span>提交到平台</span>
            </button>
            <div className="batch-mark-wrap">
              <button
                type="button"
                className="batch-btn"
                disabled={batchDisabled}
                onClick={() => setBatchMarkOpen((v) => !v)}
              >
                <Flag size={13} />
                <span>批量标记</span>
              </button>
              {batchMarkOpen && !batchDisabled ? (
                <div className="batch-popover batch-mark-popover">
                  {MARK_TAGS.map((tag) => (
                    <button
                      type="button"
                      key={tag}
                      className="batch-popover-item"
                      onClick={() => applyBatchMark(tag)}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <button
              type="button"
              className="batch-btn"
              disabled={batchDisabled}
              onClick={() => notify('success', `已生成 ${selectedCount} 个订单的面单打印任务`)}
            >
              <Printer size={13} />
              <span>打印</span>
            </button>
            <div className="batch-more-wrap">
              <button
                type="button"
                className="batch-btn batch-btn--more"
                disabled={batchDisabled}
                onClick={() => setMoreOpen((v) => !v)}
              >
                <span>更多</span>
                <MoreHorizontal size={14} />
              </button>
              {moreOpen && !batchDisabled ? (
                <div className="batch-popover batch-more-popover">
                  <button
                    type="button"
                    className="batch-popover-item"
                    onClick={() => {
                      setMoreOpen(false);
                      setZipOpen(true);
                    }}
                  >
                    修改买家邮编
                  </button>
                  <button
                    type="button"
                    className="batch-popover-item"
                    onClick={() => {
                      setMoreOpen(false);
                      notify('success', `已同步 ${selectedCount} 个订单的详情`);
                    }}
                  >
                    同步订单详情
                  </button>
                  <button
                    type="button"
                    className="batch-popover-item"
                    onClick={() => {
                      setMoreOpen(false);
                      notify('success', `已向 ${selectedCount} 个订单发起邀约采购`);
                    }}
                  >
                    邀约采购
                  </button>
                  <div className="batch-popover-divider" />
                  <button
                    type="button"
                    className="batch-popover-item batch-popover-item--danger"
                    onClick={handleBatchDelete}
                  >
                    删除
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="batch-pager">
            <span className="pager-total">共 {filteredBlocks.length} 条</span>
            <SelectBox
              value={`${pageSize}条/页`}
              options={['10条/页', '20条/页', '50条/页']}
              onChange={(value) => setPageSize(parseInt(value, 10) || 10)}
              width={88}
              size="small"
            />
            <div className="pager-btns">
              <button
                type="button"
                className="pager-btn"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} />
              </button>
              {pageNumbers(currentPage, totalPages).map((item, idx) =>
                item === '...' ? (
                  <span className="pager-ellipsis" key={`e-${idx}`}>
                    ···
                  </span>
                ) : (
                  <button
                    type="button"
                    key={item}
                    className={`pager-btn${item === currentPage ? ' is-active' : ''}`}
                    onClick={() => setPage(item)}
                  >
                    {item}
                  </button>
                ),
              )}
              <button
                type="button"
                className="pager-btn"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight size={14} />
              </button>
            </div>
            <span className="pager-jump">
              <span>前往</span>
              <input
                className="pager-jump-input"
                value={jumpText}
                inputMode="numeric"
                onChange={(event) => setJumpText(event.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') commitJump();
                }}
                onBlur={commitJump}
              />
              <span>页</span>
            </span>
          </div>
        </div>
      </div>

      <ToastHost toast={toast} />
      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.title || ''}
        content={confirmState?.content || ''}
        confirmText={confirmState?.confirmText}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          const current = confirmState;
          setConfirmState(null);
          current?.onConfirm();
        }}
      />
      <SplitDialog
        open={!!splitOrder}
        order={splitOrder}
        onClose={() => setSplitOrder(null)}
        onConfirm={handleSplitConfirm}
        notify={notify}
      />
      <MergeDialog
        open={mergeRows.length > 0}
        orders={mergeRows.map((r) => r.order)}
        onClose={() => setMergeRows([])}
        onConfirm={handleMergeConfirm}
        notify={notify}
      />
      <OrderDetailDialog
        row={liveDetailRow}
        onClose={() => setDetailRow(null)}
        onCopy={handleCopy}
        notify={notify}
        onUpdateOrder={handleUpdateOrder}
        onOpenPurchase={handleOpenPurchaseFromDetail}
      />
      <SplitOriginDialog
        parent={originParent}
        onClose={() => setOriginParentId(null)}
        onCancelSplit={handleCancelSplit}
        onCopy={handleCopy}
      />
      <ChannelDialog
        open={!!channelTarget}
        current={channelTarget?.current || ''}
        onClose={() => setChannelTarget(null)}
        onApply={applyChannel}
      />
      <ZipDialog
        open={zipOpen}
        initial={firstSelectedZip}
        count={selectedCount}
        onClose={() => setZipOpen(false)}
        onApply={applyZip}
        notify={notify}
      />
      <PurchaseInfoDialog
        product={purchaseProduct}
        onClose={() => setPurchaseTarget(null)}
        onPurchase={handlePurchase}
        notify={notify}
      />
      {declareOpen ? (
        <BatchDeclareDialog onClose={() => setDeclareOpen(false)} annotationIds={false} />
      ) : null}
      {advOpen ? (
        <AdvancedFilterDialog
          value={advFilter}
          stores={storeNames}
          onClose={() => setAdvOpen(false)}
          onApply={(next) => {
            setAdvFilter(next);
            setAdvOpen(false);
            clearSelection();
            setExpandedId(null);
            setPage(1);
          }}
        />
      ) : null}
      {configOpen ? (
        <OrderConfigDialog
          value={orderConfig}
          onClose={() => setConfigOpen(false)}
          onSave={(next) => {
            setOrderConfig(next);
            setConfigOpen(false);
            notify('success', '配置已保存');
          }}
        />
      ) : null}
      <ImportSourceDialog
        open={importSourceOpen}
        onClose={() => setImportSourceOpen(false)}
        onImported={() => setImportSourceOpen(false)}
        notify={notify}
      />
      <UnifiedExportDialog
        open={exportOpen}
        sourcePage={exportSourcePage}
        annotationId="export-dialog-mapped"
        onClose={() => setExportOpen(false)}
        onExported={() => {
          setExportOpen(false);
          setExportCreatedOpen(true);
        }}
        onNotify={notify}
      />
      {exportCreatedOpen ? <ExportCreatedDialog onClose={() => setExportCreatedOpen(false)} /> : null}
      <AnnotationViewer
        source={annotationSourceDocument as unknown as AnnotationSourceDocument}
        options={{
          currentPageId: 'my-order-split-merge',
          toolbarEdge: 'right',
          showToolbar: true,
          showThemeToggle: true,
          showColorFilter: true,
          emptyWhenNoData: true,
        }}
      />
    </div>
  );
}
