import React, { useState } from 'react';
import { Tag } from '../components/ui';
import { DISTRIBUTION_ORDERS, MY_CUSTOMERS } from '../data';

type DistributionTab = 'board' | 'customers';

function splitQuota(value: string): { used: string; limit: string } {
  const [used, limit] = value.split('/');
  return { used: used || '-', limit: limit || '-' };
}

export default function ProfileDistributionPage() {
  const [tab, setTab] = useState<DistributionTab>('board');

  return (
    <div className="se-card se-profile-panel">
      <div className="se-line-tabs">
        <button
          type="button"
          className={`se-line-tab ${tab === 'board' ? 'is-active' : ''}`}
          onClick={() => setTab('board')}
        >
          数据看板
        </button>
        <button
          type="button"
          className={`se-line-tab ${tab === 'customers' ? 'is-active' : ''}`}
          onClick={() => setTab('customers')}
        >
          我的客户
        </button>
      </div>

      {tab === 'board' ? (
        <div className="se-distribution-body">
          <div className="se-section-title">本平台客户订单</div>
          <div className="se-table-scroll">
            <table className="se-table se-data-table">
              <thead>
                <tr>
                  <th style={{ width: 420 }}>商品</th>
                  <th style={{ width: 120 }}>客户</th>
                  <th style={{ width: 200 }}>订单编号</th>
                  <th style={{ width: 90 }}>数量</th>
                  <th style={{ width: 120 }}>实收金额</th>
                  <th style={{ width: 110 }}>订单状态</th>
                </tr>
              </thead>
              <tbody>
                {DISTRIBUTION_ORDERS.length === 0 ? (
                  <tr className="se-empty-row">
                    <td colSpan={6}>
                      <div className="se-empty">暂无数据</div>
                    </td>
                  </tr>
                ) : (
                  DISTRIBUTION_ORDERS.map((order) => (
                    <tr key={order.orderNo}>
                      <td>{order.product}</td>
                      <td>{order.customer}</td>
                      <td>{order.orderNo}</td>
                      <td>{order.qty}</td>
                      <td>{order.amount}</td>
                      <td>
                        <Tag type="success">{order.status}</Tag>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="se-inline-total">共 {DISTRIBUTION_ORDERS.length} 条</div>
        </div>
      ) : null}

      {tab === 'customers' ? (
        <div className="se-distribution-body">
          <div className="se-section-title">我的客户</div>
          <div className="se-table-scroll">
            <table className="se-table se-data-table se-customer-table">
              <thead>
                <tr>
                  <th>姓名</th>
                  <th>用户名</th>
                  <th>手机号</th>
                  <th>邮箱</th>
                  <th>QQ</th>
                  <th>注册时间</th>
                  <th>店铺数</th>
                  <th>上限</th>
                  <th>订单数</th>
                  <th>上限</th>
                  <th>消费总金额</th>
                  <th>算力余额</th>
                  <th>积分</th>
                  <th>优惠券</th>
                  <th>子账号数</th>
                  <th>会员类型</th>
                  <th>会员周期</th>
                </tr>
              </thead>
              <tbody>
                {MY_CUSTOMERS.length === 0 ? (
                  <tr className="se-empty-row">
                    <td colSpan={17}>
                      <div className="se-empty">暂无数据</div>
                    </td>
                  </tr>
                ) : (
                  MY_CUSTOMERS.map((customer) => {
                    const shops = splitQuota(customer.shops);
                    const orders = splitQuota(customer.orders);
                    return (
                      <tr key={customer.username}>
                        <td>{customer.name}</td>
                        <td>{customer.username}</td>
                        <td>{customer.phone}</td>
                        <td>{customer.email}</td>
                        <td>{customer.qq}</td>
                        <td>{customer.regTime}</td>
                        <td>{shops.used}</td>
                        <td>{shops.limit}</td>
                        <td>{orders.used}</td>
                        <td>{orders.limit}</td>
                        <td>{customer.total}</td>
                        <td>{customer.credit}</td>
                        <td>{customer.points}</td>
                        <td>{customer.coupons}</td>
                        <td>{customer.subAccounts}</td>
                        <td>
                          <Tag type={customer.memberType === '至尊会员' ? 'warning' : 'primary'}>
                            {customer.memberType}
                          </Tag>
                        </td>
                        <td>{customer.memberPeriod}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="se-inline-total">共 {MY_CUSTOMERS.length} 条</div>
        </div>
      ) : null}
    </div>
  );
}
