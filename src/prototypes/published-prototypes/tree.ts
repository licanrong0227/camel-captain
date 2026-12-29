export interface TreeFolder {
  title: string;
  children: TreeNode[];
}

export interface TreeLeaf {
  id: string;
  title: string;
}

export type TreeNode = TreeFolder | TreeLeaf;

export const PUBLISHED_TREE: TreeNode[] = [
  {
    "title": "供应商板块",
    "children": [
      {
        "id": "supplier-end",
        "title": "供应商系统 V1.0"
      },
      {
        "id": "supplier-end-copy",
        "title": "供应商系统 V2.0"
      }
    ]
  },
  {
    "title": "订单板块",
    "children": [
      {
        "id": "my-order-split-merge",
        "title": "我的订单 V1.0"
      },
      {
        "id": "my-order-split-merge-copy",
        "title": "我的订单 V2.0"
      },
      {
        "id": "my-order-split-merge-copy2",
        "title": "我的订单 V3.0"
      }
    ]
  },
  {
    "title": "采购模块",
    "children": [
      {
        "id": "purchase-order-tracking",
        "title": "采购模块 V1.0"
      },
      {
        "id": "purchase-order-tracking-copy",
        "title": "采购模块 V2.0"
      },
      {
        "id": "purchase-order-tracking-copy2",
        "title": "采购模块 V3.0"
      }
    ]
  },
  {
    "title": "骆驼队长 ERP",
    "children": [
      {
        "title": "前台",
        "children": [
          {
            "id": "help-center-copy",
            "title": "帮助中心"
          },
          {
            "id": "batch-image",
            "title": "批量美图-加水印"
          },
          {
            "id": "instant-consultation",
            "title": "即时咨询"
          },
          {
            "id": "auto-edit-dialog",
            "title": "批量编辑弹窗-主图置换"
          },
          {
            "id": "edit-product-dialog",
            "title": "编辑产品弹窗-详情"
          },
          {
            "id": "operation-log",
            "title": "报表-算力明细"
          },
          {
            "id": "order-detail-report",
            "title": "订单明细报表"
          },
          {
            "id": "personal-center-bi",
            "title": "购买权益弹窗-积分不足"
          },
          {
            "id": "personal-center-page",
            "title": "个人中心-算力明细"
          },
          {
            "id": "my-products",
            "title": "我的商品 - 全部商品"
          },
          {
            "id": "my-products-bi",
            "title": "我的商品 - 循环刊登"
          },
          {
            "id": "my-products-claim-exception",
            "title": "我的商品-认领异常"
          },
          {
            "id": "batch-image-white-bg",
            "title": "批量美图-停止处理"
          },
          {
            "id": "edit-product-dialog-media",
            "title": "编辑产品弹窗-主图拼图"
          },
          {
            "id": "main-image-collage",
            "title": "主图拼图"
          },
          {
            "id": "update-publish-dialog",
            "title": "更新发布弹窗-循环刊登策略"
          },
          {
            "id": "edit-product-dialog-related-template",
            "title": "编辑产品弹窗 - 新增关联产品模板"
          },
          {
            "id": "auto-edit-dialog-copy2",
            "title": "批量编辑弹窗 - 多项功能调整"
          },
          {
            "id": "my-order-batch-declare",
            "title": "我的订单 · 批处理申报信息弹窗 · 新增申报参数"
          },
          {
            "id": "ai-clone-dialog",
            "title": "我的商品 - AI克隆弹窗"
          },
          {
            "id": "my-products-batch-related-template",
            "title": "我的商品 - 批量关联产品模板"
          },
          {
            "id": "my-products-sync-online-dialog",
            "title": "我的商品 - 同步线上弹窗"
          },
          {
            "id": "help-center-full-text-search",
            "title": "帮助中心-搜索全文"
          },
          {
            "id": "image-workbench-watermark",
            "title": "图像工作台-水印"
          },
          {
            "id": "basic-config-pages",
            "title": "基础配置-渠道定价/上新价模板/店铺模板"
          },
          {
            "id": "batch-image-white-bg-copy",
            "title": "批量美图-多板块图片批量编辑"
          },
          {
            "id": "basic-config-pages-copy",
            "title": "基础配置-渠道定价/上新价模板/店铺模板"
          },
          {
            "id": "spec-value-template",
            "title": "规格值模板"
          },
          {
            "id": "shopify-integration",
            "title": "Shopify 对接"
          },
          {
            "id": "edit-product-dialog-v2",
            "title": "编辑产品弹窗"
          },
          {
            "id": "claim-exception-dialog",
            "title": "认领异常弹窗"
          },
          {
            "id": "claim-product-dialog",
            "title": "认领商品弹窗"
          },
          {
            "id": "update-publish-dialog-copy",
            "title": "刊登任务"
          },
          {
            "id": "task-manager-dialog",
            "title": "任务管理器弹窗"
          },
          {
            "id": "channel-settings-dialog",
            "title": "渠道设置弹窗"
          },
          {
            "id": "order-config-dialog",
            "title": "订单配置项弹窗"
          },
          {
            "id": "member-purchase-dialog",
            "title": "购买会员弹窗"
          },
          {
            "title": "首页及看板设计",
            "children": [
              {
                "id": "ad-link-board",
                "title": "广告看板 2"
              },
              {
                "id": "shop-dashboard",
                "title": "店铺看板融合广告数据"
              },
              {
                "id": "home-dashboard",
                "title": "首页融合店铺及广告数据"
              }
            ]
          },
          {
            "id": "member-center",
            "title": "个人中心 - 会员中心（我的权益 / 优惠券）"
          },
          {
            "id": "member-expire-dialog",
            "title": "会员到期提醒弹窗"
          },
          {
            "id": "new-arrival-price-dialog",
            "title": "新增上新价配置弹窗"
          },
          {
            "id": "product-collection",
            "title": "商品采集"
          },
          {
            "id": "sub-account-management",
            "title": "子账号管理"
          },
          {
            "title": "铺货",
            "children": [
              {
                "id": "distribution-management",
                "title": "铺货管理"
              },
              {
                "id": "ai-distribution",
                "title": "AI铺货"
              }
            ]
          },
          {
            "id": "template-image-editor",
            "title": "AI 图像编辑（新版）弹窗"
          },
          {
            "id": "super-export-dialog",
            "title": "超级导出弹窗"
          }
        ]
      },
      {
        "title": "后台",
        "children": [
          {
            "id": "help-center-admin-copy",
            "title": "帮助中心"
          },
          {
            "id": "help-center-admin-copy-copy",
            "title": "敏感词管理"
          },
          {
            "id": "ops-report-center",
            "title": "运营后台 · 会员报表"
          },
          {
            "id": "coupon-template-dialog",
            "title": "优惠券模板列表"
          },
          {
            "id": "reference-pricing-template",
            "title": "参考定价模板"
          },
          {
            "id": "prompt-management",
            "title": "提示词管理 - Admin管理系统"
          },
          {
            "id": "collage-config-admin",
            "title": "主图拼图配置"
          },
          {
            "id": "auto-distribution-admin",
            "title": "自动铺货 - 骆驼队长后台管理系统"
          }
        ]
      },
      {
        "id": "camel-captain-app",
        "title": "移动端"
      }
    ]
  },
  {
    "title": "骆驼 BI",
    "children": [
      {
        "id": "dhgate-compliance-check",
        "title": "敦煌网商品合规检测"
      }
    ]
  },
  {
    "title": "BAL",
    "children": [
      {
        "title": "敦煌商品合规检测",
        "children": [
          {
            "id": "dhgate-compliance-check-copy-copy",
            "title": "商品合规检测 第 1 版"
          },
          {
            "id": "dhgate-compliance-check-copy",
            "title": "商品合规检测 第 2 版"
          }
        ]
      }
    ]
  },
  {
    "title": "其他demo",
    "children": [
      {
        "id": "mood-recognition-erp",
        "title": "Mood recognition · ERP 发布页集成演示"
      },
      {
        "id": "mood-recognition-demo",
        "title": "Mood recognition · 情绪识别模型演示"
      },
      {
        "id": "animejs-demo",
        "title": "anime.js 动画实验室"
      }
    ]
  },
  {
    "title": "未分组",
    "children": [
      {
        "id": "dhgate-ad-report",
        "title": "广告看板（报表 / 广告）"
      }
    ]
  }
];
