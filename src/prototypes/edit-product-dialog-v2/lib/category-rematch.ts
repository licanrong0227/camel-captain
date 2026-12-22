/**
 * 切换类目后的属性/规格重匹配（演示数据与合并规则，按需求口径实现）。
 */

export type RematchAttrOption = { en: string; cn?: string };

export type RematchAttrDef = {
  label: string;
  required?: boolean;
  value: string;
  kind?: 'select' | 'input' | 'tag';
  options: RematchAttrOption[];
};

const opt = (en: string, cn?: string): RematchAttrOption => ({ en, cn });

const brandOptions = [opt('No Brand', '无品牌'), opt('OEM'), opt('Unbranded')];
const materialOptions = [opt('PU'), opt('Canvas', '帆布'), opt('Genuine Leather', '真皮'), opt('Nylon', '尼龙'), opt('Polyester', '涤纶'), opt('Cotton', '棉')];
const patternOptions = [opt('Solid', '纯色'), opt('Plaid', '格纹'), opt('Floral', '印花'), opt('Letter', '字母')];
const styleOptions = [opt('Casual', '休闲'), opt('Fashion', '时尚'), opt('Vintage', '复古'), opt('Sports', '运动'), opt('Business', '商务')];
const colorOptions = [
  opt('Black', '黑色'),
  opt('Brown', '棕色'),
  opt('White', '白色'),
  opt('Khaki', '卡其色'),
  opt('Navy', '藏青色'),
  opt('Pink', '粉色'),
  opt('Blue', '蓝色'),
  opt('Grey', '灰色'),
];
const closureOptions = [opt('Zipper', '拉链'), opt('Magnetic', '磁扣'), opt('Buckle', '搭扣'), opt('Drawstring', '抽绳')];

const attrs = (
  label: string,
  options: RematchAttrOption[],
  extra?: { required?: boolean; kind?: RematchAttrDef['kind'] },
): RematchAttrDef => ({ label, value: '', options, ...extra });

const CATEGORY_TEMPLATES: Record<string, RematchAttrDef[]> = {
  箱包及箱包辅料: [
    attrs('Chinese Brand 国产品牌', brandOptions),
    attrs('Material 材质', materialOptions),
    attrs('Pattern 图案', patternOptions),
    attrs('Style 风格', styleOptions),
    attrs('Capacity 容量', [opt('Under 20L', '20L 以下'), opt('20-35L', '20-35L'), opt('Above 35L', '35L 以上')]),
    attrs('Closure 闭合方式', closureOptions),
    attrs('Applicable Scene 适用场景', [opt('Daily', '日常'), opt('Travel', '旅行'), opt('School', '上学'), opt('Office', '办公')], { kind: 'tag' }),
    attrs('Color 颜色分类', colorOptions, { kind: 'tag' }),
  ],
  服装: [
    attrs('Chinese Brand 国产品牌', brandOptions),
    attrs('Material 材质', materialOptions),
    attrs('Season 季节', [opt('Spring', '春季'), opt('Summer', '夏季'), opt('Autumn', '秋季'), opt('Winter', '冬季')], { kind: 'tag' }),
    attrs('Style 风格', styleOptions),
    attrs('Pattern 图案', patternOptions),
    attrs('Sleeve Length 袖长', [opt('Short Sleeve', '短袖'), opt('Long Sleeve', '长袖'), opt('Sleeveless', '无袖')]),
    attrs('Collar 领型', [opt('Round Neck', '圆领'), opt('V Neck', 'V 领'), opt('Hooded', '连帽'), opt('Stand Collar', '立领')]),
  ],
  鞋类及鞋类辅料: [
    attrs('Chinese Brand 国产品牌', brandOptions),
    attrs('Upper Material 鞋面材质', [opt('PU'), opt('Mesh', '网面'), opt('Canvas', '帆布'), opt('Genuine Leather', '真皮')]),
    attrs('Sole Material 鞋底材质', [opt('Rubber', '橡胶'), opt('EVA'), opt('TPR'), opt('Leather', '皮革')]),
    attrs('Style 风格', styleOptions),
    attrs('Closure 闭合方式', closureOptions),
    attrs('Applicable Crowd 适用人群', [opt('Men', '男'), opt('Women', '女'), opt('Unisex', '男女通用')], { kind: 'tag' }),
  ],
  运动与户外产品: [
    attrs('Chinese Brand 国产品牌', brandOptions),
    attrs('Material 材质', materialOptions),
    attrs('Style 风格', styleOptions),
    attrs('Applicable Scene 适用场景', [opt('Daily', '日常'), opt('Travel', '旅行'), opt('Fitness', '健身'), opt('Outdoor', '户外')], { kind: 'tag' }),
    attrs('Capacity 容量', [opt('Under 20L', '20L 以下'), opt('20-35L', '20-35L'), opt('Above 35L', '35L 以上')]),
  ],
};

const DEFAULT_TEMPLATE: RematchAttrDef[] = [
  attrs('Chinese Brand 国产品牌', brandOptions),
  attrs('Material 材质', materialOptions),
  attrs('Style 风格', styleOptions),
];

export const getCategoryTemplate = (topCategory: string): RematchAttrDef[] | null => {
  if (topCategory === '手机和手机附件') return null;
  return CATEGORY_TEMPLATES[topCategory] ?? DEFAULT_TEMPLATE;
};

export const SOURCE_ATTRIBUTES: { label: string; values: string[] }[] = [
  { label: 'Chinese Brand 国产品牌', values: ['No Brand'] },
  { label: 'Operation System 操作系统', values: ['Android'] },
  { label: 'RAM RAM', values: ['8GB'] },
  { label: 'ROM ROM', values: ['256GB'] },
  { label: 'Camera Pixels 摄像头像素', values: ['64MP'] },
  { label: 'Battery(mAh) 电池容量(毫安)', values: ['5000'] },
  { label: 'Feature 功能', values: ['Bluetooth', 'NFC'] },
  { label: 'Material 材质', values: ['PU'] },
  { label: 'Color 颜色分类', values: ['Black', 'Brown'] },
  { label: 'Model 型号', values: ['S26 Ultra'] },
];

export const SOURCE_SPECS = {
  color: ['Black', 'Brown', 'White', 'Navy'],
  option: ['AU 16+1TB', 'EU 8+256GB', 'US 8+256GB'],
};

const dedupeCI = (values: string[]) => {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export function rematchAttributes(params: {
  editedDefs: RematchAttrDef[];
  editedValues: Record<string, string[]>;
  editedInputs: Record<string, string>;
  oldTemplate: RematchAttrDef[];
  newTemplate: RematchAttrDef[];
  importFromSource: boolean;
}): { defs: RematchAttrDef[]; values: Record<string, string[]>; inputs: Record<string, string> } {
  const { editedDefs, editedValues, editedInputs, oldTemplate, newTemplate, importFromSource } = params;
  const oldLabels = new Set(oldTemplate.map((def) => def.label));
  const newByLabel = new Map(newTemplate.map((def) => [def.label, def]));

  type Entry = { label: string; values: string[]; edited: boolean; def?: RematchAttrDef };
  const entries = new Map<string, Entry>();
  editedDefs.forEach((def) => {
    const values = def.kind === 'input' ? [editedInputs[def.label] ?? ''] : editedValues[def.label] ?? [];
    entries.set(def.label, { label: def.label, values: values.filter(Boolean), edited: true, def });
  });
  if (importFromSource) {
    SOURCE_ATTRIBUTES.forEach((attr) => {
      const existing = entries.get(attr.label);
      if (existing) {
        existing.values = dedupeCI([...existing.values, ...attr.values]);
      } else {
        entries.set(attr.label, { label: attr.label, values: [...attr.values], edited: false });
      }
    });
  }

  const matchedByLabel = new Map<string, string[]>();
  entries.forEach((entry) => {
    const target = newByLabel.get(entry.label);
    if (!target) return;
    const allowed = target.options.map((option) => option.en.toLowerCase());
    matchedByLabel.set(
      target.label,
      dedupeCI(entry.values).filter(
        (value) => allowed.length === 0 || allowed.includes(value.toLowerCase()),
      ),
    );
  });

  const defs: RematchAttrDef[] = [];
  const values: Record<string, string[]> = {};
  const inputs: Record<string, string> = {};
  const customDefs: RematchAttrDef[] = [];

  newTemplate.forEach((def) => {
    defs.push({ ...def });
    const matched = matchedByLabel.get(def.label) ?? [];
    if (def.kind === 'input') {
      inputs[def.label] = matched[0] ?? '';
    } else if (matched.length) {
      values[def.label] = matched;
    }
  });

  entries.forEach((entry) => {
    if (newByLabel.has(entry.label)) return;
    const isEditedCustom = entry.edited && !oldLabels.has(entry.label);
    if (!isEditedCustom) return;
    const def =
      entry.def ?? ({ label: entry.label, value: '', kind: 'tag', options: [] } as RematchAttrDef);
    customDefs.push(def);
    if (def.kind === 'input') {
      inputs[def.label] = dedupeCI(entry.values)[0] ?? '';
    } else {
      values[def.label] = dedupeCI(entry.values);
    }
  });

  return { defs: [...defs, ...customDefs], values, inputs };
}

export function rematchSpecValues(params: {
  currentColor: string[];
  currentOption: string[];
  importFromSource: boolean;
  systemColors: string[];
}): { color: string[]; option: string[] } {
  const { currentColor, currentOption, importFromSource, systemColors } = params;
  if (!importFromSource) return { color: currentColor, option: currentOption };
  const colorMap = new Map(systemColors.map((name) => [name.toLowerCase(), name]));
  const color = dedupeCI([...currentColor, ...SOURCE_SPECS.color])
    .map((name) => colorMap.get(name.toLowerCase()))
    .filter((name): name is string => Boolean(name));
  const option = dedupeCI([...currentOption, ...SOURCE_SPECS.option]);
  return { color, option };
}
