// 由线上 5 个页面的「统一导出」弹窗实测数据生成（2026-12-24）
// 线上字段库：6 个来源共 161 个导出字段，所有页面共用同一套字段
// 2026-12-24 补充：对照采购单跟踪导出模板，在「采购单跟踪」来源新增商品成本、退款金额、运费退费、线上产品编码、SKU规格型号、采购源链接，共 167 个字段

export type ExportSourcePage =
  | 'my-products'
  | 'my-order'
  | 'procurement-logistics'
  | 'international'
  | 'report-order';

export interface ExportSourceGroup {
  title: string;
  fields: string[];
}

export interface ExportSourceDef {
  name: string;
  groups: ExportSourceGroup[];
}

export interface ExportFieldDef {
  key: string;
  source: string;
  group: string;
  name: string;
}

export interface ExportPageConfig {
  key: ExportSourcePage;
  pageName: string;
  primaryField: string;
  sourceOrder: string[];
}

export const EXPORT_SOURCES: ExportSourceDef[] = [
  {
    "name": "我的商品",
    "groups": [
      {
        "title": "",
        "fields": [
          "平台产品编码",
          "店铺名称",
          "产品主编号",
          "产品名称",
          "标记",
          "分组",
          "类目名称",
          "价格",
          "货币类型",
          "产品图像（首图）",
          "视频",
          "商品重量",
          "商品尺寸（长宽高CM）",
          "详情"
        ]
      }
    ]
  },
  {
    "name": "我的订单",
    "groups": [
      {
        "title": "基础信息",
        "fields": [
          "系统id",
          "店铺名称",
          "平台订单号",
          "系统状态",
          "平台状态",
          "标记",
          "店铺组别",
          "买家备注",
          "订单类型",
          "包裹号"
        ]
      },
      {
        "title": "产品信息",
        "fields": [
          "产品名称",
          "商品图片",
          "sku编码",
          "skuid",
          "sku规格型号",
          "售价",
          "数量",
          "线上产品编码",
          "本地配对",
          "采购源链接",
          "采购状态"
        ]
      },
      {
        "title": "买家信息",
        "fields": [
          "买家姓名",
          "买家国家",
          "买家省/州",
          "买家邮编"
        ]
      },
      {
        "title": "时间节点",
        "fields": [
          "创建时间",
          "付款时间",
          "审核时间",
          "采购时间",
          "单号时间",
          "发货时间",
          "出库时间",
          "上网时间",
          "截止时间",
          "发货剩余/发货超时间"
        ]
      },
      {
        "title": "预警/物流",
        "fields": [
          "采购预警",
          "上网状态",
          "轨迹断更",
          "买家自选物流",
          "物流商",
          "物流渠道",
          "国际运单号",
          "国内物流商",
          "采购订单号",
          "国内运单号"
        ]
      },
      {
        "title": "财务数据",
        "fields": [
          "销售额USD",
          "销售额CNY",
          "收入USD",
          "收入CNY",
          "利润USD",
          "利润率",
          "销售额利润率"
        ]
      }
    ]
  },
  {
    "name": "认领中心",
    "groups": [
      {
        "title": "产品信息",
        "fields": [
          "产品主编号",
          "产品名称",
          "产品图像",
          "产品图像（首图）",
          "视频"
        ]
      },
      {
        "title": "SKU信息",
        "fields": [
          "SKU编码",
          "SKU属性",
          "SKU售价",
          "SKU图像",
          "SKU库存",
          "SKU重量"
        ]
      },
      {
        "title": "采集信息",
        "fields": [
          "采集链接",
          "采集源",
          "类目名称",
          "自定义属性",
          "详情"
        ]
      },
      {
        "title": "属性",
        "fields": [
          "标签",
          "分组",
          "价格",
          "货币类型"
        ]
      }
    ]
  },
  {
    "name": "采购单跟踪",
    "groups": [
      {
        "title": "基础信息",
        "fields": [
          "采购单号",
          "平台订单号",
          "线上产品编码",
          "SKU规格型号",
          "平台订单状态",
          "平台订单标记",
          "备注"
        ]
      },
      {
        "title": "金额信息",
        "fields": [
          "采购总额",
          "商品成本",
          "采购运费",
          "退款金额",
          "运费退费",
          "付款状态"
        ]
      },
      {
        "title": "物流信息",
        "fields": [
          "国内运单号",
          "国内包裹状态",
          "国内跟踪信息",
          "国际运单号",
          "国际物流状态",
          "国际跟踪信息"
        ]
      },
      {
        "title": "采购信息",
        "fields": [
          "采购渠道",
          "采购源链接",
          "买手号",
          "采购账号",
          "供应商名称",
          "采购数量",
          "采购产品规格"
        ]
      },
      {
        "title": "时间节点",
        "fields": [
          "平台订单创建时间",
          "平台订单付款时间",
          "采购订单创建时间",
          "采购订单付款时间",
          "国内物流签收时间",
          "平台订单提交平台时间",
          "采购订单出库时间"
        ]
      },
      {
        "title": "出入库",
        "fields": [
          "入库状态",
          "入库数量",
          "出库状态",
          "出库数量",
          "出库备注"
        ]
      },
      {
        "title": "其他",
        "fields": [
          "平台产品图像"
        ]
      }
    ]
  },
  {
    "name": "订单明细报表",
    "groups": [
      {
        "title": "基础信息",
        "fields": [
          "系统ID",
          "订单号",
          "店铺名称",
          "订单状态",
          "订单标记"
        ]
      },
      {
        "title": "金额信息",
        "fields": [
          "销量",
          "订单金额",
          "实收金额",
          "佣金金额",
          "支付手续费",
          "采购成本",
          "物流成本"
        ]
      },
      {
        "title": "时间节点",
        "fields": [
          "下单时间"
        ]
      },
      {
        "title": "状态/物流",
        "fields": [
          "采购状态",
          "发货状态",
          "上网状态",
          "轨迹断更天数",
          "国际运单号",
          "国际物流状态",
          "采购订单号",
          "采购运单号",
          "国内包裹状态"
        ]
      }
    ]
  },
  {
    "name": "国际物流轨迹",
    "groups": [
      {
        "title": "",
        "fields": [
          "订单号",
          "运单号",
          "包裹号",
          "订单状态",
          "店铺",
          "产品图片",
          "国家地区",
          "收件人",
          "物流商",
          "物流渠道",
          "最新轨迹",
          "运输天数",
          "付款时间",
          "发货时间",
          "更新时间",
          "节点",
          "上网状态",
          "轨迹未更新天数",
          "计费重量KG",
          "计费RMB"
        ]
      }
    ]
  }
];

export const EXPORT_FIELDS: ExportFieldDef[] = EXPORT_SOURCES.flatMap((src) =>
  src.groups.flatMap((group) =>
    group.fields.map((name) => ({
      key: `${src.name}|${name}`,
      source: src.name,
      group: group.title,
      name,
    })),
  ),
);

export const EXPORT_FIELD_MAP: Record<string, ExportFieldDef> = EXPORT_FIELDS.reduce((acc, field) => {
  acc[field.key] = field;
  return acc;
}, {} as Record<string, ExportFieldDef>);

export const EXPORT_PAGE_CONFIGS: Record<ExportSourcePage, ExportPageConfig> = {
  'my-products': {
    key: 'my-products',
    pageName: '我的商品',
    primaryField: '产品主编号',
    sourceOrder: ["我的商品","我的订单","认领中心","采购单跟踪","订单明细报表","国际物流轨迹"],
  },
  'my-order': {
    key: 'my-order',
    pageName: '我的订单',
    primaryField: '平台订单号',
    sourceOrder: ["我的订单","认领中心","我的商品","采购单跟踪","订单明细报表","国际物流轨迹"],
  },
  'procurement-logistics': {
    key: 'procurement-logistics',
    pageName: '采购单跟踪',
    primaryField: '采购单号',
    sourceOrder: ["采购单跟踪","我的订单","认领中心","我的商品","订单明细报表","国际物流轨迹"],
  },
  'international': {
    key: 'international',
    pageName: '国际物流轨迹',
    primaryField: '运单号',
    sourceOrder: ["国际物流轨迹","我的订单","认领中心","我的商品","采购单跟踪","订单明细报表"],
  },
  'report-order': {
    key: 'report-order',
    pageName: '订单明细报表',
    primaryField: '订单号',
    sourceOrder: ["订单明细报表","我的订单","认领中心","我的商品","采购单跟踪","国际物流轨迹"],
  },
};

export const EXPORT_PAGE_KEYS: ExportSourcePage[] = ["my-products","my-order","procurement-logistics","international","report-order"];
export const TOTAL_EXPORT_FIELD_COUNT = EXPORT_FIELDS.length;

export function getExportPrimaryKey(page: ExportSourcePage): string {
  return `${EXPORT_PAGE_CONFIGS[page].pageName}|${EXPORT_PAGE_CONFIGS[page].primaryField}`;
}

export function getExportSource(name: string): ExportSourceDef | undefined {
  return EXPORT_SOURCES.find((src) => src.name === name);
}
