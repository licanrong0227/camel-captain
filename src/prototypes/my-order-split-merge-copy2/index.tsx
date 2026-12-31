/**
 * @name 我的订单 · 拆单合单
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnnotationViewer, useProtoDevState, type AnnotationDirectoryRouteNode, type AnnotationSourceDocument } from '@axhub/annotation';
import annotationSourceDocument from './annotation-source.json';
import {
  ArrowDownUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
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
  ShoppingCart,
  MapPin,
  Trash2,
  Truck,
  Upload,
  UserPen,
  ClipboardList,
} from 'lucide-react';
import './style.css';
import { TopBar } from './components/TopBar';
import { OrderTable } from './components/OrderTable';
import { SelectBox } from './components/SelectBox';
import { SplitDialog, type SplitInitialScenario } from './components/SplitDialog';
import { MergeDialog, type MergeInitialScenario, type MergeTrackChoice } from './components/MergeDialog';
import { SplitOriginDialog, PackageDialog, UnmergeDialog, CancelSplitDialog, RowPromptDialog, RouteAuditDialog, ApplyWaybillDialog, type UnmergePackageInfo, ChannelDialog, ZipDialog, PurchaseInfoDialog, ImportSourceDialog } from './components/Dialogs';
import { OrderPurchaseDialog, type OrderPurchaseItem } from './components/OrderPurchaseDialog';
import UnifiedExportDialog from '../common/UnifiedExportDialog';
import { EXPORT_PAGE_KEYS, type ExportSourcePage } from '../common/unified-export-data';
import ExportCreatedDialog from '../common/ExportCreatedDialog';
import { OrderDetailDialog, type OrderDetailInitialDialog } from './components/OrderDetailDialog';
import { BatchDeclareDialog, type BatchDeclareInitialDialog } from '../my-order-batch-declare/BatchDeclareDialog';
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
import { ToastHost, ConfirmDialog, type ToastState, type ToastType } from './components/ui';
import {
  TABS,
  createInitialOrders,
  createPurchaseRecord,
  ORDER_PURCHASE_METHOD_LABELS,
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
  isMergedOrder,
  getPackageMembers,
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
  type OrderPurchaseMethod,
  type OrderPurchaseSelection,
  type TabKey,
} from './data/orders';

interface ConfirmState {
  title: string;
  content: React.ReactNode;
  confirmText?: string;
  onConfirm: () => void;
}

type SortMode = 'default' | 'payDesc' | 'payAsc' | 'amountDesc';

const BATCH_ACTION_KEYS = [
  'merge',
  'unmerge',
  'purchase',
  'outbound',
  'declare',
  'buyer',
  'channel',
  'submit',
  'print',
  'zip',
  'sync',
  'delete',
] as const;

type BatchActionKey = (typeof BATCH_ACTION_KEYS)[number];

const PURCHASE_METHOD_OPTIONS: OrderPurchaseMethod[] = ['online', 'invite', 'manual'];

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

function nowText(): string {
  const d = new Date();
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function updateRowOrder(orders: Order[], row: OrderRowRef, updater: (o: Order) => Order): Order[] {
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
  }
  return null;
}

function patchOrderTree(orders: Order[], orderId: number, updater: (order: Order) => Order): Order[] {
  return orders.map((order) => {
    if (order.id === orderId) return updater(order);
    if (order.childOrders?.some((child) => child.id === orderId)) {
      return {
        ...order,
        childOrders: order.childOrders!.map((child) => (child.id === orderId ? updater(child) : child)),
      };
    }
    return order;
  });
}

function removeRow(orders: Order[], row: OrderRowRef): Order[] {
  if (row.kind === 'split-original' || row.kind === 'normal') {
    return orders.filter((o) => o.id !== row.order.id);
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
  const [exportManualTemplate, setExportManualTemplate] = useState<string | null>(null);
  const [exportCreatedOpen, setExportCreatedOpen] = useState(false);
  const [dialogRequest, setDialogRequest] = useState<{ dialog: string; token: number } | null>(null);
  const dialogTokenRef = useRef(0);

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [expandedProducts, setExpandedProducts] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [jumpText, setJumpText] = useState('');

  const [moreOpen, setMoreOpen] = useState(false);
  const [batchPurchaseOpen, setBatchPurchaseOpen] = useState(false);
  const [morePurchaseOpen, setMorePurchaseOpen] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | null>(null);
  const toastSeq = useRef(0);

  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [applyWaybillState, setApplyWaybillState] = useState<{
    row: OrderRowRef;
    members: Order[];
    existing: string;
    packageNo: string;
  } | null>(null);
  const [rowPrompt, setRowPrompt] = useState<{
    row: OrderRowRef;
    notice?: React.ReactNode;
  } | null>(null);
  const [routeAuditRow, setRouteAuditRow] = useState<OrderRowRef | null>(null);
  const [splitOrder, setSplitOrder] = useState<Order | null>(null);
  const [mergeRows, setMergeRows] = useState<OrderRowRef[]>([]);
  const [detailRow, setDetailRow] = useState<OrderRowRef | null>(null);
  const [packageDialogNo, setPackageDialogNo] = useState<string | null>(null);
  const [packageDialogStacked, setPackageDialogStacked] = useState(false);
  const [unmergeState, setUnmergeState] = useState<{
    packages: UnmergePackageInfo[];
    packageNos: string[];
    totalOrders: number;
    scope: 'single' | 'batch';
  } | null>(null);
  const [declareOpen, setDeclareOpen] = useState(false);
  const [originParentId, setOriginParentId] = useState<number | null>(null);
  const [cancelSplitParentId, setCancelSplitParentId] = useState<number | null>(null);
  const [channelTarget, setChannelTarget] = useState<{
    rows: OrderRowRef[];
    current: string;
    hasMerged: boolean;
    hasIndependent: boolean;
  } | null>(null);
  const [zipOpen, setZipOpen] = useState(false);
  const [purchaseTarget, setPurchaseTarget] = useState<{ orderId: number; productIndex: number } | null>(null);
  const purchaseProduct = purchaseTarget
    ? findOrderProduct(orders, purchaseTarget.orderId, purchaseTarget.productIndex)
    : null;
  const [purchaseDialog, setPurchaseDialog] = useState<{
    items: OrderPurchaseItem[];
    initialMethod?: OrderPurchaseMethod;
  } | null>(null);
  const batchActionsRef = useRef<HTMLDivElement>(null);
  const [batchLayout, setBatchLayout] = useState<{ visible: BatchActionKey[]; overflow: BatchActionKey[] }>(() => ({
    visible: [...BATCH_ACTION_KEYS],
    overflow: [],
  }));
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
      if (!target.closest('.batch-more-wrap')) {
        setMoreOpen(false);
        setMorePurchaseOpen(false);
      }
      if (!target.closest('.batch-purchase-wrap')) setBatchPurchaseOpen(false);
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
    if (isOrderMergedRow(row)) {
      notify('error', '已合包订单不能拆包，请先解除合包');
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
    if (o.statusKey === 'completed') {
      notify('error', '订单已妥投，无法拆包');
      return;
    }
    if (o.statusKey === 'void') {
      notify('error', '订单已作废，无法拆包');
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
    setDialogRequest(null);
    setExpandedId(null);
    clearSelection();
    notify('success', '拆包成功');
  };

  const isChildOrderShipped = (child: Order) =>
    child.statusKey === 'shipping' ||
    child.statusKey === 'completed' ||
    (child.statusKey === 'warehouse' && child.times.outbound !== '-') ||
    child.tags.some((tag) => ['已发货', '已签收', '部分发货'].includes(tag));

  const handleCancelSplit = (parent: Order) => {
    const children = parent.childOrders || [];
    if (parent.tags.includes('部分发货') || children.some(isChildOrderShipped)) {
      notify('error', '已有子单发货，无法取消拆包');
      return;
    }
    if (children.some((child) => orderSubmittedToPlatform(child))) {
      notify('error', '子单运单号已提交平台，无法取消拆包');
      return;
    }
    setCancelSplitParentId(parent.id);
  };

  const handleCancelSplitConfirm = (parent: Order, selectedNo: string | null) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== parent.id) return o;
        return {
          ...o,
          childOrders: undefined,
          logistics: { ...o.logistics, deliveryNos: selectedNo ? [selectedNo] : [] },
          delivery: { ...(o.delivery || {}), deliveryNo: selectedNo || '' },
        };
      }),
    );
    setCancelSplitParentId(null);
    setOriginParentId(null);
    setExpandedId(null);
    clearSelection();
    notify('success', '取消拆包成功');
  };

  const cancelSplitParent = useMemo(
    () => orders.find((o) => o.id === cancelSplitParentId && o.childOrders && o.childOrders.length > 0) || null,
    [orders, cancelSplitParentId],
  );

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

  const liveDetailPackage = useMemo(() => {
    const order = liveDetailRow?.order;
    return order && isMergedOrder(order) && order.packageNo ? getPackageMembers(orders, order.packageNo) : [];
  }, [liveDetailRow, orders]);

  const handleUpdateOrder = useCallback((orderId: number, updater: (order: Order) => Order) => {
    setOrders((prev) => patchOrderTree(prev, orderId, updater));
  }, []);

  const openPurchaseForOrder = (order: Order, method: OrderPurchaseMethod = 'online') => {
    const items: OrderPurchaseItem[] = order.products.map((product, productIndex) => ({
      order,
      product,
      productIndex,
    }));
    if (!items.some((item) => summarizePurchase(item.product).remaining > 0)) {
      notify('warning', '当前订单商品均已采购完成，无需发起采购');
      return;
    }
    setPurchaseDialog({ items, initialMethod: method });
  };

  const handleOpenPurchaseFromDetail = (orderId: number) => {
    setDetailRow(null);
    const order = findOrderEverywhere(orders, orderId);
    if (!order) return;
    openPurchaseForOrder(order);
  };

  const handleOpenOrigin = (row: OrderRowRef) => {
    if (row.kind === 'split-child' && row.groupMainId != null) setOriginParentId(row.groupMainId);
  };

  // ----- 合包 -----
  const handleBatchMerge = (rowsOverride?: OrderRowRef[]) => {
    const rows = rowsOverride || selectedRows;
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
    const packageNo = genMergePackageNo();
    const ids = new Set(selectedOrders.map((o) => o.id));
    setOrders((prev) =>
      prev.map((o) => {
        if (!ids.has(o.id)) return o;
        return {
          ...cloneOrderShallow(o),
          mergeStatus: 2,
          packageNo,
          logistics: {
            ...o.logistics,
            ...(choice.provider ? { provider: choice.provider } : {}),
            deliveryNos: choice.deliveryNo ? [choice.deliveryNo] : [],
            trackSubmitted: false,
          },
        };
      }),
    );
    setMergeRows([]);
    setDialogRequest(null);
    setExpandedId(null);
    clearSelection();
    notify('success', '合包成功');
  };

  const unmergePackages = (packageNos: string[], assignments?: Record<string, number>) => {
    const pkgSet = new Set(packageNos);
    setOrders((prev) =>
      prev.map((o) => {
        if (!isMergedOrder(o) || !o.packageNo || !pkgSet.has(o.packageNo)) return o;
        const keepId = assignments?.[o.packageNo];
        const keepWaybill = keepId === undefined || keepId === o.id;
        const next: Order = {
          ...cloneOrderShallow(o),
          mergeStatus: 0,
          packageNo: undefined,
        };
        if (!keepWaybill) {
          next.logistics = { ...o.logistics, deliveryNos: [], trackSubmitted: false };
          if (o.delivery) next.delivery = { ...o.delivery, deliveryNo: '' };
        }
        return next;
      }),
    );
  };

  const buildUnmergePackages = (packageNos: string[]): UnmergePackageInfo[] =>
    packageNos.map((packageNo) => {
      const members = getPackageMembers(orders, packageNo);
      const deliveryNo = members.find((m) => m.logistics.deliveryNos[0])?.logistics.deliveryNos[0] || '';
      return { packageNo, members, deliveryNo };
    });

  const isSubmittedPackage = (packageNo: string) =>
    getPackageMembers(orders, packageNo).some((member) => orderSubmittedToPlatform(member));

  const finishUnmerge = (packageNos: string[], assignments: Record<string, number>) => {
    unmergePackages(packageNos, assignments);
    setExpandedId(null);
    clearSelection();
    notify('success', '解除合包成功');
  };

  const handleBatchUnmerge = (rowsOverride?: OrderRowRef[]) => {
    const rows = rowsOverride || selectedRows;
    const mergedSelected = rows.filter(isOrderMergedRow);
    if (mergedSelected.length === 0) {
      notify('warning', '请选择已合包的订单');
      return;
    }
    const packageNos = Array.from(
      new Set(mergedSelected.map((r) => r.order.packageNo).filter((no): no is string => Boolean(no))),
    );
    if (packageNos.some(isSubmittedPackage)) {
      notify('warning', '所选订单包含已提交平台的合包，不允许解除合包');
      return;
    }
    const infos = buildUnmergePackages(packageNos);
    const totalOrders = infos.reduce((sum, info) => sum + info.members.length, 0);
    if (infos.some((info) => info.deliveryNo)) {
      setUnmergeState({ packages: infos, packageNos, totalOrders, scope: 'batch' });
      return;
    }
    setConfirmState({
      title: '解除合包',
      content: `确定解除选中的 ${packageNos.length} 个包裹吗？包裹内共 ${totalOrders} 个订单将恢复为独立订单。`,
      onConfirm: () => finishUnmerge(packageNos, {}),
    });
  };

  const handleUnmergePackage = (packageNo: string) => {
    const members = getPackageMembers(orders, packageNo);
    if (members.length === 0) return;
    if (isSubmittedPackage(packageNo)) {
      notify('warning', '该包裹已提交平台，不允许解除合包');
      return;
    }
    const infos = buildUnmergePackages([packageNo]);
    if (infos.some((info) => info.deliveryNo)) {
      setUnmergeState({ packages: infos, packageNos: [packageNo], totalOrders: members.length, scope: 'single' });
      return;
    }
    setConfirmState({
      title: '解除合包',
      content: `确定解除包裹 ${packageNo} 的合包吗？包裹内 ${members.length} 个订单将恢复为独立订单。`,
      onConfirm: () => {
        unmergePackages([packageNo]);
        setPackageDialogNo(null);
        setExpandedId(null);
        clearSelection();
        notify('success', '解除合包成功');
      },
    });
  };

  const handleUpdatePackage = useCallback((packageNo: string, updater: (order: Order) => Order) => {
    setOrders((prev) =>
      prev.map((o) => (isMergedOrder(o) && o.packageNo === packageNo ? updater(o) : o)),
    );
  }, []);

  // ----- 行内其他动作 -----
  const affectedRowsForRow = (row: OrderRowRef): OrderRowRef[] => {
    const order = row.order;
    if (!isMergedOrder(order) || !order.packageNo) return [row];
    const packageNo = order.packageNo;
    const ids = new Set(getPackageMembers(orders, packageNo).map((member) => member.id));
    const mergedRows = allRows.filter((item) => ids.has(item.order.id));
    return mergedRows.length > 0 ? mergedRows : [row];
  };

  const applyLocalWaybill = (row: OrderRowRef, deliveryNo: string): number => {
    const order = row.order;
    if (isMergedOrder(order) && order.packageNo) {
      const packageNo = order.packageNo;
      const count = getPackageMembers(orders, packageNo).length;
      setOrders((prev) =>
        prev.map((o) => {
          if (!isMergedOrder(o) || o.packageNo !== packageNo) return o;
          return {
            ...o,
            delivery: { ...(o.delivery || {}), deliveryNo },
            logistics: {
              ...o.logistics,
              deliveryNos:
                o.logistics.deliveryNos.length > 0
                  ? [deliveryNo, ...o.logistics.deliveryNos.slice(1)]
                  : [deliveryNo],
            },
          };
        }),
      );
      return count;
    }
    setOrders((prev) =>
      updateRowOrder(prev, row, (o) => ({
        ...o,
        delivery: { ...(o.delivery || {}), deliveryNo },
        logistics: {
          ...o.logistics,
          deliveryNos:
            o.logistics.deliveryNos.length > 0
              ? [deliveryNo, ...o.logistics.deliveryNos.slice(1)]
              : [deliveryNo],
        },
      })),
    );
    return 1;
  };

  const markTrackingSubmitted = (row: OrderRowRef): number => {
    const stamp = nowText();
    const affected = affectedRowsForRow(row);
    setOrders((prev) => {
      let next = prev;
      affected.forEach((item) => {
        next = updateRowOrder(next, item, (o) => ({
          ...o,
          logistics: { ...o.logistics, trackSubmitted: true },
          times: { ...o.times, tracking: o.times.tracking === '-' ? stamp : o.times.tracking },
        }));
      });
      return next;
    });
    return affected.length;
  };

  const handleRouteAudit = (row: OrderRowRef) => {
    setRouteAuditRow(row);
  };

  const openStackedPackage = (packageNo: string) => {
    if (!packageNo) return;
    setPackageDialogStacked(true);
    setPackageDialogNo(packageNo);
  };

  const applyRouteAudit = (channelLabel: string) => {
    const row = routeAuditRow;
    setRouteAuditRow(null);
    if (!row) return;
    const stamp = nowText();
    const affected = affectedRowsForRow(row);
    setOrders((prev) => {
      let next = prev;
      affected.forEach((item) => {
        next = updateRowOrder(next, item, (o) => ({
          ...o,
          statusKey: o.statusKey === 'new' ? 'picking' : o.statusKey,
          logistics: { ...o.logistics, provider: channelLabel },
          times: { ...o.times, audit: stamp },
        }));
      });
      return next;
    });
    notify('success', affected.length > 1 ? `审核成功，包裹内 ${affected.length} 个订单共用该物流渠道` : '审核成功');
  };

  const handleApplyWaybill = (row: OrderRowRef) => {
    const order = row.order;
    const members =
      isMergedOrder(order) && order.packageNo
        ? getPackageMembers(orders, order.packageNo)
        : [order];
    const existing = members.map((member) => member.logistics.deliveryNos[0]).find(Boolean) || '';
    const packageNo = members[0]?.packageNo || '';
    setApplyWaybillState({ row, members, existing, packageNo });
  };

  const applyWaybillChoice = (mode: 'reuse' | 'reapply') => {
    const current = applyWaybillState;
    if (!current) return;
    setApplyWaybillState(null);
    const { row, existing } = current;
    const reuse = mode === 'reuse' && !!existing;
    const deliveryNo = reuse ? existing : `LP${String(Date.now()).slice(-9)}CN`;
    const count = applyLocalWaybill(row, deliveryNo);
    if (reuse) {
      notify(
        'success',
        count > 1
          ? `已共用运单号 ${deliveryNo}，包裹内 ${count} 个订单同步生效`
          : `已使用运单号 ${deliveryNo}`,
      );
      return;
    }
    notify(
      'success',
      count > 1 ? `申请运单号成功，包裹内 ${count} 个订单共用运单号 ${deliveryNo}` : '申请运单号成功',
    );
  };

  const handleSpecifyWaybill = (row: OrderRowRef) => {
    const order = row.order;
    const members =
      isMergedOrder(order) && order.packageNo
        ? getPackageMembers(orders, order.packageNo)
        : [order];
    const packageNo = members[0]?.packageNo || '';
    setRowPrompt({
      row,
      notice:
        members.length > 1 && packageNo ? (
          <div className="waybill-merge-prompt">
            <div>
              本订单已与另外 {members.length - 1} 个订单合包，指定后包裹内全部 {members.length}{' '}
              个订单将共用同一个运单号。
            </div>
            <div className="waybill-merge-orders">
              <span className="waybill-merge-orders-text">
                合包订单：{members.map((member) => member.platOrderNo).join('、')}
              </span>
              <button
                type="button"
                className="waybill-view-package"
                onClick={() => openStackedPackage(packageNo)}
              >
                查看包裹
              </button>
            </div>
          </div>
        ) : undefined,
    });
  };

  const handleStartPurchase = (row: OrderRowRef, method: OrderPurchaseMethod = 'online') => {
    openPurchaseForOrder(row.order, method);
  };

  const handlePurchaseDialogSubmit = (payload: {
    method: OrderPurchaseMethod;
    supplier: string;
    address?: string;
    selections: OrderPurchaseSelection[];
    platform?: PurchaseRecord['platform'];
    paid?: boolean;
    boundOrders?: Record<string, string>;
    keepOpen?: boolean;
  }): string | void => {
    const { method, selections } = payload;
    const platform: PurchaseRecord['platform'] =
      method === 'manual' ? '线下采购' : method === 'invite' ? '邀约采购' : payload.platform || '1688';
    const now = new Date();
    const pad = (value: number, length = 2) => String(value).padStart(length, '0');
    const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const usedPoNos = new Set<string>();
    const nextPoNo = () => {
      let poNo = '';
      do {
        poNo = `PO${datePart}${String(Math.floor(Math.random() * 999999) + 1).padStart(6, '0')}`;
      } while (usedPoNos.has(poNo));
      usedPoNos.add(poNo);
      return poNo;
    };
    // 一次发起采购只生成一张采购单：手工/邀约共用同一个采购单号，线上采购按每个合并分组生成一张
    const sharedPurchaseNo = method === 'online' ? undefined : nextPoNo();
    const onlineOrderNos = new Map<string, string>();
    const onlinePoNos = new Map<string, string>();
    const nextOnlineOrderNo = () => {
      let orderNo = '';
      do {
        orderNo = `${datePart}${String(Math.floor(Math.random() * 900000) + 100000)}`;
      } while (Array.from(onlineOrderNos.values()).includes(orderNo));
      return orderNo;
    };
    const records = selections.map((selection) => {
      let platformOrderNo: string | undefined;
      let purchaseNo = sharedPurchaseNo;
      if (method === 'online') {
        const key = selection.purchaseKey || `${selection.orderId}-${selection.productIndex}`;
        const boundOrderNo = payload.boundOrders?.[key];
        if (boundOrderNo) {
          platformOrderNo = boundOrderNo;
        } else {
          if (!onlineOrderNos.has(key)) onlineOrderNos.set(key, nextOnlineOrderNo());
          platformOrderNo = onlineOrderNos.get(key);
        }
        if (!onlinePoNos.has(key)) onlinePoNos.set(key, nextPoNo());
        purchaseNo = onlinePoNos.get(key);
      }
      const totalAmount =
        method === 'online' && typeof selection.unitPrice === 'number' && Number.isFinite(selection.unitPrice)
          ? selection.unitPrice * selection.qty
          : undefined;
      return {
        orderId: selection.orderId,
        productIndex: selection.productIndex,
        record: createPurchaseRecord({
          method,
          platform,
          quantity: selection.qty,
          supplier: method === 'online' ? undefined : payload.supplier,
          totalAmount,
          address: payload.address,
          platformOrderNo,
          platformSku: selection.platformSku,
          purchaseNo,
        }),
      };
    });
    setOrders((prev) =>
      records.reduce(
        (next, item) => appendProductPurchase(next, item.orderId, item.productIndex, item.record),
        prev,
      ),
    );
    setDialogRequest(null);
    // 手工采购一次发起只生成一张采购单，由弹窗内成功二级页承接后续导出
    if (method === 'manual') return sharedPurchaseNo;
    if (!payload.keepOpen) setPurchaseDialog(null);
    const boundOrderNo = payload.boundOrders ? Object.values(payload.boundOrders)[0] : '';
    if (boundOrderNo) {
      notify('success', `绑定成功，已同步平台订单 ${boundOrderNo}`);
      return;
    }
    notify(
      'success',
      method === 'online'
        ? `已发起线上采购${payload.paid ? '并支付' : ''}，共 ${onlinePoNos.size} 笔采购单`
        : `已发起${ORDER_PURCHASE_METHOD_LABELS[method]}，共 ${records.length} 个订单商品`,
    );
  };

  const handleMarkCompleted = (row: OrderRowRef) => {
    const stamp = nowText();
    setOrders((prev) =>
      updateRowOrder(prev, row, (o) => ({
        ...o,
        statusKey: 'completed',
        tags: Array.from(
          new Set([
            ...o.tags.filter((t) => !['等待发货', '已发货', '等待买家付款', '部分发货'].includes(t)),
            '已支付',
            '已签收',
          ]),
        ),
        times: {
          ...o.times,
          outbound: o.times.outbound === '-' ? stamp : o.times.outbound,
          ship: o.times.ship === '-' ? stamp : o.times.ship,
        },
      })),
    );
    notify('success', '已标记为已妥投');
  };

  const handleSubmitToPlatform = (row: OrderRowRef) => {
    const count = markTrackingSubmitted(row);
    notify('success', count > 1 ? `提交成功，已同步包裹内 ${count} 个订单` : '提交成功');
  };

  const handleApplyMoney = (row: OrderRowRef) => {
    setOrders((prev) => updateRowOrder(prev, row, (o) => ({ ...o, applyRequested: true })));
    notify('success', '请款申请已提交，请前往请款记录查看详细结果');
  };

  const handleSyncMoney = (_row: OrderRowRef) => {
    notify('success', '同步请款状态成功');
  };

  const handleBackOrder = (row: OrderRowRef) => {
    const prevMap: Partial<Record<Order['statusKey'], Order['statusKey']>> = {
      completed: 'shipping',
      shipping: 'warehouse',
      warehouse: 'picking',
      picking: 'new',
    };
    const nextStatus = prevMap[row.order.statusKey];
    setConfirmState({
      title: '退回上一级',
      content: '确定将该订单退回上一级吗？',
      confirmText: '确定',
      onConfirm: () => {
        if (nextStatus) {
          setOrders((prev) =>
            updateRowOrder(prev, row, (o) => {
              const nextTags = o.tags.filter(
                (t) => !['已签收', '已发货', '等待发货', '等待买家付款'].includes(t),
              );
              if (nextStatus === 'shipping') nextTags.push('已发货');
              else if (nextStatus === 'new' || nextStatus === 'picking' || nextStatus === 'warehouse') {
                nextTags.push('等待发货');
              }
              return { ...o, statusKey: nextStatus, tags: Array.from(new Set(nextTags)) };
            }),
          );
        }
        setExpandedId(null);
        notify('success', '已退回上一级');
      },
    });
  };

  const handlePrintOrder = (row: OrderRowRef) => {
    const count = affectedRowsForRow(row).length;
    notify('success', `已生成 ${count} 个订单的面单打印任务`);
  };

  const handleReissue = (row: OrderRowRef) => {
    setConfirmState({
      title: '补发订单',
      content: `确定为订单 ${row.order.platOrderNo} 创建补发订单吗？`,
      confirmText: '补发',
      onConfirm: () => notify('success', '已创建补发订单'),
    });
  };

  const handleOutbound = (row: OrderRowRef) => {
    const stamp = nowText();
    const affected = affectedRowsForRow(row);
    setOrders((prev) => {
      let next = prev;
      affected.forEach((item) => {
        next = updateRowOrder(next, item, (o) => ({
          ...o,
          times: { ...o.times, outbound: o.times.outbound === '-' ? stamp : o.times.outbound },
        }));
      });
      return next;
    });
    notify('success', `已为 ${affected.length} 个订单提交出库`);
  };

  const handleVoid = (row: OrderRowRef) => {
    if (isOrderMergedRow(row)) {
      notify('warning', '该订单已合包，请先解除合包');
      return;
    }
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
    if (isOrderMergedRow(row)) {
      notify('warning', '该订单已合包，请先解除合包');
      return;
    }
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

  const handleStartPurchaseFromInfo = () => {
    const target = purchaseTarget;
    setPurchaseTarget(null);
    if (!target) return;
    const order = findOrderEverywhere(orders, target.orderId);
    if (!order) return;
    openPurchaseForOrder(order);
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

  const handleBatchDelete = (rowsOverride?: OrderRowRef[]) => {
    const rows = rowsOverride || selectedRows;
    const count = rows.length;
    setMoreOpen(false);
    if (count === 0) return;
    if (rows.some(isOrderMergedRow)) {
      notify('warning', '所选订单中存在已合包订单，请先解除合包');
      return;
    }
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

  const expandRowsForPackage = (rows: OrderRowRef[]): OrderRowRef[] => {
    const pkgNos = new Set(
      rows
        .filter(isOrderMergedRow)
        .map((r) => r.order.packageNo)
        .filter((no): no is string => Boolean(no)),
    );
    if (pkgNos.size === 0) return rows;
    const ids = new Set(rows.map((r) => r.order.id));
    return allRows.filter(
      (r) => ids.has(r.order.id) || (isOrderMergedRow(r) && Boolean(r.order.packageNo) && pkgNos.has(r.order.packageNo as string)),
    );
  };

  const openPurchaseForRows = (rows: OrderRowRef[], method: OrderPurchaseMethod = 'online') => {
    const expanded = expandRowsForPackage(rows);
    const seen = new Set<string>();
    const items: OrderPurchaseItem[] = [];
    expanded.forEach((row) => {
      row.order.products.forEach((product, productIndex) => {
        const key = `${row.order.id}-${productIndex}`;
        if (seen.has(key)) return;
        seen.add(key);
        items.push({ order: row.order, product, productIndex });
      });
    });
    if (!items.some((item) => summarizePurchase(item.product).remaining > 0)) {
      notify('warning', '所选订单商品均已采购完成，无需发起采购');
      return;
    }
    setPurchaseDialog({ items, initialMethod: method });
  };

  const handleBatchStartPurchase = (rows: OrderRowRef[], method: OrderPurchaseMethod = 'online') => {
    if (rows.length === 0) return;
    openPurchaseForRows(rows, method);
  };

  const batchActionMap: Record<
    BatchActionKey,
    { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }
  > = {
    merge: { icon: <PackagePlus size={13} />, label: '合包', onClick: () => handleBatchMerge() },
    unmerge: { icon: <PackageMinus size={13} />, label: '解除合包', onClick: () => handleBatchUnmerge() },
    purchase: {
      icon: <ShoppingCart size={13} />,
      label: '发起采购',
      onClick: () => handleBatchStartPurchase(selectedRows),
    },
    outbound: {
      icon: <PackageCheck size={13} />,
      label: '一键出库',
      onClick: () => {
        const affected = expandRowsForPackage(selectedRows).length;
        notify('success', `已为 ${affected} 个订单提交出库`);
      },
    },
    declare: { icon: <ClipboardList size={13} />, label: '处理申报信息', onClick: () => setDeclareOpen(true) },
    buyer: {
      icon: <UserPen size={13} />,
      label: '修改买家信息',
      onClick: () => notify('success', `已发起 ${selectedCount} 个订单的买家信息修改`),
    },
    channel: {
      icon: <Truck size={13} />,
      label: '修改物流渠道',
      onClick: () => {
        if (selectedRows.length === 0) return;
        const expanded = expandRowsForPackage(selectedRows);
        setChannelTarget({
          rows: expanded,
          current: selectedRows[0].order.logistics.provider,
          hasMerged: expanded.some(isOrderMergedRow),
          hasIndependent: expanded.some((r) => !isOrderMergedRow(r)),
        });
      },
    },
    submit: {
      icon: <Send size={13} />,
      label: '提交到平台',
      onClick: () => {
        const affected = expandRowsForPackage(selectedRows).length;
        notify('success', `已提交 ${affected} 个订单到平台`);
      },
    },
    print: {
      icon: <Printer size={13} />,
      label: '打印',
      onClick: () => {
        const affected = expandRowsForPackage(selectedRows).length;
        notify('success', `已生成 ${affected} 个订单的面单打印任务`);
      },
    },
    zip: { icon: <MapPin size={13} />, label: '修改买家邮编', onClick: () => setZipOpen(true) },
    sync: {
      icon: <RefreshCw size={13} />,
      label: '同步订单详情',
      onClick: () => notify('success', `已同步 ${selectedCount} 个订单的详情`),
    },
    delete: {
      icon: <Trash2 size={13} />,
      label: '删除',
      danger: true,
      onClick: () => handleBatchDelete(),
    },
  };

  useLayoutEffect(() => {
    const container = batchActionsRef.current;
    if (!container) return undefined;
    let alive = true;
    const measure = () => {
      if (!alive || !batchActionsRef.current) return;
      const containerWidth = batchActionsRef.current.clientWidth;
      const els = Array.from(batchActionsRef.current.querySelectorAll<HTMLElement>('[data-batch-measure]'));
      const widthMap: Record<string, number> = {};
      els.forEach((el) => {
        widthMap[el.dataset.batchMeasure || ''] = el.getBoundingClientRect().width;
      });
      const gap = 6;
      const moreWidth = widthMap.__more__ || 70;
      const widths = BATCH_ACTION_KEYS.map((key) => widthMap[key] || 0);
      const total = widths.reduce((acc, w) => acc + w, 0) + gap * Math.max(0, widths.length - 1);
      let visible: BatchActionKey[];
      let overflow: BatchActionKey[];
      if (total <= containerWidth + 0.5) {
        visible = [...BATCH_ACTION_KEYS];
        overflow = [];
      } else {
        const available = containerWidth - moreWidth - gap;
        let used = 0;
        let count = 0;
        for (let i = 0; i < BATCH_ACTION_KEYS.length; i += 1) {
          const add = count === 0 ? widths[i] : widths[i] + gap;
          if (used + add > available + 0.5) break;
          used += add;
          count += 1;
        }
        visible = BATCH_ACTION_KEYS.slice(0, count) as BatchActionKey[];
        overflow = BATCH_ACTION_KEYS.slice(count) as BatchActionKey[];
      }
      setBatchLayout((prev) =>
        prev.visible.join(',') === visible.join(',') && prev.overflow.join(',') === overflow.join(',')
          ? prev
          : { visible, overflow },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    window.addEventListener('resize', measure);
    if (document.fonts?.ready) document.fonts.ready.then(measure).catch(() => undefined);
    return () => {
      alive = false;
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const closeAllDialogs = () => {
    setAdvOpen(false);
    setConfigOpen(false);
    setImportSourceOpen(false);
    setExportOpen(false);
    setExportManualTemplate(null);
    setExportCreatedOpen(false);
    setConfirmState(null);
    setApplyWaybillState(null);
    setRowPrompt(null);
    setRouteAuditRow(null);
    setSplitOrder(null);
    setMergeRows([]);
    setDetailRow(null);
    setPackageDialogNo(null);
    setPackageDialogStacked(false);
    setUnmergeState(null);
    setDeclareOpen(false);
    setOriginParentId(null);
    setCancelSplitParentId(null);
    setChannelTarget(null);
    setZipOpen(false);
    setPurchaseTarget(null);
    setPurchaseDialog(null);
    setSelectedIds(new Set());
    setSortOpen(false);
    setMoreOpen(false);
  };

  const handleDirectoryRoute = (node: AnnotationDirectoryRouteNode) => {
    const raw = typeof node.route === 'string' ? node.route.trim() : '';
    if (!raw) return;
    const [pageId, dialogId = ''] = raw.split(':');
    if (pageId !== 'my-order-split-merge') return;
    if (!dialogId) {
      closeAllDialogs();
      setDialogRequest(null);
      return;
    }
    dialogTokenRef.current += 1;
    setDialogRequest({ dialog: dialogId, token: dialogTokenRef.current });
  };

  useEffect(() => {
    if (!dialogRequest) return;
    const dialogId = dialogRequest.dialog;
    closeAllDialogs();
    const rowOf = (orderId: number) => allRows.find((r) => r.order.id === orderId);
    switch (dialogId) {
      case 'advanced-filter':
        setAdvOpen(true);
        break;
      case 'order-config':
        setConfigOpen(true);
        break;
      case 'import-source':
        setImportSourceOpen(true);
        break;
      case 'export':
      case 'export-manage':
      case 'export-create-template':
        setExportManualTemplate(null);
        setExportOpen(true);
        break;
      case 'export-created':
      case 'task-manager':
        setExportCreatedOpen(true);
        break;
      case 'split':
      case 'split-qty-over':
      case 'split-qty-remaining':
      case 'split-less-packages':
      case 'split-track-unassigned': {
        const order = orders.find((o) => o.id === 80111);
        if (order) setSplitOrder(order);
        else notify('warning', '未找到可拆包的演示订单');
        break;
      }
      case 'split-no-track': {
        const order = orders.find((o) => o.id === 80104);
        if (order) setSplitOrder(order);
        else notify('warning', '未找到可拆包的演示订单');
        break;
      }
      case 'split-child': {
        const row = rowOf(80251);
        if (row) handleSplitClick(row);
        break;
      }
      case 'split-merged': {
        const row = rowOf(80102);
        if (row) handleSplitClick(row);
        break;
      }
      case 'split-already': {
        const parent = orders.find((o) => o.id === 80099);
        if (parent) handleSplitClick({ key: 'order-80099', order: parent, kind: 'normal' });
        break;
      }
      case 'split-shipped': {
        const row = rowOf(80106);
        if (row) handleSplitClick(row);
        break;
      }
      case 'split-outbound': {
        const row = rowOf(80111);
        if (row) {
          handleSplitClick({
            ...row,
            order: {
              ...row.order,
              statusKey: 'warehouse',
              times: { ...row.order.times, outbound: '2026-12-26 10:00:00' },
            },
          });
        }
        break;
      }
      case 'split-track-submitted': {
        const row = rowOf(80111);
        if (row) {
          handleSplitClick({
            ...row,
            order: {
              ...row.order,
              logistics: { ...row.order.logistics, trackSubmitted: true },
            },
          });
        }
        break;
      }
      case 'split-not-enough': {
        const row = rowOf(80105);
        if (row) handleSplitClick(row);
        break;
      }
      case 'split-completed': {
        const row = rowOf(80104);
        if (row) {
          handleSplitClick({
            ...row,
            order: { ...row.order, statusKey: 'completed', tags: ['已支付', '已签收'] },
          });
        }
        break;
      }
      case 'split-void': {
        const row = rowOf(80104);
        if (row) {
          handleSplitClick({
            ...row,
            order: { ...row.order, statusKey: 'void', tags: ['已作废'] },
          });
        }
        break;
      }
      case 'merge': {
        const rows = [rowOf(80109), rowOf(80111)].filter(Boolean) as OrderRowRef[];
        if (rows.length === 2) setMergeRows(rows);
        else notify('warning', '未找到可合包的演示订单');
        break;
      }
      case 'merge-channel-diff': {
        const rows = [rowOf(80104), rowOf(80105)].filter(Boolean) as OrderRowRef[];
        if (rows.length === 2) setMergeRows(rows);
        else notify('warning', '未找到可合包的演示订单');
        break;
      }
      case 'merge-channel-missing': {
        const rows = [rowOf(80104), rowOf(80118)].filter(Boolean) as OrderRowRef[];
        if (rows.length === 2) setMergeRows(rows);
        else notify('warning', '未找到可合包的演示订单');
        break;
      }
      case 'merge-track-diff': {
        const rows = [rowOf(80106), rowOf(80107)].filter(Boolean) as OrderRowRef[];
        if (rows.length === 2) setMergeRows(rows);
        else notify('warning', '未找到可合包的演示订单');
        break;
      }
      case 'merge-less-checked': {
        const rows = [rowOf(80109), rowOf(80111)].filter(Boolean) as OrderRowRef[];
        if (rows.length === 2) setMergeRows(rows);
        break;
      }
      case 'merge-less-two': {
        const rows = [rowOf(80109)].filter(Boolean) as OrderRowRef[];
        setSelectedIds(new Set(rows.map((r) => r.order.id)));
        handleBatchMerge(rows);
        break;
      }
      case 'merge-split-child': {
        const rows = [rowOf(80251), rowOf(80104)].filter(Boolean) as OrderRowRef[];
        setSelectedIds(new Set(rows.map((r) => r.order.id)));
        handleBatchMerge(rows);
        break;
      }
      case 'merge-split-origin': {
        const parent = orders.find((o) => o.id === 80099);
        const other = rowOf(80104);
        if (parent && other) {
          const parentRow: OrderRowRef = { key: 'order-80099', order: parent, kind: 'normal' };
          setSelectedIds(new Set([80104]));
          handleBatchMerge([parentRow, other]);
        }
        break;
      }
      case 'merge-already-merged': {
        const rows = [rowOf(80102), rowOf(80104)].filter(Boolean) as OrderRowRef[];
        setSelectedIds(new Set(rows.map((r) => r.order.id)));
        handleBatchMerge(rows);
        break;
      }
      case 'merge-address': {
        const rows = [rowOf(80104), rowOf(80112)].filter(Boolean) as OrderRowRef[];
        setSelectedIds(new Set(rows.map((r) => r.order.id)));
        handleBatchMerge(rows);
        break;
      }
      case 'merge-contact': {
        const base = rowOf(80104);
        const other = rowOf(80118);
        if (base && other) {
          const changed: OrderRowRef = {
            ...base,
            order: {
              ...base.order,
              buyer: { ...base.order.buyer, contactName: '其他联系人', mobile: '+33 1 5559999' },
            },
          };
          setSelectedIds(new Set([80104, 80118]));
          handleBatchMerge([changed, other]);
        }
        break;
      }
      case 'merge-store': {
        const rows = [rowOf(80112), rowOf(80110)].filter(Boolean) as OrderRowRef[];
        setSelectedIds(new Set(rows.map((r) => r.order.id)));
        handleBatchMerge(rows);
        break;
      }
      case 'merge-track-submitted': {
        const base = rowOf(80104);
        const other = rowOf(80118);
        if (base && other) {
          const submitted: OrderRowRef = {
            ...base,
            order: {
              ...base.order,
              logistics: { ...base.order.logistics, trackSubmitted: true },
            },
          };
          setSelectedIds(new Set([80104, 80118]));
          handleBatchMerge([submitted, other]);
        }
        break;
      }
      case 'cancel-split': {
        const parent = orders.find((o) => o.id === 80132);
        if (parent) handleCancelSplit(parent);
        break;
      }
      case 'cancel-split-none': {
        const parent = orders.find((o) => o.id === 80130);
        if (parent) handleCancelSplit(parent);
        break;
      }
      case 'cancel-split-single': {
        const parent = orders.find((o) => o.id === 80131);
        if (parent) handleCancelSplit(parent);
        break;
      }
      case 'cancel-split-shipped': {
        const parent = orders.find((o) => o.id === 80099);
        if (parent) handleCancelSplit(parent);
        break;
      }
      case 'cancel-split-submitted': {
        const parent = orders.find((o) => o.id === 80133);
        if (parent) handleCancelSplit(parent);
        break;
      }
      case 'unmerge':
        handleUnmergePackage('261119M73NMH');
        break;
      case 'unmerge-batch': {
        const rows = [rowOf(80114), rowOf(80115), rowOf(80116), rowOf(80117)].filter(Boolean) as OrderRowRef[];
        setSelectedIds(new Set(rows.map((r) => r.order.id)));
        handleBatchUnmerge(rows);
        break;
      }
      case 'unmerge-none': {
        const rows = [rowOf(80104), rowOf(80118)].filter(Boolean) as OrderRowRef[];
        setSelectedIds(new Set(rows.map((r) => r.order.id)));
        handleBatchUnmerge(rows);
        break;
      }
      case 'unmerge-submitted-batch': {
        const rows = [rowOf(80116), rowOf(80119)].filter(Boolean) as OrderRowRef[];
        setSelectedIds(new Set(rows.map((r) => r.order.id)));
        handleBatchUnmerge(rows);
        break;
      }
      case 'unmerge-submitted-package':
        setPackageDialogNo('261224P8T5K');
        handleUnmergePackage('261224P8T5K');
        break;
      case 'merged-void': {
        const row = rowOf(80102);
        if (row) handleVoid(row);
        break;
      }
      case 'merged-delete': {
        const row = rowOf(80102);
        if (row) handleDeleteRow(row);
        break;
      }
      case 'merged-batch-delete': {
        const rows = [rowOf(80102), rowOf(80104)].filter(Boolean) as OrderRowRef[];
        setSelectedIds(new Set(rows.map((r) => r.order.id)));
        handleBatchDelete(rows);
        break;
      }
      case 'detail':
      case 'detail-edit':
      case 'detail-purchase-cost':
      case 'detail-other-cost':
      case 'detail-apply-track':
      case 'detail-confirm-again':
      case 'detail-alert':
      case 'detail-image': {
        const row = rowOf(80111);
        if (row) setDetailRow(row);
        else notify('warning', '未找到订单详情演示数据');
        break;
      }
      case 'origin':
        setOriginParentId(80099);
        break;
      case 'package':
        setPackageDialogStacked(false);
        setPackageDialogNo('261119M73NMH');
        break;
      case 'route-audit': {
        const row = rowOf(80102);
        if (row) setRouteAuditRow(row);
        break;
      }
      case 'apply-waybill': {
        const row = rowOf(80102);
        if (row) handleApplyWaybill(row);
        break;
      }
      case 'specify-waybill': {
        const row = rowOf(80102);
        if (row) handleSpecifyWaybill(row);
        break;
      }
      case 'channel': {
        const rows = [rowOf(80104), rowOf(80102)].filter(Boolean) as OrderRowRef[];
        if (rows.length > 0) {
          setChannelTarget({
            rows,
            current: rows[0].order.logistics.provider || '',
            hasMerged: rows.some(isOrderMergedRow),
            hasIndependent: rows.some((r) => !isOrderMergedRow(r)),
          });
        }
        break;
      }
      case 'zip':
        setSelectedIds(new Set([80104, 80105]));
        setZipOpen(true);
        break;
      case 'purchase-info':
        setPurchaseTarget({ orderId: 80111, productIndex: 0 });
        break;
      case 'daifa-purchase':
      case 'daifa-edit': {
        const row = rowOf(80108) || allRows[0];
        if (row) handleStartPurchase(row);
        break;
      }
      case 'back-order': {
        const row = rowOf(80106);
        if (row) handleBackOrder(row);
        break;
      }
      case 'reissue': {
        const row = rowOf(80110);
        if (row) handleReissue(row);
        break;
      }
      case 'void': {
        const row = rowOf(80106);
        if (row) handleVoid(row);
        break;
      }
      case 'delete-batch': {
        const rows = [rowOf(80104), rowOf(80105)].filter(Boolean) as OrderRowRef[];
        if (rows.length > 0) handleBatchDelete(rows);
        break;
      }
      case 'batch-declare':
      case 'declare-import':
      case 'declare-batch-name':
      case 'declare-feature':
      case 'declare-hs-code':
      case 'declare-refresh-channel':
      case 'declare-preview':
        setDeclareOpen(true);
        break;
      default:
        notify('warning', '原型中未找到该弹窗');
        break;
    }
  }, [dialogRequest]);

  const requestDialog = dialogRequest?.dialog;
  const detailInitialDialog: OrderDetailInitialDialog | undefined =
    requestDialog === 'detail-edit'
      ? 'edit'
      : requestDialog === 'detail-purchase-cost'
        ? 'purchase-cost'
        : requestDialog === 'detail-other-cost'
          ? 'other-cost'
          : requestDialog === 'detail-apply-track'
            ? 'apply-track'
            : requestDialog === 'detail-confirm-again'
              ? 'confirm-again'
              : requestDialog === 'detail-alert'
                ? 'alert'
                : requestDialog === 'detail-image'
                  ? 'preview-image'
                  : undefined;
  const exportInitialDialog =
    requestDialog === 'export-manage'
      ? 'manage'
      : requestDialog === 'export-create-template'
        ? 'create-template'
        : undefined;
  const exportCreatedInitialTask =
    requestDialog === 'task-manager' ? true : requestDialog === 'export-created' ? false : undefined;
  const declareInitialDialog: BatchDeclareInitialDialog | undefined =
    requestDialog === 'declare-import'
      ? 'import'
      : requestDialog === 'declare-batch-name'
        ? 'batch-name'
        : requestDialog === 'declare-feature'
          ? 'batch-feature'
          : requestDialog === 'declare-hs-code'
            ? 'hs-code'
            : requestDialog === 'declare-refresh-channel'
              ? 'refresh-channel'
              : requestDialog === 'declare-preview'
                ? 'preview'
                : undefined;
  const splitInitialScenario: SplitInitialScenario | undefined =
    requestDialog === 'split-qty-over'
      ? 'qty-over'
      : requestDialog === 'split-qty-remaining'
        ? 'qty-remaining'
        : requestDialog === 'split-less-packages'
          ? 'less-packages'
          : requestDialog === 'split-track-unassigned'
            ? 'track-unassigned'
            : undefined;
  const mergeInitialScenario: MergeInitialScenario | undefined =
    requestDialog === 'merge-less-checked' ? 'less-than-2' : undefined;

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
          <button
            type="button"
            className="mo-btn filter-action"
            onClick={() => {
              setExportManualTemplate(null);
              setExportOpen(true);
            }}
          >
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
            onOpenPackage={(packageNo) => {
              setPackageDialogStacked(false);
              setPackageDialogNo(packageNo);
            }}
            onCopy={handleCopy}
            onVoid={handleVoid}
            onDelete={handleDeleteRow}
            onRouteAudit={handleRouteAudit}
            onViewPurchase={handleViewPurchase}
            onApplyWaybill={handleApplyWaybill}
            onSpecifyWaybill={handleSpecifyWaybill}
            onStartPurchase={handleStartPurchase}
            onMarkCompleted={handleMarkCompleted}
            onSubmitToPlatform={handleSubmitToPlatform}
            onApplyMoney={handleApplyMoney}
            onSyncMoney={handleSyncMoney}
            onBackOrder={handleBackOrder}
            onPrintOrder={handlePrintOrder}
            onReissue={handleReissue}
            onOutbound={handleOutbound}
            showPurchaseWarning={orderConfig.purchaseWarning}
            showShipWarning={orderConfig.shipWarning}
            autoCollapseProducts={orderConfig.autoCollapse}
          />
        </div>

        <div className="mo-batch-bar">
          <div className={`batch-count${selectedCount > 0 ? ' is-active' : ''}`}>已选 {selectedCount} 项</div>
          <div className="batch-actions" ref={batchActionsRef}>
            <div className="batch-measurer" aria-hidden="true">
              {BATCH_ACTION_KEYS.map((key) => {
                const def = batchActionMap[key];
                return (
                  <button key={key} type="button" className="batch-btn" data-batch-measure={key}>
                    {def.icon}
                    <span>{def.label}</span>
                    {key === 'purchase' ? <ChevronDown size={12} /> : null}
                  </button>
                );
              })}
              <button type="button" className="batch-btn batch-btn--more" data-batch-measure="__more__">
                <span>更多</span>
                <MoreHorizontal size={14} />
              </button>
            </div>
            {batchLayout.visible.map((key) => {
              const def = batchActionMap[key];
              if (key === 'purchase') {
                return (
                  <div className="batch-purchase-wrap" key={key}>
                    <button
                      type="button"
                      className="batch-btn"
                      disabled={batchDisabled}
                      aria-haspopup="menu"
                      aria-expanded={batchPurchaseOpen}
                      onClick={() => setBatchPurchaseOpen((v) => !v)}
                    >
                      {def.icon}
                      <span>{def.label}</span>
                      <ChevronDown size={12} />
                    </button>
                    {batchPurchaseOpen && !batchDisabled ? (
                      <div className="batch-popover batch-purchase-popover" role="menu">
                        {PURCHASE_METHOD_OPTIONS.map((value) => (
                          <button
                            key={value}
                            type="button"
                            role="menuitem"
                            className="batch-popover-item"
                            onClick={() => {
                              setBatchPurchaseOpen(false);
                              handleBatchStartPurchase(selectedRows, value);
                            }}
                          >
                            {ORDER_PURCHASE_METHOD_LABELS[value]}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              }
              return (
                <button
                  key={key}
                  type="button"
                  className={`batch-btn${def.danger ? ' batch-btn--danger' : ''}`}
                  disabled={batchDisabled}
                  onClick={def.onClick}
                >
                  {def.icon}
                  <span>{def.label}</span>
                </button>
              );
            })}
            {batchLayout.overflow.length > 0 ? (
              <div className="batch-more-wrap">
                <button
                  type="button"
                  className="batch-btn batch-btn--more"
                  disabled={batchDisabled}
                  onClick={() => {
                    setMorePurchaseOpen(false);
                    setMoreOpen((v) => !v);
                  }}
                >
                  <span>更多</span>
                  <MoreHorizontal size={14} />
                </button>
                {moreOpen && !batchDisabled ? (
                  <div className="batch-popover batch-more-popover">
                    {batchLayout.overflow.map((key) => {
                      const def = batchActionMap[key];
                      if (key === 'purchase') {
                        return (
                          <React.Fragment key={key}>
                            <button
                              type="button"
                              className="batch-popover-item batch-popover-item--expand"
                              aria-haspopup="menu"
                              aria-expanded={morePurchaseOpen}
                              onClick={() => setMorePurchaseOpen((v) => !v)}
                            >
                              <span>{def.label}</span>
                              <ChevronDown
                                size={12}
                                className={`batch-popover-caret${morePurchaseOpen ? ' is-open' : ''}`}
                              />
                            </button>
                            {morePurchaseOpen
                              ? PURCHASE_METHOD_OPTIONS.map((value) => (
                                  <button
                                    key={value}
                                    type="button"
                                    className="batch-popover-item batch-popover-item--nested"
                                    onClick={() => {
                                      setMorePurchaseOpen(false);
                                      setMoreOpen(false);
                                      handleBatchStartPurchase(selectedRows, value);
                                    }}
                                  >
                                    {ORDER_PURCHASE_METHOD_LABELS[value]}
                                  </button>
                                ))
                              : null}
                          </React.Fragment>
                        );
                      }
                      return (
                        <button
                          type="button"
                          key={key}
                          className={`batch-popover-item${def.danger ? ' batch-popover-item--danger' : ''}`}
                          onClick={() => {
                            setMoreOpen(false);
                            def.onClick();
                          }}
                        >
                          {def.label}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="batch-pager">
            <span className="pager-total">共 {filteredBlocks.length} 条</span>
            <SelectBox
              value={`${pageSize}条/页`}
              options={['10条/页', '20条/页', '50条/页']}
              onChange={(value) => setPageSize(parseInt(value, 10) || 10)}
              width={88}
              size="small"
              placement="top"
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
        onClose={() => {
          setSplitOrder(null);
          setDialogRequest(null);
        }}
        onConfirm={handleSplitConfirm}
        notify={notify}
        initialScenario={splitInitialScenario}
        scenarioToken={dialogRequest?.token}
      />
      <MergeDialog
        open={mergeRows.length > 0}
        orders={mergeRows.map((r) => r.order)}
        onClose={() => {
          setMergeRows([]);
          setDialogRequest(null);
        }}
        onConfirm={handleMergeConfirm}
        notify={notify}
        initialScenario={mergeInitialScenario}
        scenarioToken={dialogRequest?.token}
      />
      <OrderDetailDialog
        row={liveDetailRow}
        onClose={() => {
          setDetailRow(null);
          setDialogRequest(null);
        }}
        onCopy={handleCopy}
        notify={notify}
        onUpdateOrder={handleUpdateOrder}
        onUpdatePackage={handleUpdatePackage}
        packageOrders={liveDetailPackage}
        onOpenPurchase={handleOpenPurchaseFromDetail}
        initialDialog={detailInitialDialog}
        dialogToken={dialogRequest?.token}
      />
      <SplitOriginDialog
        parent={originParent}
        onClose={() => setOriginParentId(null)}
        onCancelSplit={handleCancelSplit}
        onCopy={handleCopy}
      />
      <CancelSplitDialog
        open={!!cancelSplitParent}
        parent={cancelSplitParent}
        onClose={() => {
          setCancelSplitParentId(null);
          setDialogRequest(null);
        }}
        onConfirm={(selectedNo) => {
          if (cancelSplitParent) handleCancelSplitConfirm(cancelSplitParent, selectedNo);
        }}
        onCopy={handleCopy}
      />
      <PackageDialog
        packageNo={packageDialogNo}
        orders={orders}
        stacked={packageDialogStacked}
        onClose={() => {
          setPackageDialogNo(null);
          setPackageDialogStacked(false);
        }}
        onViewOrder={(order) => {
          setPackageDialogNo(null);
          setPackageDialogStacked(false);
          setDetailRow({ key: `order-${order.id}`, order, kind: 'normal' });
        }}
        onUnmerge={(packageNo) => {
          if (isSubmittedPackage(packageNo)) {
            notify('warning', '该包裹已提交平台，不允许解除合包');
            return;
          }
          if (packageDialogStacked) {
            setPackageDialogNo(null);
            setPackageDialogStacked(false);
            setRouteAuditRow(null);
            setConfirmState(null);
            setApplyWaybillState(null);
            setRowPrompt(null);
          }
          handleUnmergePackage(packageNo);
        }}
        onCopy={handleCopy}
      />
      <UnmergeDialog
        open={!!unmergeState}
        packages={unmergeState?.packages || []}
        totalOrders={unmergeState?.totalOrders || 0}
        scope={unmergeState?.scope || 'single'}
        onClose={() => setUnmergeState(null)}
        onConfirm={(assignments) => {
          const current = unmergeState;
          setUnmergeState(null);
          if (!current) return;
          finishUnmerge(current.packageNos, assignments);
          if (current.scope === 'single') setPackageDialogNo(null);
        }}
      />
      <ChannelDialog
        open={!!channelTarget}
        current={channelTarget?.current || ''}
        hasMerged={!!channelTarget?.hasMerged}
        hasIndependent={!!channelTarget?.hasIndependent}
        onClose={() => setChannelTarget(null)}
        onApply={applyChannel}
      />
      <RouteAuditDialog
        open={!!routeAuditRow}
        mergedOrders={
          routeAuditRow && isMergedOrder(routeAuditRow.order) && routeAuditRow.order.packageNo
            ? getPackageMembers(orders, routeAuditRow.order.packageNo)
            : []
        }
        onClose={() => setRouteAuditRow(null)}
        onConfirm={applyRouteAudit}
        onError={(text) => notify('error', text)}
        onViewPackage={openStackedPackage}
      />
      <ApplyWaybillDialog
        open={!!applyWaybillState}
        members={applyWaybillState?.members || []}
        packageNo={applyWaybillState?.packageNo || ''}
        existing={applyWaybillState?.existing || ''}
        onClose={() => setApplyWaybillState(null)}
        onConfirm={applyWaybillChoice}
        onViewPackage={openStackedPackage}
      />
      <RowPromptDialog
        open={!!rowPrompt}
        title="指定运单号"
        notice={rowPrompt?.notice}
        initial=""
        placeholder="请输入运单号"
        confirmText="确认指定"
        onClose={() => setRowPrompt(null)}
        onConfirm={(value) => {
          const current = rowPrompt;
          if (!current) return;
          setRowPrompt(null);
          const count = applyLocalWaybill(current.row, value);
          notify(
            'success',
            count > 1 ? `指定运单号成功，包裹内 ${count} 个订单共用运单号 ${value}` : '指定运单号成功',
          );
        }}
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
        onStartPurchase={handleStartPurchaseFromInfo}
      />
      {purchaseDialog ? (
        <OrderPurchaseDialog
          items={purchaseDialog.items}
          initialMethod={purchaseDialog.initialMethod}
          onClose={() => {
            setPurchaseDialog(null);
            setDialogRequest(null);
          }}
          onSubmit={handlePurchaseDialogSubmit}
          onExportManual={() => {
            setPurchaseDialog(null);
            setDialogRequest(null);
            setExportManualTemplate('手工采购单导入模板');
            setExportOpen(true);
          }}
          notify={notify}
        />
      ) : null}
      {declareOpen ? (
        <BatchDeclareDialog
          onClose={() => {
            setDeclareOpen(false);
            setDialogRequest(null);
          }}
          annotationIds={false}
          initialDialog={declareInitialDialog}
          dialogToken={dialogRequest?.token}
        />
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
        <div className="mo-order-config-layer">
          <OrderConfigDialog
            value={orderConfig}
            onClose={() => setConfigOpen(false)}
            onSave={(next) => {
              setOrderConfig(next);
              setConfigOpen(false);
              notify('success', '配置已保存');
            }}
          />
        </div>
      ) : null}
      <ImportSourceDialog
        open={importSourceOpen}
        onClose={() => setImportSourceOpen(false)}
        onImported={() => setImportSourceOpen(false)}
        notify={notify}
      />
      <UnifiedExportDialog
        open={exportOpen}
        sourcePage={exportManualTemplate ? 'procurement-logistics' : exportSourcePage}
        annotationId="export-dialog-mapped"
        initialDialog={exportInitialDialog}
        initialTemplate={exportManualTemplate ?? undefined}
        dialogToken={dialogRequest?.token}
        onClose={() => {
          setExportOpen(false);
          setExportManualTemplate(null);
          setDialogRequest(null);
        }}
        onExported={() => {
          setExportOpen(false);
          setExportManualTemplate(null);
          setDialogRequest(null);
          setExportCreatedOpen(true);
        }}
        onNotify={notify}
      />
      {exportCreatedOpen ? (
        <ExportCreatedDialog
          initialTaskOpen={exportCreatedInitialTask}
          dialogToken={dialogRequest?.token}
          onClose={() => {
            setExportCreatedOpen(false);
            setDialogRequest(null);
          }}
        />
      ) : null}
      <AnnotationViewer
        source={annotationSourceDocument as unknown as AnnotationSourceDocument}
        options={{
          currentPageId: 'my-order-split-merge',
          toolbarEdge: 'right',
          showToolbar: true,
          showThemeToggle: true,
          showColorFilter: true,
          emptyWhenNoData: true,
          onDirectoryRoute: handleDirectoryRoute,
        }}
      />
    </div>
  );
}
