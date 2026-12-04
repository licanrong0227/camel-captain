import type { Mood } from './moodEngine';

export const MOOD_CN: Record<Mood, string> = {
    neutral: '中性',
    frustrated: '困扰',
    confused: '困惑',
    lost: '迷失',
    away: '离开',
};

export const MOOD_COLOR: Record<Mood, string> = {
    neutral: '#86909C',
    frustrated: '#F44837',
    confused: '#FFA628',
    lost: '#7C6BFF',
    away: '#C0C5CF',
};

export const MOOD_EN: Record<Mood, string> = {
    neutral: 'neutral',
    frustrated: 'frustrated',
    confused: 'confused',
    lost: 'lost',
    away: 'away',
};

export const SCENARIOS = [
    { id: 'shake', label: '摇动指针' },
    { id: 'press', label: '连点发布' },
    { id: 'orbit', label: '绕圈查看' },
    { id: 'scroll', label: '来回滚动' },
    { id: 'away', label: '离开页面' },
    { id: 'reset', label: '重置演示' },
] as const;

export type ScenarioId = (typeof SCENARIOS)[number]['id'];
