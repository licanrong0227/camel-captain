/**
 * @name 铺货管理
 */

import React, { useEffect, useRef } from 'react';
import './style.css';
import { defineHashPageRoute, useHashPage } from '../../common/useHashPage';
import { TopBar } from './components/TopBar';
import { DistributionShopsPage } from './pages/distribution-shops';
import { DistributionGoodsPage } from './pages/distribution-goods';

const ROUTE = defineHashPageRoute(
  [
    { id: 'distribution-shops', title: '铺货店铺管理', group: '铺货' },
    { id: 'distribution-goods', title: '铺货商品管理', group: '铺货' },
  ],
  { defaultPageId: 'distribution-shops' },
);

export default function DistributionManagementPrototype() {
  const { page, setPage } = useHashPage(ROUTE);
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ROUTE.pages.some((item) => item.id === page)) setPage('distribution-shops');
  }, [page, setPage]);

  useEffect(() => {
    shellRef.current?.scrollTo({ top: 0 });
  }, [page]);

  return (
    <div className="hd-page">
      <TopBar
        distributionActive={page === 'distribution-shops' || page === 'distribution-goods'}
        onDistribution={(next) => setPage(next)}
      />
      <div className="hd-shell" ref={shellRef}>
        {page === 'distribution-shops' ? <DistributionShopsPage /> : null}
        {page === 'distribution-goods' ? <DistributionGoodsPage /> : null}
      </div>
    </div>
  );
}
