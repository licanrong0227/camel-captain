import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export type ShopDef = { id: string; name: string };
export type ShopGroupDef = { id: string; name: string; shopIds: string[] };

type Grouped = ShopGroupDef & { shops: ShopDef[] };

export function ShopSelect(props: {
  shops: ShopDef[];
  groups: ShopGroupDef[];
  value: string[];
  onChange: (next: string[]) => void;
  multiple?: boolean;
  placeholder?: string;
  width?: number;
  markId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [activeGroupId, setActiveGroupId] = useState('');
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 420 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
      setKeyword('');
    };
    const onScroll = (event: Event) => {
      if (panelRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open]);

  const groups: Grouped[] = props.groups
    .map((group) => ({
      ...group,
      shops: group.shopIds
        .map((shopId) => props.shops.find((shop) => shop.id === shopId))
        .filter((shop): shop is ShopDef => Boolean(shop)),
    }))
    .filter((group) => group.shops.length > 0);
  const activeGroup = groups.find((group) => group.id === activeGroupId) ?? groups[0];

  const selected = props.value;
  const names = selected
    .map((id) => props.shops.find((shop) => shop.id === id)?.name)
    .filter(Boolean) as string[];
  const label = names.length === 0
    ? ''
    : names.length === 1
      ? names[0]
      : `${names[0]} 等${names.length}家`;

  const openPanel = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(Math.max(props.width ?? 300, 420), window.innerWidth - 32);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const top = rect.bottom + 4;
    setPos({ top, left, width });
    const owner = groups.find((group) => group.shops.some((shop) => selected.includes(shop.id)));
    setActiveGroupId(owner?.id ?? groups[0]?.id ?? '');
    setOpen(true);
  };

  const pickShop = (shop: ShopDef) => {
    if (!props.multiple) {
      props.onChange([shop.id]);
      setOpen(false);
      setKeyword('');
      return;
    }
    props.onChange(selected.includes(shop.id)
      ? selected.filter((id) => id !== shop.id)
      : [...selected, shop.id]);
  };

  const toggleGroup = (group: Grouped) => {
    const ids = group.shops.map((shop) => shop.id);
    const allOn = ids.every((id) => selected.includes(id));
    props.onChange(allOn
      ? selected.filter((id) => !ids.includes(id))
      : Array.from(new Set([...selected, ...ids])));
  };

  const checkState = (ids: string[]): 'on' | 'partial' | 'off' => {
    const hit = ids.filter((id) => selected.includes(id)).length;
    if (hit === 0) return 'off';
    return hit === ids.length ? 'on' : 'partial';
  };

  const word = keyword.trim();
  const groupMatches = word ? groups.filter((group) => group.name.includes(word)) : [];
  const shopMatches = word
    ? groups.flatMap((group) => group.shops
      .filter((shop) => shop.name.includes(word) || (!props.multiple && group.name.includes(word)))
      .map((shop) => ({ group, shop })))
    : [];

  const checkbox = (state: 'on' | 'partial' | 'off') => (
    <span className={`bcp-check${state === 'on' ? ' is-on' : ''}${state === 'partial' ? ' is-partial' : ''}`}>
      {state === 'on' ? '✓' : state === 'partial' ? '－' : ''}
    </span>
  );

  return (
    <>
      <div
        ref={triggerRef}
        className={`bcp-select bcp-shopsel${open ? ' is-open' : ''}`}
        style={{ width: props.width }}
        onClick={() => (open ? setOpen(false) : openPanel())}
      >
        <div className="bcp-select__control">
          <span className={label ? 'bcp-select__value' : 'bcp-select__placeholder'}>
            {label || props.placeholder || '请选择店铺'}
          </span>
          <svg className="bcp-select__caret" width="12" height="12" viewBox="0 0 12 12">
            <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
      {open
        ? createPortal(
          <div
            ref={panelRef}
            className="bcp-shopsel__menu"
            style={{ top: pos.top, left: pos.left, width: pos.width }}
          >
            <div className="bcp-shopsel__search">
              <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true">
                <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.3" />
                <path d="M9.2 9.2L12.5 12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              <input
                autoFocus
                placeholder="搜索分组 / 店铺"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            {word ? (
              <div className="bcp-shopsel__flat">
                {props.multiple ? groupMatches.map((group) => (
                  <div
                    key={`g-${group.id}`}
                    className="bcp-shopsel__store"
                    onClick={() => toggleGroup(group)}
                  >
                    {checkbox(checkState(group.shops.map((shop) => shop.id)))}
                    <span>{group.name}（{group.shops.length} 家）</span>
                  </div>
                )) : null}
                {shopMatches.map(({ group, shop }) => (
                  <div
                    key={shop.id}
                    className={`bcp-shopsel__store${selected.includes(shop.id) ? ' is-selected' : ''}`}
                    onClick={() => pickShop(shop)}
                  >
                    {props.multiple ? checkbox(selected.includes(shop.id) ? 'on' : 'off') : null}
                    <span className="bcp-shopsel__shop">
                      {props.multiple ? <span className="bcp-shopsel__groupname">{group.name} / </span> : null}
                      {shop.name}
                    </span>
                    {props.markId === shop.id ? <span className="bcp-shopsel__current">当前</span> : null}
                  </div>
                ))}
                {groupMatches.length === 0 && shopMatches.length === 0 ? (
                  <div className="bcp-shopsel__empty">没有匹配的店铺</div>
                ) : null}
              </div>
            ) : (
              <div className="bcp-shopsel__cols">
                <div className="bcp-shopsel__groups">
                  {groups.map((group) => (
                    <div
                      key={group.id}
                      className={`bcp-shopsel__group${group.id === activeGroup?.id ? ' is-active' : ''}`}
                      onClick={() => setActiveGroupId(group.id)}
                    >
                      {props.multiple ? (
                        <span
                          onClick={(event) => { event.stopPropagation(); toggleGroup(group); }}
                          className="bcp-shopsel__groupcheck"
                        >
                          {checkbox(checkState(group.shops.map((shop) => shop.id)))}
                        </span>
                      ) : null}
                      <span className="bcp-shopsel__groupname">{group.name}</span>
                      <span className="bcp-shopsel__groupcount">{group.shops.length}</span>
                    </div>
                  ))}
                </div>
                <div className="bcp-shopsel__stores">
                  {(activeGroup?.shops ?? []).map((shop) => (
                    <div
                      key={shop.id}
                      className={`bcp-shopsel__store${selected.includes(shop.id) ? ' is-selected' : ''}`}
                      onClick={() => pickShop(shop)}
                    >
                      {props.multiple ? checkbox(selected.includes(shop.id) ? 'on' : 'off') : null}
                      <span className="bcp-shopsel__shop">{shop.name}</span>
                      {props.markId === shop.id ? <span className="bcp-shopsel__current">当前</span> : null}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>,
          document.body,
        )
        : null}
    </>
  );
}
