export interface PurchasePlatform {
  id?: number;
  code: string;
  name: string;
}

export const PURCHASE_PLATFORMS: PurchasePlatform[] = [
  { id: 3, name: '1688', code: '1688' },
  { code: 'offline', name: '线下采购' },
];

export const PURCHASE_ACCOUNTS = [
  { id: 83, name: '1', platformUserId: '', platformUserName: '1', platformCode: '1688' },
];

export const SYSTEM_SUPPLIERS = ['测试供应商', '李灿荣供应商'];
