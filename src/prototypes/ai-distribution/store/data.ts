import g1 from '../assets/goods/goods-1.jpg';
import g2 from '../assets/goods/goods-2.jpg';
import g3 from '../assets/goods/goods-3.jpg';
import g4 from '../assets/goods/goods-4.jpg';
import g5 from '../assets/goods/goods-5.jpg';
import g6 from '../assets/goods/goods-6.jpg';
import g8 from '../assets/goods/goods-8.jpg';
import g9 from '../assets/goods/goods-9.jpg';

export type TaskStatus = 'queued' | 'running' | 'terminating' | 'completed' | 'terminated';

export interface Store {
    id: string;
    name: string;
    groupId: string;
    shippingTemplate?: string;
    afterSaleTemplate?: string;
    lastDiscount?: number;
    cumulativeListed: number;
    sizeTemplates: string[];
}

export interface StoreGroup {
    id: string;
    name: string;
    storeIds: string[];
}

export interface ListedProduct {
    id: string;
    title: string;
    category: string;
    image: string;
    listedAt: string;
    url: string;
}

export interface TaskStore {
    storeId: string;
    planCount: number;
    shippingTemplate: string;
    afterSaleTemplate: string;
    discount: number;
    sizeTemplate?: string;
    status: TaskStatus;
    products: ListedProduct[];
    reviewingCount: number;
    holdReview?: boolean;
    finishedAt?: string;
}

export type TerminateReason = 'manual' | 'auto' | 'category';

export interface DistTask {
    id: string;
    categories: string[];
    stores: TaskStore[];
    createdAt: string;
    terminateReason?: TerminateReason;
}

export function terminateReasonText(reason?: TerminateReason) {
    if (reason === 'auto') return '超过半小时未匹配到合适的铺货商品，系统自动终止';
    if (reason === 'category') return '所选类目均不在所选店铺的经营类目中，无法铺货';
    return '用户手动终止';
}

export interface DistData {
    stores: Store[];
    tasks: DistTask[];
}

export interface CategoryNode {
    id: string;
    name: string;
    children?: CategoryNode[];
}

export const STORE_LIMIT = 100;

export const SHIPPING_TEMPLATES = ['8美金运费不包邮', '15美金运费不包邮', '免运费', '30美金运费不包邮'];
export const AFTER_SALE_TEMPLATES = ['默认模板', '7天退换货', '15天退换货', '30天退换货'];

export const CATEGORY_TREE: CategoryNode[] = [
    {
        id: 'bags',
        name: '箱包',
        children: [
            {
                id: 'bags-women',
                name: '女包',
                children: [
                    { id: 'bags-women-tote', name: '托特包' },
                    { id: 'bags-women-shoulder', name: '单肩包' },
                    { id: 'bags-women-cross', name: '斜挎包' },
                    { id: 'bags-women-clutch', name: '手拿包' },
                ],
            },
            {
                id: 'bags-men',
                name: '男包',
                children: [
                    { id: 'bags-men-briefcase', name: '商务公文包' },
                    { id: 'bags-men-backpack', name: '双肩包' },
                    { id: 'bags-men-messenger', name: '单肩电脑包' },
                ],
            },
            { id: 'bags-wallet', name: '钱包卡包' },
            { id: 'bags-luggage', name: '旅行箱' },
        ],
    },
    {
        id: 'shoes',
        name: '鞋靴',
        children: [
            {
                id: 'shoes-women',
                name: '女鞋',
                children: [
                    { id: 'shoes-women-heels', name: '高跟鞋' },
                    { id: 'shoes-women-flats', name: '平底单鞋' },
                    { id: 'shoes-women-sandals', name: '凉鞋' },
                    { id: 'shoes-women-boots', name: '短靴' },
                ],
            },
            {
                id: 'shoes-men',
                name: '男鞋',
                children: [
                    { id: 'shoes-men-leather', name: '商务皮鞋' },
                    { id: 'shoes-men-sneaker', name: '运动鞋' },
                    { id: 'shoes-men-casual', name: '休闲鞋' },
                ],
            },
        ],
    },
    {
        id: 'apparel',
        name: '服饰',
        children: [
            {
                id: 'apparel-women',
                name: '女装',
                children: [
                    { id: 'apparel-women-dress', name: '连衣裙' },
                    { id: 'apparel-women-tops', name: '上衣' },
                    { id: 'apparel-women-pants', name: '长裤' },
                ],
            },
            {
                id: 'apparel-men',
                name: '男装',
                children: [
                    { id: 'apparel-men-tshirt', name: 'T恤' },
                    { id: 'apparel-men-shirt', name: '衬衫' },
                ],
            },
        ],
    },
    {
        id: 'digital',
        name: '3C数码',
        children: [
            {
                id: 'digital-phone',
                name: '手机配件',
                children: [
                    { id: 'digital-phone-case', name: '手机壳' },
                    { id: 'digital-phone-charger', name: '充电器' },
                    { id: 'digital-phone-holder', name: '手机支架' },
                ],
            },
            {
                id: 'digital-audio',
                name: '音频设备',
                children: [
                    { id: 'digital-audio-earphone', name: '蓝牙耳机' },
                    { id: 'digital-audio-speaker', name: '蓝牙音箱' },
                ],
            },
        ],
    },
    {
        id: 'home',
        name: '家居生活',
        children: [
            {
                id: 'home-kitchen',
                name: '厨房用品',
                children: [
                    { id: 'home-kitchen-storage', name: '收纳置物' },
                    { id: 'home-kitchen-tableware', name: '餐具水杯' },
                ],
            },
            {
                id: 'home-bedding',
                name: '家纺床品',
                children: [
                    { id: 'home-bedding-set', name: '四件套' },
                    { id: 'home-bedding-pillow', name: '枕头靠垫' },
                ],
            },
        ],
    },
];

const GOODS = [g1, g2, g3, g4, g5, g6, g8, g9];

const TITLE_POOL = [
    '女士托特包大容量手提单肩包',
    '复古牛皮斜挎包通勤女包',
    '男士商务公文包真皮手提包',
    '休闲双肩包大容量旅行背包',
    '女士链条小方包宴会手拿包',
    '尖头细跟高跟鞋职业女鞋',
    '简约平底单鞋软皮女鞋',
    '男士商务皮鞋真皮正装鞋',
    '轻便运动鞋透气跑步鞋',
    '夏季凉鞋罗马风女鞋',
    '法式碎花连衣裙收腰长裙',
    '宽松针织开衫秋季外套',
    '男士纯棉圆领短袖T恤',
    '商务免烫长袖衬衫',
    '高腰阔腿休闲长裤',
    '磁吸无线充电器快充套装',
    '防摔透明手机壳新款',
    '入耳式蓝牙耳机降噪耳机',
    '便携充电宝20000毫安',
    '多功能手机支架桌面',
    '厨房多功能收纳置物架',
    '北欧风纯棉四件套床品',
    '双层保温不锈钢饭盒',
    '简约陶瓷马克杯情侣杯',
    '折叠收纳箱衣物整理箱',
];

const PRODUCT_CATEGORIES = [
    '箱包 / 女包 / 托特包',
    '箱包 / 女包 / 斜挎包',
    '箱包 / 男包 / 商务公文包',
    '箱包 / 男包 / 双肩包',
    '箱包 / 女包 / 手拿包',
    '鞋靴 / 女鞋 / 高跟鞋',
    '鞋靴 / 女鞋 / 平底单鞋',
    '鞋靴 / 男鞋 / 商务皮鞋',
    '鞋靴 / 男鞋 / 运动鞋',
    '鞋靴 / 女鞋 / 凉鞋',
    '服饰 / 女装 / 连衣裙',
    '服饰 / 女装 / 上衣',
    '服饰 / 男装 / T恤',
    '服饰 / 男装 / 衬衫',
    '服饰 / 女装 / 长裤',
    '3C数码 / 手机配件 / 充电器',
    '3C数码 / 手机配件 / 手机壳',
    '3C数码 / 音频设备 / 蓝牙耳机',
    '3C数码 / 手机配件 / 充电器',
    '3C数码 / 手机配件 / 手机支架',
    '家居生活 / 厨房用品 / 收纳置物',
    '家居生活 / 家纺床品 / 四件套',
    '家居生活 / 厨房用品 / 餐具水杯',
    '家居生活 / 厨房用品 / 餐具水杯',
    '家居生活 / 厨房用品 / 收纳置物',
];

function pruneCategoryTree(nodes: CategoryNode[], available: Set<string>, prefix: string[] = []): CategoryNode[] {
    const result: CategoryNode[] = [];
    for (const node of nodes) {
        const path = [...prefix, node.name].join(' / ');
        if (node.children?.length) {
            const children = pruneCategoryTree(node.children, available, [...prefix, node.name]);
            if (children.length) result.push({ ...node, children });
        } else if (available.has(path)) {
            result.push(node);
        }
    }
    return result;
}

export const AVAILABLE_CATEGORY_TREE = pruneCategoryTree(CATEGORY_TREE, new Set(PRODUCT_CATEGORIES));

export function pad(value: number) {
    return String(value).padStart(2, '0');
}

export function stampOf(date: Date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function nowStamp() {
    return stampOf(new Date());
}

function addMinutes(stamp: string, minutes: number) {
    const [day, time] = stamp.split(' ');
    const [y, m, d] = day.split('-').map(Number);
    const [hh, mm] = time.split(':').map(Number);
    return stampOf(new Date(y, m - 1, d, hh, mm + minutes));
}

export function makeProducts(taskId: string, storeId: string, seed: number, count: number, startAt: string, stepMin = 3): ListedProduct[] {
    return Array.from({ length: count }, (_, index) => {
        const poolIndex = (seed + index) % TITLE_POOL.length;
        return {
            id: `${taskId}-${storeId}-P${pad(index + 1)}`,
            title: TITLE_POOL[poolIndex],
            category: PRODUCT_CATEGORIES[poolIndex],
            image: GOODS[(seed + index) % GOODS.length],
            listedAt: addMinutes(startAt, index * stepMin),
            url: `https://www.dhgate.com/product/${taskId.toLowerCase()}-${storeId.toLowerCase()}-${index + 1}.html`,
        };
    });
}

export function createSeedData(): DistData {
    const stores: Store[] = [
        {
            id: 'S1001',
            name: 'LuckyBag 箱包旗舰店',
            groupId: 'g1',
            sizeTemplates: ['箱包通用尺码表'],
            shippingTemplate: '8美金运费不包邮',
            afterSaleTemplate: '30天退换货',
            lastDiscount: 85,
            cumulativeListed: 30,
        },
        {
            id: 'S1002',
            name: 'UrbanStep 鞋靴专营店',
            groupId: 'g1',
            sizeTemplates: ['女鞋标准尺码表', '男鞋标准尺码表', '鞋靴通用尺码表'],
            shippingTemplate: '15美金运费不包邮',
            afterSaleTemplate: '默认模板',
            lastDiscount: 90,
            cumulativeListed: 12,
        },
        {
            id: 'S1003',
            name: 'ChicWear 女装精品店',
            groupId: 'g2',
            sizeTemplates: ['女装标准尺码表', '服装通用尺码表'],
            shippingTemplate: '8美金运费不包邮',
            afterSaleTemplate: '7天退换货',
            lastDiscount: 88,
            cumulativeListed: 18,
        },
        {
            id: 'S1004',
            name: 'GadgetGo 数码配件店',
            groupId: 'test',
            sizeTemplates: [],
            afterSaleTemplate: '默认模板',
            cumulativeListed: 22,
        },
        {
            id: 'S1005',
            name: 'HomeEase 家居生活馆',
            groupId: 'none',
            sizeTemplates: [],
            shippingTemplate: '免运费',
            afterSaleTemplate: '30天退换货',
            lastDiscount: 92,
            cumulativeListed: 100,
        },
        {
            id: 'S1006',
            name: 'TrendyBox 潮流集合店',
            groupId: 'g2',
            sizeTemplates: ['服装通用尺码表', '鞋靴通用尺码表', '箱包通用尺码表'],
            shippingTemplate: '8美金运费不包邮',
            afterSaleTemplate: '默认模板',
            cumulativeListed: 6,
        },
    ];

    const tasks: DistTask[] = [
        {
            id: 'BW20261210001',
            categories: ['箱包', '鞋靴', '服饰', '3C数码', '家居生活'],
            createdAt: '2026-12-10 09:20',
            stores: [
                {
                    storeId: 'S1001',
                    planCount: 30,
                    shippingTemplate: '8美金运费不包邮',
                    afterSaleTemplate: '30天退换货',
                    discount: 85,
                    sizeTemplate: '箱包通用尺码表',
                    status: 'completed',
                    finishedAt: '2026-12-10 10:48',
                    reviewingCount: 0,
                    products: makeProducts('BW20261210001', 'S1001', 0, 30, '2026-12-10 09:22'),
                },
            ],
        },
        {
            id: 'BW20261210002',
            categories: ['鞋靴', '服饰', '3C数码'],
            createdAt: '2026-12-10 10:02',
            stores: [
                {
                    storeId: 'S1002',
                    planCount: 50,
                    shippingTemplate: '15美金运费不包邮',
                    afterSaleTemplate: '默认模板',
                    discount: 90,
                    sizeTemplate: '鞋靴通用尺码表',
                    status: 'running',
                    reviewingCount: 2,
                    products: makeProducts('BW20261210002', 'S1002', 5, 12, '2026-12-10 10:04', 2),
                },
            ],
        },
        {
            id: 'BW20261210003',
            categories: ['服饰 / 女装', '3C数码'],
            createdAt: '2026-12-10 10:05',
            stores: [
                {
                    storeId: 'S1002',
                    planCount: 20,
                    shippingTemplate: '15美金运费不包邮',
                    afterSaleTemplate: '默认模板',
                    discount: 90,
                    status: 'queued',
                    reviewingCount: 0,
                    products: [],
                },
            ],
        },
        {
            id: 'BW20261210005',
            categories: ['服饰', '家居生活'],
            createdAt: '2026-12-10 10:30',
            terminateReason: 'category',
            stores: [
                {
                    storeId: 'S1001',
                    planCount: 20,
                    shippingTemplate: '8美金运费不包邮',
                    afterSaleTemplate: '30天退换货',
                    discount: 85,
                    status: 'terminated',
                    finishedAt: '2026-12-10 10:31',
                    reviewingCount: 0,
                    products: [],
                },
                {
                    storeId: 'S1004',
                    planCount: 20,
                    shippingTemplate: '30美金运费不包邮',
                    afterSaleTemplate: '默认模板',
                    discount: 95,
                    status: 'terminated',
                    finishedAt: '2026-12-10 10:31',
                    reviewingCount: 0,
                    products: [],
                },
            ],
        },
        {
            id: 'BW20261210004',
            categories: ['服饰', '3C数码', '家居生活', '箱包'],
            createdAt: '2026-12-10 08:40',
            stores: [
                {
                    storeId: 'S1003',
                    planCount: 30,
                    shippingTemplate: '8美金运费不包邮',
                    afterSaleTemplate: '7天退换货',
                    discount: 88,
                    sizeTemplate: '女装标准尺码表',
                    status: 'terminating',
                    reviewingCount: 2,
                    holdReview: true,
                    products: makeProducts('BW20261210004', 'S1003', 12, 18, '2026-12-10 08:42'),
                },
            ],
        },
        {
            id: 'BW20261209005',
            categories: ['3C数码', '家居生活', '箱包', '鞋靴'],
            createdAt: '2026-12-09 16:10',
            terminateReason: 'auto',
            stores: [
                {
                    storeId: 'S1004',
                    planCount: 40,
                    shippingTemplate: '30美金运费不包邮',
                    afterSaleTemplate: '默认模板',
                    discount: 95,
                    status: 'terminated',
                    finishedAt: '2026-12-09 17:02',
                    reviewingCount: 0,
                    products: makeProducts('BW20261209005', 'S1004', 17, 17, '2026-12-09 16:12', 2),
                },
            ],
        },
        {
            id: 'BW20261209006',
            categories: ['家居生活', '箱包'],
            createdAt: '2026-12-09 14:05',
            stores: [
                {
                    storeId: 'S1006',
                    planCount: 6,
                    shippingTemplate: '8美金运费不包邮',
                    afterSaleTemplate: '默认模板',
                    discount: 90,
                    sizeTemplate: '服装通用尺码表',
                    status: 'completed',
                    finishedAt: '2026-12-09 15:22',
                    reviewingCount: 0,
                    products: makeProducts('BW20261209006', 'S1006', 21, 6, '2026-12-09 14:10', 4),
                },
                {
                    storeId: 'S1004',
                    planCount: 5,
                    shippingTemplate: '免运费',
                    afterSaleTemplate: '默认模板',
                    discount: 95,
                    status: 'completed',
                    finishedAt: '2026-12-09 15:10',
                    reviewingCount: 0,
                    products: makeProducts('BW20261209006', 'S1004', 25, 5, '2026-12-09 14:12', 5),
                },
            ],
        },
    ];

    return { stores, tasks };
}

export const STORE_GROUPS: StoreGroup[] = [
    { id: 'g1', name: '分组1', storeIds: ['S1001', 'S1002'] },
    { id: 'g2', name: '分组2', storeIds: ['S1003', 'S1006'] },
    { id: 'test', name: '测试分组', storeIds: ['S1004'] },
    { id: 'none', name: '未分组', storeIds: ['S1005'] },
];

export function taskStatus(task: DistTask): TaskStatus {
    const statuses = task.stores.map((entry) => entry.status);
    if (statuses.includes('running')) return 'running';
    if (statuses.includes('terminating')) return 'terminating';
    if (statuses.includes('queued')) return 'queued';
    if (statuses.every((status) => status === 'terminated')) return 'terminated';
    return 'completed';
}

export function taskPlan(task: DistTask) {
    return task.stores.reduce((sum, entry) => sum + entry.planCount, 0);
}

export function taskListed(task: DistTask) {
    return task.stores.reduce((sum, entry) => sum + entry.products.length, 0);
}

export function taskFinishedAt(task: DistTask) {
    const status = taskStatus(task);
    if (status !== 'completed' && status !== 'terminated') return undefined;
    return task.stores
        .map((entry) => entry.finishedAt || '')
        .filter(Boolean)
        .sort()
        .pop();
}

export function storeReserved(tasks: DistTask[], storeId: string) {
    return tasks.reduce((sum, task) => {
        task.stores.forEach((entry) => {
            if (entry.storeId !== storeId) return;
            if (entry.status === 'running' || entry.status === 'queued') {
                sum += Math.max(0, entry.planCount - entry.products.length);
            } else if (entry.status === 'terminating') {
                sum += entry.reviewingCount;
            }
        });
        return sum;
    }, 0);
}

export function storeRemaining(store: Store, tasks: DistTask[]) {
    return Math.max(0, STORE_LIMIT - store.cumulativeListed - storeReserved(tasks, store.id));
}

export const STATUS_META: Record<TaskStatus, { label: string; tone: string }> = {
    queued: { label: '排队中', tone: 'grey' },
    running: { label: '进行中', tone: 'orange' },
    terminating: { label: '终止中', tone: 'orange-outline' },
    completed: { label: '已完成', tone: 'green' },
    terminated: { label: '已终止', tone: 'grey' },
};

export function advanceData(state: DistData): DistData {
    const stores = state.stores.map((store) => ({ ...store }));
    let changed = false;
    const now = nowStamp();

    let tasks = state.tasks.map((task) => {
        let taskChanged = false;
        const entries = task.stores.map((entry) => {
            if (entry.status !== 'running' || entry.products.length >= entry.planCount) return entry;
            taskChanged = true;
            changed = true;
            const store = stores.find((item) => item.id === entry.storeId);
            if (store) store.cumulativeListed += 1;
            const index = entry.products.length;
            const poolIndex = (task.id.length + index * 3) % TITLE_POOL.length;
            const product: ListedProduct = {
                id: `${task.id}-${entry.storeId}-P${pad(index + 1)}`,
                title: TITLE_POOL[poolIndex],
                category: PRODUCT_CATEGORIES[poolIndex],
                image: GOODS[(index + 2) % GOODS.length],
                listedAt: now,
                url: `https://www.dhgate.com/product/${task.id.toLowerCase()}-${entry.storeId.toLowerCase()}-${index + 1}.html`,
            };
            const next: TaskStore = { ...entry, products: [...entry.products, product] };
            if (next.products.length >= next.planCount) {
                next.status = 'completed';
                next.finishedAt = now;
            }
            return next;
        });
        return taskChanged ? { ...task, stores: entries } : task;
    });

    tasks = tasks.map((task) => {
        let taskChanged = false;
        const entries = task.stores.map((entry) => {
            if (entry.status !== 'terminating' || entry.holdReview) return entry;
            taskChanged = true;
            changed = true;
            let products = entry.products;
            if (entry.reviewingCount > 0 && products.length < entry.planCount) {
                const store = stores.find((item) => item.id === entry.storeId);
                if (store) store.cumulativeListed += 1;
                const index = products.length;
                const poolIndex = (task.id.length + index * 3) % TITLE_POOL.length;
                products = [
                    ...products,
                    {
                        id: `${task.id}-${entry.storeId}-P${pad(index + 1)}`,
                        title: TITLE_POOL[poolIndex],
                        category: PRODUCT_CATEGORIES[poolIndex],
                        image: GOODS[(index + 2) % GOODS.length],
                        listedAt: now,
                        url: `https://www.dhgate.com/product/${task.id.toLowerCase()}-${entry.storeId.toLowerCase()}-${index + 1}.html`,
                    },
                ];
            }
            const reviewingCount = Math.max(0, entry.reviewingCount - 1);
            if (reviewingCount === 0) {
                return { ...entry, products, reviewingCount, status: 'terminated' as TaskStatus, finishedAt: now };
            }
            return { ...entry, products, reviewingCount };
        });
        return taskChanged ? { ...task, stores: entries } : task;
    });

    const busyStores = new Set<string>();
    tasks.forEach((task) => {
        task.stores.forEach((entry) => {
            if (entry.status === 'running' || entry.status === 'terminating') busyStores.add(entry.storeId);
        });
    });
    const promoted = new Set<string>();
    [...tasks]
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .forEach((task) => {
            task.stores.forEach((entry) => {
                if (entry.status !== 'queued' || busyStores.has(entry.storeId)) return;
                promoted.add(`${task.id}:${entry.storeId}`);
                busyStores.add(entry.storeId);
            });
        });
    if (promoted.size) {
        changed = true;
        tasks = tasks.map((task) => {
            if (!task.stores.some((entry) => promoted.has(`${task.id}:${entry.storeId}`))) return task;
            return {
                ...task,
                stores: task.stores.map((entry) =>
                    promoted.has(`${task.id}:${entry.storeId}`) ? { ...entry, status: 'running' as TaskStatus } : entry,
                ),
            };
        });
    }

    return changed ? { stores, tasks } : state;
}
