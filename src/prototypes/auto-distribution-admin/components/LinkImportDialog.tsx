import React, { useEffect, useState } from 'react';
import { Dialog, Field } from './ui';
import { isDhgateLink, parseLinks } from '../store/linkUtils';

export function LinkImportDialog({
    open,
    title,
    existingLinks,
    onClose,
    onSubmit,
}: {
    open: boolean;
    title: string;
    existingLinks: string[];
    onClose: () => void;
    onSubmit: (links: string[]) => void;
}) {
    const [text, setText] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (open) {
            setText('');
            setError('');
        }
    }, [open]);

    const allLinks = parseLinks(text);
    const links = allLinks.filter(isDhgateLink);
    const invalidCount = allLinks.length - links.length;
    const existing = new Set(existingLinks);
    const newLinks = links.filter((link) => !existing.has(link));
    const duplicateCount = links.length - newLinks.length;

    const readFile = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const content = String(reader.result || '');
            setText((prev) => (prev ? `${prev}\n${content}` : content));
            setError('');
        };
        reader.readAsText(file);
    };

    return (
        <Dialog
            open={open}
            title={title}
            width={600}
            onClose={onClose}
            footer={
                <>
                    <button type="button" className="ada-btn" onClick={onClose}>
                        取消
                    </button>
                    <button
                        type="button"
                        className="ada-btn ada-btn-primary"
                        disabled={newLinks.length === 0}
                        onClick={() => {
                            if (newLinks.length === 0) {
                                setError('请至少输入一条有效敦煌商品链接');
                                return;
                            }
                            onSubmit(newLinks);
                            onClose();
                        }}
                    >
                        导入 {newLinks.length} 条
                    </button>
                </>
            }
        >
            <div className="ada-form">
                <Field
                    label="商品链接"
                    required
                    error={error}
                    hint="每行一条敦煌商品链接（dhgate.com），仅识别 http/https 地址。"
                >
                    <div className="ada-link-file">
                        <input type="file" accept=".txt,.csv" onChange={readFile} />
                        <span className="ada-btn ada-btn-sm">选择 .txt / .csv 文件</span>
                    </div>
                    <div className="ada-hint-box is-highlight ada-link-note">
                        同一批次内，同一商品链接只会添加一次；重复链接将自动跳过，不会重复导入。
                    </div>
                    <textarea
                        className="ada-textarea"
                        rows={8}
                        placeholder={'https://www.dhgate.com/product/women-tote-bag/660011223344.html\nhttps://www.dhgate.com/product/floral-dress/700112233445.html'}
                        value={text}
                        onChange={(event) => {
                            setText(event.target.value);
                            setError('');
                        }}
                    />
                </Field>
                <div className="ada-linked-count">
                    已识别 {links.length} 条敦煌链接
                    {invalidCount > 0 ? `，${invalidCount} 条非敦煌链接将忽略` : ''}
                    {duplicateCount > 0 ? `，其中 ${duplicateCount} 条已在当前批次中，将跳过` : ''}
                </div>
            </div>
        </Dialog>
    );
}
