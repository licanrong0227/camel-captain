import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './controls';
import { taskListed, taskPlan } from '../store/data';
import type { DistTask } from '../store/data';

export function TerminateDialog({
    task,
    onClose,
    onConfirm,
}: {
    task: DistTask;
    onClose: () => void;
    onConfirm: () => void;
}) {
    const reviewing = task.stores
        .filter((entry) => entry.status === 'running' || entry.status === 'queued' || entry.status === 'terminating')
        .reduce((sum, entry) => sum + entry.reviewingCount, 0);

    return (
        <Modal
            title="终止铺货任务？"
            width={440}
            onClose={onClose}
            footer={
                <>
                    <button type="button" className="ad-btn" onClick={onClose}>
                        继续铺货
                    </button>
                    <button type="button" className="ad-btn is-danger" onClick={onConfirm}>
                        终止任务
                    </button>
                </>
            }
        >
            <div className="ad-terminate">
                <div className="ad-terminate-icon">
                    <AlertTriangle size={20} />
                </div>
                <div className="ad-terminate-text">
                    <p className="ad-terminate-strong">
                        计划 {taskPlan(task)} 个，已上架 {taskListed(task)} 个。
                    </p>
                    <p>终止后不再继续取货上架，已上架商品不受影响。</p>
                    <p>审核中的商品会等待审核结果返回后才终止。</p>
                    {reviewing > 0 ? <p>当前有 {reviewing} 件商品正在审核。</p> : null}
                </div>
            </div>
        </Modal>
    );
}
