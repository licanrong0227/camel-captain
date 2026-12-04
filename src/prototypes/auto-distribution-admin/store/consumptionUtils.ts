import type { DistTenant } from './types';

export interface ShopGrantRecord {
    id: string;
    name: string;
    shopId: string;
    platform: string;
    grantedAt: string;
    status: 'granted' | 'revoked';
    revokedAt?: string;
    operator: string;
    publishedCount: number;
}

export interface ComputeConsumptionRecord {
    id: string;
    time: string;
    use: string;
    productName: string;
    productCode: string;
    amount: number;
    remark: string;
}

const platforms = ['Shopify', 'Amazon', 'TikTok Shop', '独立站', 'eBay'];
const products = [
    { name: '女士真皮单肩包', code: 'P10001' },
    { name: '轻便折叠旅行包', code: 'P10002' },
    { name: '大容量通勤托特包', code: 'P10003' },
    { name: '简约单肩斜挎包', code: 'P10004' },
    { name: '老花双肩包', code: 'P10005' },
    { name: '法式碎花连衣裙', code: 'P20001' },
    { name: '针织开衫两件套', code: 'P20002' },
    { name: '高腰阔腿裤', code: 'P20003' },
];

const computeUses = [
    { use: '图片抠图', remark: '批量美图 · 处理 1 张' },
    { use: '转白底', remark: '批量美图 · 处理 1 张' },
    { use: '消除笔', remark: '批量美图 · 处理 1 张' },
    { use: '去水印', remark: '批量美图 · 处理 1 张' },
    { use: '去水印Pro', remark: '批量美图 · 处理 1 张' },
    { use: 'AI标题生成', remark: 'AI 标题生成 · 生成 1 条' },
    { use: 'AI短描生成', remark: 'AI 短描生成 · 生成 1 条' },
    { use: 'AI关键词生成', remark: 'AI 关键词生成 · 生成 1 条' },
    { use: '图片翻译', remark: '图片翻译 · 翻译 1 张' },
    { use: '图片翻译Pro', remark: '图片翻译 · 翻译 1 张' },
    { use: 'AI视频生成', remark: 'AI 视频生成 · 生成 1 条' },
    { use: '合规检测', remark: '商品合规检测 · 检测 1 个' },
];

function hashText(text: string) {
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
        hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    }
    return hash;
}

function dateBefore(base: string, days: number, hours: number) {
    const date = new Date(base.replace(' ', 'T') + ':00');
    if (Number.isNaN(date.getTime())) return base;
    date.setDate(date.getDate() - days);
    date.setHours(date.getHours() - hours);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
        date.getMinutes(),
    )}`;
}

export function buildShopRecords(record: DistTenant): ShopGrantRecord[] {
    const hash = hashText(record.id);
    const base = record.approvedAt || record.createdAt;
    const activeCount = record.usedShops;
    const revokedCount = activeCount > 0 ? 1 + (hash % 2) : 0;
    const total = activeCount + revokedCount;
    const records: ShopGrantRecord[] = [];
    for (let index = 0; index < total; index += 1) {
        const platform = platforms[(hash + index) % platforms.length];
        const revoked = index >= activeCount;
        records.push({
            id: `${record.id}-S${index + 1}`,
            name: `${platform} 店 ${String(index + 1).padStart(2, '0')}`,
            shopId: `SH${String(100000 + ((hash >>> 3) % 800000) + index * 37).padStart(6, '0')}`,
            platform,
            grantedAt: dateBefore(base, total - index, (hash + index) % 12),
            status: revoked ? 'revoked' : 'granted',
            revokedAt: revoked ? dateBefore(base, 0, index) : undefined,
            operator: revoked ? 'admin' : '系统',
            publishedCount: revoked ? 0 : 30 + ((hash >>> (index + 2)) % 220),
        });
    }
    return records;
}

export function buildComputeRecords(record: DistTenant): ComputeConsumptionRecord[] {
    if (record.usedCompute <= 0) return [];
    const hash = hashText(record.id + record.tenantId);
    const base = record.approvedAt || record.createdAt;
    const count = Math.min(12, Math.max(4, Math.ceil(record.usedCompute / 900)));
    const weights = Array.from({ length: count }, (_, index) => count - index);
    const weightTotal = weights.reduce((sum, value) => sum + value, 0);
    let remainder = record.usedCompute;
    return weights.map((weight, index) => {
        const product = products[(hash + index) % products.length];
        const use = computeUses[(hash + index * 5) % computeUses.length];
        const amount = index === count - 1 ? remainder : Math.max(1, Math.floor((record.usedCompute * weight) / weightTotal));
        remainder -= amount;
        return {
            id: `${record.id}-C${index + 1}`,
            time: dateBefore(base, Math.floor(index / 3), (index * 5 + (hash % 6)) % 24),
            use: use.use,
            productName: product.name,
            productCode: product.code,
            amount,
            remark: use.remark,
        };
    });
}
