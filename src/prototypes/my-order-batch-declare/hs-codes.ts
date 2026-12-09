export type HsLevel = 'section' | 'chapter' | 'heading' | 'subheading';

export type HsTreeNode = {
  id: string;
  code: string;
  label: string;
  level: HsLevel;
  children: HsTreeNode[];
};

export type HsCode = {
  code: string;
  nameCn: string;
  nameEn: string;
  description: string;
  status: 'valid' | 'expired';
  updatedAt: string;
  unit: string;
  exportRate: string;
  exportRebate: string;
  exportTempRate: string;
  importTempRate: string;
  vatRate: string;
  mfnRate: string;
  importGeneralRate: string;
  consumptionRate: string;
  regulatory: string;
  inspection: string;
  elements: string[];
  ciq: { code: string; name: string }[];
  aliases: string[];
  sectionId: string;
  chapterId: string;
  headingId: string;
  subheadingId: string;
};

type TreeSeed = {
  id: string;
  label: string;
  chapters: {
    id: string;
    label: string;
    headings: {
      id: string;
      label: string;
      subheadings: { id: string; label: string }[];
    }[];
  }[];
};

const TREE_SEED: TreeSeed[] = [
  {
    id: 'sec-6',
    label: '第6类 化学工业及其相关工业的产品',
    chapters: [
      {
        id: '33',
        label: '33 精油及香膏；芳香料制品及化妆盥洗品',
        headings: [
          {
            id: '3304',
            label: '3304 美容品或化妆品及护肤品',
            subheadings: [{ id: '330499', label: '330499 其他美容品或化妆品' }],
          },
        ],
      },
    ],
  },
  {
    id: 'sec-7',
    label: '第7类 塑料及其制品；橡胶及其制品',
    chapters: [
      {
        id: '39',
        label: '39 塑料及其制品',
        headings: [
          {
            id: '3926',
            label: '3926 其他塑料制品',
            subheadings: [
              { id: '392620', label: '392620 塑料制衣服及衣着附件' },
              { id: '392690', label: '392690 其他塑料制品' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'sec-8',
    label: '第8类 生皮、皮革、毛皮及其制品；旅行用品、手提包及类似容器',
    chapters: [
      {
        id: '42',
        label: '42 皮革制品；鞍具及挽具；旅行用品、手提包及类似容器',
        headings: [
          {
            id: '4202',
            label: '4202 衣箱、手提包、钱包及类似容器',
            subheadings: [
              { id: '420211', label: '420211 以皮革或再生皮革作面的衣箱等' },
              { id: '420212', label: '420212 以塑料或纺织材料作面的衣箱等' },
              { id: '420221', label: '420221 以皮革或再生皮革作面的手提包' },
              { id: '420222', label: '420222 以塑料片或纺织材料作面的手提包' },
              { id: '420229', label: '420229 以钢纸或纸板作面的手提包' },
              { id: '420231', label: '420231 以皮革或再生皮革作面的钱包等' },
              { id: '420232', label: '420232 以塑料片或纺织材料作面的钱包等' },
              { id: '420291', label: '420291 以皮革或再生皮革作面的其他容器' },
              { id: '420292', label: '420292 以塑料片或纺织材料作面的其他容器' },
              { id: '420299', label: '420299 其他材料制容器' },
            ],
          },
        ],
      },
      {
        id: '43',
        label: '43 毛皮、人造毛皮及其制品',
        headings: [
          {
            id: '4303',
            label: '4303 毛皮服装、衣着附件及其他毛皮制品',
            subheadings: [
              { id: '430310', label: '430310 毛皮服装及衣着附件' },
              { id: '430390', label: '430390 其他毛皮制品' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'sec-11',
    label: '第11类 纺织原料及纺织制品',
    chapters: [
      {
        id: '61',
        label: '61 针织或钩编的服装及衣着附件',
        headings: [
          {
            id: '6110',
            label: '6110 针织或钩编的套头衫、开襟衫、背心及类似品',
            subheadings: [
              { id: '611020', label: '611020 棉制' },
              { id: '611030', label: '611030 化纤制' },
              { id: '611090', label: '611090 其他纺织材料制' },
            ],
          },
          {
            id: '6109',
            label: '6109 针织或钩编的T恤衫、汗衫及其他背心',
            subheadings: [{ id: '610910', label: '610910 棉制' }],
          },
          {
            id: '6115',
            label: '6115 针织或钩编的短袜、长袜及其他袜类',
            subheadings: [{ id: '611595', label: '611595 棉制' }],
          },
        ],
      },
      {
        id: '62',
        label: '62 非针织或非钩编的服装及衣着附件',
        headings: [
          {
            id: '6203',
            label: '6203 男式西服套装、便服套装、上衣、长裤等',
            subheadings: [
              { id: '620332', label: '620332 棉制上衣' },
              { id: '620342', label: '620342 棉制长裤、马裤' },
              { id: '620343', label: '620343 合成纤维制长裤、马裤' },
            ],
          },
          {
            id: '6204',
            label: '6204 女式西服套装、连衣裙、裙子、长裤等',
            subheadings: [
              { id: '620442', label: '620442 棉制连衣裙' },
              { id: '620462', label: '620462 棉制长裤、马裤' },
            ],
          },
          {
            id: '6205',
            label: '6205 男式衬衫',
            subheadings: [{ id: '620520', label: '620520 棉制' }],
          },
          {
            id: '6206',
            label: '6206 女式衬衫、罩衫、衬衫式上衣等',
            subheadings: [{ id: '620630', label: '620630 棉制' }],
          },
        ],
      },
      {
        id: '63',
        label: '63 其他纺织制成品；成套物品；旧衣着及旧纺织品',
        headings: [
          {
            id: '6302',
            label: '6302 床上、餐桌、盥洗及厨房用织物制品',
            subheadings: [{ id: '630221', label: '630221 棉制印花床单' }],
          },
          {
            id: '6307',
            label: '6307 其他纺织制成品',
            subheadings: [{ id: '630790', label: '630790 其他' }],
          },
        ],
      },
    ],
  },
  {
    id: 'sec-12',
    label: '第12类 鞋帽伞杖鞭及其零件；已加工的羽毛及其制品；人造花',
    chapters: [
      {
        id: '64',
        label: '64 鞋靴、护腿和类似品及其零件',
        headings: [
          {
            id: '6402',
            label: '6402 橡胶或塑料制外底及鞋面的其他鞋靴',
            subheadings: [
              { id: '640291', label: '640291 过踝' },
              { id: '640299', label: '640299 其他' },
            ],
          },
          {
            id: '6403',
            label: '6403 橡胶、塑料、皮革或再生皮革制外底及皮革制鞋面的鞋靴',
            subheadings: [
              { id: '640391', label: '640391 过踝' },
              { id: '640399', label: '640399 其他' },
            ],
          },
          {
            id: '6404',
            label: '6404 纺织材料制鞋面的鞋靴',
            subheadings: [{ id: '640419', label: '640419 其他' }],
          },
        ],
      },
      {
        id: '65',
        label: '65 帽类及其零件',
        headings: [
          {
            id: '6505',
            label: '6505 针织或钩编的帽类，或用花边、毡呢等制成的帽类',
            subheadings: [{ id: '650500', label: '650500 其他' }],
          },
        ],
      },
    ],
  },
  {
    id: 'sec-14',
    label: '第14类 天然或养殖珍珠、宝石、贵金属及其制品；仿首饰；硬币',
    chapters: [
      {
        id: '71',
        label: '71 天然或养殖珍珠、宝石或半宝石、贵金属及其制品；仿首饰',
        headings: [
          {
            id: '7113',
            label: '7113 贵金属或包贵金属制的首饰及其零件',
            subheadings: [{ id: '711319', label: '711319 其他贵金属制' }],
          },
          {
            id: '7117',
            label: '7117 仿首饰',
            subheadings: [
              { id: '711719', label: '711719 贱金属制' },
              { id: '711790', label: '711790 其他材料制' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'sec-16',
    label: '第16类 机器、机械器具、电气设备及其零件',
    chapters: [
      {
        id: '84',
        label: '84 核反应堆、锅炉、机器、机械器具及其零件',
        headings: [
          {
            id: '8471',
            label: '8471 自动数据处理设备及其部件',
            subheadings: [{ id: '847130', label: '847130 便携式自动数据处理设备' }],
          },
        ],
      },
      {
        id: '85',
        label: '85 电机、电气设备及其零件；录音机及放声机',
        headings: [
          {
            id: '8504',
            label: '8504 变压器、静止式变流器及电感器',
            subheadings: [{ id: '850440', label: '850440 静止式变流器' }],
          },
          {
            id: '8517',
            label: '8517 电话机及网络通信设备',
            subheadings: [
              { id: '851713', label: '851713 智能手机' },
              { id: '851762', label: '851762 其他通信设备' },
            ],
          },
          {
            id: '8518',
            label: '8518 麦克风、扬声器、耳机及类似设备',
            subheadings: [{ id: '851830', label: '851830 耳机及送受话器' }],
          },
          {
            id: '8544',
            label: '8544 绝缘电线、电缆及其他绝缘电导体',
            subheadings: [{ id: '854442', label: '854442 额定电压≤80V' }],
          },
        ],
      },
    ],
  },
  {
    id: 'sec-18',
    label: '第18类 光学、照相、计量、检验、医疗仪器及设备；钟表；乐器',
    chapters: [
      {
        id: '90',
        label: '90 光学、照相、电影、计量、检验、医疗或外科用仪器及设备',
        headings: [
          {
            id: '9004',
            label: '9004 眼镜、护目镜及类似品',
            subheadings: [
              { id: '900410', label: '900410 太阳镜' },
              { id: '900490', label: '900490 其他眼镜' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'sec-20',
    label: '第20类 杂项制品',
    chapters: [
      {
        id: '95',
        label: '95 玩具、游戏品、运动用品及其零件、附件',
        headings: [
          {
            id: '9503',
            label: '9503 三轮车、踏板车、玩偶及其他玩具',
            subheadings: [{ id: '950300', label: '950300 其他玩具' }],
          },
        ],
      },
    ],
  },
];

export const HS_TREE: HsTreeNode[] = TREE_SEED.map((section) => ({
  id: section.id,
  code: section.label.slice(0, section.label.indexOf(' ')),
  label: section.label,
  level: 'section',
  children: section.chapters.map((chapter) => ({
    id: chapter.id,
    code: chapter.id,
    label: chapter.label,
    level: 'chapter',
    children: chapter.headings.map((heading) => ({
      id: heading.id,
      code: heading.id,
      label: heading.label,
      level: 'heading',
      children: heading.subheadings.map((sub) => ({
        id: sub.id,
        code: sub.id,
        label: sub.label,
        level: 'subheading',
        children: [],
      })),
    })),
  })),
}));

const SECTION_BY_CHAPTER: Record<string, string> = {
  '33': 'sec-6',
  '39': 'sec-7',
  '42': 'sec-8',
  '43': 'sec-8',
  '61': 'sec-11',
  '62': 'sec-11',
  '63': 'sec-11',
  '64': 'sec-12',
  '65': 'sec-12',
  '71': 'sec-14',
  '84': 'sec-16',
  '85': 'sec-16',
  '90': 'sec-18',
  '95': 'sec-20',
};

const DEFAULT_ELEMENTS = ['品牌类型', '出口享惠情况', '材质', '用途', '品牌（中文或外文名称）', '型号'];
const BAG_ELEMENTS = [
  '品牌类型',
  '出口享惠情况',
  '种类（手提包、晚宴包等）',
  '表面材质及成分含量（皮革、再生皮革、塑料、纺织物等）',
  '品牌（中文或外文名称）',
  '款号',
  'GTIN',
  'CAS',
  '其他',
];
const SHOE_ELEMENTS = [
  '品牌类型',
  '出口享惠情况',
  '鞋面材质',
  '鞋底材质',
  '款式（过踝、短筒等）',
  '品牌（中文或外文名称）',
  '货号',
];
const APPAREL_ELEMENTS = [
  '品牌类型',
  '出口享惠情况',
  '织造方法（针织、钩编、机织等）',
  '种类（套头衫、长裤、衬衫等）',
  '成分含量',
  '品牌（中文或外文名称）',
  '货号',
];

type CodeSeed = {
  code: string;
  nameCn: string;
  nameEn: string;
  description?: string;
  status?: 'valid' | 'expired';
  updatedAt?: string;
  unit?: string;
  exportRebate?: string;
  mfnRate?: string;
  importGeneralRate?: string;
  regulatory?: string;
  inspection?: string;
  elements?: string[];
  ciq?: { code: string; name: string }[];
  aliases?: string[];
};

function makeCode(seed: CodeSeed): HsCode {
  const chapterId = seed.code.slice(0, 2);
  return {
    code: seed.code,
    nameCn: seed.nameCn,
    nameEn: seed.nameEn,
    description: seed.description ?? '无',
    status: seed.status ?? 'valid',
    updatedAt: seed.updatedAt ?? '2026/10/28',
    unit: seed.unit ?? '千克/个',
    exportRate: '0%',
    exportRebate: seed.exportRebate ?? '13%',
    exportTempRate: '无',
    importTempRate: '无',
    vatRate: '13%',
    mfnRate: seed.mfnRate ?? '6%',
    importGeneralRate: seed.importGeneralRate ?? '100%',
    consumptionRate: '0%',
    regulatory: seed.regulatory ?? '无',
    inspection: seed.inspection ?? '无',
    elements: seed.elements ?? DEFAULT_ELEMENTS,
    ciq: seed.ciq ?? [{ code: `${seed.code}101`, name: `${seed.nameCn}（通用）` }],
    aliases: seed.aliases ?? [],
    sectionId: SECTION_BY_CHAPTER[chapterId] || 'sec-7',
    chapterId,
    headingId: seed.code.slice(0, 4),
    subheadingId: seed.code.slice(0, 6),
  };
}

export const HS_CODES: HsCode[] = [
  // 第6类 化学
  makeCode({
    code: '3304990010',
    nameCn: '防晒霜',
    nameEn: 'Sunscreen cream',
    unit: '千克',
    mfnRate: '6.5%',
    importGeneralRate: '150%',
    elements: ['品牌类型', '出口享惠情况', '用途', '包装规格', '品牌（中文或外文名称）', '货号'],
    aliases: ['护肤', '化妆品'],
  }),
  makeCode({
    code: '3304990029',
    nameCn: '其他护肤品',
    nameEn: 'Other skin care preparations',
    unit: '千克',
    mfnRate: '6.5%',
    importGeneralRate: '150%',
    elements: ['品牌类型', '出口享惠情况', '用途', '包装规格', '品牌（中文或外文名称）', '货号'],
    aliases: ['护肤', '面霜', '乳液'],
  }),
  makeCode({
    code: '3304990099',
    nameCn: '其他美容品或化妆品',
    nameEn: 'Other beauty or make-up preparations',
    unit: '千克',
    mfnRate: '6.5%',
    importGeneralRate: '150%',
    elements: ['品牌类型', '出口享惠情况', '用途', '包装规格', '品牌（中文或外文名称）', '货号'],
    aliases: ['彩妆', '化妆品'],
  }),

  // 第7类 塑料
  makeCode({
    code: '3926209000',
    nameCn: '其他塑料制衣服及衣着附件',
    nameEn: 'Other articles of apparel and clothing accessories of plastics',
    unit: '千克',
    mfnRate: '6.5%',
    importGeneralRate: '80%',
    elements: ['品牌类型', '出口享惠情况', '用途', '材质', '品牌（中文或外文名称）'],
    aliases: ['塑料手套', '雨衣'],
  }),
  makeCode({
    code: '3926901000',
    nameCn: '塑料制机器及仪器用零件',
    nameEn: 'Parts for machines and instruments of plastics',
    unit: '千克',
    mfnRate: '6.5%',
    importGeneralRate: '80%',
    elements: ['品牌类型', '出口享惠情况', '用途', '材质', '品牌（中文或外文名称）'],
  }),
  makeCode({
    code: '3926909090',
    nameCn: '其他塑料制品',
    nameEn: 'Other articles of plastics',
    unit: '千克',
    mfnRate: '6.5%',
    importGeneralRate: '80%',
    elements: ['品牌类型', '出口享惠情况', '用途', '材质', '品牌（中文或外文名称）'],
    aliases: ['塑料制品', '塑料配件'],
  }),

  // 第8类 皮革
  makeCode({
    code: '4202110090',
    nameCn: '其他以皮革或再生皮革作面的衣箱',
    nameEn: 'Other trunks and suitcases with outer surface of leather',
    elements: BAG_ELEMENTS,
    aliases: ['行李箱', '旅行箱', '皮箱'],
  }),
  makeCode({
    code: '4202129000',
    nameCn: '其他以塑料或纺织材料作面的衣箱、手提包等',
    nameEn: 'Other trunks, suitcases and handbags with outer surface of plastics or textile materials',
    description: '包括衣箱、提箱、小手袋、公文箱、书包及类似容器',
    elements: BAG_ELEMENTS,
    aliases: ['单肩包', '斜挎包', '手提包', '旅行包', '背包', '行李箱'],
  }),
  makeCode({
    code: '4202210090',
    nameCn: '其他以皮革或再生皮革作面的手提包',
    nameEn: 'Other handbags with outer surface of leather or composition leather',
    description: '不论是否有背带，包括无把手的',
    elements: BAG_ELEMENTS,
    aliases: ['单肩包', '斜挎包', '手提包', '手袋', '女士包', '真皮包'],
  }),
  makeCode({
    code: '4202220000',
    nameCn: '以塑料片或纺织材料作面的手提包',
    nameEn: 'Handbags with outer surface of plastic sheeting or textile materials',
    description: '不论是否有背带，包括无把手的',
    updatedAt: '2026/11/4',
    elements: BAG_ELEMENTS,
    ciq: [
      { code: '4202220000101', name: '以塑料片或纺织材料作面的手提包（儿童用包）' },
      { code: '4202220000102', name: '以塑料片或纺织材料作面的手提包（非儿童用包）' },
    ],
    aliases: ['单肩包', '斜挎包', '手提包', '托特包', '帆布包', '尼龙包'],
  }),
  makeCode({
    code: '4202220090',
    nameCn: '其他以塑料片或纺织材料作面的手提包',
    nameEn: 'Other handbags with outer surface of plastic sheeting or textile materials',
    status: 'expired',
    updatedAt: '2019/4/8',
    elements: BAG_ELEMENTS,
    aliases: ['单肩包', '斜挎包', '手提包'],
  }),
  makeCode({
    code: '4202290000',
    nameCn: '以钢纸或纸板作面的手提包',
    nameEn: 'Handbags with outer surface of vulcanised fibre or paperboard',
    elements: BAG_ELEMENTS,
    aliases: ['手提包', '纸板包'],
  }),
  makeCode({
    code: '4202310090',
    nameCn: '其他以皮革或再生皮革作面的钱包等',
    nameEn: 'Other wallets, purses and similar articles with outer surface of leather',
    unit: '千克/个',
    elements: BAG_ELEMENTS,
    aliases: ['钱包', '卡包', '零钱包'],
  }),
  makeCode({
    code: '4202320000',
    nameCn: '以塑料片或纺织材料作面的钱包等',
    nameEn: 'Wallets and similar articles with outer surface of plastic sheeting or textile materials',
    elements: BAG_ELEMENTS,
    aliases: ['钱包', '卡包', '零钱包'],
  }),
  makeCode({
    code: '4202910090',
    nameCn: '其他以皮革或再生皮革作面的其他容器',
    nameEn: 'Other containers with outer surface of leather or composition leather',
    elements: BAG_ELEMENTS,
    aliases: ['斜挎包', '腰包', '手袋'],
  }),
  makeCode({
    code: '4202920000',
    nameCn: '以塑料片或纺织材料作面的其他容器',
    nameEn: 'Other containers with outer surface of plastic sheeting or textile materials',
    elements: BAG_ELEMENTS,
    aliases: ['收纳包', '化妆包', '洗漱包'],
  }),
  makeCode({
    code: '4202990000',
    nameCn: '其他材料制容器',
    nameEn: 'Containers of other materials',
    elements: BAG_ELEMENTS,
    aliases: ['收纳包', '包装盒'],
  }),
  makeCode({
    code: '4303101090',
    nameCn: '其他毛皮服装',
    nameEn: 'Other articles of apparel of furskin',
    unit: '千克/件',
    mfnRate: '10%',
    importGeneralRate: '150%',
    regulatory: 'A,B',
    inspection: 'P,Q',
    elements: APPAREL_ELEMENTS,
    aliases: ['皮草', '毛皮外套'],
  }),
  makeCode({
    code: '4303900090',
    nameCn: '其他毛皮制品',
    nameEn: 'Other articles of furskin',
    mfnRate: '10%',
    importGeneralRate: '150%',
    elements: ['品牌类型', '出口享惠情况', '用途', '材质', '品牌（中文或外文名称）'],
    aliases: ['毛皮围巾', '皮草配件'],
  }),

  // 第11类 纺织服装
  makeCode({
    code: '6110200011',
    nameCn: '棉制针织或钩编男式套头衫',
    nameEn: "Men's pullovers, knitted or crocheted, of cotton",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['卫衣', '男士卫衣', '毛衣', '套头衫'],
  }),
  makeCode({
    code: '6110200090',
    nameCn: '其他棉制针织或钩编的套头衫、开襟衫、背心及类似品',
    nameEn: 'Other pullovers, cardigans, waistcoats and similar articles of cotton, knitted or crocheted',
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['卫衣', '男士卫衣', '套头衫', '连帽卫衣', '开衫', '背心'],
  }),
  makeCode({
    code: '6110300010',
    nameCn: '化纤制针织或钩编男式套头衫',
    nameEn: "Men's pullovers, knitted or crocheted, of man-made fibres",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['卫衣', '男士卫衣', '抓绒衣'],
  }),
  makeCode({
    code: '6110300090',
    nameCn: '其他化纤制针织或钩编的套头衫、开襟衫、背心及类似品',
    nameEn: 'Other pullovers, cardigans, waistcoats and similar articles of man-made fibres, knitted or crocheted',
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['卫衣', '男士卫衣', '套头衫', '连帽卫衣', '抓绒衣'],
  }),
  makeCode({
    code: '6110909000',
    nameCn: '其他纺织材料制针织或钩编的套头衫等',
    nameEn: 'Pullovers and similar articles of other textile materials, knitted or crocheted',
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['毛衣', '套头衫'],
  }),
  makeCode({
    code: '6109100022',
    nameCn: '棉制针织男式T恤衫',
    nameEn: "Men's T-shirts of cotton, knitted",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['T恤', '短袖', '打底衫'],
  }),
  makeCode({
    code: '6115950019',
    nameCn: '棉制针织袜',
    nameEn: 'Socks of cotton, knitted',
    unit: '千克/双',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['袜子', '短袜', '长袜'],
  }),
  makeCode({
    code: '6203320090',
    nameCn: '其他棉制男式上衣',
    nameEn: "Other men's jackets and blazers of cotton",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['西装', '外套', '夹克'],
  }),
  makeCode({
    code: '6203420090',
    nameCn: '其他棉制男式长裤、马裤',
    nameEn: "Other men's trousers and breeches of cotton",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['牛仔裤', '工装裤', '休闲裤', '男裤', '长裤'],
  }),
  makeCode({
    code: '6203439090',
    nameCn: '其他合成纤维制男式长裤、马裤',
    nameEn: "Other men's trousers and breeches of synthetic fibres",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['休闲裤', '运动裤', '男裤', '长裤'],
  }),
  makeCode({
    code: '6204420000',
    nameCn: '棉制女式连衣裙',
    nameEn: "Women's dresses of cotton",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['连衣裙', '裙子'],
  }),
  makeCode({
    code: '6204620090',
    nameCn: '其他棉制女式长裤、马裤',
    nameEn: "Other women's trousers and breeches of cotton",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['牛仔裤', '女裤', '休闲裤', '长裤'],
  }),
  makeCode({
    code: '6205200099',
    nameCn: '其他棉制男式衬衫',
    nameEn: "Other men's shirts of cotton",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['衬衫', '男衬衫'],
  }),
  makeCode({
    code: '6206300090',
    nameCn: '其他棉制女式衬衫',
    nameEn: "Other women's blouses and shirts of cotton",
    unit: '千克/件',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: APPAREL_ELEMENTS,
    aliases: ['衬衫', '女衬衫'],
  }),
  makeCode({
    code: '6302211000',
    nameCn: '棉制印花床单',
    nameEn: 'Printed bed sheets of cotton',
    unit: '千克',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: ['品牌类型', '出口享惠情况', '织造方法', '成分含量', '品牌（中文或外文名称）'],
    aliases: ['床单', '床上用品'],
  }),
  makeCode({
    code: '6307900090',
    nameCn: '其他纺织制成品',
    nameEn: 'Other made up textile articles',
    unit: '千克',
    mfnRate: '6%',
    importGeneralRate: '90%',
    elements: ['品牌类型', '出口享惠情况', '用途', '材质', '品牌（中文或外文名称）'],
    aliases: ['纺织制品', '布艺'],
  }),

  // 第12类 鞋帽
  makeCode({
    code: '6402910000',
    nameCn: '其他橡胶或塑料制过踝鞋靴',
    nameEn: 'Other footwear covering the ankle, with outer soles and uppers of rubber or plastics',
    unit: '千克/双',
    mfnRate: '10%',
    elements: SHOE_ELEMENTS,
    aliases: ['雨靴', '胶靴', '短靴'],
  }),
  makeCode({
    code: '6402992900',
    nameCn: '其他橡胶或塑料制外底及鞋面的鞋靴',
    nameEn: 'Other footwear with outer soles and uppers of rubber or plastics',
    unit: '千克/双',
    mfnRate: '10%',
    elements: SHOE_ELEMENTS,
    aliases: ['木屐', '凉拖', '拖鞋', '洞洞鞋', '凉鞋'],
  }),
  makeCode({
    code: '6403911190',
    nameCn: '其他皮革制外底及鞋面的过踝鞋靴',
    nameEn: 'Other footwear covering the ankle, with outer soles and uppers of leather',
    unit: '千克/双',
    mfnRate: '8%',
    elements: SHOE_ELEMENTS,
    aliases: ['靴子', '短靴', '马丁靴', '皮靴'],
  }),
  makeCode({
    code: '6403990090',
    nameCn: '其他皮革制外底及鞋面的鞋靴',
    nameEn: 'Other footwear with outer soles and uppers of leather',
    unit: '千克/双',
    mfnRate: '8%',
    elements: SHOE_ELEMENTS,
    aliases: ['正装鞋', '皮鞋', '乐福鞋', '男鞋', '女鞋'],
  }),
  makeCode({
    code: '6404191000',
    nameCn: '纺织材料制鞋面的拖鞋',
    nameEn: 'Slippers with uppers of textile materials',
    unit: '千克/双',
    mfnRate: '12%',
    elements: SHOE_ELEMENTS,
    aliases: ['木屐', '拖鞋', '凉拖'],
  }),
  makeCode({
    code: '6404199000',
    nameCn: '其他纺织材料制鞋面的鞋靴',
    nameEn: 'Other footwear with uppers of textile materials',
    unit: '千克/双',
    mfnRate: '12%',
    elements: SHOE_ELEMENTS,
    aliases: ['帆布鞋', '布鞋', '运动鞋'],
  }),
  makeCode({
    code: '6505009900',
    nameCn: '其他针织或钩编的帽类',
    nameEn: 'Other hats and headgear, knitted or crocheted',
    unit: '千克/个',
    mfnRate: '8%',
    elements: ['品牌类型', '出口享惠情况', '材质', '款式', '品牌（中文或外文名称）'],
    aliases: ['帽子', '针织帽', '棒球帽'],
  }),

  // 第14类 珠宝
  makeCode({
    code: '7113191900',
    nameCn: '其他贵金属制首饰',
    nameEn: 'Other articles of jewellery of precious metal',
    unit: '克',
    exportRebate: '0%',
    mfnRate: '8%',
    importGeneralRate: '130%',
    elements: ['品牌类型', '出口享惠情况', '材质', '种类', '品牌（中文或外文名称）'],
    aliases: ['首饰', '项链', '戒指'],
  }),
  makeCode({
    code: '7117190000',
    nameCn: '其他贱金属制仿首饰',
    nameEn: 'Other imitation jewellery of base metal',
    unit: '千克',
    mfnRate: '8%',
    importGeneralRate: '130%',
    elements: ['品牌类型', '出口享惠情况', '材质', '种类', '品牌（中文或外文名称）'],
    aliases: ['仿首饰', '耳环', '手链'],
  }),
  makeCode({
    code: '7117900000',
    nameCn: '其他材料制仿首饰',
    nameEn: 'Imitation jewellery of other materials',
    unit: '千克',
    mfnRate: '8%',
    importGeneralRate: '130%',
    elements: ['品牌类型', '出口享惠情况', '材质', '种类', '品牌（中文或外文名称）'],
    aliases: ['仿首饰', '发饰', '手链'],
  }),

  // 第16类 机电
  makeCode({
    code: '8471300000',
    nameCn: '便携式自动数据处理设备',
    nameEn: 'Portable automatic data processing machines',
    unit: '台',
    mfnRate: '0%',
    importGeneralRate: '30%',
    elements: ['品牌类型', '出口享惠情况', '用途', '品牌（中文或外文名称）', '型号'],
    aliases: ['笔记本电脑', '平板电脑', '电脑'],
  }),
  makeCode({
    code: '8504401990',
    nameCn: '其他稳压电源',
    nameEn: 'Other stabilized power supplies',
    unit: '个',
    mfnRate: '0%',
    importGeneralRate: '30%',
    elements: ['品牌类型', '出口享惠情况', '用途', '品牌（中文或外文名称）', '型号'],
    aliases: ['充电器', '电源适配器'],
  }),
  makeCode({
    code: '8517130000',
    nameCn: '智能手机',
    nameEn: 'Smartphones',
    unit: '台',
    mfnRate: '0%',
    importGeneralRate: '20%',
    elements: ['品牌类型', '出口享惠情况', '用途', '品牌（中文或外文名称）', '型号'],
    aliases: ['手机', '智能手机'],
  }),
  makeCode({
    code: '8517629900',
    nameCn: '其他接收、转换并发送或再生数据的设备',
    nameEn: 'Other machines for the reception, conversion and transmission or regeneration of data',
    unit: '台',
    mfnRate: '0%',
    importGeneralRate: '30%',
    elements: ['品牌类型', '出口享惠情况', '用途', '品牌（中文或外文名称）', '型号'],
    aliases: ['路由器', '交换机', '光猫'],
  }),
  makeCode({
    code: '8518300000',
    nameCn: '耳机及送受话器',
    nameEn: 'Headphones and earphones',
    unit: '个',
    mfnRate: '0%',
    importGeneralRate: '40%',
    elements: ['品牌类型', '出口享惠情况', '用途', '品牌（中文或外文名称）', '型号'],
    aliases: ['耳机', '蓝牙耳机', '头戴耳机'],
  }),
  makeCode({
    code: '8544422900',
    nameCn: '其他额定电压≤80V的电导体',
    nameEn: 'Other electric conductors, for a voltage not exceeding 80 V',
    unit: '千克',
    mfnRate: '0%',
    importGeneralRate: '50%',
    elements: ['品牌类型', '出口享惠情况', '用途', '额定电压', '品牌（中文或外文名称）'],
    aliases: ['数据线', '充电线', '线缆'],
  }),

  // 第18类 光学
  makeCode({
    code: '9004100000',
    nameCn: '太阳镜',
    nameEn: 'Sunglasses',
    unit: '个',
    mfnRate: '6%',
    elements: ['品牌类型', '出口享惠情况', '镜片材质', '镜架材质', '品牌（中文或外文名称）'],
    aliases: ['墨镜', '眼镜'],
  }),
  makeCode({
    code: '9004909000',
    nameCn: '其他眼镜',
    nameEn: 'Other spectacles, goggles and the like',
    unit: '个',
    mfnRate: '6%',
    elements: ['品牌类型', '出口享惠情况', '镜片材质', '镜架材质', '品牌（中文或外文名称）'],
    aliases: ['平光镜', '护目镜', '眼镜'],
  }),

  // 第20类 杂项
  makeCode({
    code: '9503002100',
    nameCn: '玩偶',
    nameEn: 'Dolls',
    unit: '千克/个',
    mfnRate: '0%',
    importGeneralRate: '80%',
    elements: ['品牌类型', '出口享惠情况', '种类', '材质', '品牌（中文或外文名称）'],
    aliases: ['娃娃', '毛绒玩具'],
  }),
  makeCode({
    code: '9503002900',
    nameCn: '玩具零件',
    nameEn: 'Parts and accessories of toys',
    unit: '千克',
    mfnRate: '0%',
    importGeneralRate: '80%',
    elements: ['品牌类型', '出口享惠情况', '用途', '材质', '品牌（中文或外文名称）'],
    aliases: ['玩具配件'],
  }),
  makeCode({
    code: '9503006000',
    nameCn: '智力玩具',
    nameEn: 'Puzzles and intelligence toys',
    unit: '千克/个',
    mfnRate: '0%',
    importGeneralRate: '80%',
    elements: ['品牌类型', '出口享惠情况', '种类', '材质', '品牌（中文或外文名称）'],
    aliases: ['拼图', '积木'],
  }),
  makeCode({
    code: '9503008900',
    nameCn: '其他玩具',
    nameEn: 'Other toys',
    unit: '千克/个',
    mfnRate: '0%',
    importGeneralRate: '80%',
    elements: ['品牌类型', '出口享惠情况', '种类', '材质', '品牌（中文或外文名称）'],
    aliases: ['玩具', '手办', '模型'],
  }),
];

const NODE_PATH = new Map<string, HsTreeNode[]>();

(function buildPathIndex(nodes: HsTreeNode[], trail: HsTreeNode[]) {
  nodes.forEach((node) => {
    const next = [...trail, node];
    NODE_PATH.set(node.id, next);
    buildPathIndex(node.children, next);
  });
})(HS_TREE, []);

export function getNode(id: string): HsTreeNode | undefined {
  return NODE_PATH.get(id)?.[NODE_PATH.get(id)!.length - 1];
}

export function getCodePath(code: HsCode): HsTreeNode[] {
  return NODE_PATH.get(code.subheadingId) ?? [];
}

export const HS_DATA_UPDATED_AT = '2026-12-07';
