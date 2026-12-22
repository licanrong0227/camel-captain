/**
 * @name 图片模板编辑
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Eraser,
  ImagePlus,
  Languages,
  Loader2,
  PaintBucket,
  RefreshCw,
  Sparkles,
  WandSparkles,
  X,
} from 'lucide-react';
import CreditTip from '../edit-product-dialog-v2/components/CreditTip';
import { AI_COST_TEXT, AI_QUICK_OPTIONS, SYSTEM_IMAGE_GROUPS } from './editorConfig';
import { buildFilerobotConfig, fitDesignStateToViewport, loadFilerobot, loadImageSize } from './filerobot';
import './style.css';

type SystemImage = {
  id: string;
  name: string;
  src: string;
};

type PendingSave = {
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
  designState: any;
};

type Stage = 'editing' | 'error';

type EditorStageProps = {
  source: string;
  initialDesignState: any;
  aiMode?: boolean;
  onFieTabClick?: () => void;
  onSaved: (payload: PendingSave) => void;
  onClosed: (reason: string) => void;
  onFailed: (message: string) => void;
  children?: React.ReactNode;
};

const INITIAL_IMAGES: SystemImage[] = SYSTEM_IMAGE_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ id: item.id, name: item.name, src: item.src })),
);

const AI_QUICK_ICONS: Record<string, any> = {
  'white-bg': PaintBucket,
  translate: Languages,
  'remove-watermark': Eraser,
  enhance: WandSparkles,
};

const AI_PROCESS_DURATION = 2600;

function EditorStage({
  source,
  initialDesignState,
  aiMode,
  onFieTabClick,
  onSaved,
  onClosed,
  onFailed,
  children,
}: EditorStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'loading' | 'ready'>('loading');
  const handlersRef = useRef({ onSaved, onClosed, onFailed, onFieTabClick });
  handlersRef.current = { onSaved, onClosed, onFailed, onFieTabClick };

  useEffect(() => {
    let disposed = false;
    let instance: any = null;
    let terminated = false;
    const host = containerRef.current;
    if (!host) return undefined;

    const handleHostClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('.FIE_tab')) {
        handlersRef.current.onFieTabClick?.();
      }
    };
    host.addEventListener('click', handleHostClick);

    const safeTerminate = () => {
      if (terminated) return;
      terminated = true;
      try {
        instance?.terminate?.();
      } catch {
        // 忽略销毁阶段的异常，继续清理容器
      }
      instance = null;
      if (host) host.innerHTML = '';
    };

    setPhase('loading');

    Promise.all([
      loadFilerobot(),
      loadImageSize(source).catch(() => null),
    ])
      .then(([Filerobot, natural]: any[]) => {
        if (disposed || !containerRef.current) return;
        const mountEl = containerRef.current;
        mountEl.innerHTML = '';
        const fittedState = fitDesignStateToViewport(initialDesignState, mountEl, natural);
        const config = buildFilerobotConfig(Filerobot, source, fittedState);
        instance = new Filerobot(mountEl, config);
        instance.render({
          onSave: (imageData: any, designState: any) => {
            const dataUrl =
              (imageData && imageData.imageBase64) ||
              (imageData && imageData.imageCanvas ? imageData.imageCanvas.toDataURL('image/png') : '');
            if (!dataUrl) {
              handlersRef.current.onFailed('保存失败：未生成结果图片，请重试');
              return;
            }
            handlersRef.current.onSaved({
              dataUrl,
              fileName: (imageData && imageData.fullName) || '编辑结果.png',
              width: (imageData && imageData.width) || 0,
              height: (imageData && imageData.height) || 0,
              designState,
            });
          },
          onClose: (reason: string) => {
            safeTerminate();
            if (!disposed) handlersRef.current.onClosed(reason);
          },
        });
        if (!disposed) setPhase('ready');
      })
      .catch((err: any) => {
        if (disposed) return;
        handlersRef.current.onFailed((err && err.message) || '编辑器加载失败');
      });

    return () => {
      disposed = true;
      host.removeEventListener('click', handleHostClick);
      safeTerminate();
    };
  }, [source, initialDesignState]);

  return (
    <div className={`tie-fie-wrap${aiMode ? ' is-ai-mode' : ''}`}>
      <div ref={containerRef} className="tie-fie-container" />
      {phase === 'loading' && (
        <div className="tie-editor-loading">
          <Loader2 size={22} className="tie-spin" />
          <span>正在加载编辑器…</span>
        </div>
      )}
      {children}
    </div>
  );
}

export default function TemplateImageEditor() {
  const [images, setImages] = useState<SystemImage[]>(INITIAL_IMAGES);
  const [activeId, setActiveId] = useState(INITIAL_IMAGES[0].id);
  const [stage, setStage] = useState<Stage>('editing');
  const [savedDesignState, setSavedDesignState] = useState<any>(null);
  const [pendingSave, setPendingSave] = useState<PendingSave | null>(null);
  const [editorError, setEditorError] = useState('');
  const [toast, setToast] = useState('');
  const [editorSession, setEditorSession] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiTask, setAiTask] = useState('');
  const [imageSizes, setImageSizes] = useState<Record<string, { w: number; h: number }>>({});

  const didSaveRef = useRef(false);
  const aiTimerRef = useRef<number | null>(null);

  const activeImage = images.find((item) => item.id === activeId) || images[0];

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(
    () => () => {
      if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!aiOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAiOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aiOpen]);

  const reopenEditor = () => {
    didSaveRef.current = false;
    setEditorError('');
    setEditorSession((value) => value + 1);
    setStage('editing');
  };

  const switchImage = (id: string) => {
    if (id === activeId) return;
    didSaveRef.current = false;
    setActiveId(id);
    setSavedDesignState(null);
    setEditorError('');
    setEditorSession((value) => value + 1);
    setStage('editing');
  };

  const handleSaved = (payload: PendingSave) => {
    didSaveRef.current = true;
    setSavedDesignState(payload.designState);
    setPendingSave(payload);
  };

  const handleClosed = () => {
    if (didSaveRef.current) {
      // 保存后编辑器已关闭，等待覆盖原图的二次确认
      didSaveRef.current = false;
      return;
    }
    // 未保存直接关闭时重新打开编辑器，避免停留在空白页
    reopenEditor();
  };

  const cancelReplace = () => {
    setPendingSave(null);
    reopenEditor();
  };

  const confirmReplace = () => {
    if (!pendingSave) return;
    const dataUrl = pendingSave.dataUrl;
    setImages((list) => list.map((item) => (item.id === activeId ? { ...item, src: dataUrl } : item)));
    setPendingSave(null);
    setSavedDesignState(null);
    setEditorError('');
    setEditorSession((value) => value + 1);
    setStage('editing');
    setToast('已替换原图');
  };

  const handleEditorFailed = (message: string) => {
    setEditorError(message);
    setStage('error');
  };

  const sendAiEdit = (label: string) => {
    if (aiBusy) return;
    setAiPrompt('');
    setAiTask(label);
    setAiBusy(true);
    if (aiTimerRef.current !== null) window.clearTimeout(aiTimerRef.current);
    aiTimerRef.current = window.setTimeout(() => {
      aiTimerRef.current = null;
      setAiBusy(false);
      setAiTask('');
      setToast('AI 编辑完成，已应用到当前图片');
    }, AI_PROCESS_DURATION);
  };

  const showEditor = stage === 'editing';

  return (
    <div className="tie-page">
      {showEditor && (
        <div className="tie-editor-screen">
          <div className="tie-editor-shell">
            <div className="tie-editor-body">
              <EditorStage
                key={`${editorSession}-${activeImage.id}-${activeImage.src.length}`}
                source={activeImage.src}
                initialDesignState={savedDesignState}
                aiMode={aiOpen}
                onFieTabClick={() => setAiOpen(false)}
                onSaved={handleSaved}
                onClosed={handleClosed}
                onFailed={handleEditorFailed}
              >
                {aiOpen && (
                  <div className="tie-ai-panel-wrap">
                    <div className="tie-ai-panel" role="region" aria-label="AI编辑">
                      <textarea
                        className="tie-ai-prompt"
                        value={aiPrompt}
                        onChange={(event) => setAiPrompt(event.target.value)}
                        placeholder="描述您希望如何调整图片，例如：把商品背景换成纯白色"
                        rows={2}
                        maxLength={200}
                        autoFocus
                      />
                      <div className="tie-ai-panel-row">
                        <span className="tie-ai-panel-label">快捷选项</span>
                        <div className="tie-ai-quick-row">
                          {AI_QUICK_OPTIONS.map((option) => {
                            const Icon = AI_QUICK_ICONS[option.key] || Sparkles;
                            return (
                              <CreditTip key={option.key} costText={AI_COST_TEXT} align="center">
                                <button
                                  type="button"
                                  className="tie-ai-chip"
                                  onClick={() => sendAiEdit(option.label)}
                                >
                                  <Icon size={15} />
                                  <span className="tie-ai-chip-label">
                                    {option.label}
                                    <i className="tie-ai-help">?</i>
                                  </span>
                                </button>
                              </CreditTip>
                            );
                          })}
                        </div>
                        <CreditTip costText={AI_COST_TEXT}>
                          <button
                            type="button"
                            className="tie-btn tie-btn--primary tie-ai-send"
                            disabled={!aiPrompt.trim()}
                            onClick={() => sendAiEdit(aiPrompt.trim())}
                          >
                            发送
                            <i className="tie-ai-help tie-ai-help--light">?</i>
                          </button>
                        </CreditTip>
                      </div>
                    </div>
                  </div>
                )}
              </EditorStage>

              <aside className="tie-image-panel" aria-label="图片列表">
                <div className="tie-image-panel-title">图片列表</div>
                {SYSTEM_IMAGE_GROUPS.map((group) => (
                  <div className="tie-image-group" key={group.key}>
                    <div className="tie-image-group-label">{group.label}</div>
                    <div className="tie-image-grid">
                      {group.items.map((item) => {
                        const current = images.find((img) => img.id === item.id);
                        const src = current ? current.src : item.src;
                        const isActive = activeId === item.id;
                        const size = imageSizes[item.id];
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`tie-image-item${isActive ? ' is-active' : ''}`}
                            title={item.name}
                            aria-label={item.name}
                            onClick={() => switchImage(item.id)}
                          >
                            <img
                              className="tie-image-thumb"
                              src={src}
                              alt={item.name}
                              onLoad={(event) => {
                                const el = event.currentTarget;
                                const w = el.naturalWidth;
                                const h = el.naturalHeight;
                                if (!w || !h) return;
                                setImageSizes((prev) => {
                                  const cur = prev[item.id];
                                  if (cur && cur.w === w && cur.h === h) return prev;
                                  return { ...prev, [item.id]: { w, h } };
                                });
                              }}
                            />
                            {size && <span className="tie-image-res">{size.w}*{size.h}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </aside>

              <button
                type="button"
                className={`tie-ai-tab${aiOpen ? ' is-active' : ''}`}
                aria-label="AI编辑"
                onClick={() => setAiOpen((value) => !value)}
              >
                <Sparkles size={24} />
                <span className="tie-ai-tab-label">AI编辑</span>
              </button>

              {aiBusy && (
                <div className="tie-ai-busy" role="status" aria-live="polite">
                  <div className="tie-ai-busy-card">
                    <Loader2 size={22} className="tie-spin" />
                    <div className="tie-ai-busy-title">AI 正在编辑：{aiTask}</div>
                    <div className="tie-ai-busy-sub">处理完成前暂时不能进行其他编辑</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {pendingSave && (
        <div className="tie-ai-layer">
          <div className="tie-confirm-dialog" role="dialog" aria-modal="true" aria-label="确认覆盖原图">
            <div className="tie-confirm-head">
              <span className="tie-confirm-title">
                <AlertCircle size={17} />
                确认覆盖原图？
              </span>
              <button type="button" className="tie-icon-btn" aria-label="关闭" onClick={cancelReplace}>
                <X size={16} />
              </button>
            </div>
            <div className="tie-confirm-body">
              <div className="tie-confirm-preview">
                <div className="tie-confirm-shot">
                  <img src={pendingSave.dataUrl} alt="修改后的图片" />
                </div>
                <ArrowRight size={18} className="tie-confirm-arrow" />
                <div className="tie-confirm-shot">
                  <img src={activeImage.src} alt="原图" />
                </div>
              </div>
              <p className="tie-confirm-text">
                保存后将用编辑结果直接替换系统中的原图，覆盖后原图无法恢复。
              </p>
            </div>
            <div className="tie-confirm-foot">
              <button type="button" className="tie-btn tie-btn--outline" onClick={cancelReplace}>
                取消
              </button>
              <button type="button" className="tie-btn tie-btn--primary" onClick={confirmReplace}>
                确认覆盖
              </button>
            </div>
          </div>
        </div>
      )}

      {stage === 'error' && (
        <>
          <header className="tie-topbar">
            <div className="tie-topbar-inner">
              <div className="tie-brand">
                <span className="tie-brand-mark">
                  <ImagePlus size={20} />
                </span>
                <div>
                  <h1 className="tie-brand-title">图片编辑</h1>
                  <p className="tie-brand-sub">编辑器加载遇到问题</p>
                </div>
              </div>
            </div>
          </header>
          <main className="tie-error-wrap">
            <div className="tie-error-card" role="alert">
              <span className="tie-error-icon">
                <AlertCircle size={26} />
              </span>
              <h2>编辑器加载失败</h2>
              <p>{editorError || '未能加载图片编辑器，请稍后重试。'}</p>
              <div className="tie-error-actions">
                <button type="button" className="tie-btn tie-btn--primary" onClick={reopenEditor}>
                  <RefreshCw size={15} />
                  重新加载
                </button>
              </div>
            </div>
          </main>
        </>
      )}

      {toast && (
        <div className="tie-toast" role="status">
          <Check size={14} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
