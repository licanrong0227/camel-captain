import React, { useId } from 'react';
import { MOOD_INFO, PROB_KEYS, type Mood, type Reading } from '../moodEngine';

interface InspectorProps {
    reading: Reading;
    history: Reading[];
    manual: Mood | null;
}

function ReactionChart({ history, color }: { history: Reading[]; color: string }) {
    const rawId = useId();
    const gradientId = `reaction-${rawId.replace(/[:]/g, '')}`;
    const width = 320;
    const height = 96;
    const pad = 8;
    const data = history.slice(-150);
    const y = (value: number) => pad + (1 - value) * (height - pad * 2);
    const x = (index: number) => pad + (index / Math.max(1, data.length - 1)) * (width - pad * 2);
    const line = data.map((entry, index) => `${x(index).toFixed(1)},${y(entry.reaction).toFixed(1)}`).join(' ');
    const area = data.length > 1
        ? `${pad},${height - pad} ${line} ${width - pad},${height - pad}`
        : '';
    const last = data[data.length - 1];

    return (
        <svg className="mr-chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden>
            <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.35" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            <line x1={pad} y1={y(0.65)} x2={width - pad} y2={y(0.65)} className="mr-chart-threshold is-alert" />
            <line x1={pad} y1={y(0.3)} x2={width - pad} y2={y(0.3)} className="mr-chart-threshold" />
            <text x={pad + 2} y={y(0.65) - 4} className="mr-chart-label">alert 0.65</text>
            <text x={pad + 2} y={y(0.3) - 4} className="mr-chart-label">0.30</text>
            {area ? <polygon points={area} fill={`url(#${gradientId})`} /> : null}
            {data.length > 1 ? (
                <polyline points={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
            ) : null}
            {last ? <circle cx={x(data.length - 1)} cy={y(last.reaction)} r="2.6" fill={color} /> : null}
        </svg>
    );
}

export function Inspector({ reading, history, manual }: InspectorProps) {
    const meta = MOOD_INFO[reading.mood];
    const probabilities = reading.probabilities;
    const topKey = probabilities
        ? (Object.keys(probabilities) as Array<keyof typeof probabilities>)
            .reduce((best, key) => (probabilities[key] > probabilities[best] ? key : best), 'none' as keyof typeof probabilities)
        : null;

    const stripCount = 52;
    const strip = Array.from({ length: stripCount }, (_, index) => {
        if (!history.length) return 'neutral' as Mood;
        const sample = history[Math.min(history.length - 1, Math.floor((index / stripCount) * history.length))];
        return sample.mood;
    });

    return (
        <aside className="mr-inspector" style={{ '--mood-color': meta.color } as React.CSSProperties}>
            <header className="mr-ins-head">
                <h3>Live readings</h3>
                <span className={`mr-chip ${manual ? 'is-preview' : ''}`}>{manual ? 'PREVIEW' : 'SIMULATED'}</span>
            </header>

            <div className="mr-ins-mood" style={{ '--mood-color': meta.color } as React.CSSProperties}>
                <span className="mr-mood-mark" />
                <div className="mr-ins-mood-text">
                    <div className="mr-ins-mood-label">
                        {meta.label}
                        <span>mood: {reading.apiMood === null ? 'null' : `"${reading.apiMood}"`}</span>
                    </div>
                    <p>{meta.caption}</p>
                </div>
                <div className="mr-ins-score">
                    <b>{reading.score.toFixed(2)}</b>
                    <span>score</span>
                </div>
            </div>

            <div className="mr-reaction">
                <div className="mr-reaction-head">
                    <span>reaction</span>
                    <b>{reading.reaction.toFixed(2)}</b>
                </div>
                <div className="mr-meter">
                    <span className="mr-meter-fill" style={{ width: `${reading.reaction * 100}%`, background: meta.color }} />
                    <i className="mr-meter-tick" style={{ left: '30%' }} />
                    <i className="mr-meter-tick is-alert" style={{ left: '65%' }} />
                </div>
                <div className="mr-meter-labels">
                    <span>0.30</span>
                    <span>alert line 0.65</span>
                    <span>1.0</span>
                </div>
                <ReactionChart history={history} color={meta.color} />
                <p className="mr-ins-note">Rises in ~0.1 s, holds 1 s, then eases back over a few seconds.</p>
            </div>

            <div className="mr-probs">
                <div className="mr-probs-head">
                    <span>probabilities</span>
                    <span>every 250 ms</span>
                </div>
                {PROB_KEYS.map((key) => {
                    const value = probabilities ? probabilities[key] : null;
                    return (
                        <div key={key} className="mr-prob-row" data-top={topKey === key}>
                            <span className="mr-prob-name">{key}</span>
                            <span className="mr-prob-track">
                                <i style={{ width: `${(value ?? 0) * 100}%`, background: meta.color }} />
                            </span>
                            <b>{value === null ? '—' : value.toFixed(2)}</b>
                        </div>
                    );
                })}
                {!probabilities ? <p className="mr-ins-note">No input — probabilities are null.</p> : null}
            </div>

            <div className="mr-fast">
                <span className="mr-fast-label">fast · {reading.fastKind ?? '—'}</span>
                <span className="mr-fast-spark" data-on={reading.fast > 0}>
                    <i /><i /><i /><i /><i />
                </span>
                <b>{reading.fast.toFixed(2)}</b>
            </div>

            <div className="mr-meta-grid">
                <div><span>model</span><b>{reading.isModelLoaded ? 'loaded' : 'off'}</b></div>
                <div><span>window</span><b>8.0 s</b></div>
                <div><span>answer</span><b>250 ms</b></div>
                <div><span>reaction</span><b>66 ms</b></div>
                <div><span>trees</span><b>360</b></div>
                <div><span>measures</span><b>43</b></div>
            </div>

            <div className="mr-history">
                <div className="mr-history-head">
                    <span>mood · last 30 s</span>
                    <span>now</span>
                </div>
                <div className="mr-history-strip">
                    {strip.map((mood, index) => (
                        <i key={index} style={{ background: MOOD_INFO[mood].color }} />
                    ))}
                </div>
            </div>
        </aside>
    );
}
