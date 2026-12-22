/**
 * @name 更新发布弹窗
 */

import React, { useEffect, useRef, useState } from 'react';
import { AnnotationViewer, type AnnotationSourceDocument } from '@axhub/annotation';
import annotationSourceDocument from './annotation-source.json';
import { PublishSettings, type PublishSettingsHandle } from '../../common/publish-settings/PublishSettings';
import './style.css';

const UpdatePublishDialog = () => {
  const [visible, setVisible] = useState(true);
  const settingsRef = useRef<PublishSettingsHandle | null>(null);

  // 标注运行时默认落在弹窗遮罩下面，这里把标注层提到最上层，保证标注点可见
  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    const apply = () => {
      const host = document.getElementById('__axhub_annotation_host__');
      const root = host?.shadowRoot;
      if (!root) return false;
      if (root.querySelector('style[data-annotation-zfix]')) return true;
      const style = document.createElement('style');
      style.setAttribute('data-annotation-zfix', '');
      style.textContent = '#__axhub_annotation_overlay__ { z-index: 2147483647 !important; }';
      root.appendChild(style);
      return true;
    };
    if (!apply()) {
      timer = window.setInterval(() => {
        if (stopped || apply()) {
          if (timer) window.clearInterval(timer);
        }
      }, 200);
    }
    return () => {
      stopped = true;
      if (timer) window.clearInterval(timer);
    };
  }, []);

  const handleConfirm = () => {
    if (settingsRef.current?.validate()) return;
    setVisible(false);
  };

  return (
    <>
      {visible ? (
        <div className="up-overlay">
          <div className="up-dialog" role="dialog" aria-modal="true" aria-label="更新发布">
            <div className="up-dialog__header">
              <span className="up-dialog__title">更新发布</span>
              <button type="button" className="up-dialog__close" aria-label="关闭" onClick={() => setVisible(false)}>×</button>
            </div>

            <div className="up-dialog__body">
              <PublishSettings ref={settingsRef} />
            </div>

            <div className="up-dialog__footer" data-annotation-id="dialog-footer">
              <button type="button" className="up-btn up-btn--plain" onClick={() => setVisible(false)}>取消</button>
              <button type="button" className="up-btn up-btn--primary" onClick={handleConfirm}>确定</button>
            </div>
          </div>
        </div>
      ) : (
        <button type="button" className="up-reopen" onClick={() => setVisible(true)}>打开更新发布弹窗</button>
      )}

      <AnnotationViewer
        source={annotationSourceDocument as unknown as AnnotationSourceDocument}
        options={{
          currentPageId: 'update-publish-dialog',
          toolbarEdge: 'right',
          showToolbar: true,
          showThemeToggle: true,
          showColorFilter: true,
          emptyWhenNoData: true,
        }}
      />
    </>
  );
};

export default UpdatePublishDialog;
