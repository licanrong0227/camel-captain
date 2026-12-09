import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { DistributionStore } from '../data/distribution';
import { PUBLISH_STATUS_LABEL, type ClaimedGoods, type PublishedRecord } from '../data/goods';
import { PoolGoodsDetailDialog } from './PoolGoodsDetailDialog';

export function GoodsDetailDialog({
  goods,
  stores,
  onClose,
}: {
  goods: ClaimedGoods;
  stores: DistributionStore[];
  onClose: () => void;
}) {
  const [viewRecord, setViewRecord] = useState<PublishedRecord | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !viewRecord) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, viewRecord]);

  const storeOf = (storeId: number) => stores.find((store) => store.storeId === storeId);
  const publishedCount = goods.records.filter((record) => record.status === 'published').length;

  return (
    <div className="hd-modal-mask" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="hd-modal dm-dialog dm-detail-dialog" role="dialog" aria-modal="true" aria-label="商品详情">
        <div className="dm-dialog-head">
          <div>
            <div className="dm-dialog-title">商品详情</div>
            <div className="dm-dialog-subtitle">该商品已认领，以下为各店铺对应的刊登商品</div>
          </div>
          <button type="button" className="dm-dialog-close" aria-label="关闭" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="dm-dialog-body">
          <div className="dm-goods-brief">
            <img className="dm-goods-thumb" src={goods.image} alt={goods.title} />
            <div className="dm-goods-info">
              <div className="dm-goods-title" title={goods.title}>{goods.title}</div>
              <div className="dm-goods-meta">{goods.id} · {goods.categoryPath}</div>
            </div>
          </div>

          <div className="dm-detail-summary">
            <span>已认领 <b>{goods.records.length}</b> 个店铺</span>
            <span>已刊登 <b>{publishedCount}</b> 个店铺</span>
          </div>

          <div className="hd-table-wrap">
            <table className="hd-table dm-table dm-detail-table">
              <colgroup>
                <col style={{ width: 120 }} />
                <col />
                <col style={{ width: 108 }} />
                <col style={{ width: 70 }} />
                <col style={{ width: 110 }} />
                <col style={{ width: 70 }} />
                <col style={{ width: 110 }} />
                <col style={{ width: 60 }} />
              </colgroup>
              <thead>
                <tr>
                  <th>刊登店铺</th>
                  <th>刊登商品</th>
                  <th>商品编码</th>
                  <th>认领状态</th>
                  <th>认领时间</th>
                  <th>刊登状态</th>
                  <th>刊登时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {goods.records.map((record) => (
                  <tr key={`${record.storeId}-${record.productCode}`}>
                    <td>
                      <span className="dm-store-cell">
                        <strong>{storeOf(record.storeId)?.name ?? `店铺 ${record.storeId}`}</strong>
                        <span className="dm-store-alias">{storeOf(record.storeId)?.alias ?? ''}</span>
                      </span>
                    </td>
                    <td>
                      <span className="dm-detail-product-cell">
                        <img className="dm-goods-thumb is-tiny" src={record.image ?? goods.image} alt={record.productTitle} />
                        {record.onlineUrl ? (
                          <a
                            className="dm-detail-product is-link"
                            href={record.onlineUrl}
                            target="_blank"
                            rel="noreferrer"
                            title={record.productTitle}
                          >
                            {record.productTitle}
                          </a>
                        ) : (
                          <span className="dm-detail-product" title={record.productTitle}>{record.productTitle}</span>
                        )}
                      </span>
                    </td>
                    <td>{record.productCode}</td>
                    <td><span className="dm-status is-claimed">已认领</span></td>
                    <td>{record.claimedAt ?? '-'}</td>
                    <td><span className={`dm-status is-${record.status}`}>{PUBLISH_STATUS_LABEL[record.status]}</span></td>
                    <td>{record.publishedAt ?? '-'}</td>
                    <td>
                      <button type="button" className="dm-link" onClick={() => setViewRecord(record)}>查看</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dm-dialog-foot">
          <div className="dm-foot-actions">
            <button type="button" className="hd-btn is-default" onClick={onClose}>关闭</button>
          </div>
        </div>
      </div>

      {viewRecord ? (
        <PoolGoodsDetailDialog
          goods={{
            id: viewRecord.productCode,
            title: viewRecord.productTitle,
            image: viewRecord.image ?? goods.image,
            category: goods.category,
            categoryPath: goods.categoryPath,
            available: 1,
          }}
          mode="claimed"
          published={viewRecord.status === 'published'}
          claimedTag={`${PUBLISH_STATUS_LABEL[viewRecord.status]} · ${storeOf(viewRecord.storeId)?.name ?? `店铺 ${viewRecord.storeId}`}`}
          onClose={() => setViewRecord(null)}
        />
      ) : null}
    </div>
  );
}
