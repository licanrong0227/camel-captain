import rawCatalog from './helpCatalog.json';

export type HelpAction = 'apply-image' | 'apply-weight' | 'apply-hs' | 'apply-brand' | 'run-compliance' | 'apply-all';

export interface HelpTable {
    headers: string[];
    rows: string[][];
}

export interface HelpCallout {
    type?: string;
    text: string;
}

export interface HelpContent {
    text?: string;
    table?: HelpTable;
    callout?: HelpCallout;
    h4?: string;
    h4intro?: string;
    table2?: HelpTable;
    h4_2?: string;
    h4_2intro?: string;
    list?: string[];
    h4_3?: string;
    h4_3intro?: string;
    h4_4?: string;
    h4_4intro?: string;
}

export interface DemoAction {
    label: string;
    action: HelpAction;
    note?: string;
}

export interface HelpRelated {
    label: string;
    sectionId: string;
}

export interface HelpSection {
    id: string;
    title: string;
    type?: string;
    content: HelpContent;
    demo?: boolean;
    actions?: DemoAction[];
    related?: HelpRelated[];
}

export interface HelpModule {
    id: string;
    name: string;
    icon?: string;
    sections: HelpSection[];
    demo?: boolean;
}

interface RawCatalog {
    meta: { title: string; subtitle: string; welcome: string; version?: string };
    modules: HelpModule[];
}

const RAW = rawCatalog as unknown as RawCatalog;

export const HEADER_HELP_SECTION = 'intro-flowchart';

const demoModule: HelpModule = {
    id: 'demo',
    name: '发布商品帮助（演示补充）',
    icon: '📦',
    demo: true,
    sections: [
        {
            id: 'demo-resources',
            title: '发布前资料准备清单',
            demo: true,
            content: {
                text: `<p>发布前先把以下资料备齐，能减少在发布环节被反复拦住。每一项都写明了去哪里获取。</p>
<h4>资料清单</h4>
<ul>
<li><strong>商品实拍图</strong>：主图 + 3 张细节图，白底或浅底，800×800。</li>
<li><strong>包裹称重记录</strong>：含包装、赠品，精确到 0.01kg。</li>
<li><strong>HS 编码</strong>：按材质与用途查询 6–10 位，并保留查询依据。</li>
<li><strong>品牌授权</strong>：商标注册证 + 品牌方或上级经销商授权书。</li>
<li><strong>合规自检</strong>：确认不涉及侵权、敏感词和类目禁限售。</li>
</ul>
<h4>去哪里获取</h4>
<p>供应商 / 品牌方：图片、称重、授权书；货代 / 报关行：HS 编码与申报价值；招商经理：缺资料时协助对接；平台帮助中心：模板与规范。</p>`,
                callout: {
                    type: 'info',
                    text: '本页为发布页演示补充内容；正式环境请以帮助中心最新说明为准。',
                },
            },
            actions: [
                { label: '一键填入推荐值（示例）', action: 'apply-all', note: '仅用于跑通演示，不会替代真实资料' },
            ],
            related: [
                { label: '单个商品编辑', sectionId: 'pr-8' },
                { label: '商品信息质量检测', sectionId: 'tl-4' },
            ],
        },
        {
            id: 'demo-image',
            title: '商品主图怎么拍 / 去哪里拿',
            demo: true,
            content: {
                text: `<p>主图会出现在店铺列表、广告和搜索结果里。优先使用供应商提供的白底实拍图；没有的话，用手机在纯色背景前拍摄也能过审。</p>
<h4>怎么做</h4>
<ol>
<li>背景：纯白或浅灰，画面里不要出现手、杂物和文字。</li>
<li>构图：商品占画面约 80%，四边留出安全距离。</li>
<li>尺寸：800×800 以上，正方形，单张不超过 5MB。</li>
<li>格式：JPG / PNG；不要加水印、边框和促销角标。</li>
</ol>
<h4>去哪里获取</h4>
<ul>
<li><strong>供应商白底图</strong>：向供货方索取原图，成本最低。</li>
<li><strong>手机拍摄</strong>：白墙或白纸作背景，白天靠窗拍摄，避免阴影。</li>
<li><strong>平台图片规范</strong>：帮助中心有主图规范与不合规示例。</li>
</ul>`,
                callout: {
                    type: 'warn',
                    text: '主图至少 1 张、最多 8 张；主图和详情图都不要出现品牌 logo 或侵权元素。',
                },
            },
            actions: [{ label: '使用示例主图（演示）', action: 'apply-image' }],
            related: [
                { label: '单个商品编辑', sectionId: 'pr-8' },
                { label: '商品信息质量检测', sectionId: 'tl-4' },
            ],
        },
        {
            id: 'demo-weight',
            title: '包裹重量怎么称 / 去哪里拿',
            demo: true,
            content: {
                text: `<p>重量直接影响国际运费。填错会被物流商补收费用，所以请填「含包装、含赠品」的实际重量。没有电子秤时，可以向供应商或货代要称重记录。</p>
<h4>怎么做</h4>
<ol>
<li>把商品、包装盒、填充物和赠品一起称。</li>
<li>单位用 kg，精确到 0.01kg；例如 450g 填 0.45。</li>
<li>多个 SKU 重量不同时，按最重的 SKU 填写。</li>
<li>拿不准时先填同类商品参考值，发布后再按物流账单校准。</li>
</ol>
<h4>去哪里获取</h4>
<ul>
<li><strong>供应商称重记录</strong>：让供货方拍一张秤面照片，最可靠。</li>
<li><strong>货代 / 物流商</strong>：常用渠道可以问货代要同类商品的计费重量。</li>
<li><strong>同类商品参考</strong>：平台同类商品详情页通常能看到物流重量。</li>
</ul>`,
                callout: {
                    type: 'info',
                    text: '宠物项圈类目常见重量约 0.45kg；本演示可先用推荐值跑通流程。',
                },
            },
            actions: [{ label: '填入 0.45kg（演示）', action: 'apply-weight' }],
            related: [
                { label: '物流商管理', sectionId: 'lg-1' },
                { label: '物流常见问题', sectionId: 'fq-4' },
            ],
        },
        {
            id: 'demo-hs',
            title: 'HS 编码怎么查 / 去哪里查',
            demo: true,
            content: {
                text: `<p>HS 编码是海关申报用的商品分类编码。按「材质 + 用途」定位，拿不准时先采用类目推荐值，并让货代或报关行确认。</p>
<h4>怎么做</h4>
<ol>
<li>先确认材质（皮革、织物、塑料等）和用途（宠物用品 / 箱包等）。</li>
<li>在海关税则或平台类目推荐里，找到对应的 6–10 位编码。</li>
<li>保存编码来源和查询截图，方便后续申报核对。</li>
<li>拿不准时不要空着，先填推荐值并备注待确认。</li>
</ol>
<h4>去哪里查</h4>
<ul>
<li><strong>海关税则查询</strong>：以海关公布的税则为准，按材质与用途检索。</li>
<li><strong>报关行 / 货代</strong>：首次出口的品类，建议直接让报关行确认。</li>
<li><strong>平台类目推荐</strong>：发布页会根据类目给出常用编码参考。</li>
</ul>`,
                callout: {
                    type: 'warn',
                    text: 'HS 编码填错可能导致清关延误或补税，正式发货前务必让报关行复核。',
                },
            },
            actions: [{ label: '采用推荐编码 4202.31.00（演示）', action: 'apply-hs' }],
            related: [{ label: '商品常见问题', sectionId: 'fq-1' }],
        },
        {
            id: 'demo-brand',
            title: '品牌授权怎么获取',
            demo: true,
            content: {
                text: `<p>没有品牌授权时，商品可能无法发布或被投诉下架。授权书通常由品牌方或上级经销商出具；自营品牌则准备商标注册证即可。</p>
<h4>怎么做</h4>
<ol>
<li>确认商标权属：自有品牌准备商标注册证。</li>
<li>向品牌方 / 上级经销商索取授权书，写清授权店铺与有效期。</li>
<li>上传授权书和商标注册证，等待平台审核。</li>
<li>审核通过前，不要用品牌关键词做主图和标题。</li>
</ol>
<h4>去哪里获取</h4>
<ul>
<li><strong>品牌方</strong>：直接联系品牌方市场或授权部门。</li>
<li><strong>招商经理</strong>：没有品牌方联系方式时，可以请招商经理协助对接。</li>
<li><strong>授权书模板</strong>：帮助中心可下载标准授权书模板。</li>
</ul>`,
                callout: {
                    type: 'info',
                    text: '授权书上的店铺名称要和当前店铺一致，否则审核会被驳回。',
                },
            },
            actions: [{ label: '标记为已授权（演示）', action: 'apply-brand' }],
            related: [
                { label: '店铺授权', sectionId: 'sy-4' },
                { label: '商品常见问题', sectionId: 'fq-1' },
            ],
        },
        {
            id: 'demo-compliance',
            title: '合规检测说明',
            demo: true,
            content: {
                text: `<p>发布前需要做一次合规检测，检查侵权风险、敏感词、类目禁限售和必要资质。检测在后台运行，通常 1–2 分钟出结果。</p>
<h4>怎么做</h4>
<ol>
<li>确认商品标题、描述和图片里没有品牌侵权和敏感词。</li>
<li>确认类目需要的资质已经上传（如检测报告、授权书）。</li>
<li>发起检测；检测期间可以继续编辑其他字段。</li>
<li>未通过时按原因逐项修改，再重新检测。</li>
</ol>
<h4>去哪里获取</h4>
<ul>
<li><strong>合规规则说明</strong>：帮助中心列出了各类目的禁限售清单。</li>
<li><strong>类目资质要求</strong>：在类目属性里可以查看该品类需要的资质。</li>
<li><strong>招商经理</strong>：对检测结果有疑问时，可以请招商经理复核。</li>
</ul>`,
                callout: {
                    type: 'info',
                    text: '合规检测不通过不会影响草稿保存，可以修改后重复检测。',
                },
            },
            actions: [{ label: '发起合规检测（演示）', action: 'run-compliance' }],
            related: [
                { label: '商品信息质量检测', sectionId: 'tl-4' },
                { label: '商品常见问题', sectionId: 'fq-1' },
            ],
        },
    ],
};

export const HELP_MODULES: HelpModule[] = [demoModule, ...RAW.modules];

export const HELP_META = RAW.meta;

export interface FlatSection extends HelpSection {
    moduleId: string;
    moduleName: string;
    moduleIcon: string;
    moduleDemo: boolean;
    index: number;
}

export const FLAT_SECTIONS: FlatSection[] = HELP_MODULES.flatMap((module, moduleIndex) => (
    module.sections.map((section) => ({
        ...section,
        moduleId: module.id,
        moduleName: module.name,
        moduleIcon: module.icon || '📄',
        moduleDemo: Boolean(module.demo),
        index: moduleIndex,
    }))
)).map((section, index) => ({ ...section, index }));

export const SECTION_MAP = new Map(FLAT_SECTIONS.map((section) => [section.id, section]));

export function getSection(id: string): FlatSection {
    return SECTION_MAP.get(id) || FLAT_SECTIONS[0];
}

export function getSectionModule(section: FlatSection): HelpModule {
    return HELP_MODULES.find((module) => module.id === section.moduleId) || HELP_MODULES[0];
}

export const FIELD_HELP: Record<string, { question: string; sectionId: string }> = {
    image: { question: '主图怎么拍？去哪里找？', sectionId: 'demo-image' },
    weight: { question: '包裹重量怎么称？', sectionId: 'demo-weight' },
    hs: { question: 'HS 编码去哪里查？', sectionId: 'demo-hs' },
    brand: { question: '品牌授权怎么获取？', sectionId: 'demo-brand' },
    compliance: { question: '合规检测怎么过？', sectionId: 'demo-compliance' },
};

export const RESOURCES_SECTION = 'demo-resources';

export const SECTION_LABEL: Record<string, string> = {
    basic: '基础信息',
    price: '价格与库存',
    media: '图片与视频',
    logistics: '物流与合规',
    check: '发布检查',
    resources: '发布资料',
    preview: '商品预览',
};

export const SECTION_HELP: Record<string, Array<{ question: string; sectionId: string }>> = {
    basic: [
        { question: '标题和类目怎么填？', sectionId: 'pr-8' },
        { question: '品牌授权怎么获取？', sectionId: 'demo-brand' },
        { question: '发布前资料准备清单', sectionId: 'demo-resources' },
    ],
    price: [
        { question: '售价和库存在哪里改？', sectionId: 'pr-8' },
        { question: '商品信息质量检测', sectionId: 'tl-4' },
        { question: '发布前资料准备清单', sectionId: 'demo-resources' },
    ],
    media: [
        { question: '主图怎么拍 / 去哪找？', sectionId: 'demo-image' },
        { question: '图片和 SKU 怎么编辑？', sectionId: 'pr-8' },
        { question: '商品信息质量检测', sectionId: 'tl-4' },
    ],
    logistics: [
        { question: '包裹重量怎么称？', sectionId: 'demo-weight' },
        { question: 'HS 编码去哪里查？', sectionId: 'demo-hs' },
        { question: '合规检测怎么过？', sectionId: 'demo-compliance' },
    ],
    resources: [
        { question: '发布前资料准备清单', sectionId: 'demo-resources' },
        { question: '包裹重量怎么称？', sectionId: 'demo-weight' },
        { question: 'HS 编码去哪里查？', sectionId: 'demo-hs' },
    ],
    preview: [
        { question: '主图怎么拍 / 去哪找？', sectionId: 'demo-image' },
        { question: '单个商品编辑', sectionId: 'pr-8' },
        { question: '发布前资料准备清单', sectionId: 'demo-resources' },
    ],
};

export function sectionTitle(id: string): string {
    return SECTION_MAP.get(id)?.title || id;
}

export function sanitizeHelpHtml(html: string): string {
    return html
        .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, '')
        .replace(/<(script|style|iframe|object|embed)[^>]*\/?>/gi, '')
        .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, '')
        .replace(/javascript:/gi, '');
}

export function stripHtml(html: string): string {
    return html
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim();
}

export function sectionSearchText(section: HelpSection): string {
    const content = section.content || {};
    return stripHtml([
        content.text,
        content.h4,
        content.h4intro,
        content.h4_2,
        content.h4_2intro,
        content.h4_3,
        content.h4_3intro,
        content.h4_4,
        content.h4_4intro,
        ...(content.list || []),
        ...(content.table ? content.table.rows.flat() : []),
        ...(content.table2 ? content.table2.rows.flat() : []),
        content.callout?.text || '',
    ].filter(Boolean).join(' '));
}
