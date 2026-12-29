export interface PurchasePlatform {
  id?: number;
  code: string;
  name: string;
}

export const PURCHASE_PLATFORMS: PurchasePlatform[] = [
  { id: 3, name: '1688', code: '1688' },
  { code: 'taobao', name: '淘宝' },
  { code: 'pdd', name: '拼多多' },
  { code: 'offline', name: '线下采购' },
  { code: 'other', name: '其他平台' },
];

export const PURCHASE_ACCOUNTS = [
  { id: 83, name: '1', platformUserId: '', platformUserName: '1', platformCode: '1688' },
];

export const SYSTEM_SUPPLIERS = ['测试供应商', '李灿荣供应商', '广州箱包工厂', '深圳皮具供应商', '义乌箱包厂', '杭州服饰供应商', '义乌饰品厂', '东莞市长安迈泽服装厂', '义乌市晨光服饰有限公司', '广州白云区皮具厂', '温州市瓯海区鞋业有限公司', '杭州市临平区服饰厂'];
