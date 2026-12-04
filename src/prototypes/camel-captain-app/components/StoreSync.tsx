import React, { useEffect, useState } from 'react';

// 每 3 行保留 1 行不完成，用来演示「部分店铺仍在统计」
const PENDING_EVERY = 3;

export function useStoreSyncPending(keys: string[]) {
  const signature = keys.join('|');
  const [loaded, setLoaded] = useState<string[]>([]);

  useEffect(() => {
    setLoaded([]);
    const timers = keys
      .map((key, index) => {
        if (index % PENDING_EVERY === 1) return null;
        return window.setTimeout(() => {
          setLoaded((prev) => (prev.includes(key) ? prev : [...prev, key]));
        }, 300 + index * 240);
      })
      .filter((timer): timer is number => timer !== null);
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [signature]);

  const loadedSet = new Set(loaded);
  return new Set(keys.filter((key) => !loadedSet.has(key)));
}

export function StoreSyncPending() {
  return (
    <span className="cc-sync-pending">
      <span className="cc-sync-spinner" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <i
            key={index}
            style={{
              transform: `rotate(${index * 30}deg)`,
              animationDelay: `${-(index / 12)}s`,
            }}
          />
        ))}
      </span>
      数据统计中
    </span>
  );
}
