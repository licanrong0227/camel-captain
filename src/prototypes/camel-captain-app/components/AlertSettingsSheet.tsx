import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';

export type AlertKind = 'order' | 'delivery' | 'onnet' | 'logistics';

const ALERT_STATUSES = [
  '订单取消', '等待买家付款', '买家已付款，等待平台确认', '等待发货', '买家申请退款，等待协商结果',
  '退款协议已达成', '部分退款后，等待发货', '买家取消退款申请', '已部分发货', '等待买家确认收货',
  '退款/退货协商中，等待协议达成', '买家投诉到平台', '协议已达成，执行中', '人工确认收货',
  '超过预定期限，自动确认收货', '交易成功', '交易关闭',
];

const LOGISTICS_PREMISE_STATUSES = [
  '订单取消', '等待买家付款', '买家已付款，等待平台确认', '等待发货', '买家申请退款，等待协商结果',
  '退款协议已达成', '部分退款后，等待发货', '买家取消退款申请', '已部分发货', '等待交易协商确认发货',
  '退款：退货交寄中，等待协议达成', '超过预定期限，自动确认收货', '协议已达成，执行中', '人工确认收货',
  '交易成功', '交易关闭',
];

const DEFAULT_CHECKED: Record<AlertKind, string[]> = {
  order: ['订单取消', '买家申请退款，等待协商结果', '退款/退货协商中，等待协议达成', '买家投诉到平台'],
  delivery: ['等待发货'],
  onnet: ['等待买家确认收货'],
  logistics: ['部分退款后，等待发货', '等待交易协商确认发货'],
};

const INTL_STATUSES = ['未查询到物流信息', '物流商已揽收', '运输中', '运输过久', '配送失败', '到达待取', '已妥投'];
const DEFAULT_INTL_CHECKED = ['配送失败', '到达待取'];
const DEFAULT_DAYS: Record<AlertKind, number> = { order: 1, delivery: 3, onnet: 7, logistics: 5 };

function NumberStepper({ value, onChange }: { value: number; onChange: (next: number) => void }) {
  return (
    <div className="cc-num">
      <button type="button" aria-label="减少" onClick={() => onChange(Math.max(1, value - 1))}>
        <Minus size={12} />
      </button>
      <input
        inputMode="numeric"
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value.replace(/\D/g, ''));
          onChange(Math.max(1, Number.isFinite(next) && next > 0 ? next : 1));
        }}
      />
      <button type="button" aria-label="增加" onClick={() => onChange(value + 1)}>
        <Plus size={12} />
      </button>
    </div>
  );
}

function DaysStepper({ value, onChange }: { value: number | ''; onChange: (next: number | '') => void }) {
  return (
    <div className="cc-days-stepper">
      <button type="button" aria-label="减少" onClick={() => onChange(value === '' ? 0 : Math.max(0, Number(value) - 1))}>−</button>
      <input
        inputMode="numeric"
        value={value}
        onChange={(event) => {
          const raw = event.target.value.replace(/\D/g, '');
          onChange(raw === '' ? '' : Number(raw));
        }}
      />
      <button type="button" aria-label="增加" onClick={() => onChange(value === '' ? 1 : Number(value) + 1)}>+</button>
    </div>
  );
}

export function AlertSettingsSheet({
  open,
  kind,
  onClose,
}: {
  open: boolean;
  kind: AlertKind;
  onClose: () => void;
}) {
  const isLogistics = kind === 'logistics';
  const premiseList = isLogistics ? LOGISTICS_PREMISE_STATUSES : ALERT_STATUSES;
  const [checked, setChecked] = useState<string[]>(DEFAULT_CHECKED[kind]);
  const [days, setDays] = useState(DEFAULT_DAYS[kind]);
  const [online, setOnline] = useState<'已上网' | '未上网'>('未上网');
  const [intlChecked, setIntlChecked] = useState<string[]>(DEFAULT_INTL_CHECKED);
  const [intlOn, setIntlOn] = useState(true);
  const [staleOn, setStaleOn] = useState(true);
  const [staleDays, setStaleDays] = useState<number | ''>(DEFAULT_DAYS.logistics);

  useEffect(() => {
    if (!open) return;
    setChecked(DEFAULT_CHECKED[kind]);
    setDays(DEFAULT_DAYS[kind]);
    setOnline('未上网');
    setIntlChecked(DEFAULT_INTL_CHECKED);
    setIntlOn(true);
    setStaleOn(true);
    setStaleDays(DEFAULT_DAYS.logistics);
  }, [open, kind]);

  const allChecked = checked.length === premiseList.length;
  const someChecked = checked.length > 0;

  const togglePremise = (status: string) => {
    setChecked((prev) => (prev.includes(status) ? prev.filter((item) => item !== status) : [...prev, status]));
  };

  const toggleIntl = (status: string) => {
    setIntlChecked((prev) => (prev.includes(status) ? prev.filter((item) => item !== status) : [...prev, status]));
  };

  const daysValid = staleDays !== '' && Number(staleDays) >= 1 && Number(staleDays) <= 365;
  const groupAActive = intlOn && intlChecked.length > 0;
  const groupBActive = staleOn && daysValid;
  const logisticsErrors: string[] = [];
  if (isLogistics) {
    if (!checked.length) logisticsErrors.push('大前提未设置：平台订单状态至少勾选 1 项。');
    if (intlOn && !intlChecked.length) logisticsErrors.push('A 已启用但未勾选任何国际物流状态，请勾选或关闭「启用」。');
    if (staleOn && !daysValid) logisticsErrors.push(`轨迹断更天数需在 1–365 之间，当前为 ${staleDays === '' ? '空' : staleDays}。`);
    if (!groupAActive && !groupBActive) logisticsErrors.push('附加条件组为空：A、B 至少启用并配置一项。');
  }
  const hardBlock = logisticsErrors.length > 0;
  const groupExpr = groupAActive && groupBActive
    ? `( 物流状态(${intlChecked.length}项) 或 断更≥${staleDays}天 )`
    : groupAActive
      ? `物流状态(${intlChecked.length}项)`
      : groupBActive
        ? `断更≥${staleDays}天`
        : '(附加条件未配置)';
  const expr = `平台状态(${checked.length}项) 且 ${groupExpr}`;

  const validationBar = isLogistics ? (
    hardBlock ? (
      <div className="cc-logic-alert is-err">
        <b>还不能保存</b>
        {logisticsErrors.map((message) => <div key={message}>· {message}</div>)}
      </div>
    ) : (
      <div className="cc-logic-alert is-ok">逻辑校验通过：{expr}。</div>
    )
  ) : null;

  return (
    <Sheet
      open={open}
      title="筛选状态设置"
      height={660}
      onClose={onClose}
      footer={
        <div>
          {validationBar}
          <div className="cc-sheet-actions">
            <button type="button" className="cc-btn cc-btn--ghost" onClick={onClose}>取消</button>
            <button type="button" className="cc-btn cc-btn--primary" disabled={isLogistics && hardBlock} onClick={onClose}>保存</button>
          </div>
        </div>
      }
    >
      {isLogistics ? (
        <>
          <section className="cc-logic-sec is-premise">
            <div className="cc-logic-head">
              <span className="cc-logic-step">1</span>
              <span className="cc-logic-title">平台订单状态</span>
              <span className="cc-logic-tag is-blue">必要前提</span>
              <button
                type="button"
                className={`cc-check cc-logic-all${someChecked ? ' is-checked' : ''}`}
                role="checkbox"
                aria-checked={allChecked}
                onClick={() => setChecked(allChecked ? [] : [...premiseList])}
              >
                <span className="cc-check-box">{allChecked ? '✓' : someChecked ? '−' : ''}</span>
                <span>全选</span>
              </button>
            </div>
            <p className="cc-logic-hint">订单必须先命中以下任一状态（组内多选为「或」）；这一组与下方所有条件为「且」</p>
            <div className="cc-logic-grid">
              {premiseList.map((status) => {
                const isChecked = checked.includes(status);
                return (
                  <button
                    key={status}
                    type="button"
                    className={`cc-check${isChecked ? ' is-checked' : ''}`}
                    role="checkbox"
                    aria-checked={isChecked}
                    onClick={() => togglePremise(status)}
                  >
                    <span className="cc-check-box">{isChecked ? '✓' : ''}</span>
                    <span>{status}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="cc-logic-join"><span>且 AND</span></div>

          <section className="cc-logic-sec is-group">
            <div className="cc-logic-head">
              <span className="cc-logic-step">2</span>
              <span className="cc-logic-title">附加条件组</span>
              <span className="cc-logic-tag is-amber">满足任一即可</span>
            </div>
            <p className="cc-logic-hint">A、B 两组命中任意一条即算通过；两组都启用时取并集，不是交集</p>
            <div className={`cc-logic-cond${intlOn ? '' : ' is-disabled'}`}>
              <div className="cc-logic-cond-head">
                <b>A · 国际物流状态</b>
                <label className="cc-logic-switch">
                  <input type="checkbox" checked={intlOn} onChange={(event) => setIntlOn(event.target.checked)} />
                  <i />
                  <span>启用</span>
                </label>
              </div>
              <p className="cc-logic-cond-hint">命中任一勾选状态即算满足；不启用则本组不参与判断</p>
              <div className="cc-logic-grid">
                {INTL_STATUSES.map((status) => {
                  const isChecked = intlChecked.includes(status);
                  return (
                    <button
                      key={status}
                      type="button"
                      className={`cc-check${isChecked ? ' is-checked' : ''}`}
                      role="checkbox"
                      aria-checked={isChecked}
                      onClick={() => toggleIntl(status)}
                    >
                      <span className="cc-check-box">{isChecked ? '✓' : ''}</span>
                      <span>{status}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="cc-logic-or"><span>或 OR</span></div>
            <div className={`cc-logic-cond${staleOn ? '' : ' is-disabled'}`}>
              <div className="cc-logic-cond-head">
                <b>B · 轨迹断更天数</b>
                <label className="cc-logic-switch">
                  <input type="checkbox" checked={staleOn} onChange={(event) => setStaleOn(event.target.checked)} />
                  <i />
                  <span>启用</span>
                </label>
              </div>
              <p className="cc-logic-cond-hint">只要轨迹断更天数达到该值，无论国际物流状态是什么都算满足</p>
              <div className="cc-logic-days">
                轨迹断更天数 <b>≥</b>
                <DaysStepper value={staleDays} onChange={setStaleDays} />
                天
              </div>
              <p className="cc-logic-days-hint">取值范围 1–365；0 或不填会在下方提示</p>
            </div>
          </section>
        </>
      ) : (
        <>
          <div className="cc-sheet-section-head">
            <span className="cc-form-label">平台订单状态</span>
            <button
              type="button"
              className={`cc-check${someChecked ? ' is-checked' : ''}`}
              role="checkbox"
              aria-checked={allChecked}
              onClick={() => setChecked(allChecked ? [] : [...ALERT_STATUSES])}
            >
              <span className="cc-check-box">{someChecked ? '✓' : ''}</span>
              <span>全选</span>
            </button>
          </div>
          <div className="cc-status-list">
            {ALERT_STATUSES.map((status) => {
              const isChecked = checked.includes(status);
              return (
                <button
                  key={status}
                  type="button"
                  className={`cc-check cc-check--row${isChecked ? ' is-checked' : ''}`}
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => togglePremise(status)}
                >
                  <span className="cc-check-box">{isChecked ? '✓' : ''}</span>
                  <span>{status}</span>
                </button>
              );
            })}
          </div>

          {kind === 'delivery' ? (
            <div className="cc-extra-block">
              <div className="cc-form-label">剩余发货天数</div>
              <div className="cc-extra-row">
                <span>剩余几天内发货</span>
                <NumberStepper value={days} onChange={setDays} />
              </div>
            </div>
          ) : null}

          {kind === 'onnet' ? (
            <div className="cc-extra-block">
              <div className="cc-form-label">未上网天数</div>
              <div className="cc-extra-row">
                <span>是否已上网</span>
                <Segmented
                  value={online}
                  options={[{ key: '已上网', label: '已上网' }, { key: '未上网', label: '未上网' }]}
                  onChange={(next) => setOnline(next as '已上网' | '未上网')}
                />
              </div>
              <div className="cc-extra-row">
                <span>超过几天未上网</span>
                <NumberStepper value={days} onChange={setDays} />
              </div>
            </div>
          ) : null}
        </>
      )}
    </Sheet>
  );
}
