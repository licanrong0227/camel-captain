import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import '../style.css';
import PoDetailView from './PoDetailView';
import type { PurchaseOrder } from '../data/inboundPurchaseManagement';

export interface PoDetailDialogProps {
  po: PurchaseOrder;
  onClose: () => void;
  setOrders: React.Dispatch<React.SetStateAction<PurchaseOrder[]>>;
  onInbound: (
    poId: number,
    entries: { lineId: string; qty: number; remark: string }[],
    source: '手动登记' | '扫码入库',
    operator: string,
  ) => void;
  onOpenInbound: () => void;
  autoOpenNext?: boolean;
  onAutoOpenNextHandled?: () => void;
}

export function PoDetailDialog({
  po,
  onClose,
  setOrders,
  onInbound,
  onOpenInbound,
  autoOpenNext = false,
  onAutoOpenNextHandled,
}: PoDetailDialogProps) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return createPortal(
    <div className="pm-detail-dialog" role="dialog" aria-modal="true" aria-label={`采购单详情 ${po.no}`}>
      <div className="pm-detail-dialog__panel">
        <div className="pm-detail-dialog__head">
          <span className="pm-detail-dialog__title">采购单详情</span>
          <button
            type="button"
            className="pm-detail-dialog__close"
            aria-label="关闭采购单详情"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <PoDetailView
          po={po}
          setOrders={setOrders}
          onInbound={onInbound}
          onOpenInbound={onOpenInbound}
          autoOpenNext={autoOpenNext}
          onAutoOpenNextHandled={onAutoOpenNextHandled}
        />
      </div>
    </div>,
    document.body,
  );
}

export default PoDetailDialog;
