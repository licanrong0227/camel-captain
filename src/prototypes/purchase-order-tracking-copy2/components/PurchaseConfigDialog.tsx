import React, { useMemo, useState } from 'react';
import { Btn, Modal } from './Dialogs';
import NumberInput from './NumberInput';
import { Select } from './Select';
import {
  CONFIRM_HOURS_DEFAULT,
  CONFIRM_HOURS_MAX,
  CONFIRM_HOURS_MIN,
  PURCHASE_CODE_METHODS,
  PURCHASE_CODE_PART_LABELS,
  PREFIX_MAX_LENGTH,
  buildPurchaseCodeExamples,
  clonePurchaseConfig,
  normalizeCodeOrder,
  sanitizePrefix,
  validatePurchaseConfig,
  type PurchaseCodeConfig,
  type PurchaseCodePart,
  type PurchaseConfig,
} from '../data/purchaseConfig';

const PREFIX_MODE_OPTIONS = [
  { label: '三种采购方式共用一套', value: 'shared' },
  { label: '按采购方式分别设置', value: 'byMethod' },
];

const DATE_MODE_OPTIONS = [
  { label: '年月', value: 'ym' },
  { label: '年月日', value: 'ymd' },
];

const YEAR_DIGITS_OPTIONS = [
  { label: '4 位（YYYY）', value: 4 },
  { label: '2 位（YY）', value: 2 },
];

const SERIAL_TYPE_OPTIONS = [
  { label: '顺序码', value: 'increment' },
  { label: '随机数', value: 'random' },
];

const RESET_CYCLE_OPTIONS = [
  { label: '不重置', value: 'never' },
  { label: '按天', value: 'day' },
  { label: '按月', value: 'month' },
];

const COUNT_MODE_OPTIONS = [
  { label: '三种采购方式共用', value: 'shared' },
  { label: '按采购方式分开计数', value: 'separate' },
];

export default function PurchaseConfigDialog({
  config,
  onClose,
  onSave,
}: {
  config: PurchaseConfig;
  onClose: () => void;
  onSave: (next: PurchaseConfig) => void;
}) {
  const [draft, setDraft] = useState<PurchaseConfig>(() => clonePurchaseConfig(config));
  const [hoursTouched, setHoursTouched] = useState(false);

  const code = draft.code;
  const issues = validatePurchaseConfig(draft);
  const examples = useMemo(() => buildPurchaseCodeExamples(code), [code]);

  const patchCode = (patch: Partial<PurchaseCodeConfig>) => {
    setDraft((prev) => ({ ...prev, code: { ...prev.code, ...patch } }));
  };

  const movePart = (part: PurchaseCodePart, direction: -1 | 1) => {
    setDraft((prev) => {
      const order = normalizeCodeOrder(prev.code.order);
      const index = order.indexOf(part);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= order.length) return prev;
      const nextOrder = [...order];
      [nextOrder[index], nextOrder[nextIndex]] = [nextOrder[nextIndex], nextOrder[index]];
      return { ...prev, code: { ...prev.code, order: nextOrder } };
    });
  };

  const togglePart = (part: PurchaseCodePart) => {
    setDraft((prev) => ({
      ...prev,
      code: {
        ...prev.code,
        ...(part === 'prefix' ? { prefixEnabled: !prev.code.prefixEnabled } : {}),
        ...(part === 'date' ? { dateEnabled: !prev.code.dateEnabled } : {}),
      },
    }));
  };

  const changePrefix = (key: keyof PurchaseCodeConfig['prefixes'], value: string) => {
    setDraft((prev) => ({
      ...prev,
      code: {
        ...prev.code,
        prefixes: { ...prev.code.prefixes, [key]: sanitizePrefix(value) },
      },
    }));
  };

  const changeSerialType = (value: string) => {
    const serialType = value as PurchaseCodeConfig['serialType'];
    setDraft((prev) => ({
      ...prev,
      code: {
        ...prev.code,
        serialType,
        digits:
          serialType === 'increment'
            ? Math.max(4, Math.min(8, Number(prev.code.digits) || 6))
            : Math.max(4, Math.min(12, Number(prev.code.digits) || 6)),
      },
    }));
  };

  const digitsOptions = useMemo(() => {
    const max = code.serialType === 'random' ? 12 : 8;
    return Array.from({ length: max - 3 }, (_, index) => {
      const value = index + 4;
      return { label: `${value} 位`, value };
    });
  }, [code.serialType]);

  const submit = () => {
    setHoursTouched(true);
    if (!issues.valid) return;
    onSave(
      clonePurchaseConfig({
        code: {
          ...code,
          sharedPrefix: sanitizePrefix(code.sharedPrefix),
          prefixes: {
            online: sanitizePrefix(code.prefixes.online),
            invite: sanitizePrefix(code.prefixes.invite),
            manual: sanitizePrefix(code.prefixes.manual),
          },
        },
        confirmHours: String(Number(String(draft.confirmHours).trim())),
      }),
    );
  };

  const renderPrefixBody = () => (
    <>
      <div className="pm-config-options">
        {PREFIX_MODE_OPTIONS.map((option) => {
          const active = code.prefixMode === option.value;
          return (
            <div
              key={option.value}
              className={`pm-config-option${active ? ' is-active' : ''}`}
              onClick={() => patchCode({ prefixMode: option.value as PurchaseCodeConfig['prefixMode'] })}
            >
              <span className={`pm-config-radio${active ? ' is-active' : ''}`} />
              <span>{option.label}</span>
            </div>
          );
        })}
      </div>
      {code.prefixMode === 'shared' ? (
        <div className="pm-config-inline">
          <input
            className={`pt-input pm-config-prefix-input${issues.prefix ? ' is-error' : ''}`}
            value={code.sharedPrefix}
            maxLength={PREFIX_MAX_LENGTH}
            placeholder="选填，字母数字，最长 8 位"
            aria-label="共用前缀"
            onChange={(event) => patchCode({ sharedPrefix: sanitizePrefix(event.target.value) })}
          />
          <span className="pm-config-hint-inline">仅字母数字，最长 {PREFIX_MAX_LENGTH} 位，可不填</span>
        </div>
      ) : (
        <div className="pm-config-prefix-list">
          {PURCHASE_CODE_METHODS.map((method) => (
            <div className="pm-config-prefix-row" key={method.key}>
              <span className="pm-config-prefix-label">{method.label}</span>
              <input
                className={`pt-input pm-config-prefix-input${issues.prefix ? ' is-error' : ''}`}
                value={code.prefixes[method.key]}
                maxLength={PREFIX_MAX_LENGTH}
                placeholder="选填，字母数字，最长 8 位"
                aria-label={`${method.label}前缀`}
                onChange={(event) => changePrefix(method.key, event.target.value)}
              />
            </div>
          ))}
          <div className="pm-config-hint">
            三种前缀不能相同（空值也视为相同）；仅字母数字，最长 {PREFIX_MAX_LENGTH} 位，可不填。
          </div>
        </div>
      )}
      {issues.prefix ? <div className="pm-config-error">{issues.prefix}</div> : null}
    </>
  );

  const renderDateBody = () => (
    <>
      <div className="pm-config-inline">
        <Select
          value={code.dateMode}
          options={DATE_MODE_OPTIONS}
          width={150}
          onChange={(value) => patchCode({ dateMode: value as PurchaseCodeConfig['dateMode'] })}
        />
        <Select
          value={code.yearDigits}
          options={YEAR_DIGITS_OPTIONS}
          width={140}
          onChange={(value) => patchCode({ yearDigits: Number(value) === 2 ? 2 : 4 })}
        />
      </div>
      <div className="pm-config-hint">
        {code.dateMode === 'ymd'
          ? '年份 + 月份 + 日期；月份、日期各固定 2 位（MMDD），日期随采购单生成时间取值。'
          : '仅年份 + 月份；月份固定 2 位（MM），日期随采购单生成时间取值。'}
      </div>
    </>
  );

  const renderSerialBody = () => (
    <>
      <div className="pm-config-inline">
        <Select
          value={code.serialType}
          options={SERIAL_TYPE_OPTIONS}
          width={120}
          onChange={changeSerialType}
        />
        <Select
          value={code.digits}
          options={digitsOptions}
          width={110}
          onChange={(value) => patchCode({ digits: Number(value) || 6 })}
        />
      </div>
      <div className="pm-config-hint">
        {code.serialType === 'random'
          ? '随机数位数 4–12 位；生成时与已有采购单号重复会自动重试，保证唯一。'
          : '顺序码位数 4–8 位，按顺序递增生成。'}
      </div>
      {code.serialType === 'increment' ? (
        <>
          <div className="pm-config-block-row">
            <span className="pm-config-block-label">重置周期</span>
            <div className="pm-config-control">
              <Select
                value={code.resetCycle}
                options={RESET_CYCLE_OPTIONS}
                width={150}
                onChange={(value) => patchCode({ resetCycle: value as PurchaseCodeConfig['resetCycle'] })}
              />
              <div className="pm-config-hint">
                {code.resetCycle === 'never'
                  ? '顺序码持续递增，不自动重置。'
                  : !code.dateEnabled
                    ? '按天/按月重置需要开启日期，请先开启日期。'
                    : `顺序码${code.resetCycle === 'day' ? '每天' : '每月'}重新从 1 开始编号。`}
              </div>
            </div>
          </div>
          <div className="pm-config-block-row">
            <span className="pm-config-block-label">计数方式</span>
            <div className="pm-config-control">
              <Select
                value={code.countMode}
                options={COUNT_MODE_OPTIONS}
                width={200}
                onChange={(value) => patchCode({ countMode: value as PurchaseCodeConfig['countMode'] })}
              />
              <div className="pm-config-hint">
                {code.countMode === 'shared'
                  ? '三种采购方式共用一套顺序码，位数与重置周期一致。'
                  : '三种采购方式各自独立计数。'}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </>
  );

  return (
    <Modal
      title="配置"
      width={640}
      top="8vh"
      className="pm-config-modal"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>
            保存
          </Btn>
        </div>
      }
    >
      <div className="pm-config-body">
        <div className="pm-config-section">
          <div className="pm-config-section-title">采购单号规则</div>
          <div className="pm-config-order-head pm-config-order-head--blocks">
            <strong>单号组成</strong>
            <span>可调整先后顺序，排序时整个配置块一起移动；前缀、日期可关闭以缩短单号长度，流水号必填。</span>
          </div>
          <div className="pm-config-blocks">
            {normalizeCodeOrder(code.order).map((part, index, parts) => {
              const label = PURCHASE_CODE_PART_LABELS[part];
              const blockEnabled =
                part === 'serial' ? true : part === 'prefix' ? code.prefixEnabled : code.dateEnabled;
              return (
                <div className={`pm-config-block${blockEnabled ? '' : ' is-off'}`} key={part}>
                  <div className="pm-config-block-head">
                    <span className="pm-config-block-title-wrap">
                      <span className="pm-config-block-title">{label}</span>
                      {!blockEnabled ? <span className="pm-config-block-off">已关闭</span> : null}
                    </span>
                    <span className="pm-config-block-actions">
                      {part !== 'serial' ? (
                        <button
                          type="button"
                          className={`pm-config-switch${blockEnabled ? ' is-on' : ''}`}
                          role="switch"
                          aria-checked={blockEnabled}
                          aria-label={`${blockEnabled ? '关闭' : '开启'}${label}`}
                          title={`${blockEnabled ? '关闭' : '开启'}${label}`}
                          onClick={() => togglePart(part)}
                        />
                      ) : null}
                      <button
                        type="button"
                        className="pm-config-order-move"
                        aria-label={`上移${label}`}
                        title={`上移${label}`}
                        disabled={index === 0}
                        onClick={() => movePart(part, -1)}
                      >
                        <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
                          <path
                            d="M3 7.5 6 4.5l3 3"
                            stroke="currentColor"
                            strokeWidth="1.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="pm-config-order-move"
                        aria-label={`下移${label}`}
                        title={`下移${label}`}
                        disabled={index === parts.length - 1}
                        onClick={() => movePart(part, 1)}
                      >
                        <svg viewBox="0 0 12 12" fill="none" aria-hidden="true">
                          <path
                            d="M3 4.5 6 7.5l3-3"
                            stroke="currentColor"
                            strokeWidth="1.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </span>
                  </div>
                  {blockEnabled ? (
                    <div className="pm-config-block-body">
                      {part === 'prefix' ? renderPrefixBody() : null}
                      {part === 'date' ? renderDateBody() : null}
                      {part === 'serial' ? renderSerialBody() : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="pm-config-row">
            <div className="pm-config-control">
              <div className="pm-config-preview">
                <div className="pm-config-preview-title">生成示例</div>
                {issues.codeErrors.filter((error) => error !== issues.prefix).length ? (
                  issues.codeErrors
                    .filter((error) => error !== issues.prefix)
                    .map((error) => (
                      <div className="pm-config-error" key={error}>
                        {error}
                      </div>
                    ))
                ) : (
                  examples.map((example) => (
                    <div className="pm-config-example-line" key={example.key}>
                      <span className="pm-config-example-label">{example.label}：</span>
                      <span className="pm-config-preview-short">{example.code || '-'}</span>
                    </div>
                  ))
                )}
                <div className="pm-config-preview-foot">
                  {code.serialType === 'random' ? '示例中的流水号为占位值，实际生成时随机。' : ''}
                  保存后仅对之后新生成的采购单号生效，已有采购单号不回改。
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pm-config-section">
          <div className="pm-config-section-title">供应商确认时间</div>
          <div className="pm-config-row">
            <label>
              <i className="pm-config-required">*</i>确认时限
            </label>
            <div className="pm-config-control">
              <div className="pm-config-hours">
                <NumberInput
                  className="pm-config-hours-stepper"
                  min={CONFIRM_HOURS_MIN}
                  max={CONFIRM_HOURS_MAX}
                  value={draft.confirmHours}
                  unit="小时"
                  placeholder={`默认 ${CONFIRM_HOURS_DEFAULT}`}
                  ariaLabel="供应商确认时间（小时）"
                  error={hoursTouched && Boolean(issues.hours)}
                  onBlur={() => setHoursTouched(true)}
                  onChange={(next) =>
                    setDraft((prev) => ({
                      ...prev,
                      confirmHours: next.replace(/[^\d]/g, '').slice(0, 3),
                    }))
                  }
                />
                <span className="pm-config-hint-inline">
                  可设置 {CONFIRM_HOURS_MIN}–{CONFIRM_HOURS_MAX} 小时，默认 {CONFIRM_HOURS_DEFAULT} 小时
                </span>
              </div>
              {hoursTouched && issues.hours ? <div className="pm-config-error">{issues.hours}</div> : null}
            </div>
          </div>
          <div className="pm-config-row">
            <label>生效范围</label>
            <div className="pm-config-control">
              <div className="pm-config-scope">
                <div>仅对「邀约采购」生效；</div>
                <div>自发起邀约时间起算，超过确认时限供应商仍未确认时，供应商确认状态变为「超时未响应」；</div>
                <div>超时后可「重新邀约」，重新邀约后按新的发起时间重新计时；</div>
                <div>修改后仅对保存后新发起的邀约生效，已有邀约的计时不变。</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
