import type { CollectionItem } from './types';

export interface DetailAttribute {
    name: string;
    value: string;
}

export interface DetailImage {
    hue: number;
    size: string;
}

export interface DetailSku {
    color: string;
    size: string;
    skuCode: string;
    stock: number;
    price: number;
    weight: string;
    hue: number;
}

export interface DetailSpecValue {
    label: string;
    hue?: number;
}

export interface DetailVideo {
    name: string;
    hue: number;
}

export interface DetailSizeChart {
    columns: string[];
    rows: { label: string; values: string[] }[];
}

export interface CollectedDetailData {
    itemCode: string;
    source: string;
    categoryId: string;
    categoryPath: string;
    attributes: DetailAttribute[];
    keywords: string[];
    shortDescription: string[];
    images: DetailImage[];
    videos: DetailVideo[];
    detailImages: DetailImage[];
    description: string;
    specs: { name: string; values: DetailSpecValue[] }[];
    skus: DetailSku[];
    sizeChart: DetailSizeChart;
    moq: string;
    priceRange: string;
    priceTiers: { qty: string; price: number }[];
    weight: string;
    packageSize: string;
    currency: string;
    language: string;
}

function hashText(text: string) {
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
        hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    }
    return hash;
}

const colorPool = ['黑色', '棕色', '米白', '酒红', '藏青', '卡其'];
const sizePool = ['小号', '中号', '大号'];
const attrNames = ['品牌', '材质', '适用人群', '风格', '季节', '产地', '闭合方式', '内部结构'];
const attrValuePools = [
    ['无品牌', 'YAKUDA', '自有品牌'],
    ['PU 皮革', '头层牛皮', '涤纶', '棉麻'],
    ['女性', '男性', '通用'],
    ['通勤', '复古', '休闲', '欧美'],
    ['春季', '夏季', '秋季', '四季'],
    ['中国', '广州', '浙江'],
    ['拉链', '磁扣', '纽扣'],
    ['主袋 + 内贴袋', '多层分隔', '单主袋'],
];

function buildSkuCode(productId: string | undefined, itemCode: string, index: number) {
    return `${productId || itemCode}-${String(index + 1).padStart(5, '0')}`;
}

function buildImages(hash: number, baseHue: number, count: number): DetailImage[] {
    return Array.from({ length: count }, (_, index) => ({
        hue: (baseHue + index * 16) % 360,
        size: `${760 + ((hash >>> index) % 180)}*${720 + ((hash >>> (index + 3)) % 160)}`,
    }));
}

const videoNames = ['商品360°展示.mp4', '细节实拍.mp4', '上身效果.mp4', '包装与附件.mp4'];

function buildVideos(hash: number, baseHue: number): DetailVideo[] {
    return [{ name: videoNames[hash % videoNames.length], hue: (baseHue + 22) % 360 }];
}

function buildSizeChart(category: string | undefined, hash: number): DetailSizeChart {
    if ((category || '').includes('箱包') || (category || '').includes('家居')) {
        const baseLength = 22 + (hash % 6);
        return {
            columns: ['尺码', '长 (CM)', '宽 (CM)', '高 (CM)', '肩带 (CM)'],
            rows: ['小号', '中号', '大号'].map((label, index) => ({
                label,
                values: [
                    String(baseLength + index * 4),
                    String(10 + (hash % 4) + index * 2),
                    String(16 + (hash % 5) + index * 2),
                    String(58 + (hash % 9) + index * 4),
                ],
            })),
        };
    }
    return {
        columns: ['尺码', '衣长 (CM)', '胸围 (CM)', '肩宽 (CM)', '袖长 (CM)'],
        rows: ['S', 'M', 'L', 'XL', 'XXL'].map((label, index) => ({
            label,
            values: [
                String(58 + index * 2 + (hash % 2)),
                String(92 + index * 4),
                String(38 + index * 2),
                String(20 + index),
            ],
        })),
    };
}

const categoryPathMap: Record<string, string> = {
    箱包: '鞋包配饰 > 箱包 > 女包',
    女装: '服饰 > 女装 > 连衣裙',
    男装: '服饰 > 男装 > 外套',
    鞋靴: '鞋包配饰 > 鞋靴 > 休闲鞋',
    家居生活: '家居 > 家居饰品',
    美妆个护: '美妆 > 面部护理',
    '3C数码': '数码 > 手机配件',
    母婴用品: '母婴 > 童装',
    运动户外: '运动户外 > 运动鞋',
    珠宝饰品: '珠宝首饰 > 饰品',
};

export function buildCategoryPath(category?: string) {
    return categoryPathMap[category || ''] || `其他 > ${category || '商品'}`;
}

export interface CategoryOption {
    label: string;
    children?: CategoryOption[];
}

function buildCategoryOptions(): CategoryOption[] {
    const root: CategoryOption[] = [];
    Object.values(categoryPathMap).forEach((path) => {
        const parts = path.split(' > ');
        let level = root;
        parts.forEach((label, index) => {
            let node = level.find((item) => item.label === label);
            if (!node) {
                node = { label };
                level.push(node);
            }
            if (index < parts.length - 1) {
                if (!node.children) node.children = [];
                level = node.children;
            }
        });
    });
    return root;
}

export const categoryOptions: CategoryOption[] = buildCategoryOptions();

export function buildCollectedDetail(item: CollectionItem): CollectedDetailData {
    const hash = hashText(item.link);
    const baseHue = item.imageHue ?? hash % 360;
    const codeMatch = item.link.match(/(\d{8,})\.html/);
    const itemCode = codeMatch ? codeMatch[1] : String(1000000000 + (hash % 899999999));
    const basePrice = item.price || 19.9;
    const colors = colorPool.slice(0, 3 + (hash % 2));
    const skus: DetailSku[] = colors.flatMap((color, colorIndex) =>
        sizePool.map((size, sizeIndex) => ({
            color,
            size,
            skuCode: buildSkuCode(item.productId, itemCode, colorIndex * sizePool.length + sizeIndex),
            stock: 200 + ((hash >>> (colorIndex + sizeIndex)) % 46) * 100,
            price: Number((basePrice + colorIndex * 1.5 + sizeIndex * 0.8).toFixed(2)),
            weight: (0.03 + ((hash >>> 5) % 9) / 100).toFixed(3),
            hue: (baseHue + colorIndex * 24) % 360,
        })),
    );
    const attributes = attrNames.map((name, index) => ({
        name,
        value: attrValuePools[index][(hash >>> (index + 2)) % attrValuePools[index].length],
    }));
    const titleParts = item.title ? item.title.split(/[ ·/]+/).filter(Boolean) : [];
    const keywords = Array.from(
        new Set([...titleParts.slice(0, 3), item.category || '商品', '跨境', '一件代发']),
    ).slice(0, 6);
    const prices = skus.map((sku) => sku.price);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const midPrice = Number(((minPrice + maxPrice) / 2).toFixed(2));
    const categoryPath = buildCategoryPath(item.category);
    const shortDescription = [
        `采用${attributes[1].value}材质，${attributes[3].value}设计，${attributes[2].value}适用，适合日常通勤与出街。`,
        '多色多规格可选，支持一件代发，现货快速发出。',
        '做工细致，耐磨易打理，跨境热销款。',
    ];

    return {
        itemCode,
        source: '敦煌网',
        categoryId: String(20000 + (hash % 29999)),
        categoryPath,
        attributes,
        keywords,
        shortDescription,
        images: buildImages(hash, baseHue, 6),
        videos: buildVideos(hash, (baseHue + 10) % 360),
        detailImages: buildImages(hash >>> 3, (baseHue + 40) % 360, 4),
        description: `【产品卖点】${item.title || '敦煌采集商品'}，${attributes[2].value}适用，${attributes[3].value}风格，适合日常通勤与出街场景。\n【材质说明】${attributes[1].value}，做工细致，耐用易打理。\n【包装清单】主商品 × 1，防尘袋 × 1。`,
        specs: [
            {
                name: '颜色',
                values: colors.map((color, index) => ({
                    label: color,
                    hue: (baseHue + index * 24) % 360,
                })),
            },
            { name: '尺寸', values: sizePool.map((label) => ({ label })) },
        ],
        skus,
        sizeChart: buildSizeChart(item.category, hash),
        moq: '1 件',
        priceRange: `${minPrice} - ${maxPrice}`,
        priceTiers: [
            { qty: '1 件+', price: maxPrice },
            { qty: '5 件+', price: midPrice },
            { qty: '18 件+', price: minPrice },
        ],
        weight: `${(0.2 + (hash % 90) / 100).toFixed(2)} KG`,
        packageSize: `${30 + (hash % 30)} × ${20 + (hash % 15)} × ${8 + (hash % 10)} CM`,
        currency: 'USD',
        language: '英语',
    };
}
