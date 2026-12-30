export const CATEGORY_SEP = ' > ';

export interface CatNode {
  label: string;
  children?: CatNode[];
}

const CATEGORY_PATHS: string[][] = [
  ['箱包及箱包辅料', '时装包', '单肩包'],
  ['箱包及箱包辅料', '时装包', '斜挎包'],
  ['箱包及箱包辅料', '时装包', '手提包'],
  ['箱包及箱包辅料', '时装包', '腋下包'],
  ['箱包及箱包辅料', '箱包配件', '钥匙包'],
  ['箱包及箱包辅料', '箱包配件', '卡包'],
  ['服装', '男装', '男士T恤和Polo衫', '男士T恤'],
  ['服装', '男装', '男士T恤和Polo衫', '男士Polo衫'],
  ['服装', '男装', '男士卫衣'],
  ['服装', '女装', '女式套装'],
  ['服装', '女装', '连衣裙'],
  ['鞋', '男鞋', '休闲鞋'],
  ['鞋', '男鞋', '正装鞋'],
  ['鞋', '女鞋', '凉鞋'],
  ['服配', '帽子', '棒球帽'],
  ['服配', '帽子', '渔夫帽'],
];

export const CATEGORY_TREE: CatNode[] = CATEGORY_PATHS.reduce((roots: CatNode[], path) => {
  let level = roots;
  path.forEach((label) => {
    let node = level.find((item) => item.label === label);
    if (!node) {
      node = { label, children: [] };
      level.push(node);
    }
    level = node.children as CatNode[];
  });
  return roots;
}, []);

export function collectLeaves(nodes: CatNode[], prefix: string[] = []): string[][] {
  return nodes.flatMap((node) => {
    const path = [...prefix, node.label];
    return node.children && node.children.length ? collectLeaves(node.children, path) : [path];
  });
}

export const CATEGORY_LEAVES = collectLeaves(CATEGORY_TREE);

export const CATEGORY_TOP_LEVELS = CATEGORY_TREE.map((node) => node.label);

export const topCategory = (path: string): string => path.split(CATEGORY_SEP)[0];
