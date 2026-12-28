import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TaskManagerDialog } from '../task-manager-dialog';
import './export-created-dialog.css';

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * 导出任务创建成功弹窗：可直接打开任务管理器（导出页签）查看进度并下载。
 * 任务管理器使用已抽离的 TaskManagerDialog，直接嵌入当前页面，不跳转原型。
 */
export default function ExportCreatedDialog({
  onClose,
  initialTaskOpen,
  dialogToken,
}: {
  onClose: () => void;
  initialTaskOpen?: boolean;
  dialogToken?: number;
}) {
  const [taskOpen, setTaskOpen] = useState(Boolean(initialTaskOpen));

  useEffect(() => {
    if (initialTaskOpen === undefined) return;
    setTaskOpen(initialTaskOpen);
  }, [dialogToken]);

  useEffect(() => {
    if (taskOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [taskOpen, onClose]);

  if (taskOpen) {
    return (
      <TaskManagerDialog
        embedded
        initialTab="export"
        onClose={() => {
          setTaskOpen(false);
          onClose();
        }}
      />
    );
  }

  return createPortal(
    <div
      className="ecd-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="ecd-dialog" role="dialog" aria-modal="true" aria-label="导出任务已创建">
        <div className="ecd-header">
          <span className="ecd-title">导出任务已创建</span>
          <button type="button" className="ecd-close" aria-label="关闭" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="ecd-body">可前往任务管理器查看并下载导出文件。</div>
        <div className="ecd-footer">
          <button type="button" className="ecd-btn" onClick={onClose}>
            关闭
          </button>
          <button type="button" className="ecd-btn ecd-btn--primary" onClick={() => setTaskOpen(true)}>
            打开任务管理器
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
