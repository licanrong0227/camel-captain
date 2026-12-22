import React, { useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { ClearableInput, Select, Tag } from '../components/ui';
import { MEMBER_ORDERS, MemberOrder, ORDER_TYPE_OPTIONS } from '../data';

interface AppliedFilter {
  field: 'orderNo' | 'type';
  orderNo: string;
  type: string;
}

const EMPTY_APPLIED: AppliedFilter = { field: 'orderNo', orderNo: '', type: '' };

export default function ProfileOrderPage() {
  const [field, setField] = useState<'orderNo' | 'type'>('orderNo');
  const [orderNo, setOrderNo] = useState('');
  const [type, setType] = useState('');
  const [applied, setApplied] = useState<AppliedFilter>(EMPTY_APPLIED);
  const [pageIndex, setPageIndex] = useState(1);
  const [jumpText, setJumpText] = useState('');
  const pageSize = 10;

  const filtered = useMemo(() => {
    let list = MEMBER_ORDERS;
    if (applied.field === 'orderNo' && applied.orderNo.trim()) {
      const keyword = applied.orderNo.trim().toLowerCase();
      list = list.filter((order) => order.orderNo.toLowerCase().includes(keyword));
    }
    if (applied.field === 'type' && applied.type) {
      list = list.filter((order) => order.type === applied.type);
    }
    return list;
  }, [applied]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(pageIndex, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSearch = () => {
    setApplied({ field, orderNo, type });
    setPageIndex(1);
  };

  const handleReset = () => {
    setField('orderNo');
    setOrderNo('');
    setType('');
    setApplied(EMPTY_APPLIED);
    setPageIndex(1);
    setJumpText('');
  };

  const renderOrder = (order: MemberOrder) => (
    <tr key={order.orderNo}>
      <td>{order.orderNo}</td>
      <td>{order.type}</td>
      <td>{order.pay}</td>
      <td>
        <Tag type={order.status === '已支付' ? 'success' : 'info'} effect="plain">
          {order.status}
        </Tag>
      </td>
      <td>
        <div className="se-cell-multiline">下单: {order.orderTime}</div>
        <div className="se-cell-multiline">支付: {order.payTime}</div>
      </td>
      <td>{order.period}</td>
      <td>{order.count}</td>
      <td>{order.amount}</td>
      <td>{order.invoice}</td>
      <td>{order.invoiceable}</td>
      <td>{order.discount}</td>
      <td>{order.couponId || '-'}</td>
    </tr>
  );

  return (
    <div className="se-card se-profile-panel">
      <div className="se-inline-filter">
        <div className="se-query-item">
          <Select
            value={field}
            options={[
              { label: '订单号', value: 'orderNo' },
              { label: '订单类型', value: 'type' },
            ]}
            onChange={(value) => setField(value as 'orderNo' | 'type')}
            style={{ width: 130 }}
          />
        </div>
        {field === 'orderNo' ? (
          <div className="se-query-item">
            <ClearableInput
              value={orderNo}
              onChange={setOrderNo}
              placeholder="请输入订单号"
              width={220}
              onEnter={handleSearch}
            />
          </div>
        ) : (
          <div className="se-query-item">
            <Select
              clearable
              value={type}
              placeholder="全部"
              options={ORDER_TYPE_OPTIONS}
              onChange={(value) => setType(value ? String(value) : '')}
              style={{ width: 180 }}
            />
          </div>
        )}
        <button type="button" className="se-btn se-btn--primary" onClick={handleSearch}>
          <Search size={13} strokeWidth={2} />
          搜索
        </button>
        <button type="button" className="se-btn" onClick={handleReset}>
          <RefreshCw size={13} strokeWidth={2} />
          重置
        </button>
      </div>

      <div className="se-table-scroll">
        <table className="se-table se-data-table se-order-table">
          <thead>
            <tr>
              <th style={{ width: 172 }}>订单号</th>
              <th style={{ width: 92 }}>订单类型</th>
              <th style={{ width: 82 }}>支付方式</th>
              <th style={{ width: 86 }}>订单状态</th>
              <th style={{ width: 172 }}>时间</th>
              <th style={{ width: 74 }}>生效周期</th>
              <th style={{ width: 64 }}>订单数</th>
              <th style={{ width: 80 }}>交易金额</th>
              <th style={{ width: 76 }}>是否开票</th>
              <th style={{ width: 92 }}>可开票金额</th>
              <th style={{ width: 80 }}>优惠金额</th>
              <th style={{ width: 166 }}>优惠券关联ID</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr className="se-empty-row">
                <td colSpan={12}>
                  <div className="se-empty">暂无数据</div>
                </td>
              </tr>
            ) : (
              pageRows.map(renderOrder)
            )}
          </tbody>
        </table>
      </div>

      <div className="se-profile-pagination">
        <span className="se-pagination-total">共 {total} 条</span>
        {totalPages > 1 ? (
          <div className="se-pagination-pages">
            <button
              type="button"
              className="se-page-btn se-page-btn--arrow"
              disabled={safePage <= 1}
              onClick={() => setPageIndex(Math.max(1, safePage - 1))}
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
              <button
                key={page}
                type="button"
                className={`se-page-btn ${page === safePage ? 'is-active' : ''}`}
                onClick={() => setPageIndex(page)}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              className="se-page-btn se-page-btn--arrow"
              disabled={safePage >= totalPages}
              onClick={() => setPageIndex(Math.min(totalPages, safePage + 1))}
            >
              ›
            </button>
          </div>
        ) : null}
        <span className="se-pagination-jump">
          前往
          <input
            value={jumpText}
            inputMode="numeric"
            onChange={(event) => setJumpText(event.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                setPageIndex(Math.min(totalPages, Math.max(1, Number(jumpText) || 1)));
                setJumpText('');
              }
            }}
          />
          页
        </span>
      </div>
    </div>
  );
}
