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
    name: '超级导出弹窗',
    id: 'super-export-dialog',
    summary: [
      '公共「统一导出」弹窗：我的商品、我的订单、采购单跟踪、国际物流轨迹、订单明细报表 5 个来源页面共用 167 个导出字段，仅标题、提示文案、左栏来源排序与主键字段不同',
      '左栏按来源 / 分组多选字段，右栏已选字段可拖拽排序并标记「仅表头」；主键字段默认选中、不可取消或移除；底部实时显示已选数量与仅导出表头数量',
      '模版栏支持创建模版 / 管理模版 / 保存模版，模板类型分公共与子账号；内置「采购单数据导入模板」（18 字段）与「补录采购单导入模板」（14 字段）两个系统模板',
      '确认导出后弹出「导出任务已创建」弹窗，可打开任务管理器；标注面板「来源页面」可切换 5 个页面状态',
    ],
    createdAt: '2026-12-24T13:01:22.918Z',
    updatedAt: '2026-12-24T13:01:22.918Z',
    url: 'https://licanrong0227.github.io/camel-captain/super-export-dialog/',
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
    updatedAt: '2026-12-22T13:06:34.769Z',
    url: 'https://licanrong0227.github.io/camel-captain/personal-center-bi/',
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
    updatedAt: '2026-12-22T13:06:15.870Z',
    url: 'https://licanrong0227.github.io/camel-captain/operation-log/',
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
    updatedAt: '2026-12-22T13:05:54.985Z',
    url: 'https://licanrong0227.github.io/camel-captain/instant-consultation/',
  },
  {
    name: '帮助中心（前台）',
    id: 'help-center-copy',
    summary: [
      '前台帮助中心：左侧多级章节导航 + 右侧连续长页面正文，章节与正文块均为页内锚点',
      '「商品管理 › 添加商品」支持二级、三级导航；非末级节点显示子项数量，超长标题省略截断不挤压计数与箭头',
      '点击导航滚动到对应锚点并同步 URL hash；正文滚动反向高亮当前锚点，并自动展开其上级分组',
      '折叠仅通过节点右侧圆形箭头切换，支持一键展开 / 折叠全部分组',
    ],
    createdAt: '2026-09-17T08:46:07.445Z',
    updatedAt: '2026-12-22T13:05:36.578Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-copy/',
  },
  {
    name: '图片模板编辑（AI 图像编辑新版弹窗）',
    id: 'template-image-editor',
    summary: [
      '可嵌入编辑产品弹窗的新版图片编辑弹窗：基于图片编辑器（filerobot），左侧功能页签含标注、调整、水印、微调、滤镜、尺寸',
      '顶部「AI编辑」：输入调整描述或选择快捷选项（转白底、翻译、去水印、修复清晰度），处理中锁定其他编辑',
      '右侧图片列表按主图 / SKU图 / 站外推广图 / 详情图分组，选图切换编辑对象',
      '保存覆盖原图前需确认；算力消耗复用统一算力提示；编辑器加载失败时展示降级提示',
    ],
    createdAt: '2026-12-22T13:05:12.146Z',
    updatedAt: '2026-12-22T13:05:12.146Z',
    url: 'https://licanrong0227.github.io/camel-captain/template-image-editor/',
  },
  {
    name: '供应商系统',
    id: 'supplier-end',
    summary: [
      '发货确认与「编辑发货数量与单价」弹窗中，单价、数量、总价三者联动：修改单价或数量自动重算总价，修改总价自动按总价 ÷ 数量反算单价（保留 2 位小数）',
      '金额校验补充总价校验：单价 / 总价支持为空或最多 2 位小数，负数与非数字给出对应提示',
      '新增标注说明：商品单价和总价字段与商户端独立，商户未维护过的数据供应商修改会同步更新，商户维护过后两边各自维护',
    ],
    createdAt: '2026-12-22T13:04:50.677Z',
    updatedAt: '2026-12-25T13:03:25.915Z',
    url: 'https://licanrong0227.github.io/camel-captain/supplier-end/',
  },
  {
    name: '采购单跟踪',
    id: 'purchase-order-tracking',
    summary: [
      '「编辑采购信息」弹窗重构：采购单状态标签独占一行、采购渠道只读；金额以公式卡片展示——商品成本（RMB）= 商品单价 × 下单数量，采购总额（RMB）= 商品成本 + 采购运费 − 退款金额 + 运费退费 ± 修正金额，结果橙色高亮',
      '商品单价 / 下单数量 / 商品成本 / 采购运费 / 退款金额 / 运费退费 / 修正金额均可点击铅笔弹窗编辑；商品成本与商品单价联动（按 ÷ 下单数量反算），编辑商品单价支持「一键带入最近采购单价」，修正金额支持添加 / 删除多项并汇总合计',
      '操作日志支持「同步采购成本」：从采购渠道同步商品单价、下单数量、采购运费、退款金额、运费退费并重算商品成本与采购总额，逐项记录前后值',
      '导入采购数据校验与线上采购禁用字段说明同步更新；采购单跟踪 / 补录采购单 / 收货地址管理 / 采购报表可经右侧原型目录切换',
    ],
    createdAt: '2026-12-22T13:04:22.513Z',
    updatedAt: '2026-12-25T13:03:01.186Z',
    url: 'https://licanrong0227.github.io/camel-captain/purchase-order-tracking/',
  },
  {
    name: '订单明细报表',
    id: 'order-detail-report',
    summary: [
      '还原「报表 → 订单 → 订单明细报表」页：订单号、店铺名称、付款时间、采购 / 发货 / 上网状态、轨迹断更天数与订单标记等筛选条件',
      '分组多级表头宽表：基本信息、价格 / 成本信息、时间信息、预警信息、采购物流信息等列分组，表头吸顶',
      '支持列表设置、导出与分页（10–500 条 / 页）',
    ],
    createdAt: '2026-12-22T13:04:03.610Z',
    updatedAt: '2026-12-22T13:04:03.610Z',
    url: 'https://licanrong0227.github.io/camel-captain/order-detail-report/',
  },
  {
    name: 'anime.js 动画实验室',
    id: 'animejs-demo',
    summary: [
      '还原「交易 / 订单管理 / 我的订单」页：状态页签、筛选区、订单列表与底部批量操作栏，重点还原拆包、取消拆包、合包、解除合包完整链路',
      '拆包、取消拆包、合包、解除合包均真实改变订单结构：子单作为独立订单展示，可打开原订单信息弹窗查看主单与全部子单（主单只读、子单可批量操作）；拆包弹窗支持添加 / 删除包裹、数量夹取、校验与运单号分配，取消拆包确认时展示子单运单号并提示可复用',
      '「查看订单」打开订单详情弹窗（顶部汇总 + 9 个页签）；「处理申报信息」弹出与「我的订单 - 批处理申报信息」共用的申报弹窗，修改两端实时同步',
      '页签下方新增对应子状态筛选行：新订单（高风险 / 非高风险）、采购配货（采购状态 + 展示未申请运单号的订单）、仓库处理（提交平台状态）、物流运输（物流阶段）、已妥投（请款状态），接入列表筛选与数量统计',
      '「高级筛选」弹窗（左侧分类导航 + 全部筛选项，含纠纷退款筛选）与「设置」订单配置项弹窗；筛选区下方展示已选条件标签，支持单条移除与清空筛选',
      '行数据新增纠纷退款标识（纠纷全额退款 / 纠纷部分退款 + 感叹号，悬停显示退款金额），作为独立标签展示',
    ],
    createdAt: '2026-12-22T13:03:47.153Z',
    updatedAt: '2026-12-22T13:03:47.153Z',
    url: 'https://licanrong0227.github.io/camel-captain/animejs-demo/',
  },
  {
    name: '我的订单 · 拆单合单',
    id: 'my-order-split-merge',
    summary: [
      '行操作按订单状态参照线上动态展示并按线上顺序排列：线路审核、申请运单号（主按钮 + 下拉指定运单号）、代发采购、查看订单、标记、拆包、取消拆包、标记已妥投、提交到平台、请款、同步请款状态、退回、打印、补发、作废、一键出库、删除',
      '新增「线路审核」弹窗：快速搜索物流线、按物流分组折叠单选渠道；已合包订单展示合包提醒并列出全部合包订单，确认后包裹内全部订单共用所选物流渠道并同步更新，提示「审核成功，包裹内 N 个订单共用该物流渠道」',
      '新增「申请运单号」弹窗（仅本地演示，不提交敦煌）：已有运单号可选直接共用或重新申请；已合包订单展示合包提醒，确认后包裹内全部订单共用同一个运单号；指定运单号同样支持合包提醒与同步写入',
      '已合包订单保持独立订单行，采用浅橙描边卡片样式并展示「已合包 包裹号 xxx」链接（可复制），点击打开包裹信息弹窗；提交到平台固定文案不再出现修改运单入口，订单详情包裹 / 财务（采购成本明细）等同步线上口径',
    ],
    createdAt: '2026-12-19T10:11:03.742Z',
    updatedAt: '2026-12-25T13:03:52.120Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-order-split-merge/',
  },
  {
    name: '我的订单 · 批处理申报信息弹窗 · 新增申报参数',
    id: 'my-order-batch-declare',
    summary: [
      '任务列表筛选行下方新增统计指标：进行中任务、累计计划铺货、累计已上架，按全部任务统计并随进度实时更新',
      '发起铺货的类目仅展示后台已裂变商品的类目（可刊登数量不为 0 的父商品类目），不再提供全部类目',
      '刊登失败的采集商品先同步删除敦煌网对应商品，再回裂变池等待后台二次裂变',
      '刊登时按商品尺码表创建尺码模板，命名为「尺码表类型_父商品itemcode」，同父商品同类型模板已存在则直接复用',
      '任务列表按状态、创建时间筛选，展示店铺、类目、计划数量、已上架与进度；任务详情支持终止任务，有在审商品时先进入终止中',
      '状态标签悬停提示终止方式（用户手动终止 / 超过半小时未匹配到合适的铺货商品，系统自动终止 / 所选类目均不在所选店铺的经营类目中，无法铺货）；所选类目全部不在店铺经营类目中时任务提前自动终止',
      '标注面板提供页面目录，并挂载需求说明（PRD）与处理流程图两份文档',
    ],
    createdAt: '2026-10-19T10:27:40.425Z',
    updatedAt: '2026-12-22T13:03:07.843Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-order-batch-declare/',
  },
  {
    name: 'AI铺货',
    id: 'ai-distribution',
    summary: [
      '任务列表筛选行下方新增统计指标：进行中任务、累计计划铺货、累计已上架，按全部任务统计并随进度实时更新',
      '发起铺货的类目仅展示后台已裂变商品的类目（可刊登数量不为 0 的父商品类目），不再提供全部类目',
      '刊登失败的采集商品先同步删除敦煌网对应商品，再回裂变池等待后台二次裂变',
      '刊登时按商品尺码表创建尺码模板，命名为「尺码表类型_父商品itemcode」，同父商品同类型模板已存在则直接复用',
      '任务列表按状态、创建时间筛选，展示店铺、类目、计划数量、已上架与进度；任务详情支持终止任务，有在审商品时先进入终止中',
      '标注面板提供页面目录，并挂载需求说明（PRD）与处理流程图两份文档',
    ],
    createdAt: '2026-12-10T10:26:04.208Z',
    updatedAt: '2026-12-23T11:46:40.895Z',
    url: 'https://licanrong0227.github.io/camel-captain/ai-distribution/',
  },
  {
    name: '编辑产品弹窗 - 基本页签',
    id: 'edit-product-dialog-v2',
    summary: [
      '产品规格两组（Color（颜色）/ 自定义规格）统一为带标题栏的卡片区块：规格名称改为固定不可编辑加粗标题，去掉「规格名称」标签与字数计数',
      '「图片模式」开关与「删除规格」按钮收进卡片标题栏，标题栏下方包住「规格值」行与规格值卡片；规格值操作与卡片样式保持不变，规格文档同步更新',
    ],
    createdAt: '2026-10-28T09:41:14.247Z',
    updatedAt: '2026-12-25T12:00:28.975Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog-v2/',
  },
  {
    name: '我的商品 - 全部商品',
    id: 'my-products',
    summary: [
      '批量操作扩充：批量上架 / 批量下架 / 批量导入Pid码 / 批量彻底删除 / 设置关联模板商品，并支持收起 / 展开操作',
      '彻底删除确认按商品是否已刊登区分：未刊登仅本地删除，已刊登同步从线上店铺删除；提交平台前提示确认店铺后台编辑权限',
      '新增商品合规检测状态徽标（检测中 / 通过 / 未通过），悬停显示检测时间与摘要，点击查看检测结果或检测进度',
      '新增「批量查找」弹窗：按查询条件多行输入（换行分隔、最多 1000 条、不支持模糊查找）并回填筛选',
      '列表新增「采集源 / 来源」列，展示敦煌网 / 亚马逊 / 1688 等来源并可跳转',
    ],
    createdAt: '2026-11-21T09:15:38.686Z',
    updatedAt: '2026-12-22T08:43:02.578Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products/',
  },
  {
    name: '骆驼队长 App（移动端）',
    id: 'camel-captain-app',
    summary: [
      '商品卡片指标扩为 8 项：新增「整店广告消耗」（位于广告消耗右侧，取所属店铺区间内全部广告类型的消耗之和，不随当前广告类型筛选变化）与「广告消耗占比」（= 广告消耗 / 整店广告消耗，分母为 0 显示「-」）',
      '计划卡片指标调整为 6 项：新增「整店广告消耗」，去掉广告订单数与点击量，改为展示广告消耗占比 / 广告 GMV 占比',
      '商品明细 Sheet 指标卡扩为 8 张（新增整店广告消耗、广告消耗占比）、计划明细 Sheet 6 张，均支持点卡切换走势；指标说明气泡与规格 / 标注文档同步更新',
    ],
    createdAt: '2026-11-17T10:27:18.292Z',
    updatedAt: '2026-12-25T13:02:11.303Z',
    url: 'https://licanrong0227.github.io/camel-captain/camel-captain-app/',
  },
  {
    name: '首页驾驶舱（店铺 + 广告）',
    id: 'home-dashboard',
    summary: [
      '商品视图新增「整店广告消耗」（位于广告消耗右侧）与「广告消耗占比」（位于广告 GMV 占比左侧，= 广告消耗 / 整店广告消耗），商品广告抽屉顶部扩为 8 张卡并同步新指标',
      '计划视图新增「整店广告消耗」列，去掉「广告订单数」「点击量」列，改为「广告消耗占比」「广告 GMV 占比」；计划广告抽屉顶部 6 张卡并去掉广告订单数、点击量卡（下方流量、转化静态卡保留）',
      '整店广告消耗取所属店铺在区间内全部广告类型的广告消耗之和，不随当前广告类型筛选变化；分母为 0 显示「-」',
      '店铺视图与店铺抽屉不变，指标说明气泡、筛选提示与规格 / 标注文档同步更新',
    ],
    createdAt: '2026-11-06T08:00:21.222Z',
    updatedAt: '2026-12-25T13:02:34.992Z',
    url: 'https://licanrong0227.github.io/camel-captain/home-dashboard/',
  },
  {
    name: '商品采集',
    id: 'product-collection',
    summary: [
      '采集过程逐条处理未成功的链接：弹出「采集未成功」提示，可重新尝试采集或放弃采集，结果回写并保留在记录中',
      '重复采集询问：命中已采集过的链接时弹出重复采集弹窗，展示重复链接并选择新增 / 阻止 / 覆盖，可勾选「不再提醒」',
      '「商品配置项」统一设置弹窗：左侧采集默认项 / 认领默认项 / 导入默认项 / 发布默认项四项切换，取消不保存，确定后提示「保存成功」',
      '采集默认项含实时采集、重复采集（询问 / 新增 / 阻止 / 覆盖）、自动检测违禁词并拦截、自动翻译、采集视频、采集每个 sku 价格、无详情自动附加主图作为详情共 7 项（采集运费、采集时自动过滤产品模板不提供配置项，采集时默认执行）',
    ],
    createdAt: '2026-11-23T08:12:00.884Z',
    updatedAt: '2026-12-24T11:15:37.073Z',
    url: 'https://licanrong0227.github.io/camel-captain/product-collection/',
  },
  {
    name: '自动编辑弹窗 - 多模块批量编辑',
    id: 'auto-edit-dialog-copy2',
    summary: [
      '「图片视频」入口的「移除无效图片」默认勾选，处理图片较多时提示处理时间可能较长，建议只在发现较多无效图片时使用',
      '勾选并确定后删除所有无法正常请求的图片，入口计数由 10 改为 11',
      '服务区「新建尺码模板」弹窗与编辑产品弹窗共用，创建成功后提示「尺码模板已创建」',
    ],
    createdAt: '2026-10-19T07:34:45.253Z',
    updatedAt: '2026-12-18T09:53:17.450Z',
    url: 'https://licanrong0227.github.io/camel-captain/auto-edit-dialog-copy2/',
  },
  {
    name: '认领商品弹窗',
    id: 'claim-product-dialog',
    summary: [
      '认领方式里的刊登配置与「更新发布弹窗」共用 PublishSettings 组件，定时发布时间 / 次日继续刊登时间面板向上展开避免被底部按钮裁切',
      '店铺列表新增搜索：按店铺名称实时过滤，可一键清空，无匹配时显示「没有匹配的店铺」；全选只作用于当前可见店铺',
      '选「认领并发布」时底部常显提示「请先通过批量编辑完善商品信息，否则可能发布失败」，并隐藏「直接认领」按钮',
      '店铺演示数据覆盖 9 个店铺',
    ],
    createdAt: '2026-11-05T06:14:11.552Z',
    updatedAt: '2026-12-18T06:42:00.908Z',
    url: 'https://licanrong0227.github.io/camel-captain/claim-product-dialog/',
  },
  {
    name: '更新发布弹窗-循环刊登策略',
    id: 'update-publish-dialog',
    summary: [
      '刊登配置抽取为共用组件 PublishSettings，与认领商品弹窗共用；水印位置 / 角度规则保持「位置随机、角度保持横向」',
      '标题策略与备选标题策略的「AI 重新生成」选项悬停显示通用算力气泡：消耗多少算力、当前积分刷新与「积分不足？去充值」',
      '主图策略新增「随机首图拼图」：提供 8 个拼图模板（4 / 7 张包类模板与 11 / 14 / 16 / 19 / 20 / 23 张推荐模板），从 SKU 图随机拼成首图，每刊登一次重新随机生成',
      '备选首图支持上传多张图片与「备选首图策略」（随机打乱 / 固定首图+随机文字水印 / 随机首图拼图）',
    ],
    createdAt: '2026-10-15T08:53:01.479Z',
    updatedAt: '2026-12-18T06:33:31.081Z',
    url: 'https://licanrong0227.github.io/camel-captain/update-publish-dialog/',
  },
  {
    name: '主图拼图',
    id: 'main-image-collage',
    summary: [
      '新增 4-1 竖长模板（1 张竖长图 + 右侧 3 张竖排）与 7-4 模板（四方格 + 底部长条），共 15 个模板',
      '11 张及以上模板统一带「推荐」角标，14 / 16 / 19 / 20 / 23 张收进「更多」下拉悬停展开',
      '新增内置图标贴纸：13 类图标与自定义上传，图标背景可选白色 / 透明，支持旋转、左右镜像与格子换位',
      '图标弹窗与批量美图共用：自定义图标上传默认选中最新上传的图标并置顶，支持删除自定义图标',
    ],
    createdAt: '2026-11-19T07:39:25.078Z',
    updatedAt: '2026-12-18T03:06:02.988Z',
    url: 'https://licanrong0227.github.io/camel-captain/main-image-collage/',
  },
  {
    name: '批量美图 - 五种处理方式',
    id: 'batch-image-white-bg-copy',
    summary: [
      '「开始处理」与去水印版本按钮改为整按钮悬停弹出算力消耗气泡，展示当前积分（支持刷新）与「积分不足？去充值」入口',
      '「去充值」打开映射自 personal-center-bi 的购买权益弹窗，支持 AI算力 / 店铺数量切换与关闭返回',
      '「停止处理」先弹「终止任务」二次确认；「修复清晰度」点击开始处理直接处理；「后台处理」仅处理中显示',
      '图标弹窗与主图拼图共用：自定义图标上传默认选中最新上传的图标并置顶，支持删除自定义图标',
    ],
    createdAt: '2026-10-23T02:39:47.448Z',
    updatedAt: '2026-12-18T03:05:28.699Z',
    url: 'https://licanrong0227.github.io/camel-captain/batch-image-white-bg-copy/',
  },
  {
    name: 'AI克隆弹窗 - 我的商品',
    id: 'ai-clone-dialog',
    summary: [
      '「我的商品」勾选商品后调起「AI克隆（已选 N 条）」弹窗，关闭后可用按钮重新唤起；克隆方式可选目标店铺或克隆到原店铺',
      '克隆配置：商品标题随机打乱 / AI 重新生成；商品主图随机打乱 / 取 SKU 图替换首图 / 上传替换首图 / 首图+水印 / 随机首图拼图（含拼图模板与 SKU 图不足时的处理方式）',
      '水印配置支持文字水印、店铺名称水印、图片水印 / 图标，可调字号 / 大小 / 透明度 / 位置 / 角度，并提供水印模板的创建、管理与保存',
      '「指定克隆SKU」按商品勾选规格值，可仅克隆被选中的 SKU，默认克隆全部 SKU',
      '底部按克隆方式统计已选店铺与已选商品，「克隆」「直接上架」分别提交并轻提示目标店铺与已启用配置',
    ],
    createdAt: '2026-10-20T06:25:03.629Z',
    updatedAt: '2026-12-17T09:51:00.705Z',
    url: 'https://licanrong0227.github.io/camel-captain/ai-clone-dialog/',
  },
  {
    name: '任务管理器弹窗',
    id: 'task-manager-dialog',
    summary: [
      '批量编辑任务新增「查看编辑项」：按模块列出每个编辑项目与具体调整内容',
      '商品明细行内最多展示 2 条失败原因，超过 2 条折叠为「查看全部 N 项」，点击打开失败原因弹窗',
      '批量编辑失败明细支持查看失败图片，新增「翻译后图片尺寸不足 800×800」场景',
    ],
    createdAt: '2026-11-12T03:25:22.442Z',
    updatedAt: '2026-12-17T07:50:32.470Z',
    url: 'https://licanrong0227.github.io/camel-captain/task-manager-dialog/',
  },
  {
    name: '订单配置项弹窗',
    id: 'order-config-dialog',
    summary: [
      '「订单列表」页签配置发货预警、采购预警、订单商品信息自动折叠三个开关（默认均开启）',
      '新增「申报信息」页签：自动填写单位价值（订单商品金额 / 固定金额，选固定金额时就地显示步进数字输入框）与自动填写海关编码（自动获取 / 固定编码）',
      '「自动获取」海关编码时说明根据商品中文名自动填入查询到的第一个符合条件的海关编码；「固定编码」时显示编码输入框',
      '弹窗每次重新打开回到「订单列表」页签并恢复默认值',
    ],
    createdAt: '2026-11-04T12:27:20.157Z',
    updatedAt: '2026-12-15T02:33:57.623Z',
    url: 'https://licanrong0227.github.io/camel-captain/order-config-dialog/',
  },
  {
    name: '个人中心 - 会员中心（我的权益 / 优惠券）',
    id: 'member-center',
    summary: [
      '「算力明细」改为在当前弹窗内打开，与「个人中心 - 算力明细」共用同一组件，不再跳转独立页面',
      '「我的权益」隐藏「专用额度」分组，暂不展示专用店铺 / 算力 / 商品 / 订单 / 定时刊登 / 循环刊登',
    ],
    createdAt: '2026-11-19T08:22:27.107Z',
    updatedAt: '2026-12-12T07:56:25.150Z',
    url: 'https://licanrong0227.github.io/camel-captain/member-center/',
  },
  {
    name: '基础配置 - 尺码模板设置',
    id: 'basic-config-pages-copy',
    summary: [
      '还原「商品 → 基础配置 → 尺码模板设置」页，模板归属到店铺，列表展示店铺、发布类目、模板名称与操作',
      '新增 / 编辑模板维护店铺、发布类目（末级类目级联）、尺码表类型、模板名称与尺码误差、测量项 / 尺码矩阵',
      '同步尺码模板按店铺 + 现有发布类目或指定类目多选拉取；新增、修改、复制后自动同步保持一致',
      '复制模板校验目标类目与源模板的尺码表结构，不一致时拦截；删除二次确认',
    ],
    createdAt: '2026-12-09T03:11:46.868Z',
    updatedAt: '2026-12-12T07:10:58.333Z',
    url: 'https://licanrong0227.github.io/camel-captain/basic-config-pages-copy/',
  },
  {
    name: '自动铺货 - 租户与商品池',
    id: 'auto-distribution-admin',
    summary: [
      '循环裂变配置文案更正：公式 2 · 刊登价格说明由「买家刊登到店铺时生成」改为「卖家刊登到店铺时生成」',
      '自动铺货后台：铺货租户从已注册租户中选择，配置店铺数、算力、商品数等六项专用额度后提交审核',
      '铺货租户审核：对比修改前后值，填写审核备注后驳回或通过；修改额度需重新审核',
      '商品池按批次管理链接，采集池裂变出裂变池商品，配置弹窗分采集 / 裂变 / 铺货设置 / 循环裂变配置四个页签',
      '自动裂变含采集完成、低于水位线两个场景；采集池类目筛选为多级级联多选，任选一级包含全部子类，多条件为或关系',
    ],
    createdAt: '2026-12-09T03:11:37.172Z',
    updatedAt: '2026-12-25T05:58:27.330Z',
    url: 'https://licanrong0227.github.io/camel-captain/auto-distribution-admin/',
  },
  {
    name: '商品合规检测（第 1 版）',
    id: 'dhgate-compliance-check-copy-copy',
    summary: [
      '发起检测、质检记录、质检详情、规则说明四个页面，支持完整链接或 itemCode 自动补全',
      '6 项质检项动态轮询返回结果，展示违规 / 疑似 / 通过 / 失败状态与点数消耗说明',
      '详情支持按商品信息维度与按检测项维度查看，问题标记定位与单项重检',
      '最近检测记录展示状态与质检概览，支持点赞点踩反馈',
    ],
    createdAt: '2026-12-09T03:49:06.696Z',
    updatedAt: '2026-12-09T03:49:06.696Z',
    url: 'https://licanrong0227.github.io/camel-captain/dhgate-compliance-check-copy-copy/',
  },
  {
    name: '铺货管理',
    id: 'distribution-management',
    summary: [
      '新增「铺货」一级菜单：铺货店铺管理、铺货商品管理',
      '铺货店铺：从已授权店铺关联，按店铺配置运费 / 售后模板、店铺折扣与经营类目，关联后不可解绑',
      '铺货商品：已认领商品列表，按店铺 / 商品 / 状态筛选，支持认领新商品、认领到新店铺',
      '商品详情与采集池商品详情展示各店铺裂变商品、认领 / 刊登时间、认领价与刊登价',
    ],
    createdAt: '2026-12-09T03:13:33.018Z',
    updatedAt: '2026-12-09T03:31:01.839Z',
    url: 'https://licanrong0227.github.io/camel-captain/distribution-management/',
  },
  {
    name: '我的商品 - 认领异常',
    id: 'my-products-claim-exception',
    summary: [
      '我的商品新增「认领异常」分组与筛选入口，展示批量认领成功但部分处理失败的商品',
      '2 条演示商品用红色异常提示条逐条展示全部原因：重量为 0、标题翻译失败、规格图下载失败',
      '商品状态显示「认领异常」，本页仅查看，不提供处理与发布入口',
    ],
    createdAt: '2026-12-09T03:14:23.449Z',
    updatedAt: '2026-12-09T03:14:23.449Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products-claim-exception/',
  },
  {
    name: 'Mood recognition · ERP 发布页集成演示',
    id: 'mood-recognition-erp',
    summary: [
      'ERP「发布商品」页集成演示：8 项发布检查，缺项可一键推荐值或发起合规检测',
      '困惑时在鼠标旁给出字段相关疑问，点击打开帮助中心对应章节；自动引导可开关',
      '帮助中心抽屉还原 13 个模块 / 65 个章节，并补充 6 篇发布商品帮助文章',
      '情绪读数由本地行为引擎模拟，正式接入时替换为官方模型',
    ],
    createdAt: '2026-12-09T03:14:09.956Z',
    updatedAt: '2026-12-09T03:14:09.956Z',
    url: 'https://licanrong0227.github.io/camel-captain/mood-recognition-erp/',
  },
  {
    name: 'Mood recognition · 模型资料',
    id: 'mood-recognition-demo',
    summary: [
      'Mood recognition 模型资料页：中性 / 沮丧 / 困惑 / 迷失 / 离开五种状态与行为特征说明',
      '实时演示可触发晃动、连点、绕圈、回滚、离开等场景，切换情绪读数',
      '模型能力、安装说明与许可证信息参考页',
    ],
    createdAt: '2026-12-09T03:13:59.774Z',
    updatedAt: '2026-12-09T03:13:59.774Z',
    url: 'https://licanrong0227.github.io/camel-captain/mood-recognition-demo/',
  },
  {
    name: '编辑产品弹窗 - 关联产品模板',
    id: 'edit-product-dialog-related-template',
    summary: [
      '还原编辑产品弹窗基本信息：左侧商品列表、销售方案、包装尺寸、服务与货源信息',
      '服务区新增「产品模板」下拉与「同步」按钮，用于选择关联产品模板',
      '红点标注产品模板数据来源（关联产品模板接口）与新增 / 修改关联模板的接口调用',
    ],
    createdAt: '2026-12-09T03:13:45.418Z',
    updatedAt: '2026-12-09T03:13:45.418Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog-related-template/',
  },
  {
    name: '广告看板（链接产出）',
    id: 'ad-link-board',
    summary: [
      '以商品链接为核心的广告看板：广告消耗、广告 GMV、整店 GMV、广告 GMV 占比与 ROAS，均带环比',
      '店群店铺对比表与单店主链接表，点链接打开右侧抽屉查看按天走势与多时间对比',
      '支持补单剔除：按订单标签多选、按订单号或金额扣减，可切换原始数据口径',
      '筛选即改即生效，日期区间上限 31 天；广告数据按手动同步入库',
    ],
    createdAt: '2026-12-09T03:11:26.519Z',
    updatedAt: '2026-12-09T03:11:26.519Z',
    url: 'https://licanrong0227.github.io/camel-captain/ad-link-board/',
  },
  {
    name: '子账号管理',
    id: 'sub-account-management',
    summary: [
      '顶部导航精简：仅保留「系统」，下拉分组为账号 / 权限（子账号管理），当前项「子账号管理」橙色高亮，其余模块入口移除',
    ],
    createdAt: '2026-11-26T07:22:15.947Z',
    updatedAt: '2026-12-08T10:06:30.675Z',
    url: 'https://licanrong0227.github.io/camel-captain/sub-account-management/',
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
      '更新标注说明：目录树拖放位置与关联文档校验、富文本编辑器保存与删除文档规则',
    ],
    createdAt: '2026-10-23T09:02:23.522Z',
    updatedAt: '2026-12-08T09:52:34.295Z',
    url: 'https://licanrong0227.github.io/camel-captain/help-center-admin-copy-copy/',
  },
  {
    name: '我的商品 - 批量关联产品模板',
    id: 'my-products-batch-related-template',
    summary: [
      '批量操作「批量关联产品模板」更名为「设置关联模板商品」，弹窗标题同步',
      '按钮仍在「已上架」下勾选商品时出现；弹窗按店铺逐行配置模板、展示位与同步规则保持不变',
    ],
    createdAt: '2026-10-21T06:09:15.772Z',
    updatedAt: '2026-12-08T09:52:14.069Z',
    url: 'https://licanrong0227.github.io/camel-captain/my-products-batch-related-template/',
  },
  {
    name: '编辑产品弹窗-主图拼图',
    id: 'edit-product-dialog-media',
    summary: [
      '新增「AI生成视频」：选择参考图（主图 / 站外推广图 / SKU 图 / 详情图，最多 9 张）、视频时长与画面比例，提示预计消耗算力',
      '生成中视频位显示转菊花与「AI 生成中」，可停止生成；确认弹窗说明停止后已消耗的算力无法返还',
      '关闭生成弹窗不影响视频生成；生成中「AI生成视频」按钮禁用并提示「视频生成中，暂不可再次生成」',
    ],
    createdAt: '2026-10-13T11:04:04.889Z',
    updatedAt: '2026-12-08T09:51:33.562Z',
    url: 'https://licanrong0227.github.io/camel-captain/edit-product-dialog-media/',
  },
  {
    name: '个人中心-算力明细',
    id: 'personal-center-page',
    summary: [
      '页面改为独立弹窗页，只承载「算力明细」弹窗（变动明细 / 消费日志 / 算力定价），原个人中心整页内容移除',
      '加载即默认打开弹窗，关闭后页面居中显示「重新打开算力明细」，重开回到变动明细并重置筛选与分页',
      '变动明细 16 条演示数据：可用算力 539.00 / 冻结算力 0.00 / 累计充值 500.00 / 累计消费 64.00',
    ],
    createdAt: '2026-09-30T08:51:07.486Z',
    updatedAt: '2026-12-08T09:50:10.299Z',
    url: 'https://licanrong0227.github.io/camel-captain/personal-center-page/',
  },
  {
    name: '会员到期提醒弹窗',
    id: 'member-expire-dialog',
    summary: [
      '会员到期提醒弹窗：即将到期、今天到期、已到期三种状态',
      '展示会员等级、到期时间与剩余天数，提供「稍后提醒」「立即续费」',
      '关闭后可重新打开；演示面板可切换剩余 1 / 7 / 15 / 0 天',
    ],
    createdAt: '2026-12-02T09:09:52.569Z',
    updatedAt: '2026-12-02T09:09:52.569Z',
    url: 'https://licanrong0227.github.io/camel-captain/member-expire-dialog/',
  },
  {
    name: '主图拼图配置',
    id: 'collage-config-admin',
    summary: [
      '后台「运营 → 拼图配置 → 主图拼图配置」：模板列表、重置与新增模板',
      '新增 / 编辑模板维护模板名称、模板类型、模板版式（从 15 套内置模板选择）、画布格子与启用状态',
      '推荐类目按父级级联选择，勾选上级同步选中全部末级；可关联循环刊登的随机首图拼图',
      '删除模板需二次确认；停用后主图拼图与循环刊登都不展示该模板',
    ],
    createdAt: '2026-12-01T07:26:05.659Z',
    updatedAt: '2026-12-01T07:57:37.703Z',
    url: 'https://licanrong0227.github.io/camel-captain/collage-config-admin/',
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

  const newCount = sortedPrototypes.filter((item) => getBadgeKind(item) === 'new').length;
  const updatedCount = sortedPrototypes.filter((item) => getBadgeKind(item) === 'updated').length;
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
              : `已发布 ${totalCount} 个原型${
                  newCount > 0 || updatedCount > 0
                    ? `，近 ${NEW_WINDOW_DAYS} 天新增 ${newCount} 个、更新 ${updatedCount} 个`
                    : ''
                }`}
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
            {sortedPrototypes.length === 0 && (
              <tr>
                <td className="pp-empty" colSpan={5}>
                  没有找到名称包含「{keyword.trim()}」的原型
                </td>
              </tr>
            )}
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
    </div>
  );
}
