import React from 'react';

interface IconProps {
  size?: number;
  color?: string;
}

export function CircleCheckFilled({ size = 16, color = '#00B42A' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill={color} />
      <path d="M4.7 8.1l2.2 2.2 4.4-4.5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CircleCloseFilled({ size = 16, color = '#F53F3F' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill={color} />
      <path d="M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function WarningFilled({ size = 16, color = '#FF7D29' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill={color} />
      <path d="M8 4.4v4.5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="8" cy="11.2" r="0.95" fill="#fff" />
    </svg>
  );
}
