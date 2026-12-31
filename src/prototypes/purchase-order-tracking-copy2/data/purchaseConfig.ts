export type PurchaseCodePrefixMode = 'shared' | 'byMethod';
export type PurchaseCodeDateMode = 'ym' | 'ymd';
export type PurchaseCodeSerialType = 'increment' | 'random';
export type PurchaseCodeResetCycle = 'never' | 'day' | 'month';
export type PurchaseCodeCountMode = 'shared' | 'separate';
export type PurchaseCodeMethodKey = 'online' | 'invite' | 'manual';
export type PurchaseCodePart = 'prefix' | 'date' | 'serial';

export const PURCHASE_CODE_PARTS: { key: PurchaseCodePart; label: string }[] = [
  { key: 'prefix', label: '前缀' },
  { key: 'date', label: '日期' },
  { key: 'serial', label: '流水号' },
];

export const PURCHASE_CODE_PART_LABELS: Record<PurchaseCodePart, string> = {
  prefix: '前缀',
  date: '日期',
  serial: '流水号',
};

const DEFAULT_CODE_ORDER: PurchaseCodePart[] = ['prefix', 'date', 'serial'];

export function normalizeCodeOrder(order?: PurchaseCodePart[]): PurchaseCodePart[] {
  const parts = (Array.isArray(order) ? order : []).filter((part) =>
    DEFAULT_CODE_ORDER.includes(part),
  );
  return [parts, DEFAULT_CODE_ORDER].flat().filter((part, index, list) => list.indexOf(part) === index);
}

export const PURCHASE_CODE_METHODS: { key: PurchaseCodeMethodKey; label: string }[] = [
  { key: 'online', label: '线上采购' },
  { key: 'invite', label: '邀约采购' },
  { key: 'manual', label: '手工采购' },
];

export const PREFIX_MAX_LENGTH = 8;
export const CONFIRM_HOURS_MIN = 1;
export const CONFIRM_HOURS_MAX = 168;
export const CONFIRM_HOURS_DEFAULT = 48;

export interface PurchaseCodeConfig {
  order: PurchaseCodePart[];
  prefixEnabled: boolean;
  prefixMode: PurchaseCodePrefixMode;
  sharedPrefix: string;
  prefixes: Record<PurchaseCodeMethodKey, string>;
  dateEnabled: boolean;
  dateMode: PurchaseCodeDateMode;
  yearDigits: 2 | 4;
  serialType: PurchaseCodeSerialType;
  digits: number;
  resetCycle: PurchaseCodeResetCycle;
  countMode: PurchaseCodeCountMode;
}

export interface PurchaseConfig {
  code: PurchaseCodeConfig;
  confirmHours: string;
}

export function createDefaultPurchaseConfig(): PurchaseConfig {
  return {
    code: {
      order: [...DEFAULT_CODE_ORDER],
      prefixEnabled: true,
      prefixMode: 'shared',
      sharedPrefix: 'PO',
      prefixes: { online: 'PO', invite: 'POI', manual: 'VP' },
      dateEnabled: true,
      dateMode: 'ymd',
      yearDigits: 4,
      serialType: 'increment',
      digits: 6,
      resetCycle: 'never',
      countMode: 'shared',
    },
    confirmHours: String(CONFIRM_HOURS_DEFAULT),
  };
}

export function clonePurchaseConfig(config: PurchaseConfig): PurchaseConfig {
  return {
    code: {
      ...config.code,
      order: normalizeCodeOrder(config.code.order),
      prefixes: { ...config.code.prefixes },
    },
    confirmHours: config.confirmHours,
  };
}

let currentConfig: PurchaseConfig = createDefaultPurchaseConfig();

export function getPurchaseConfig(): PurchaseConfig {
  return clonePurchaseConfig(currentConfig);
}

export function savePurchaseConfig(next: PurchaseConfig) {
  currentConfig = clonePurchaseConfig(next);
}

export function sanitizePrefix(value: string): string {
  return String(value || '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, PREFIX_MAX_LENGTH);
}

export interface PurchaseConfigIssues {
  prefix: string;
  serial: string;
  hours: string;
  codeErrors: string[];
  valid: boolean;
}

export function validatePurchaseConfig(config: PurchaseConfig): PurchaseConfigIssues {
  const code = config.code;
  const codeErrors: string[] = [];
  let prefixError = '';
  let serialError = '';

  if (code.prefixEnabled && code.prefixMode === 'byMethod') {
    const values = PURCHASE_CODE_METHODS.map((method) =>
      sanitizePrefix(code.prefixes[method.key]).toLowerCase(),
    );
    if (new Set(values).size !== values.length) {
      prefixError = '三种采购方式的前缀不能相同（空值也视为相同）';
      codeErrors.push(prefixError);
    }
  }

  if (code.serialType === 'increment') {
    if (code.digits < 4 || code.digits > 8) {
      serialError = '顺序码位数需在 4–8 位之间';
      codeErrors.push(serialError);
    }
    if (code.resetCycle !== 'never' && !code.dateEnabled) {
      const message = '按天/按月重置时，规则必须包含日期';
      if (!serialError) serialError = message;
      codeErrors.push(message);
    }
  } else if (code.digits < 4 || code.digits > 12) {
    serialError = '随机数位数需在 4–12 位之间';
    codeErrors.push(serialError);
  }

  const hoursText = String(config.confirmHours ?? '').trim();
  let hoursError = '';
  if (!hoursText) {
    hoursError = '请输入供应商确认时间';
  } else if (!/^\d+$/.test(hoursText)) {
    hoursError = '请输入正整数小时数';
  } else {
    const hours = Number(hoursText);
    if (hours < CONFIRM_HOURS_MIN || hours > CONFIRM_HOURS_MAX) {
      hoursError = `可设置范围为 ${CONFIRM_HOURS_MIN}–${CONFIRM_HOURS_MAX} 小时`;
    }
  }

  return {
    prefix: prefixError,
    serial: serialError,
    hours: hoursError,
    codeErrors: Array.from(new Set(codeErrors)),
    valid: codeErrors.length === 0 && !hoursError,
  };
}

export interface PurchaseCodeExample {
  key: PurchaseCodeMethodKey | 'all';
  label: string;
  code: string;
}

const RANDOM_SAMPLE = '482951036472';

function buildExampleCode(prefix: string, config: PurchaseCodeConfig, serial: string, now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const year = String(now.getFullYear());
  const datePart = config.dateEnabled
    ? `${config.yearDigits === 2 ? year.slice(-2) : year}${pad(now.getMonth() + 1)}${
        config.dateMode === 'ymd' ? pad(now.getDate()) : ''
      }`
    : '';
  const partValues: Record<PurchaseCodePart, string> = {
    prefix: config.prefixEnabled ? prefix : '',
    date: datePart,
    serial,
  };
  return normalizeCodeOrder(config.order)
    .map((part) => partValues[part])
    .join('');
}

export function buildPurchaseCodeExamples(config: PurchaseCodeConfig): PurchaseCodeExample[] {
  const serial =
    config.serialType === 'random'
      ? RANDOM_SAMPLE.slice(0, Math.max(4, Math.min(12, config.digits)))
      : String(1).padStart(Math.max(4, Math.min(8, config.digits)), '0');
  if (config.prefixMode === 'shared') {
    const prefix = sanitizePrefix(config.sharedPrefix);
    return [{ key: 'all', label: '采购单号', code: buildExampleCode(prefix, config, serial) }];
  }
  return PURCHASE_CODE_METHODS.map((method) => ({
    key: method.key,
    label: method.label,
    code: buildExampleCode(sanitizePrefix(config.prefixes[method.key]), config, serial),
  }));
}
