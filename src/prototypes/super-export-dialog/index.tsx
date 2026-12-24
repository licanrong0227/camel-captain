/**
 * @name 超级导出
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnnotationViewer, setProtoDevState, useProtoDevState, type AnnotationSourceDocument } from '@axhub/annotation';
import UnifiedExportDialog, { type ExportNotifyType } from '../common/UnifiedExportDialog';
import ExportCreatedDialog from '../common/ExportCreatedDialog';
import { EXPORT_PAGE_CONFIGS, EXPORT_PAGE_KEYS, type ExportSourcePage } from '../common/unified-export-data';
import annotationSourceDocument from './annotation-source.json';
import './style.css';

function resolveSourcePage(value: unknown): ExportSourcePage {
  return typeof value === 'string' && (EXPORT_PAGE_KEYS as string[]).includes(value)
    ? (value as ExportSourcePage)
    : 'my-products';
}

export default function SuperExportDialogPage() {
  const protoState = useProtoDevState<Record<string, unknown>>();
  const sourcePage = resolveSourcePage(protoState.export_source_page);
  const [open, setOpen] = useState(false);
  const [exportedOpen, setExportedOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; type: ExportNotifyType; text: string } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    setExportedOpen(false);
    setOpen(true);
  }, [sourcePage]);

  // 标注运行时 1.0.19 的 :host 重置会把标注层压到弹窗遮罩下方，这里在宿主 shadowRoot 内补规则把标注层抬高
  useEffect(() => {
    const ensureAnnotationLayer = () => {
      const host = document.getElementById('__axhub_annotation_host__');
      const root = host?.shadowRoot;
      if (!root || root.getElementById('annotation-host-layer-fix')) return Boolean(root);
      const style = document.createElement('style');
      style.id = 'annotation-host-layer-fix';
      style.textContent =
        ':host { all: initial !important; display: block !important; position: fixed !important; inset: 0 !important; z-index: 2147483647 !important; pointer-events: none !important; }';
      root.appendChild(style);
      return true;
    };
    if (ensureAnnotationLayer()) return undefined;
    const timer = window.setInterval(() => {
      if (ensureAnnotationLayer()) window.clearInterval(timer);
    }, 200);
    const observer = new MutationObserver(() => {
      ensureAnnotationLayer();
    });
    observer.observe(document.documentElement, { childList: true });
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = useCallback((type: ExportNotifyType, text: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), type, text });
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const openForPage = (page: ExportSourcePage) => {
    setExportedOpen(false);
    setProtoDevState({ export_source_page: page });
    setOpen(true);
  };

  return (
    <div className="sed-root">
      <div className="sed-entries">
        <div className="sed-entries-title">超级导出弹窗</div>
        <div className="sed-entries-sub">选择入口页面，查看该页面打开时的统一导出弹窗</div>
        <div className="sed-entries-list">
          {EXPORT_PAGE_KEYS.map((key) => (
            <button key={key} type="button" className="sed-entry-btn" onClick={() => openForPage(key)}>
              <span className="sed-entry-name">{EXPORT_PAGE_CONFIGS[key].pageName}</span>
              <span className="sed-entry-arrow" aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      </div>

      <UnifiedExportDialog
        open={open}
        sourcePage={sourcePage}
        annotationId="super-export-state"
        onClose={() => setOpen(false)}
        onNotify={showToast}
        onExported={() => {
          setOpen(false);
          setExportedOpen(true);
        }}
      />

      {exportedOpen ? <ExportCreatedDialog onClose={() => setExportedOpen(false)} /> : null}

      {toast ? (
        <div key={toast.id} className={`sed-toast sed-toast--${toast.type}`} role="status">
          {toast.text}
        </div>
      ) : null}

      <AnnotationViewer
        source={annotationSourceDocument as unknown as AnnotationSourceDocument}
        options={{
          currentPageId: 'super-export-dialog',
          onDirectoryRoute: (node) => {
            const payload = node.payload as { sourcePage?: unknown } | undefined;
            setExportedOpen(false);
            setOpen(true);
            if (payload && payload.sourcePage !== undefined) {
              // 通过状态标注控制切换来源页面，与标注面板下拉共用同一状态
              setProtoDevState({ export_source_page: resolveSourcePage(payload.sourcePage) });
            }
          },
          toolbarEdge: 'right',
          showToolbar: true,
          showThemeToggle: true,
          showColorFilter: true,
          emptyWhenNoData: true,
        }}
      />
    </div>
  );
}
