/**
 * @name 个人中心 - 骆驼队长BI
 */

import React, { useState } from 'react';
import './style.css';
import ComputeDetailDialog from './ComputeDetailDialog';

export default function PersonalCenterPage() {
  const [detailOpen, setDetailOpen] = useState(true);

  return (
    <div className="pcp-stage">
      {detailOpen ? (
        <ComputeDetailDialog onClose={() => setDetailOpen(false)} />
      ) : (
        <button type="button" className="pcp-reopen" onClick={() => setDetailOpen(true)}>
          重新打开算力明细
        </button>
      )}
    </div>
  );
}
