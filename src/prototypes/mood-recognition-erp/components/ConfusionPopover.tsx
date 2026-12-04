import React from 'react';
import { ChevronRight, HelpCircle, X } from 'lucide-react';

export interface ConfusionOption {
    sectionId: string;
    label: string;
}

interface ConfusionPopoverProps {
    visible: boolean;
    x: number;
    y: number;
    options: ConfusionOption[];
    context?: string;
    color: string;
    onSelect: (sectionId: string) => void;
    onOpenAll: () => void;
    onClose: () => void;
}

export function ConfusionPopover({ visible, x, y, options, context, color, onSelect, onOpenAll, onClose }: ConfusionPopoverProps) {
    if (!visible) return null;

    const width = 296;
    const height = 208;
    const margin = 16;
    const left = Math.min(Math.max(margin, x + 18), window.innerWidth - width - margin);
    const top = Math.min(Math.max(margin, y + 18), window.innerHeight - height - margin);

    return (
        <div className="me-pop" style={{ left, top }} data-mood-ignore>
            <div className="me-pop-head">
                <span className="me-pop-title">
                    <i style={{ background: color }} />
                    遇到问题了？
                    <em>Mood · 困惑{context ? ` · ${context}` : ''}</em>
                </span>
                <button type="button" className="me-pop-close" onClick={onClose} aria-label="关闭">
                    <X size={13} />
                </button>
            </div>
            <p className="me-pop-sub">点一项，直接看帮助中心的对应说明：</p>
            <div className="me-pop-options">
                {options.map((option) => (
                    <button key={option.sectionId} type="button" onClick={() => onSelect(option.sectionId)}>
                        <HelpCircle size={14} />
                        <span>{option.label}</span>
                        <ChevronRight size={13} />
                    </button>
                ))}
            </div>
            <button type="button" className="me-pop-all" onClick={onOpenAll}>
                打开完整帮助中心
                <ChevronRight size={12} />
            </button>
        </div>
    );
}
