/**
 * @name 原型发布地址
 */

import React, { useMemo, useRef, useState } from 'react';
import './style.css';

interface PublishedPrototype {
  name: string;
  id: string;
  summary: string[];
  createdAt: string;
  updatedAt: string;
  url: string;
}

type SortKey = 'createdAt' | 'updatedAt';
type SortDir = 'asc' | 'desc';

const NEW_WINDOW_DAYS = 7;
const NEW_WINDOW_MS = NEW_WINDOW_DAYS * 24 * 60 * 60 * 1000;

const PUBLISHED_PROTOTYPES: PublishedPrototype[] = [
  {
    name: '商品采集',
    id: 'product-collection',
    summary: [
      '采集过程逐条处理未成功的链接：弹出「采集未成功」提示，可重新尝试采集或放弃采集',
      '重新尝试会打开原链接窗口重新采集，结果回写为成功 / 采集中等状态并保留在记录中',
    ],
    createdAt: '2026-11-23T08:12:00.884Z',
    updatedAt: '2026-11-28T08:10:29.414Z',
    url: 'https://licanrong0227.github.io/camel-captain/product-collection/',
  },
  {
    name: '提示词管理',
    id: 'prompt-management',
    summary: [
      '还原后台「设置 → 提示词管理」：后台外壳与设置菜单浮层，面包屑定位',
      '提示词列表展示序号、名称、内容与创建 / 更新时间，支持按名称搜索、分页与「复制调用」',
      '新增 / 编辑提示词维护名称、提示词内容与调用 KEY：名称不可重复，调用 KEY 支持字母、数字、下划线、短横线并有长度校验',
      '删除提示词需二次确认，提示使用该调用 KEY 的接口将无法继续使用；预置商品标题、卖点、短描、翻译、违禁词改写、客服回复等提示词',
    ],
    createdAt: '2026-11-25T07:10:59.081Z',
    updatedAt: '2026-11-25T07:10:59.081Z',
    url: 'https://licanrong0227.github.io/camel-captain/prompt-management/',
  },
  {
    name: '子账号管理',
    id: 'sub-account-management',
    summary: [
      '还原后台「账号 / 权限 → 子账号管理」，子账号 / 待审 / 我的申请三个页签',
      '列表展示子账号、姓名、部门、角色、手机号、邮箱、添加 / 邀请人、创建时间、最后登录时间与状态',
      '「添加 / 修改子账号」弹窗维护子账号、姓名、部门、角色与联系方式，菜单权限树勾选菜单访问范围，店铺权限穿梭框选择可操作店铺',
      '删除子账号需二次确认并输入主账号密码，提示菜单权限、店铺权限等关联数据一并删除；临时停用可先禁用',
      '支持批量修改与按状态筛选，批量新增可下载子账号导入模板',
    ],
    createdAt: '2026-11-26T07:22:15.947Z',
    updatedAt: '2026-11-26T07:22:15.947Z',
    url: 'https://licanrong0227.github.io/camel-captain/sub-account-management/',
  },
  {
    name: '新增上新价配置弹窗',
    id: 'new-arrival-price-dialog',
    summary: [
      '还原后台「基础配置 → 上新价模板」的「新增上新价配置」弹窗（1100px）：基础信息、成本配置、活动折扣、费率配置、其他、自定义成本与定价公式配置',
      '基础信息含模版名称、公共 / 专属类型与参考模板；参考模板取自后台「参考定价模板」，选中后自动填入公式并勾选对应参数，切换模板需确认并清除已配置数据',
      '采购成本支持采集价 / 固定价 / 采集价折扣三种计价；国际物流成本可选渠道定价（产品重量或包装后重量 × 渠道单价 + 挂号费）或固定成本',
      'RMB 成本按实时汇率或固定汇率换算 USD；固定价 + USD 时汇率列显示「-」',
      '店铺折扣、平台活动折扣损耗、平台佣金率、提现手续费率、利润率、买家运费按分组勾选后在表格内配置',
      '自定义成本可增删，支持固定成本（USD / RMB）与百分比两种公式；定价公式只能插入已勾选字段，提供配置预览与直接 / 预览提交',
    ],
    createdAt: '2026-11-21T10:24:45.555Z',
    updatedAt: '2026-11-21T10:24:45.555Z',
    url: 'https://licanrong0227.github.io/camel-captain/new-arrival-price-dialog/',
  },
  {
    name: '参考定价模板',
    id: 'reference-pricing-template',
    summary: [
      '还原后台「运营 → 定价 → 参考定价模板」：后台外壳与运营菜单浮层（帮助中心 / 公告 / 会员报表 / 定价），面包屑定位',
      '模板列表按名称搜索，展示使用参数、定价公式（上新价 = …）与更新时间，并统计模板数量',
      '新增 / 编辑模板时勾选参数后点击插入 #参数# 公式，参数覆盖采购成本、国内 / 国际物流成本、折扣、佣金、提现费率、利润率与买家运费',
      '校验勾选参数与公式引用必须一致：未使用、未勾选、无法识别的参数与公式语法错误均就地提示；名称必填且不可重名',
      '行内支持编辑、复制、删除（二次确认）',
    ],
    createdAt: '2026-11-21T10:24:35.741Z',
    updatedAt: '2026-11-21T10:24:35.741Z',
    url: 'https://licanrong0227.github.io/camel-captain/reference-pricing-template/',
  },
  {
    name: '我的商品 - 全部商品',
    id: 'my-products',
    summary: [
      '还原「商品 → 商品管理 → 我的商品」全部商品列表：顶部导航、商品采集 / 认领中心 / 我的商品页签，以及悬浮客服与滚动按钮',
      '左侧状态分组统计（发布管理 / 销售状态 / 审核与风险 / 其他）带计数；两行筛选含产品编号、双击批量搜索、价格区间、采集平台、刊登 / 认领 / 修改时间、标签、店铺与线上分组',
      '工具栏含搜索、重置、创建新产品、排序，右侧导出、导入货源、同步线上与列设置',
      '商品行展示图片、标题与类目店铺、产品编号、售价、线上分组、标签、时间 / 版本与来源；行内展开编辑、更新发布、更新价格、标签、删除、AI 一键克隆与上下架',
      '勾选后底部显示已选数量与批量编辑 / 批量更新发布 / 批量标签 / 批量删除 / 批量 AI 克隆；批量编辑中的商品带遮罩标记',
      '分页含总数、每页条数与跳页；列表为静态演示数据',
    ],
    createdAt: '2026-11-21T09:15:38.686Z',
    updatedAt: '2026-11-21T09:15:38.686Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products/',
  },
  {
    name: '个人中心 - 会员中心（我的权益 / 优惠券）',
    id: 'member-center',
    summary: [
      '左侧菜单新增「基础资料」并设为默认页：账号信息两栏信息卡与可编辑表单',
      '新增注销账号：右卡底部浅灰弱入口，两次确认并倒计时，需短信验证码与登录密码，手机号只读脱敏',
    ],
    createdAt: '2026-11-19T08:22:27.107Z',
    updatedAt: '2026-11-26T06:58:21.065Z',
    url: 'https://licanrong0227.github.io/camel-captain/member-center/',
  },
  {
    name: '优惠券模板列表',
    id: 'coupon-template-dialog',
    summary: [
      '还原后台优惠券模板列表：26 条演示数据、20 列，可按优惠券功能（代金券 / 功能券）筛选并分页',
      '「新增模板」弹窗按代金券 / 功能券切换字段显隐：功能券隐藏面额类字段，代金券需选适用产品',
      '发放方式选「手动发放」时需选择发放对象并添加明细，选择器支持全选',
      '行内可查看与编辑模板，页面含 8 条红标注说明（与审核列表同步口径）',
    ],
    createdAt: '2026-11-19T08:21:07.402Z',
    updatedAt: '2026-11-20T09:32:08.385Z',
    url: 'https://licanrong0227.github.io/camel-captain/coupon-template-dialog/',
  },
  {
    name: '主图拼图',
    id: 'main-image-collage',
    summary: [
      '新增 4-1 竖长模板（1 张竖长图 + 右侧 3 张竖排）与 7-4 模板（四方格 + 底部长条），共 15 个模板',
      '11 张及以上模板统一带「推荐」角标，14 / 16 / 19 / 20 / 23 张收进「更多」下拉悬停展开',
      '新增内置图标贴纸：13 类图标与自定义上传，图标背景可选白色 / 透明，支持旋转、左右镜像与格子换位',
    ],
    createdAt: '2026-11-19T07:39:25.078Z',
    updatedAt: '2026-11-30T02:48:48.733Z',
    url: 'https://licanrong0227.github.io/camel-captain/main-image-collage/',
  },
  {
    name: '购买会员弹窗',
    id: 'member-purchase-dialog',
    summary: [
      '还原「购买 金牌会员」弹窗（560px），灰遮罩上视口居中，关闭后可重新打开',
      '1 年 / 1 月 / 2 年 / 3 年四个周期单选，分别带 8.5 折 / 8 折 / 7.5 折标签与价格',
      '升级购买时按当前会员剩余价值抵扣，展示实付金额、划线原价与抵扣金额',
      '「下单」后短暂 loading，成功关闭弹窗并轻提示「下单成功」',
    ],
    createdAt: '2026-11-19T03:42:32.220Z',
    updatedAt: '2026-11-19T03:42:32.220Z',
    url: 'https://licanrong0227.github.io/camel-captain/member-purchase-dialog/',
  },
  {
    name: '骆驼队长 App（移动端）',
    id: 'camel-captain-app',
    summary: [
      '广告看板「店铺对比」去掉合计行，只按店铺逐行展示，标题旁保留「共 N 家」提示',
    ],
    createdAt: '2026-11-17T10:27:18.292Z',
    updatedAt: '2026-11-30T07:46:10.116Z',
    url: 'https://licanrong0227.github.io/camel-captain/camel-captain-app/',
  },
  {
    name: '任务管理器弹窗',
    id: 'task-manager-dialog',
    summary: [
      '批量美图任务改为二级详情：点任务行查看该批次全部图片所属板块、处理结果与处理后效果，失败图片逐张给出失败原因',
      '「重新处理」二次确认后新建任务，原批次保留并可继续查看',
      '支持被批量美图、编辑产品弹窗嵌入调用：按页签定位打开，关闭只收起浮层并回到原页面',
    ],
    createdAt: '2026-11-12T03:25:22.442Z',
    updatedAt: '2026-11-30T09:30:38.021Z',
    url: 'https://licanrong0227.github.io/camel-captain/task-manager-dialog/',
  },
  {
    name: '我的商品 - 同步线上弹窗',
    id: 'my-products-sync-online-dialog',
    summary: [
      '还原「我的商品 → 同步线上」弹窗，灰遮罩上视口居中，关闭后可重新打开',
      '店铺下拉支持实时搜索、全选 / 取消全选、已选标签单个移除或一键清空，无匹配时提示「无匹配店铺」',
      '顶部说明两种同步方式：全量同步可拉取线上完整产品数据但耗时较长，快速同步只同步线上有修改的数据',
      '批量「全量同步 / 快速同步」作用于已勾选店铺，每行店铺也各有全量、快速两个动作',
      '同步中显示 12 辐条 loading 与「同步中（成功同步 N 条数据）」，完成后显示同步结果与同步时间，失败显示「同步失败」',
      '店铺行展示店铺名与别称，列表底部显示共 N 条，支持每页条数切换与跳页',
    ],
    createdAt: '2026-11-06T09:24:25.366Z',
    updatedAt: '2026-11-09T01:42:34.541Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products-sync-online-dialog/',
  },
  {
    name: '首页驾驶舱（店铺 + 广告）',
    id: 'home-dashboard',
    summary: [
      '补充数据来源与统计口径标注：广告消耗、广告 GMV、广告投产比与广告趋势写明敦煌广告 1.0 接口、参数、取数字段与公式',
      '店铺等级榜与平台处罚补充口径说明；成交 / 下单 / 流量 / 潜在四个页签与店铺对比表标注 wis 字段、公式与国家筛选规则',
      '广告抽屉与成单词抽屉补齐流量、转化、计划拆分与成单词明细标注；打开抽屉时收起页面标注',
    ],
    createdAt: '2026-11-06T08:00:21.222Z',
    updatedAt: '2026-11-28T03:00:56.754Z',
    url: 'https://licanrong0227.github.io/camel-captain/home-dashboard/',
  },
  {
    name: '运营后台 · 商品报表',
    id: 'ops-report-center',
    summary: [
      '还原运营后台「运营 → 会员报表 → 商品报表」，只落地商品报表页，其他导航、菜单与运营浮层仅保留入口外观',
      '筛选：时间（今天 / 近 7 天 / 近 30 天 / 自定义）、租户、店铺（随租户联动）、商品 ID 或标题、商品来源、上架方式；空选等于全部，查询 / 重置',
      '4 张汇总卡：有销量商品数、总销量、总销售额、总订单数，统计当前查询结果全量，不受分页影响',
      '商品表格 8 列（商品 / 租户 / 店铺 / 商品来源 / 上架方式 / 销量 / 销售额 / 订单数），三个指标列支持升降序，默认销售额降序',
      '分页支持 10 / 20 / 50 条每页与跳页；无数据时显示「所选条件下暂无有销量的商品」',
      '演示数据 18 个商品按 30 天序列生成，切换时间后列表、汇总卡与排序同步重算；旧客户报表页面已删除，旧链接回到商品报表',
    ],
    createdAt: '2026-11-05T08:29:15.847Z',
    updatedAt: '2026-11-05T08:29:15.847Z',
    url: 'https://licanrong0227.github.io/camel-captain/ops-report-center/',
  },
  {
    name: '认领商品弹窗',
    id: 'claim-product-dialog',
    summary: [
      '还原「认领中心 → 认领商品」弹窗，灰遮罩上视口居中，左侧待认领商品卡片，右侧平台与店铺选择',
      '平台卡片单选（敦煌网），店铺卡片多选并支持全选，实时显示已选数量；未选店铺时两个提交按钮禁用并提示「请至少选择 1 个店铺」',
      '新增「认领方式」：仅认领（默认）/ 认领并发布；选认领并发布时显示发布时间（立即 / 定时 + 日期时间选择器）与循环刊登开关',
      '循环刊登配置从更新发布弹窗移植：循环次数限制、自动刊登策略（标题 / 主图及子策略）、刊登数量达到当日上限时的处理',
      '校验：定时发布未选时间、循环刊登未启用任何策略、增量起始值为空时阻止提交并就地提示；备选首图可上传 / 删除并显示分辨率',
      '「直接认领」「自动编辑」提交后轻提示并保持弹窗打开，关闭后可通过占位入口重新打开并保留选择',
    ],
    createdAt: '2026-11-05T06:14:11.552Z',
    updatedAt: '2026-11-13T03:20:55.367Z',
    url: 'https://licanrong0227.github.io/camel-captain/claim-product-dialog/',
  },
  {
    name: '订单配置项弹窗',
    id: 'order-config-dialog',
    summary: [
      '订单列表页签把「发货预警 / 采购预警」开关改为「订单商品信息」单选：自动折叠 / 自动展开',
    ],
    createdAt: '2026-11-04T12:27:20.157Z',
    updatedAt: '2026-11-25T08:29:15.605Z',
    url: 'https://licanrong0227.github.io/camel-captain/order-config-dialog/',
  },
  {
    name: '渠道设置弹窗',
    id: 'channel-settings-dialog',
    summary: [
      '还原物流渠道的「渠道设置」弹窗（Dhgate线上物流2.0 · LKA-美国标准专线(普+特)-HP），灰遮罩上视口居中，关闭后可重新打开',
      '物流渠道与平台对应关系：Dhgate 平台下拉，含 DPD / USPS / UPS / FedEx / DHL / 各国邮政等 12 项',
      '物流商配置：不可送达（丢弃 / 退回）、寄送方式（上门取收 / 卖家自送）、VAT 支付类型（IOSS / VOEC / VAT / RFC 等 8 项）单选',
      '发货人地址（英文）：地址选择联动回填中英文地址，也可直接修改；「新增地址」二级弹窗录入中英文后立刻出现在地址下拉中',
      '申报信息：默认优先 Pid 码（商品信息 / 渠道信息）、制造商产品识别码 nsPid、国际标准商品编码 sPid',
      '确定保存并轻提示「渠道设置已保存」，取消、右上角 × 与点遮罩均可关闭',
    ],
    createdAt: '2026-11-03T07:10:58.225Z',
    updatedAt: '2026-11-03T09:44:30.096Z',
    url: 'https://licanrong0227.github.io/camel-captain/channel-settings-dialog/',
  },
  {
    name: '更新发布弹窗 - 发布记录',
    id: 'update-publish-dialog-copy',
    summary: [
      '「刊登任务」弹窗展示发布记录列表，灰遮罩上视口居中；关闭后可通过「打开发布记录弹窗」重新打开',
      '列表筛选：发起时间范围、是否循环刊登（全部 / 是 / 否）、状态（发布中 / 发布完成）与重置；列表展示发起时间、商品数、是否循环刊登、循环次数、状态、发布进度、发布完成数量与发布失败数量',
      '「发布完成」只表示任务执行结束、不代表商品全部发布成功，表头问号给出说明；发布中状态显示 loading',
      '点任意记录进入详情，顶部可返回列表；详情汇总商品总数、发布完成、发布失败、处理中与进度百分比，并提供「批量复制商品编号」',
      '详情逐商品展示商品信息、刊登平台、刊登店铺、循环状态、循环次数（已发起 / 总次数）、发布结果与最新状态；循环状态带问号说明，支持按循环状态、发布结果、最新状态筛选与分页',
      '未开循环的记录，循环状态与循环次数显示「-」；最新状态用标签着色区分已上架、审核未通过、内容违规、侵权违规、品牌商投诉等结果',
    ],
    createdAt: '2026-11-02T11:31:55.367Z',
    updatedAt: '2026-11-11T02:20:56.995Z',
    url: 'https://licanrong0227.github.io/camel-captain/update-publish-dialog-copy/',
  },
  {
    name: '店铺看板',
    id: 'shop-dashboard',
    summary: [
      '还原线上「报表 / 店铺 / 店铺看板」，覆盖单店模式与店群模式；单店按评审要求去掉商家能力诊断、处罚通知与今日商家能力评分',
      '单店：顶部广告查询条件（店铺分组、店铺范围、时间），左半店铺数据（成交 / 下单 / 流量 / 潜在页签、国家筛选、KPI 与近 30 天趋势），右半广告核心指标卡与单条趋势，两张卡片并排各占一半',
      '广告卡片内置 GMV 口径与剔除设置，切换店铺分组 / 店铺范围 / 时间即时重算；店铺数据跟随顶部店铺范围，选全部店铺时按当前分组合计',
      '店群：表格首行为成交 / 下单 / 流量 / 潜在 / 广告页签，固定店铺、等级、能力分与经营、广告两列趋势图，指标列可排序、表头带口径说明，导出当前页签 CSV',
      '广告页签点击店铺行展开该店商品广告数据：商品广告趋势图、广告消耗、广告 GMV、链接产出 GMV、广告 GMV 占比、ROAS，可排序并按当前排序导出；点商品趋势图看单商品广告弹窗，同一时间只展开一个店铺',
      '店铺数据趋势图与广告数据趋势图分别打开弹窗；演示数据取自骆驼队长测试环境 2026-10-28 快照，echvolt 成交页签补 mock 序列',
    ],
    createdAt: '2026-10-30T10:25:30.284Z',
    updatedAt: '2026-10-31T02:41:49.862Z',
    url: 'https://licanrong0227.github.io/camel-captain/shop-dashboard/',
  },
  {
    name: '认领异常弹窗',
    id: 'claim-exception-dialog',
    summary: [
      '认领中心批量认领后点「自动编辑」，校验不通过时弹出的「认领异常」弹窗；独立弹窗页，灰遮罩上视口居中',
      '12 个失败商品逐条一行：主图缩略图、标题（最多两行）、父SKU 与类目、异常原因',
      '异常原因浅红底块逐条列出，覆盖 SKU 缺失、标题翻译失败、重量为 0、规格图下载失败、类目未匹配、规格缺售价等',
      '顶部汇总「共 12 个商品认领失败」与说明，异常列表内滚动，头部与底部固定',
      '每行右侧「编辑商品信息」描边按钮，悬停/按下有反馈，本轮不跳转',
      '右上角 × 与底部「确定」保留样式，不接关闭逻辑',
    ],
    createdAt: '2026-10-29T08:41:36.061Z',
    updatedAt: '2026-10-29T08:42:16.835Z',
    url: 'https://licanrong0227.github.io/camel-captain/claim-exception-dialog/',
  },
  {
    name: '编辑产品弹窗 - 基本页签',
    id: 'edit-product-dialog-v2',
    summary: [
      '新增「批量编辑规格值」：规格值可用文本或图片卡片录入，支持拖动排序、删除与整列写入命中的 SKU',
      '新增「批量删除 SKU」，按规格组合勾选后删除',
      '主图、站外推广图、规格图片的批量美图入口统一打开批量美图弹窗；后台任务处理中再次触发会提示并可打开任务管理器',
      '主图 / 站外图片区按线上还原：悬停删除、更多菜单与拖拽排序',
    ],
    createdAt: '2026-10-28T09:41:14.247Z',
    updatedAt: '2026-11-30T09:30:26.666Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog-v2/',
  },
  {
    name: '广告看板（报表 / 广告）',
    id: 'dhgate-ad-report',
    summary: [
      '顶部导航「报表」下拉新增「广告」板块，面包屑「报表 / 广告 / 广告看板」，商品 / 计划 / 成单词三视图用页内页签切换',
      '筛选条：店铺、广告类型、日期（近 7 天 / 近 30 天 / 自定义），改条件即时刷新，重置紧跟条件、同步数据靠右',
      '指标概览 4 张主卡（花费、GMV、订单数、ROAS）+ 6 个次级指标，全部带环比；分母为 0 一律显示「-」',
      '趋势图单指标可切换（花费 / GMV / 订单数 / 点击量 / ROAS），只展示每日实线',
      '明细区带异常图例：ROAS < 1 且花费 > 0 标红、有花费无订单打「零转化」；点商品行打开右侧抽屉看按天走势与计划拆分',
      '数据只读本地库、同步按钮手动补同步；指标以商品报表为准，成单词按订单号与商品去重后合计，日期区间上限 31 天',
    ],
    createdAt: '2026-10-28T07:30:25.521Z',
    updatedAt: '2026-10-28T07:30:25.521Z',
    url: 'https://licanrong0227.github.io/camel-captain/dhgate-ad-report/',
  },
  {
    name: 'AI克隆弹窗 - 我的商品',
    id: 'ai-clone-dialog',
    summary: [
      '「我的商品」勾选商品后调起「AI克隆（已选 10 条）」弹窗，关闭后可用按钮重新唤起',
      '克隆方式二选一：选择目标店铺 / 克隆到原店铺（后者提示各商品分别克隆回所在店铺）',
      '目标店铺面板：店铺名实时搜索过滤、全选与半选、无匹配时显示空提示',
      '搬家配置两项开关：商品主图顺序随机打乱、商品标题 AI 重新生成',
      '底部按方式切换统计「已选店铺 x 个 / 已选商品 x 条」，未选店铺时提交给出提示',
      '「克隆」「直接上架」分别提交并轻提示目标店铺数与已启用配置',
    ],
    createdAt: '2026-10-20T06:25:03.629Z',
    updatedAt: '2026-11-10T07:20:56.083Z',
    url: 'https://licanrong0227.github.io/camel-captain/ai-clone-dialog/',
  },
  {
    name: '帮助中心 - 全文搜索',
    id: 'help-center-full-text-search',
    summary: [
      '还原前台帮助中心页，章节搜索与目录导航保持原有行为不变',
      '右上角放大镜是新增的全文搜索入口，只负责展开/收起右侧抽屉，不改变阅读位置',
      '抽屉无遮罩、正文区向左收缩让位，正文随可用宽度重排且不出现横向滚动',
      '输入实时搜索、回车立即执行，范围为整篇正文（含表格文字），忽略大小写与首尾空格',
      '结果按文中出现顺序排列，每条显示章节名和关键词前后 6 字上下文，点击定位并居中',
      '正文所有命中浅红底标红、锁定项实心橙底白字；重开抽屉清空状态，无结果显示缺省提示',
    ],
    createdAt: '2026-10-21T06:43:31.138Z',
    updatedAt: '2026-10-22T06:06:55.521Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-full-text-search/',
  },
  {
    name: '我的商品 - 批量关联产品模板',
    id: 'my-products-batch-related-template',
    summary: [
      '还原「我的商品」列表页，「批量关联产品模板」按钮仅在「已上架」下勾选商品时出现',
      '搜索条件下拉只保留「类目名称」，改为多选可搜索级联：一/二/三级分列展开，勾选上级即选中其下全部类目、部分选中显示半选；框内输入关键字实时搜索，结果按完整路径平铺并高亮，已选标签可单个移除或一键清空',
      '弹窗按店铺逐行配置模板，每行为模板下拉 + 新增/修改产品 + 同步按钮',
      '模板下拉展示每个模板的剩余展示位（上限 6 个）；展示位已满时「新增产品」置灰并提示',
      '「新增产品」只按剩余展示位取前 N 个已有产品编号的产品，「修改产品」只替换不新增',
      '全局统一叫法，界面中的「产品ID」改为「产品编号」',
    ],
    createdAt: '2026-10-21T06:09:15.772Z',
    updatedAt: '2026-10-29T08:40:30.058Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products-batch-related-template/',
  },
  {
    name: '批量编辑弹窗-主图置换',
    id: 'auto-edit-dialog',
    summary: [
      '左侧 12 类编辑模块菜单，带条目数、完成打勾和「已编辑 x/x」进度',
      '主图四种处理方式：调换顺序（拖拽/随机打乱/恢复）、替换主图、删除主图、附加主图',
      '模板工具条：套用、创建、管理模板',
      '推广图、视频、白底图、图片数量限制等批量设置行，未启用置灰',
      '通用「上传图片」弹窗：本地/URL/引用三种来源，支持拖拽和 Ctrl+V',
      '底部「取消 / 提交认领」操作',
    ],
    createdAt: '2026-09-28T06:17:00.349Z',
    updatedAt: '2026-10-17T08:27:58.320Z',
    url: 'https://licanrong0227.github.io/camel-captain/auto-edit-dialog/',
  },
  {
    name: '批量美图-加水印',
    id: 'batch-image',
    summary: [
      '五个处理选项卡：转白底、翻译、加水印、去水印、裁剪缩放',
      '文字/图片水印设置：字体、透明度、九宫格位置、平铺角度，右侧实时预览',
      '水印模板套用、创建、管理（删除需二次确认）',
      '商品图片网格全选/单选，带「已选 x/x」计数和尺寸标签',
      '「开始处理」触发处理提示；未配置水印时给出错误提示',
      '底部「取消 / 确定」关闭弹窗',
    ],
    createdAt: '2026-09-18T11:21:21.561Z',
    updatedAt: '2026-09-22T11:24:00.628Z',
    url: 'https://licanrong0227.github.io/camel-captain/batch-image/',
  },
  {
    name: '批量美图-停止处理',
    id: 'batch-image-white-bg',
    summary: [
      '转白底选项卡的处理中状态流程演示',
      '「开始处理」→ 红色「停止处理」→「停止中」的状态切换与提示',
      '处理期间禁用「确认」按钮、选项卡整体置灰不可切换',
      '「有已处理未保存的图片」气泡提示',
      '退出时弹出确认框：保存并退出 / 直接退出',
    ],
    createdAt: '2026-10-13T08:35:35.884Z',
    updatedAt: '2026-10-17T06:36:00.305Z',
    url: 'https://licanrong0227.github.io/camel-captain/batch-image-white-bg/',
  },
  {
    name: '敦煌网商品合规检测',
    id: 'dhgate-compliance-check',
    summary: [
      '四个页面：发起检测、质检记录、质检详情、规则说明',
      '商品链接输入校验、最近检测记录、重复提交提醒',
      '质检记录按状态/时间/结果筛选搜索，含通过/违规/疑似/失败计数与分页',
      '详情页质检项卡片轮询出结果：违规原因、证据对比、整改建议、单项重检',
      '点赞/点踩反馈，顶栏「重新检测」「重新采集」弹窗',
      '规则说明页展示各质检项检测对象与状态图例',
    ],
    createdAt: '2026-10-14T02:53:45.002Z',
    updatedAt: '2026-10-17T08:07:44.140Z',
    url: 'https://licanrong0227.github.io/camel-captain/dhgate-compliance-check/',
  },
  {
    name: '编辑产品弹窗-详情',
    id: 'edit-product-dialog',
    summary: [
      '左侧商品列表：点选切换、行内删除、已编辑/未编辑标记、翻页',
      '「基本 / 详情 / 日志」页签切换，列表可收起展开',
      '详情页富文本编辑器：格式工具栏 + 详情长图正文',
      '详情模板：下拉套用并整体替换正文、创建模板（名称必填）、管理模板（删除二次确认）',
      '操作轻提示；「保存」提示后关闭，重开保留选中与状态改动',
    ],
    createdAt: '2026-09-28T09:37:02.330Z',
    updatedAt: '2026-09-29T03:47:48.281Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog/',
  },
  {
    name: '编辑产品弹窗-主图拼图',
    id: 'edit-product-dialog-media',
    summary: [
      '编辑产品弹窗媒体区还原：视频表单、主图（5/8 计数）、站外推广图',
      '「主图拼图」弹窗：左侧选模板 + 3×3 画布 + 右侧可选图片栏',
      '拼图格子：滚轮缩放、格内拖拽平移、悬停删除清空',
      '格子图片拖到另一格移动/互换，跟随光标',
      '可选图片复选框多选（以空格数为上限）并按顺序导入',
      '底栏清空 / 导出 / 上传到主图（达上限时确认替换末位主图）',
    ],
    createdAt: '2026-10-13T11:04:04.889Z',
    updatedAt: '2026-10-17T06:43:22.403Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog-media/',
  },
  {
    name: '帮助中心（后台）',
    id: 'help-center-admin-copy',
    summary: [
      '后台管理外壳，「运营」菜单含帮助中心入口，面包屑定位',
      '帮助文档目录树：添加模块/子模块、改名、删除（二次确认）',
      '目录拖拽排序与移动，目标节点已关联文档时校验拦截',
      '节点启用/禁用父子联动',
      '选中叶节点显示富文本编辑器编写文档，父节点显示空态提示',
    ],
    createdAt: '2026-09-17T08:45:30.571Z',
    updatedAt: '2026-09-17T08:45:30.571Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-admin-copy/',
  },
  {
    name: '帮助中心（前台）',
    id: 'help-center-copy',
    summary: [
      '前台帮助中心：左侧多级章节导航 + 右侧长文档正文',
      '关键词搜索框',
      '点击导航滚动定位到章节锚点，正文滚动反向高亮并自动展开上级分组',
      '锚点同步 URL，支持一键展开/折叠全部分组',
      '正文含操作步骤、注意事项、视频占位、字段说明表格、常见问题等章节',
    ],
    createdAt: '2026-09-17T08:46:07.445Z',
    updatedAt: '2026-09-29T10:16:10.549Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-copy/',
  },
  {
    name: '即时咨询',
    id: 'instant-consultation',
    summary: [
      '客服 IM 工作台：店铺列表支持搜索、切换和未读角标',
      '会话列表按买家/订单号/聊天记录搜索，「未读」筛选',
      '消息气泡带自动翻译对照（原文 + 译文 + 翻译角标）',
      '输入区：表情、图片、快捷键提示（回车发送、Ctrl+V 粘贴等）',
      '自动翻译开关、50+ 目标语言选择、翻译与发送按钮',
      '右侧买家信息/订单信息面板，悬浮客服入口',
    ],
    createdAt: '2026-09-18T08:48:47.850Z',
    updatedAt: '2026-09-22T06:51:32.980Z',
    url: 'https://licanrong0227.github.io/camel-captain/instant-consultation/',
  },
  {
    name: '我的商品 - 循环刊登',
    id: 'my-products-bi',
    summary: [
      '「我的商品」列表页，聚焦发布管理-循环刊登状态视图',
      '左侧状态分组统计导航（发布管理/销售状态/审核与风险），点击切换筛选',
      '多条件筛选区与工具栏：搜索、重置、导出、导入货源、同步线上、列设置等',
      '商品表格展示循环刊登次数与剩余次数标签，发布失败行显示失败原因',
      '底部分页与悬浮客服、快速滚动入口',
    ],
    createdAt: '2026-10-10T09:12:42.585Z',
    updatedAt: '2026-10-13T08:58:11.794Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products-bi/',
  },
  {
    name: '报表-算力明细',
    id: 'operation-log',
    summary: [
      '四项算力统计概览：可用、冻结、累计充值、累计消费',
      '按变动时间日期范围和类型（充值/消费）筛选，搜索后实时更新表格',
      '明细表六列，变动算力增加绿色带「+」、消耗红色带「-」，无结果显示空态',
      '完整分页交互：每页条数切换、页码跳转、前往 N 页',
      '「算力定价」弹窗列出各 AI 功能消耗点，支持 Esc/遮罩关闭',
    ],
    createdAt: '2026-09-28T11:32:59.417Z',
    updatedAt: '2026-09-29T03:41:23.774Z',
    url: 'https://licanrong0227.github.io/camel-captain/operation-log/',
  },
  {
    name: '购买权益弹窗-积分不足',
    id: 'personal-center-bi',
    summary: [
      '「算力积分不足」「店铺数量不足」两种触发场景演示入口',
      '触发后先弹提示框，可关闭或进入购买权益弹窗',
      '弹窗顶部三步流程（选择→支付→完成）与币种选择',
      'AI 算力按数量档位购买，店铺数量按期限档位购买（长期限带折扣角标），价格联动',
      '底部「提交订单」完成下单演示',
    ],
    createdAt: '2026-09-30T02:29:45.824Z',
    updatedAt: '2026-09-30T02:29:45.824Z',
    url: 'https://licanrong0227.github.io/camel-captain/personal-center-bi/',
  },
  {
    name: '个人中心-算力明细',
    id: 'personal-center-page',
    summary: [
      '「消费日志」用途统计新增「修复清晰度」指标卡，并加入用途筛选',
      '补充修复清晰度消费记录：批量美图、编辑产品各 1 条，单次 1.00 算力为演示值',
      '消费记录同步为 38 条 / 64.00 算力，「累计消费算力」同步为 64.00',
    ],
    createdAt: '2026-09-30T08:51:07.486Z',
    updatedAt: '2026-12-04T02:03:22.173Z',
    url: 'https://licanrong0227.github.io/camel-captain/personal-center-page/',
  },
  {
    name: '更新发布弹窗-循环刊登策略',
    id: 'update-publish-dialog',
    summary: [
      '新增「随机首图拼图」：4 张 / 7 张包类模板，以及 11 / 14 / 16 / 19 / 20 / 23 张推荐模板，默认 11 张',
      '拼图从 SKU 图随机取图拼成首图，每刊登一次重新随机生成；SKU 图少于格子数量时可选择处理方式',
      '新增「AI 优化」开关，并说明每处理 1 张图片消耗 xx 算力',
    ],
    createdAt: '2026-10-15T08:53:01.479Z',
    updatedAt: '2026-11-30T03:19:49.531Z',
    url: 'https://licanrong0227.github.io/camel-captain/update-publish-dialog/',
  },
  {
    name: '自动编辑弹窗 - 多模块批量编辑',
    id: 'auto-edit-dialog-copy2',
    summary: [
      '商品基本信息的「阶梯重量」改为勾选启用，默认不勾选，勾选后选择关闭或打开',
      '「阶梯重量」采用左右布局：左侧勾选，右侧显示关闭/打开与基本数量、阶梯数量、阶梯重量',
      '打开后按所填数值实时提示换算规则，如超过 N 件后每满 M 件加 X 公斤',
    ],
    createdAt: '2026-10-19T07:34:45.253Z',
    updatedAt: '2026-12-01T07:48:06.915Z',
    url: 'https://licanrong0227.github.io/camel-captain/auto-edit-dialog-copy2/',
  },
  {
    name: '我的订单 · 批处理申报信息弹窗 · 新增申报参数',
    id: 'my-order-batch-declare',
    summary: [
      '高精度还原「我的订单」页处于打开状态的「批处理申报信息」弹窗，背后页面不还原，仅灰色遮罩衬托',
      '弹窗含标题栏、工具栏（批量删除-禁用态、查看重复订单、导入Pid码、刷新Pid码）与底部取消/保存按钮；「刷新Pid码」按钮提示保存申报信息后，若修改了商品信息或渠道配置中的 Pid 码，需刷新并重新保存',
      '20 列 × 10 行申报表格：英文名/中文名/数量/单位价值USD 等可批量编辑列表头标橙',
      'nsPid/sPid/mPid 三个识别码列为选填占位，接口要求填写报错时再提示并引导定位填写处；mPid 仅通过导入回填',
      '「导入Pid码」弹窗可下载 xlsx 模板：商品标题、SKU、sku_id（请勿修改）、nsPid、sPid、mPid，仅导出至少有一个 Pid 值的行；上传 xlsx/csv 后按 sku_id 匹配订单行并回填，无匹配或解析失败在弹窗内提示',
      '表格横向、纵向均可滚动，表头吸顶，列总宽超出弹窗宽度；除导入Pid码外按钮与输入框保持静态，商品图为占位块',
    ],
    createdAt: '2026-10-19T10:27:40.425Z',
    updatedAt: '2026-11-03T09:49:04.945Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-order-batch-declare/',
  },
  {
    name: '图像工作台-水印',
    id: 'image-workbench-watermark',
    summary: [
      '1:1 还原线上「图像工作台」弹窗（借壳开源编辑器 vue-fabric-editor）的水印页，背后页面不还原，仅灰色遮罩衬托',
      '左侧图标菜单选中「水印」，管理面板列出 5 条水印，每条带预览图与修改/添加/删除',
      '右侧属性面板展示快捷操作、居中、替换/裁剪图片、图片滤镜、图像描边、位置、阴影、边框等配置',
      '中间画布显示当前商品图与选中框（8 个控制点），最右图片列表 6 张缩略图带选中态',
      '「添加水印」弹窗三栏布局：工具条（添加文字/添加图片）｜650×650 空白画布｜属性面板空态，底部取消/预览/确认',
      '文字与图片禁止拖出画布，画布尺寸按适用图片尺寸等比调整；缩略图左下角显示图片尺寸、画布显示画布尺寸',
    ],
    createdAt: '2026-10-21T10:55:35.662Z',
    updatedAt: '2026-10-21T10:55:35.662Z',
    url: 'https://licanrong0227.github.io/camel-captain/image-workbench-watermark/',
  },
  {
    name: '基础配置-渠道定价/上新价模板/店铺模板',
    id: 'basic-config-pages',
    summary: [
      '还原「商品 / 基础配置」下三个页面：渠道定价、上新价模板、店铺模板，共用顶部导航壳（基础配置为激活态）',
      '渠道定价：按模版名称搜索/重置，表格展示渠道单价 RMB/KG 与挂号费 RMB/票',
      '「新增定价模版」按重量区间配置多档单价与挂号费，首行「新增配置」追加行、其余行「删除配置」；产品重量不足 0.05KG 按最低重量 0.05KG 计价',
      '上新价模板：新增弹窗分基础信息、成本、活动折扣、费率、其他、定价公式六段，取消勾选某项后对应表格行与公式字段同步隐藏，支持预览提交',
      '店铺模板：运费模版与售后服务模版行内下拉选择即更新该行，并把操作人、操作时间置为当前',
      '「批量修改实际收入」弹窗独立成页：替换/加/减/乘/除/清空/价格模板单选，选「价格模板」时数值输入框换成渠道定价模版下拉',
    ],
    createdAt: '2026-10-22T06:48:06.367Z',
    updatedAt: '2026-11-03T02:19:13.283Z',
    url: 'https://licanrong0227.github.io/camel-captain/basic-config-pages/',
  },
  {
    name: '批量美图 - 五种处理方式',
    id: 'batch-image-white-bg-copy',
    summary: [
      '「开始处理」前先选择处理方式：在当前弹窗处理（需停留、完成后确认保存、可随时停止），或提交后台处理（自动处理并保存、可关闭弹窗继续编辑，任务管理器看进度）',
      '加水印新增「内置图标」：13 类图标库可选，图标背景支持白色 / 透明，也可上传自定义图标',
      '演示中提交后台处理的任务 30 秒后视为完成，避免长期拦截同类入口',
    ],
    createdAt: '2026-10-23T02:39:47.448Z',
    updatedAt: '2026-11-30T09:29:53.190Z',
    url: 'https://licanrong0227.github.io/camel-captain/batch-image-white-bg-copy/',
  },
  {
    name: 'Shopify 对接',
    id: 'shopify-integration',
    summary: [
      '按线上「骆驼队长BI」高保真还原四个子页面：店铺授权、认领中心、我的商品、我的订单',
      '店铺授权：平台页签 + 店铺列表（平台ID、状态、授权状态、到期时间），「新增」弹出「新增店铺」弹窗',
      '「到期时间」按 Refresh Token 的有效期换算展示，Access Token 的短期有效期不作为该列口径；授权采用跳转商店安装',
      '认领中心：两行筛选 + 8 列商品列表，首行勾选展开「编辑 / 认领 / 标签 / 删除」操作条，底部为批量操作栏',
      '「认领商品」弹窗左侧选商品、右侧选平台与店铺，店铺清单未选时底部提示「请至少选择 1 个店铺」',
      '我的订单：行操作条展开「线路审核 / 查看订单 / 标记 / 作废 / 删除」，「线路审核」下拉含「直接发货」、「申请运单号」下拉只含「指定运单号」；「订单详情」弹窗含基础信息等 9 个页签',
    ],
    createdAt: '2026-10-23T07:13:08.232Z',
    updatedAt: '2026-11-21T10:19:10.919Z',
    url: 'https://licanrong0227.github.io/camel-captain/shopify-integration/',
  },
  {
    name: '帮助中心（后台）· 敏感词管理',
    id: 'help-center-admin-copy-copy',
    summary: [
      '后台管理外壳，「设置」菜单改为图标网格下拉并新增「敏感词管理」，默认落地该页',
      '帮助文档目录树：添加模块/子模块、改名、删除（二次确认）',
      '目录拖拽排序与移动，目标节点已关联文档时校验拦截',
      '节点启用/禁用父子联动，选中叶节点用富文本编辑器编写文档',
      '敏感词列表 21 条演示数据：关键词搜索、状态筛选，分页可改每页条数并跳页',
      '新增按行批量录入并自动去重、行内编辑、删除二次确认、开关即时启停',
    ],
    createdAt: '2026-10-23T09:02:23.522Z',
    updatedAt: '2026-10-23T09:02:23.522Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-admin-copy-copy/',
  },
  {
    name: '规格值模板（批量添加规格值）',
    id: 'spec-value-template',
    summary: [
      '两个独立弹窗页：「批量编辑-批量添加规格值」（带左侧导航）与「编辑产品-批量添加规格值」，默认关闭可重新唤起',
      '「规格值模板」栏：下拉选模板整体替换文本，创建模板 / 管理模板，已选模板时多出「保存模板」',
      '预置尺码、颜色、常规尺寸 3 个公共模板；创建模板需填名称并选公共/专属',
      '管理模板弹窗可改名称与类型、删除二次确认；模板库在两个页面间共享',
      '文本框 Ctrl+回车（⌘+回车）换行；内容为空时确认提示「请输入规格值」',
      '确认后按行拆分为规格值（去首尾空白、忽略空行）并提示「已添加 N 个规格值」',
    ],
    createdAt: '2026-10-24T02:43:24.430Z',
    updatedAt: '2026-10-26T06:30:15.991Z',
    url: 'https://licanrong0227.github.io/camel-captain/spec-value-template/',
  },
  {
    name: '敦煌网商品合规检测 · 商品信息视图与场景演示',
    id: 'dhgate-compliance-check-copy',
    summary: [
      '发起检测支持粘贴完整链接或纯 itemCode 自动补全，含一键粘贴、清空、点数消耗说明与重复提交提醒；提交后在原位出现「本次检测」摘要卡，先采集再逐项揭晓 6 项结果，完成后进入详情',
      '质检记录按状态 / 时间 / 结果筛选搜索分页，概览按「全部通过」或「N 处违规 · N 处疑似 · N 项建议自查 · N 项检测失败」分段着色',
      '详情页左右分栏：左侧商品信息（基本信息、主图、SKU 图、价格、尺码表、属性、详情图文），问题文字 / 图片 / 表格行高亮可点；右侧按违规 → 疑似 → 建议自查 → 检测失败 → 通过排序，顶部计数可按状态筛选与清除筛选，通过项折叠，支持圆点连线定位',
      '检测项条目只保留原因（关键词高亮）、建议方案与底部「检测不准？」；「结果不准」可选原因不准 / 建议不准 / 误报 / 其他并补充说明，通过项可「反馈漏报」填写漏报内容；反馈可取消，历史轮次只读；卡片内可切检测记录轮次与单项重新检测',
      '整品禁售 / 限售自查风险按「商品整体」位置展示；重新检测分「就地重检」与「重新采集并检测」，检测中可查看进度',
      '标注面板可切换全部通过 / 多处违规 / 采集失败等整页演示场景（集中在箱包模板记录）；规则说明页保留默认占位',
    ],
    createdAt: '2026-10-27T08:10:15.092Z',
    updatedAt: '2026-11-04T06:05:02.972Z',
    url: 'https://licanrong0227.github.io/camel-captain/dhgate-compliance-check-copy/',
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

type BadgeKind = 'new' | 'updated';

function getBadgeKind(item: PublishedPrototype): BadgeKind | null {
  const now = Date.now();
  if (now - new Date(item.updatedAt).getTime() >= NEW_WINDOW_MS) return null;
  return now - new Date(item.createdAt).getTime() < NEW_WINDOW_MS ? 'new' : 'updated';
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
      className={`pp-copy-btn${copied ? ' is-copied' : ''}`}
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

  const sortedPrototypes = useMemo(() => {
    const list = [...PUBLISHED_PROTOTYPES];
    list.sort((a, b) => {
      const diff = new Date(a[sortKey]).getTime() - new Date(b[sortKey]).getTime();
      return sortDir === 'desc' ? -diff : diff;
    });
    return list;
  }, [sortKey, sortDir]);

  const newCount = sortedPrototypes.filter((item) => getBadgeKind(item) === 'new').length;
  const updatedCount = sortedPrototypes.filter((item) => getBadgeKind(item) === 'updated').length;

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
            已发布 {sortedPrototypes.length} 个原型
            {newCount > 0 || updatedCount > 0
              ? `，近 ${NEW_WINDOW_DAYS} 天新增 ${newCount} 个、更新 ${updatedCount} 个`
              : ''}
          </span>
        </div>
        <table className="pp-table">
          <thead>
            <tr>
              <th className="pp-table__col-name">原型名称</th>
              <th>更新说明</th>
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
            </tr>
          </thead>
          <tbody>
            {sortedPrototypes.map((item) => {
            const badge = getBadgeKind(item);
            return (
              <tr key={item.id}>
                <td className="pp-table__name">
                  <span className="pp-table__name-text">{item.name}</span>
                  {badge && (
                    <span className={`pp-badge pp-badge--${badge}`}>
                      {badge === 'new' ? '新增' : '更新'}
                    </span>
                  )}
                </td>
                <td className="pp-table__summary">
                  <ol>
                    {item.summary.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ol>
                </td>
                <td className="pp-table__time">{formatTime(item.createdAt)}</td>
                <td className="pp-table__time">{formatTime(item.updatedAt)}</td>
                <td className="pp-table__url-cell">
                  <a className="pp-table__link" href={item.url} target="_blank" rel="noreferrer">
                    {item.url}
                  </a>
                  <CopyButton text={item.url} />
                </td>
              </tr>
            );
          })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
