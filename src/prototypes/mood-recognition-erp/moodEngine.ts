import { useCallback, useEffect, useRef, useState } from 'react';

export type Mood = 'neutral' | 'frustrated' | 'confused' | 'lost' | 'away';
export type ApiMood = 'frustrated' | 'confused' | 'lost' | 'away' | null;
export type ProbKey = 'none' | 'blocked' | 'lost' | 'confused' | 'waiting' | 'frustrated';
export type FastKind = 'shake' | 'orbit' | 'rage' | 'disabled' | null;

export interface Reading {
    mood: Mood;
    apiMood: ApiMood;
    reaction: number;
    score: number;
    probabilities: Record<ProbKey, number> | null;
    fast: number;
    fastKind: FastKind;
    isModelLoaded: boolean;
}

export const MOOD_ORDER: Mood[] = ['neutral', 'confused', 'lost', 'frustrated', 'away'];

export const PROB_KEYS: ProbKey[] = ['none', 'blocked', 'lost', 'confused', 'waiting', 'frustrated'];

export const MOOD_INFO: Record<Mood, { label: string; color: string; api: ApiMood; caption: string }> = {
    neutral: {
        label: 'Neutral',
        color: '#ededed',
        api: null,
        caption: 'Getting on with it — the screen stays as it is.',
    },
    frustrated: {
        label: 'Frustrated',
        color: '#ff5a6e',
        api: 'frustrated',
        caption: 'Fighting the interface — blocked, repeated presses.',
    },
    confused: {
        label: 'Confused',
        color: '#ffa33b',
        api: 'confused',
        caption: 'Unsure what to do — circling, hovering, turning back.',
    },
    lost: {
        label: 'Lost',
        color: '#9a8bff',
        api: 'lost',
        caption: 'Looking for something — revisiting, scrolling back and forth.',
    },
    away: {
        label: 'Away',
        color: '#8a8a8a',
        api: 'away',
        caption: 'Not looking — a plain rule, the screen stays as it is.',
    },
};

const PROB_PROFILE: Record<Mood, Record<ProbKey, number> | null> = {
    neutral: { none: 0.78, blocked: 0.04, lost: 0.03, confused: 0.04, waiting: 0.1, frustrated: 0.01 },
    frustrated: { none: 0.03, blocked: 0.4, lost: 0.08, confused: 0.1, waiting: 0.04, frustrated: 0.35 },
    confused: { none: 0.08, blocked: 0.12, lost: 0.2, confused: 0.44, waiting: 0.06, frustrated: 0.1 },
    lost: { none: 0.06, blocked: 0.08, lost: 0.48, confused: 0.2, waiting: 0.12, frustrated: 0.06 },
    away: null,
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

function jitterProfile(mood: Mood): Record<ProbKey, number> | null {
    const base = PROB_PROFILE[mood];
    if (!base) return null;
    const jittered = {} as Record<ProbKey, number>;
    let total = 0;
    for (const key of PROB_KEYS) {
        const value = Math.max(0.005, base[key] + (Math.random() - 0.5) * 0.03);
        jittered[key] = value;
        total += value;
    }
    for (const key of PROB_KEYS) {
        jittered[key] = round2(jittered[key] / total);
    }
    return jittered;
}

interface Point {
    t: number;
    x: number;
    y: number;
}

interface Press {
    t: number;
    x: number;
    y: number;
    locked: boolean;
}

interface Scroll {
    t: number;
    y: number;
}

const STAGE_UNITS = 400;

function angleDelta(from: number, to: number) {
    let delta = to - from;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    return delta;
}

function analyseMotion(points: Point[]) {
    if (points.length < 8) return { shake: 0, orbit: 0, path: 0, angle: 0, meanRadius: 0 };
    let path = 0;
    let reversalsX = 0;
    let reversalsY = 0;
    let prevDx = 0;
    let prevDy = 0;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 1; i < points.length; i += 1) {
        const dx = (points[i].x - points[i - 1].x) * STAGE_UNITS;
        const dy = (points[i].y - points[i - 1].y) * STAGE_UNITS;
        path += Math.hypot(dx, dy);
        if (Math.abs(dx) > 2.2) {
            if (prevDx !== 0 && Math.sign(dx) !== Math.sign(prevDx)) reversalsX += 1;
            prevDx = dx;
        }
        if (Math.abs(dy) > 2.2) {
            if (prevDy !== 0 && Math.sign(dy) !== Math.sign(prevDy)) reversalsY += 1;
            prevDy = dy;
        }
        xs.push(points[i].x * STAGE_UNITS);
        ys.push(points[i].y * STAGE_UNITS);
    }
    const reversals = reversalsX + reversalsY;
    const shake = reversals >= 7 && path > 130 ? Math.min(0.94, 0.56 + (reversals - 7) * 0.025) : 0;

    const cx = xs.reduce((sum, value) => sum + value, 0) / xs.length;
    const cy = ys.reduce((sum, value) => sum + value, 0) / ys.length;
    const radii = xs.map((x, index) => Math.hypot(x - cx, ys[index] - cy));
    const meanRadius = radii.reduce((sum, value) => sum + value, 0) / radii.length;
    const deviation = Math.sqrt(radii.reduce((sum, value) => sum + (value - meanRadius) ** 2, 0) / radii.length);
    let angle = 0;
    for (let i = 1; i < xs.length; i += 1) {
        const from = Math.atan2(ys[i - 1] - cy, xs[i - 1] - cx);
        const to = Math.atan2(ys[i] - cy, xs[i] - cx);
        angle += Math.abs(angleDelta(from, to));
    }
    const orbit = meanRadius > 12 && deviation < meanRadius * 0.8 && angle > 4.2 && path > 120
        ? Math.min(0.92, 0.58 + (angle - 4.2) * 0.06)
        : 0;
    return { shake, orbit, path, angle, meanRadius };
}

export class MoodEngine {
    private points: Point[] = [];

    private presses: Press[] = [];

    private scrolls: Scroll[] = [];

    private lastProgress = performance.now();

    private awayFlag = false;

    private reaction = 0;

    private score = 0;

    private lastNonNeutralAt = 0;

    private held: Mood = 'neutral';

    private calmSince: number | null = null;

    private lastFastAt = 0;

    private lastTypingAt = 0;

    private lastProbAt = 0;

    private lastProbMood: Mood = 'neutral';

    private cachedProbabilities: Record<ProbKey, number> | null = null;

    pushPointer(x: number, y: number, t = performance.now()) {
        this.points.push({ t, x, y });
        if (this.points.length > 900) this.points.splice(0, this.points.length - 900);
    }

    pushPress(x: number, y: number, locked: boolean, t = performance.now()) {
        this.presses.push({ t, x, y, locked });
    }

    pushScroll(y: number, t = performance.now()) {
        this.scrolls.push({ t, y });
    }

    noteProgress(t = performance.now()) {
        this.lastProgress = t;
        this.presses = [];
        this.scrolls = [];
        this.points = [];
    }

    noteTyping(t = performance.now()) {
        this.lastTypingAt = t;
        this.lastProgress = t;
        this.points = [];
        this.presses = [];
        this.scrolls = [];
        this.held = 'neutral';
        this.lastNonNeutralAt = 0;
        this.score = 0;
        this.reaction = 0;
        this.calmSince = t;
    }

    setAway(away: boolean) {
        this.awayFlag = away;
    }

    reset(t = performance.now()) {
        this.points = [];
        this.presses = [];
        this.scrolls = [];
        this.reaction = 0;
        this.score = 0;
        this.held = 'neutral';
        this.lastNonNeutralAt = 0;
        this.calmSince = null;
        this.lastFastAt = 0;
        this.lastTypingAt = 0;
        this.lastProbAt = 0;
        this.lastProbMood = 'neutral';
        this.cachedProbabilities = null;
        this.lastProgress = t;
        this.awayFlag = false;
    }

    tick(t = performance.now()): Reading {
        const cutoff = t - 8000;
        this.points = this.points.filter((point) => point.t >= cutoff);
        this.presses = this.presses.filter((press) => press.t >= cutoff);
        this.scrolls = this.scrolls.filter((scroll) => scroll.t >= cutoff);

        const recentPresses = this.presses.filter((press) => press.t >= t - 1300);
        const lockedPresses = recentPresses.filter((press) => press.locked);
        const lastLocked = lockedPresses[lockedPresses.length - 1];

        let fast = 0;
        let fastKind: FastKind = null;
        if (lastLocked && t - lastLocked.t < 1100) {
            fast = lockedPresses.length >= 2 ? 0.94 : 0.78;
            fastKind = 'disabled';
        } else if (recentPresses.length >= 3) {
            fast = 0.88;
            fastKind = 'rage';
        }

        const fastMotion = analyseMotion(this.points.filter((point) => point.t >= t - 700));
        if (!fastKind && fastMotion.shake > 0) {
            fast = fastMotion.shake;
            fastKind = 'shake';
        }
        if (!fastKind && fastMotion.orbit > 0) {
            fast = fastMotion.orbit;
            fastKind = 'orbit';
        }

        const timeSinceProgress = (t - this.lastProgress) / 1000;
        const blockedPresses = this.presses.filter((press) => press.locked && press.t >= t - 4000);
        let sustained: Mood = 'neutral';
        let sustainedScore = 0;

        if (blockedPresses.length && timeSinceProgress > 1.2) {
            sustained = 'frustrated';
            sustainedScore = Math.max(sustainedScore, 0.62);
        }

        const scrollScore = this.scrollPatternScore(t);
        if (!blockedPresses.length && scrollScore > 0) {
            sustained = 'lost';
            sustainedScore = Math.max(sustainedScore, scrollScore);
        }

        const hoverWindow = this.points.filter((point) => point.t >= t - 3000);
        const hoverMotion = analyseMotion(hoverWindow);
        const clicksInHover = this.presses.some((press) => press.t >= t - 2500);
        if (!blockedPresses.length && !clicksInHover && scrollScore === 0 && hoverMotion.orbit > 0.6) {
            sustained = 'confused';
            sustainedScore = Math.max(sustainedScore, 0.58);
        } else if (
            !blockedPresses.length
            && !clicksInHover
            && scrollScore === 0
            && hoverMotion.path > 45
            && hoverMotion.path < 150
            && hoverMotion.meanRadius < 80
            && hoverWindow.length > 14
        ) {
            sustained = 'confused';
            sustainedScore = Math.max(sustainedScore, 0.54);
        }

        const typingQuiet = t - this.lastTypingAt < 1500;
        let raw: Mood = 'neutral';
        if (typingQuiet) {
            raw = 'neutral';
        } else if (this.awayFlag) {
            raw = 'away';
        } else if (fastKind === 'disabled' || fastKind === 'rage' || fastKind === 'shake') {
            raw = 'frustrated';
        } else if (fastKind === 'orbit') {
            raw = 'confused';
        } else if (sustained !== 'neutral' && sustainedScore > 0.5) {
            raw = sustained;
        }

        if (raw !== 'neutral' && raw !== 'away') {
            this.held = raw;
            this.lastNonNeutralAt = t;
        } else if (raw === 'away') {
            this.held = 'away';
        } else if (t - this.lastNonNeutralAt > 1000) {
            this.held = 'neutral';
        }

        const targetScore = typingQuiet ? 0 : Math.max(fast, sustainedScore);
        this.score += (targetScore - this.score) * 0.3;
        if (targetScore > 0) this.lastFastAt = t;

        const reactive = this.held === 'frustrated' || this.held === 'confused' || this.held === 'lost';
        const targetReaction = reactive ? clamp((this.score - 0.3) / (0.65 - 0.3), 0, 1) : 0;
        if (targetReaction > this.reaction) {
            this.reaction += (targetReaction - this.reaction) * 0.42;
            this.calmSince = null;
        } else {
            if (this.calmSince === null) this.calmSince = t;
            if (t - this.calmSince > 1000) this.reaction *= 0.982;
        }
        this.reaction = clamp(this.reaction, 0, 1);
        if (this.reaction < 0.01) this.reaction = 0;

        const fastVisible = t - this.lastFastAt < 700 ? fast : 0;
        if (this.held === 'away') {
            this.cachedProbabilities = null;
        } else if (this.held !== this.lastProbMood || !this.cachedProbabilities || t - this.lastProbAt >= 250) {
            this.cachedProbabilities = jitterProfile(this.held);
            this.lastProbAt = t;
            this.lastProbMood = this.held;
        }
        const probabilities = this.cachedProbabilities;

        return {
            mood: this.held,
            apiMood: MOOD_INFO[this.held].api,
            reaction: round2(this.reaction),
            score: round2(clamp(this.score, 0, 1)),
            probabilities,
            fast: round2(fastVisible),
            fastKind: fastVisible > 0 ? fastKind : null,
            isModelLoaded: true,
        };
    }

    private scrollPatternScore(t: number) {
        const events = this.scrolls.filter((scroll) => scroll.t >= t - 6000);
        if (events.length < 4) return 0;
        let travel = 0;
        let flips = 0;
        let prevDirection = 0;
        for (let i = 1; i < events.length; i += 1) {
            const delta = events[i].y - events[i - 1].y;
            if (Math.abs(delta) < 4) continue;
            travel += Math.abs(delta);
            const direction = Math.sign(delta);
            if (prevDirection !== 0 && direction !== prevDirection) flips += 1;
            prevDirection = direction;
        }
        if (flips >= 2 && travel > 200) return Math.min(0.88, 0.55 + flips * 0.06);
        return 0;
    }
}

export function manualReading(mood: Mood): Reading {
    const reactive = mood === 'frustrated' || mood === 'confused' || mood === 'lost';
    return {
        mood,
        apiMood: MOOD_INFO[mood].api,
        reaction: reactive ? 0.82 : 0,
        score: reactive ? 0.86 : 0,
        probabilities: jitterProfile(mood),
        fast: 0,
        fastKind: null,
        isModelLoaded: true,
    };
}

export const INITIAL_READING: Reading = {
    mood: 'neutral',
    apiMood: null,
    reaction: 0,
    score: 0,
    probabilities: { none: 0.78, blocked: 0.04, lost: 0.03, confused: 0.04, waiting: 0.1, frustrated: 0.01 },
    fast: 0,
    fastKind: null,
    isModelLoaded: true,
};

export function useMoodEngine() {
    const engineRef = useRef<MoodEngine | null>(null);
    const manualRef = useRef<Mood | null>(null);
    const [reading, setReading] = useState<Reading>(INITIAL_READING);
    const [history, setHistory] = useState<Reading[]>([]);
    const [manual, setManualState] = useState<Mood | null>(null);

    useEffect(() => {
        engineRef.current = new MoodEngine();
        const timer = window.setInterval(() => {
            const engine = engineRef.current;
            if (!engine) return;
            const next = manualRef.current ? manualReading(manualRef.current) : engine.tick(performance.now());
            setReading(next);
            setHistory((prev) => {
                const base = prev.length > 470 ? prev.slice(prev.length - 460) : prev.slice();
                base.push(next);
                return base;
            });
        }, 66);
        return () => window.clearInterval(timer);
    }, []);

    const setManual = useCallback((mood: Mood | null) => {
        manualRef.current = mood;
        setManualState(mood);
        if (mood) engineRef.current?.reset(performance.now());
    }, []);

    return { reading, history, manual, setManual, engineRef };
}
