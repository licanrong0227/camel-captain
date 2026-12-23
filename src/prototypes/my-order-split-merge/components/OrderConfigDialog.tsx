import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export interface OrderConfigValues {
  shipWarning: boolean;
  purchaseWarning: boolean;
  autoCollapse: boolean;
  waybillMode: string;
  submitPlatformMode: string;
  printSize: string;
  imDeliveryFailed: boolean;
  imArrivalPickup: boolean;
  autoNsPid: boolean;
  pidScope: string;
}

export function createDefaultOrderConfig(): OrderConfigValues {
  return {
    shipWarning: true,
    purchaseWarning: true,
    autoCollapse: true,
    waybillMode: '无限制',
    submitPlatformMode: '无限制',
    printSize: '100*100',
    imDeliveryFailed: true,
    imArrivalPickup: true,
    autoNsPid: true,
    pidScope: '只对订单生效，下次相同商品相同SKU出单需要再次生成Pid',
  };
}

const CONFIG_TABS = [
  { key: 'orderList', label: '订单列表' },
  { key: 'waybill', label: '申请运单号' },
  { key: 'submit', label: '提交平台' },
  { key: 'outbound', label: '出库' },
  { key: 'imReply', label: 'IM自动回复' },
  { key: 'pid', label: 'PID码配置' },
];

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <label className="cfg-switch-row">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`cfg-switch${checked ? ' is-on' : ''}`}
        onClick={() => onChange(!checked)}
      >
        <span className="cfg-switch-knob" />
      </button>
      <span className="cfg-switch-label">{label}</span>
    </label>
  );
}

function RadioRow({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: string[];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="cfg-radio-group">
      {options.map((option) => (
        <label className="cfg-radio" key={option}>
          <input
            type="radio"
            name={name}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );
}

export function OrderConfigDialog({
  value,
  onClose,
  onSave,
}: {
  value: OrderConfigValues;
  onClose: () => void;
  onSave: (next: OrderConfigValues) => void;
}) {
  const [draft, setDraft] = useState<OrderConfigValues>(() => ({ ...value }));
  const [active, setActive] = useState('orderList');

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = <K extends keyof OrderConfigValues>(key: K, next: OrderConfigValues[K]) => {
    setDraft((prev) => ({ ...prev, [key]: next }));
  };

  return (
    <div
      className="mo-mask adv-mask"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="cfg-dialog" role="dialog" aria-modal="true" aria-label="订单配置项">
        <div className="adv-head">
          <span className="adv-title">订单配置项</span>
          <button type="button" className="mo-dialog-close" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </div>
        <div className="cfg-body">
          <div className="cfg-nav">
            {CONFIG_TABS.map((tab) => (
              <button
                type="button"
                key={tab.key}
                className={`cfg-nav-item${active === tab.key ? ' is-active' : ''}`}
                onClick={() => setActive(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="cfg-content">
            {active === 'orderList' ? (
              <div className="cfg-panel">
                <Switch
                  label="发货预警"
                  checked={draft.shipWarning}
                  onChange={(next) => set('shipWarning', next)}
                />
                <Switch
                  label="采购预警"
                  checked={draft.purchaseWarning}
                  onChange={(next) => set('purchaseWarning', next)}
                />
                <Switch
                  label="订单商品信息自动折叠"
                  checked={draft.autoCollapse}
                  onChange={(next) => set('autoCollapse', next)}
                />
              </div>
            ) : null}

            {active === 'waybill' ? (
              <div className="cfg-panel">
                <div className="cfg-label">申请运单号的方式</div>
                <RadioRow
                  name="waybillMode"
                  options={['无限制', '已采购', '采购运输']}
                  value={draft.waybillMode}
                  onChange={(next) => set('waybillMode', next)}
                />
              </div>
            ) : null}

            {active === 'submit' ? (
              <div className="cfg-panel">
                <div className="cfg-label">提交平台设置</div>
                <RadioRow
                  name="submitPlatformMode"
                  options={['无限制', '申请运单号后且国内已发']}
                  value={draft.submitPlatformMode}
                  onChange={(next) => set('submitPlatformMode', next)}
                />
              </div>
            ) : null}

            {active === 'outbound' ? (
              <div className="cfg-panel">
                <div className="cfg-label">打印面单尺寸</div>
                <RadioRow
                  name="printSize"
                  options={['100*100', '100*150']}
                  value={draft.printSize}
                  onChange={(next) => set('printSize', next)}
                />
              </div>
            ) : null}

            {active === 'imReply' ? (
              <div className="cfg-panel">
                <Switch
                  label="投递失败"
                  checked={draft.imDeliveryFailed}
                  onChange={(next) => set('imDeliveryFailed', next)}
                />
                <Switch
                  label="到达待取"
                  checked={draft.imArrivalPickup}
                  onChange={(next) => set('imArrivalPickup', next)}
                />
              </div>
            ) : null}

            {active === 'pid' ? (
              <div className="cfg-panel cfg-panel--pid">
                <div className="cfg-pid-head">
                  <div>
                    <div className="cfg-label cfg-label--inline">自动生成制造商识别码(nsPid)</div>
                    <div className="cfg-pid-actions">
                      <button type="button" className="cfg-rule-btn">
                        设置生成规则
                      </button>
                      <span className="cfg-pid-badge">已配置</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.autoNsPid}
                    aria-label="自动生成制造商识别码(nsPid)"
                    className={`cfg-switch${draft.autoNsPid ? ' is-on' : ''}`}
                    onClick={() => set('autoNsPid', !draft.autoNsPid)}
                  >
                    <span className="cfg-switch-knob" />
                  </button>
                </div>
                <div className="cfg-label cfg-label--section">Pid码适用范围</div>
                <RadioRow
                  name="pidScope"
                  options={[
                    '只对订单生效，下次相同商品相同SKU出单需要再次生成Pid',
                    '对商品SKU生效，下次相同商品相同SKU出单复用之前生成的Pid',
                  ]}
                  value={draft.pidScope}
                  onChange={(next) => set('pidScope', next)}
                />
                <div className="cfg-label cfg-label--section">Pid码优先级</div>
                <div className="cfg-priority">
                  <div className="cfg-priority-item">
                    <span className="cfg-priority-no">1</span>
                    <span>系统生成Pid码</span>
                  </div>
                  <div className="cfg-priority-item">
                    <span className="cfg-priority-no">2</span>
                    <span>商品信息 Pid码</span>
                  </div>
                  <div className="cfg-priority-item">
                    <span className="cfg-priority-no">3</span>
                    <span>渠道信息 Pid码</span>
                  </div>
                </div>
                <div className="cfg-pid-tip">
                  从上到下取第一个可用的 Pid 码；Pid 码优先级仅在 Pid 码为空时生效，如果已在申报信息中保存了 Pid 码，则按已保存的 Pid 码提交
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <div className="adv-foot">
          <button type="button" className="mo-btn adv-btn-cancel" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="mo-btn mo-btn--primary adv-btn-confirm"
            onClick={() => onSave(draft)}
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}
