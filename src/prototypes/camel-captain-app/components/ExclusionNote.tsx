import React from 'react';

export function ExclusionNote() {
  return (
    <div className="cc-excl-notice">
      <span className="cc-excl-notice-tag">影响范围</span>
      <span className="cc-excl-notice-text">
        保存后，命中订单按订单支付日期从对应日期的 GMV 中剔除；影响店铺销售额、首页总销售额与 GMV 趋势曲线；订单量、商品销量等计数不变；广告消耗、广告 GMV、投产比不变。
      </span>
    </div>
  );
}
