import React from 'react';
import { Breadcrumb } from './Breadcrumb';

export function DistributionScaffold({
  title,
  subtitle,
  group,
  emptyTitle,
  emptyHint,
  icon,
  onHome,
}: {
  title: string;
  subtitle: string;
  group: string;
  emptyTitle: string;
  emptyHint: string;
  icon: React.ReactNode;
  onHome: () => void;
}) {
  return (
    <div className="hd-l2">
      <Breadcrumb items={[group, title]} onHome={onHome} />
      <div className="hd-l2-title-row">
        <div>
          <h1 className="hd-l2-title">{title}</h1>
          <p className="hd-l2-subtitle">{subtitle}</p>
        </div>
      </div>
      <section className="hd-glass hd-l2-card dm-card">
        <div className="dm-empty">
          <span className="dm-empty-icon">{icon}</span>
          <div className="dm-empty-title">{emptyTitle}</div>
          <div className="dm-empty-hint">{emptyHint}</div>
        </div>
      </section>
    </div>
  );
}
