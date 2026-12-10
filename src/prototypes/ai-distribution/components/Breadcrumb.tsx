import React from 'react';

export function Breadcrumb({ items }: { items: string[] }) {
  return (
    <div className="hd-crumb">
      {items.map((item, index) => (
        <React.Fragment key={item}>
          {index > 0 ? <span className="hd-crumb-sep">/</span> : null}
          <span className={index === items.length - 1 ? 'hd-crumb-current' : 'hd-crumb-text'}>{item}</span>
        </React.Fragment>
      ))}
    </div>
  );
}
