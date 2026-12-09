export type CategoryNode = { label: string; children: CategoryNode[] };

export const CATEGORY_PATHS: string[][] = [
  ['箱包及箱包辅料', '时装包', '单肩包'],
  ['箱包及箱包辅料', '时装包', '斜挎包'],
  ['箱包及箱包辅料', '时装包', '手提包'],
  ['箱包及箱包辅料', '箱包配件', '钥匙包'],
  ['箱包及箱包辅料', '箱包配件', '卡包'],
  ['箱包及箱包辅料', '旅行箱', '拉杆箱'],
  ['鞋', '男鞋', '休闲鞋'],
  ['鞋', '男鞋', '正装鞋'],
  ['鞋', '女鞋', '凉鞋'],
  ['鞋', '女鞋', '高跟鞋'],
  ['鞋', '女鞋', '长靴'],
  ['鞋', '女鞋', '马丁靴'],
  ['鞋', '男鞋', '乐福鞋'],
  ['鞋', '男鞋', '运动鞋'],
  ['服配', '帽子', '棒球帽'],
  ['服配', '帽子', '渔夫帽'],
  ['服配', '围巾', '丝巾'],
  ['服饰', '上装', 'T恤'],
  ['服饰', '裤装', '牛仔裤'],
  ['服饰', '套装', '运动套装'],
  ['饰品', '项链', '锁骨链'],
  ['消费电子', '手机配件', '手机壳'],
  ['家居', '收纳整理', '收纳盒'],
];

export const CATEGORY_TREE: CategoryNode[] = CATEGORY_PATHS.reduce((roots: CategoryNode[], path) => {
  let level = roots;
  path.forEach((label) => {
    let node = level.find((item) => item.label === label);
    if (!node) {
      node = { label, children: [] };
      level.push(node);
    }
    level = node.children;
  });
  return roots;
}, []);

export const CATEGORY_SEP = ' > ';

export function categoryKey(path: string[]) {
  return path.join(CATEGORY_SEP);
}

export function categoryLeaf(path: string[]) {
  return path[path.length - 1];
}

export function collectLeaves(nodes: CategoryNode[], prefix: string[] = []): string[][] {
  return nodes.flatMap((node) => {
    const path = [...prefix, node.label];
    return node.children.length ? collectLeaves(node.children, path) : [path];
  });
}
