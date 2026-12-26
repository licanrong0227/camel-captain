/**
 * @name 原型发布地址
 */

import React, { useMemo, useRef, useState } from 'react';
import './style.css';

interface PublishedPrototype {
  name: string;
  id: string;
  createdAt: string;
  updatedAt: string;
  url: string;
}

type SortKey = 'createdAt' | 'updatedAt';
type SortDir = 'asc' | 'desc';

const PUBLISHED_PROTOTYPES: PublishedPrototype[] = [
  {
    name: '采购模块 V2.0',
    id: 'purchase-order-tracking-copy',
    createdAt: '2026-12-26T13:04:04.723Z',
    updatedAt: '2026-12-26T13:04:04.723Z',
    url: 'https://licanrong0227.github.io/camel-captain/purchase-order-tracking-copy/',
  },
  {
    name: '我的订单 V2.0',
    id: 'my-order-split-merge-copy',
    createdAt: '2026-12-26T13:03:38.752Z',
    updatedAt: '2026-12-26T13:03:38.752Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-order-split-merge-copy/',
  },
  {
    name: '供应商系统 V2.0',
    id: 'supplier-end-copy',
    createdAt: '2026-12-26T13:03:09.917Z',
    updatedAt: '2026-12-26T13:03:09.917Z',
    url: 'https://licanrong0227.github.io/camel-captain/supplier-end-copy/',
  },
  {
    name: '超级导出弹窗',
    id: 'super-export-dialog',
    createdAt: '2026-12-24T13:01:22.918Z',
    updatedAt: '2026-12-24T13:01:22.918Z',
    url: 'https://licanrong0227.github.io/camel-captain/super-export-dialog/',
  },
  {
    name: '购买权益弹窗-积分不足',
    id: 'personal-center-bi',
    createdAt: '2026-09-30T02:29:45.824Z',
    updatedAt: '2026-12-22T13:06:34.769Z',
    url: 'https://licanrong0227.github.io/camel-captain/personal-center-bi/',
  },
  {
    name: '报表-算力明细',
    id: 'operation-log',
    createdAt: '2026-09-28T11:32:59.417Z',
    updatedAt: '2026-12-22T13:06:15.870Z',
    url: 'https://licanrong0227.github.io/camel-captain/operation-log/',
  },
  {
    name: '即时咨询',
    id: 'instant-consultation',
    createdAt: '2026-09-18T08:48:47.850Z',
    updatedAt: '2026-12-22T13:05:54.985Z',
    url: 'https://licanrong0227.github.io/camel-captain/instant-consultation/',
  },
  {
    name: '帮助中心（前台）',
    id: 'help-center-copy',
    createdAt: '2026-09-17T08:46:07.445Z',
    updatedAt: '2026-12-22T13:05:36.578Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-copy/',
  },
  {
    name: '图片模板编辑（AI 图像编辑新版弹窗）',
    id: 'template-image-editor',
    createdAt: '2026-12-22T13:05:12.146Z',
    updatedAt: '2026-12-22T13:05:12.146Z',
    url: 'https://licanrong0227.github.io/camel-captain/template-image-editor/',
  },
  {
    name: '供应商系统 V1.0',
    id: 'supplier-end',
    createdAt: '2026-12-22T13:04:50.677Z',
    updatedAt: '2026-12-26T13:02:43.455Z',
    url: 'https://licanrong0227.github.io/camel-captain/supplier-end/',
  },
  {
    name: '采购模块 V1.0',
    id: 'purchase-order-tracking',
    createdAt: '2026-12-22T13:04:22.513Z',
    updatedAt: '2026-12-25T13:03:01.186Z',
    url: 'https://licanrong0227.github.io/camel-captain/purchase-order-tracking/',
  },
  {
    name: '订单明细报表',
    id: 'order-detail-report',
    createdAt: '2026-12-22T13:04:03.610Z',
    updatedAt: '2026-12-22T13:04:03.610Z',
    url: 'https://licanrong0227.github.io/camel-captain/order-detail-report/',
  },
  {
    name: 'anime.js 动画实验室',
    id: 'animejs-demo',
    createdAt: '2026-12-22T13:03:47.153Z',
    updatedAt: '2026-12-22T13:03:47.153Z',
    url: 'https://licanrong0227.github.io/camel-captain/animejs-demo/',
  },
  {
    name: '我的订单 V1.0',
    id: 'my-order-split-merge',
    createdAt: '2026-12-19T10:11:03.742Z',
    updatedAt: '2026-12-26T09:20:00.795Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-order-split-merge/',
  },
  {
    name: '我的订单 · 批处理申报信息弹窗 · 新增申报参数',
    id: 'my-order-batch-declare',
    createdAt: '2026-10-19T10:27:40.425Z',
    updatedAt: '2026-12-22T13:03:07.843Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-order-batch-declare/',
  },
  {
    name: 'AI铺货',
    id: 'ai-distribution',
    createdAt: '2026-12-10T10:26:04.208Z',
    updatedAt: '2026-12-26T09:14:35.219Z',
    url: 'https://licanrong0227.github.io/camel-captain/ai-distribution/',
  },
  {
    name: '编辑产品弹窗 - 基本页签',
    id: 'edit-product-dialog-v2',
    createdAt: '2026-10-28T09:41:14.247Z',
    updatedAt: '2026-12-25T12:00:28.975Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog-v2/',
  },
  {
    name: '我的商品 - 全部商品',
    id: 'my-products',
    createdAt: '2026-11-21T09:15:38.686Z',
    updatedAt: '2026-12-22T08:43:02.578Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products/',
  },
  {
    name: '骆驼队长 App（移动端）',
    id: 'camel-captain-app',
    createdAt: '2026-11-17T10:27:18.292Z',
    updatedAt: '2026-12-26T06:06:26.521Z',
    url: 'https://licanrong0227.github.io/camel-captain/camel-captain-app/',
  },
  {
    name: '首页驾驶舱（店铺 + 广告）',
    id: 'home-dashboard',
    createdAt: '2026-11-06T08:00:21.222Z',
    updatedAt: '2026-12-26T06:06:05.235Z',
    url: 'https://licanrong0227.github.io/camel-captain/home-dashboard/',
  },
  {
    name: '商品采集',
    id: 'product-collection',
    createdAt: '2026-11-23T08:12:00.884Z',
    updatedAt: '2026-12-24T11:15:37.073Z',
    url: 'https://licanrong0227.github.io/camel-captain/product-collection/',
  },
  {
    name: '自动编辑弹窗 - 多模块批量编辑',
    id: 'auto-edit-dialog-copy2',
    createdAt: '2026-10-19T07:34:45.253Z',
    updatedAt: '2026-12-18T09:53:17.450Z',
    url: 'https://licanrong0227.github.io/camel-captain/auto-edit-dialog-copy2/',
  },
  {
    name: '认领商品弹窗',
    id: 'claim-product-dialog',
    createdAt: '2026-11-05T06:14:11.552Z',
    updatedAt: '2026-12-18T06:42:00.908Z',
    url: 'https://licanrong0227.github.io/camel-captain/claim-product-dialog/',
  },
  {
    name: '更新发布弹窗-循环刊登策略',
    id: 'update-publish-dialog',
    createdAt: '2026-10-15T08:53:01.479Z',
    updatedAt: '2026-12-18T06:33:31.081Z',
    url: 'https://licanrong0227.github.io/camel-captain/update-publish-dialog/',
  },
  {
    name: '主图拼图',
    id: 'main-image-collage',
    createdAt: '2026-11-19T07:39:25.078Z',
    updatedAt: '2026-12-18T03:06:02.988Z',
    url: 'https://licanrong0227.github.io/camel-captain/main-image-collage/',
  },
  {
    name: '批量美图 - 五种处理方式',
    id: 'batch-image-white-bg-copy',
    createdAt: '2026-10-23T02:39:47.448Z',
    updatedAt: '2026-12-18T03:05:28.699Z',
    url: 'https://licanrong0227.github.io/camel-captain/batch-image-white-bg-copy/',
  },
  {
    name: 'AI克隆弹窗 - 我的商品',
    id: 'ai-clone-dialog',
    createdAt: '2026-10-20T06:25:03.629Z',
    updatedAt: '2026-12-17T09:51:00.705Z',
    url: 'https://licanrong0227.github.io/camel-captain/ai-clone-dialog/',
  },
  {
    name: '任务管理器弹窗',
    id: 'task-manager-dialog',
    createdAt: '2026-11-12T03:25:22.442Z',
    updatedAt: '2026-12-17T07:50:32.470Z',
    url: 'https://licanrong0227.github.io/camel-captain/task-manager-dialog/',
  },
  {
    name: '订单配置项弹窗',
    id: 'order-config-dialog',
    createdAt: '2026-11-04T12:27:20.157Z',
    updatedAt: '2026-12-15T02:33:57.623Z',
    url: 'https://licanrong0227.github.io/camel-captain/order-config-dialog/',
  },
  {
    name: '个人中心 - 会员中心（我的权益 / 优惠券）',
    id: 'member-center',
    createdAt: '2026-11-19T08:22:27.107Z',
    updatedAt: '2026-12-12T07:56:25.150Z',
    url: 'https://licanrong0227.github.io/camel-captain/member-center/',
  },
  {
    name: '基础配置 - 尺码模板设置',
    id: 'basic-config-pages-copy',
    createdAt: '2026-12-09T03:11:46.868Z',
    updatedAt: '2026-12-12T07:10:58.333Z',
    url: 'https://licanrong0227.github.io/camel-captain/basic-config-pages-copy/',
  },
  {
    name: '自动铺货 - 租户与商品池',
    id: 'auto-distribution-admin',
    createdAt: '2026-12-09T03:11:37.172Z',
    updatedAt: '2026-12-26T13:02:17.319Z',
    url: 'https://licanrong0227.github.io/camel-captain/auto-distribution-admin/',
  },
  {
    name: '商品合规检测（第 1 版）',
    id: 'dhgate-compliance-check-copy-copy',
    createdAt: '2026-12-09T03:49:06.696Z',
    updatedAt: '2026-12-09T03:49:06.696Z',
    url: 'https://licanrong0227.github.io/camel-captain/dhgate-compliance-check-copy-copy/',
  },
  {
    name: '铺货管理',
    id: 'distribution-management',
    createdAt: '2026-12-09T03:13:33.018Z',
    updatedAt: '2026-12-09T03:31:01.839Z',
    url: 'https://licanrong0227.github.io/camel-captain/distribution-management/',
  },
  {
    name: '我的商品 - 认领异常',
    id: 'my-products-claim-exception',
    createdAt: '2026-12-09T03:14:23.449Z',
    updatedAt: '2026-12-09T03:14:23.449Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products-claim-exception/',
  },
  {
    name: 'Mood recognition · ERP 发布页集成演示',
    id: 'mood-recognition-erp',
    createdAt: '2026-12-09T03:14:09.956Z',
    updatedAt: '2026-12-09T03:14:09.956Z',
    url: 'https://licanrong0227.github.io/camel-captain/mood-recognition-erp/',
  },
  {
    name: 'Mood recognition · 模型资料',
    id: 'mood-recognition-demo',
    createdAt: '2026-12-09T03:13:59.774Z',
    updatedAt: '2026-12-09T03:13:59.774Z',
    url: 'https://licanrong0227.github.io/camel-captain/mood-recognition-demo/',
  },
  {
    name: '编辑产品弹窗 - 关联产品模板',
    id: 'edit-product-dialog-related-template',
    createdAt: '2026-12-09T03:13:45.418Z',
    updatedAt: '2026-12-09T03:13:45.418Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog-related-template/',
  },
  {
    name: '广告看板（链接产出）',
    id: 'ad-link-board',
    createdAt: '2026-12-09T03:11:26.519Z',
    updatedAt: '2026-12-09T03:11:26.519Z',
    url: 'https://licanrong0227.github.io/camel-captain/ad-link-board/',
  },
  {
    name: '子账号管理',
    id: 'sub-account-management',
    createdAt: '2026-11-26T07:22:15.947Z',
    updatedAt: '2026-12-08T10:06:30.675Z',
    url: 'https://licanrong0227.github.io/camel-captain/sub-account-management/',
  },
  {
    name: '帮助中心（后台）· 敏感词管理',
    id: 'help-center-admin-copy-copy',
    createdAt: '2026-10-23T09:02:23.522Z',
    updatedAt: '2026-12-08T09:52:34.295Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-admin-copy-copy/',
  },
  {
    name: '我的商品 - 批量关联产品模板',
    id: 'my-products-batch-related-template',
    createdAt: '2026-10-21T06:09:15.772Z',
    updatedAt: '2026-12-08T09:52:14.069Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products-batch-related-template/',
  },
  {
    name: '编辑产品弹窗-主图拼图',
    id: 'edit-product-dialog-media',
    createdAt: '2026-10-13T11:04:04.889Z',
    updatedAt: '2026-12-08T09:51:33.562Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog-media/',
  },
  {
    name: '个人中心-算力明细',
    id: 'personal-center-page',
    createdAt: '2026-09-30T08:51:07.486Z',
    updatedAt: '2026-12-08T09:50:10.299Z',
    url: 'https://licanrong0227.github.io/camel-captain/personal-center-page/',
  },
  {
    name: '会员到期提醒弹窗',
    id: 'member-expire-dialog',
    createdAt: '2026-12-02T09:09:52.569Z',
    updatedAt: '2026-12-02T09:09:52.569Z',
    url: 'https://licanrong0227.github.io/camel-captain/member-expire-dialog/',
  },
  {
    name: '主图拼图配置',
    id: 'collage-config-admin',
    createdAt: '2026-12-01T07:26:05.659Z',
    updatedAt: '2026-12-01T07:57:37.703Z',
    url: 'https://licanrong0227.github.io/camel-captain/collage-config-admin/',
  },
  {
    name: '提示词管理',
    id: 'prompt-management',
    createdAt: '2026-11-25T07:10:59.081Z',
    updatedAt: '2026-11-25T07:10:59.081Z',
    url: 'https://licanrong0227.github.io/camel-captain/prompt-management/',
  },
  {
    name: '新增上新价配置弹窗',
    id: 'new-arrival-price-dialog',
    createdAt: '2026-11-21T10:24:45.555Z',
    updatedAt: '2026-11-21T10:24:45.555Z',
    url: 'https://licanrong0227.github.io/camel-captain/new-arrival-price-dialog/',
  },
  {
    name: '参考定价模板',
    id: 'reference-pricing-template',
    createdAt: '2026-11-21T10:24:35.741Z',
    updatedAt: '2026-11-21T10:24:35.741Z',
    url: 'https://licanrong0227.github.io/camel-captain/reference-pricing-template/',
  },
  {
    name: 'Shopify 对接',
    id: 'shopify-integration',
    createdAt: '2026-10-23T07:13:08.232Z',
    updatedAt: '2026-11-21T10:19:10.919Z',
    url: 'https://licanrong0227.github.io/camel-captain/shopify-integration/',
  },
  {
    name: '优惠券模板列表',
    id: 'coupon-template-dialog',
    createdAt: '2026-11-19T08:21:07.402Z',
    updatedAt: '2026-11-20T09:32:08.385Z',
    url: 'https://licanrong0227.github.io/camel-captain/coupon-template-dialog/',
  },
  {
    name: '购买会员弹窗',
    id: 'member-purchase-dialog',
    createdAt: '2026-11-19T03:42:32.220Z',
    updatedAt: '2026-11-19T03:42:32.220Z',
    url: 'https://licanrong0227.github.io/camel-captain/member-purchase-dialog/',
  },
  {
    name: '更新发布弹窗 - 发布记录',
    id: 'update-publish-dialog-copy',
    createdAt: '2026-11-02T11:31:55.367Z',
    updatedAt: '2026-11-11T02:20:56.995Z',
    url: 'https://licanrong0227.github.io/camel-captain/update-publish-dialog-copy/',
  },
  {
    name: '我的商品 - 同步线上弹窗',
    id: 'my-products-sync-online-dialog',
    createdAt: '2026-11-06T09:24:25.366Z',
    updatedAt: '2026-11-09T01:42:34.541Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products-sync-online-dialog/',
  },
  {
    name: '运营后台 · 商品报表',
    id: 'ops-report-center',
    createdAt: '2026-11-05T08:29:15.847Z',
    updatedAt: '2026-11-05T08:29:15.847Z',
    url: 'https://licanrong0227.github.io/camel-captain/ops-report-center/',
  },
  {
    name: '敦煌网商品合规检测 · 商品信息视图与场景演示',
    id: 'dhgate-compliance-check-copy',
    createdAt: '2026-10-27T08:10:15.092Z',
    updatedAt: '2026-11-04T06:05:02.972Z',
    url: 'https://licanrong0227.github.io/camel-captain/dhgate-compliance-check-copy/',
  },
  {
    name: '渠道设置弹窗',
    id: 'channel-settings-dialog',
    createdAt: '2026-11-03T07:10:58.225Z',
    updatedAt: '2026-11-03T09:44:30.096Z',
    url: 'https://licanrong0227.github.io/camel-captain/channel-settings-dialog/',
  },
  {
    name: '基础配置-渠道定价/上新价模板/店铺模板',
    id: 'basic-config-pages',
    createdAt: '2026-10-22T06:48:06.367Z',
    updatedAt: '2026-11-03T02:19:13.283Z',
    url: 'https://licanrong0227.github.io/camel-captain/basic-config-pages/',
  },
  {
    name: '店铺看板',
    id: 'shop-dashboard',
    createdAt: '2026-10-30T10:25:30.284Z',
    updatedAt: '2026-10-31T02:41:49.862Z',
    url: 'https://licanrong0227.github.io/camel-captain/shop-dashboard/',
  },
  {
    name: '认领异常弹窗',
    id: 'claim-exception-dialog',
    createdAt: '2026-10-29T08:41:36.061Z',
    updatedAt: '2026-10-29T08:42:16.835Z',
    url: 'https://licanrong0227.github.io/camel-captain/claim-exception-dialog/',
  },
  {
    name: '广告看板（报表 / 广告）',
    id: 'dhgate-ad-report',
    createdAt: '2026-10-28T07:30:25.521Z',
    updatedAt: '2026-10-28T07:30:25.521Z',
    url: 'https://licanrong0227.github.io/camel-captain/dhgate-ad-report/',
  },
  {
    name: '规格值模板（批量添加规格值）',
    id: 'spec-value-template',
    createdAt: '2026-10-24T02:43:24.430Z',
    updatedAt: '2026-10-26T06:30:15.991Z',
    url: 'https://licanrong0227.github.io/camel-captain/spec-value-template/',
  },
  {
    name: '帮助中心 - 全文搜索',
    id: 'help-center-full-text-search',
    createdAt: '2026-10-21T06:43:31.138Z',
    updatedAt: '2026-10-22T06:06:55.521Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-full-text-search/',
  },
  {
    name: '图像工作台-水印',
    id: 'image-workbench-watermark',
    createdAt: '2026-10-21T10:55:35.662Z',
    updatedAt: '2026-10-21T10:55:35.662Z',
    url: 'https://licanrong0227.github.io/camel-captain/image-workbench-watermark/',
  },
  {
    name: '批量编辑弹窗-主图置换',
    id: 'auto-edit-dialog',
    createdAt: '2026-09-28T06:17:00.349Z',
    updatedAt: '2026-10-17T08:27:58.320Z',
    url: 'https://licanrong0227.github.io/camel-captain/auto-edit-dialog/',
  },
  {
    name: '敦煌网商品合规检测',
    id: 'dhgate-compliance-check',
    createdAt: '2026-10-14T02:53:45.002Z',
    updatedAt: '2026-10-17T08:07:44.140Z',
    url: 'https://licanrong0227.github.io/camel-captain/dhgate-compliance-check/',
  },
  {
    name: '批量美图-停止处理',
    id: 'batch-image-white-bg',
    createdAt: '2026-10-13T08:35:35.884Z',
    updatedAt: '2026-10-17T06:36:00.305Z',
    url: 'https://licanrong0227.github.io/camel-captain/batch-image-white-bg/',
  },
  {
    name: '我的商品 - 循环刊登',
    id: 'my-products-bi',
    createdAt: '2026-10-10T09:12:42.585Z',
    updatedAt: '2026-10-13T08:58:11.794Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products-bi/',
  },
  {
    name: '编辑产品弹窗-详情',
    id: 'edit-product-dialog',
    createdAt: '2026-09-28T09:37:02.330Z',
    updatedAt: '2026-09-29T03:47:48.281Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog/',
  },
  {
    name: '批量美图-加水印',
    id: 'batch-image',
    createdAt: '2026-09-18T11:21:21.561Z',
    updatedAt: '2026-09-22T11:24:00.628Z',
    url: 'https://licanrong0227.github.io/camel-captain/batch-image/',
  },
  {
    name: '帮助中心（后台）',
    id: 'help-center-admin-copy',
    createdAt: '2026-09-17T08:45:30.571Z',
    updatedAt: '2026-09-17T08:45:30.571Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-admin-copy/',
  },
];

const TIME_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function formatTime(iso: string): string {
  return TIME_FORMATTER.format(new Date(iso)).replace(/\//g, '-');
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number>();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      className={`pp-action-btn${copied ? ' is-copied' : ''}`}
      onClick={handleCopy}
      title="复制发布地址"
    >
      {copied ? '已复制' : '复制'}
    </button>
  );
}

function SortableTimeHeader({
  label,
  sortKey,
  activeKey,
  dir,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  activeKey: SortKey;
  dir: SortDir;
  onSort: (key: SortKey) => void;
}) {
  const active = sortKey === activeKey;
  return (
    <th
      className="pp-table__col-time"
      aria-sort={active ? (dir === 'desc' ? 'descending' : 'ascending') : 'none'}
    >
      <button
        type="button"
        className={`pp-sort${active ? ' is-active' : ''}`}
        onClick={() => onSort(sortKey)}
      >
        {label}
        <span className="pp-sort__arrow">{active ? (dir === 'desc' ? '↓' : '↑') : '⇅'}</span>
      </button>
    </th>
  );
}

export default function PublishedPrototypesPage() {
  const [sortKey, setSortKey] = useState<SortKey>('updatedAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [keyword, setKeyword] = useState('');

  const filteredPrototypes = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return PUBLISHED_PROTOTYPES;
    return PUBLISHED_PROTOTYPES.filter((item) => item.name.toLowerCase().includes(q));
  }, [keyword]);

  const sortedPrototypes = useMemo(() => {
    const list = [...filteredPrototypes];
    list.sort((a, b) => {
      const diff = new Date(a[sortKey]).getTime() - new Date(b[sortKey]).getTime();
      return sortDir === 'desc' ? -diff : diff;
    });
    return list;
  }, [filteredPrototypes, sortKey, sortDir]);

  const totalCount = PUBLISHED_PROTOTYPES.length;

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
      return;
    }
    setSortKey(key);
    setSortDir('desc');
  };

  return (
    <div className="pp-page">
      <div className="pp-card">
        <div className="pp-card__header">
          <h1 className="pp-title">原型发布地址</h1>
          <span className="pp-count">
            {keyword.trim()
              ? `共 ${totalCount} 个原型，匹配到 ${sortedPrototypes.length} 个`
              : `已发布 ${totalCount} 个原型`}
          </span>
          <div className="pp-search">
            <input
              type="text"
              className="pp-search__input"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索原型名称"
              aria-label="搜索原型名称"
            />
            {keyword && (
              <button
                type="button"
                className="pp-search__clear"
                onClick={() => setKeyword('')}
                aria-label="清空搜索"
              >
                ✕
              </button>
            )}
          </div>
        </div>
        <div className="pp-table-wrap">
        <table className="pp-table">
          <thead>
            <tr>
              <th className="pp-table__col-name">原型名称</th>
              <SortableTimeHeader
                label="创建时间"
                sortKey="createdAt"
                activeKey={sortKey}
                dir={sortDir}
                onSort={handleSort}
              />
              <SortableTimeHeader
                label="更新时间"
                sortKey="updatedAt"
                activeKey={sortKey}
                dir={sortDir}
                onSort={handleSort}
              />
              <th className="pp-table__col-url">发布地址</th>
              <th className="pp-table__col-actions">操作</th>
            </tr>
          </thead>
          <tbody>
            {sortedPrototypes.length === 0 && (
              <tr>
                <td className="pp-empty" colSpan={5}>
                  没有找到名称包含「{keyword.trim()}」的原型
                </td>
              </tr>
            )}
            {sortedPrototypes.map((item) => (
              <tr key={item.id}>
                <td className="pp-table__name">
                  <span className="pp-table__name-text">{item.name}</span>
                </td>
                <td className="pp-table__time">{formatTime(item.createdAt)}</td>
                <td className="pp-table__time">{formatTime(item.updatedAt)}</td>
                <td className="pp-table__url-cell">
                  <a className="pp-table__link" href={item.url} target="_blank" rel="noreferrer">
                    {item.url}
                  </a>
                </td>
                <td className="pp-table__actions">
                  <a
                    className="pp-action-btn"
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    title="打开发布地址"
                  >
                    打开
                  </a>
                  <CopyButton text={item.url} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
