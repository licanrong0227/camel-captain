/**
 * 切换类目二次确认：说明属性/规格将按新类目重新匹配，可选择先从采集源导入数据。
 */

import React, { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import './category-switch.css';

export default function CategorySwitchConfirmDialog({
  targetPath,
  sourceAvailable,
  onCancel,
  onConfirm,
}: {
  targetPath: string[];
  sourceAvailable: boolean;
  onCancel: () => void;
  onConfirm: (options: { importAttrs: boolean; importSpecs: boolean }) => void;
}) {
  const [importAttrs, setImportAttrs] = useState(true);
  const [importSpecs, setImportSpecs] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  return (
    <div
      className="epsw-mask"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="epsw-dialog" role="dialog" aria-modal="true" aria-label="切换类目">
        <div className="epsw-head">
          <span className="epsw-title">切换类目</span>
          <button type="button" className="epsw-close" aria-label="关闭" onClick={onCancel}>
            <X size={18} />
          </button>
        </div>
        <div className="epsw-body">
          <div className="epsw-notice">
            <AlertTriangle size={16} className="epsw-notice__icon" />
            <span>
              切换后，产品属性和规格将按照新类目「{targetPath.join(' > ')}」重新匹配。
            </span>
          </div>
          {sourceAvailable ? (
            <div className="epsw-source">
              <div className="epsw-source__head">
                <span className="epsw-source__title">从采集源导入数据</span>
              </div>
              <label className="ep-check epsw-check">
                <input
                  type="checkbox"
                  checked={importAttrs}
                  onChange={(event) => setImportAttrs(event.target.checked)}
                />
                <span className="ep-check__box" />
                属性、属性值
              </label>
              <label className="ep-check epsw-check">
                <input
                  type="checkbox"
                  checked={importSpecs}
                  onChange={(event) => setImportSpecs(event.target.checked)}
                />
                <span className="ep-check__box" />
                规格、规格值
              </label>
              <div className="epsw-tip">
                勾选的项目按采集源与当前编辑内容合并后与新类目重新匹配；不勾选的项目只按当前编辑内容与新类目重新匹配。
              </div>
            </div>
          ) : (
            <div className="epsw-tip">采集源商品已删除，仅按当前编辑内容与新类目重新匹配。</div>
          )}
        </div>
        <div className="epsw-foot">
          <button type="button" className="epsw-btn" onClick={onCancel}>
            取消
          </button>
          <button
            type="button"
            className="epsw-btn epsw-btn--primary"
            onClick={() => onConfirm({ importAttrs, importSpecs })}
          >
            确定切换
          </button>
        </div>
      </div>
    </div>
  );
}
