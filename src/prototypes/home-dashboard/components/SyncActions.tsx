import React from 'react';
import { StoreSyncPending } from './StoreSync';

export function SyncActions({ text, syncing }: { text: string; syncing: boolean }) {
  return (
    <div className="hd-sync-actions" data-annotation-id="hd-sync">
      {syncing ? <StoreSyncPending /> : <span className="hd-sync-time">{text}</span>}
    </div>
  );
}
