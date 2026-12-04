import React, { useState } from 'react';
import { ArrowUpRight, Check, Copy, Cpu, EyeOff, ShieldCheck, Timer } from 'lucide-react';
import { copyText } from '../clipboard';
import {
    API_ROWS,
    CONFIG_ROWS,
    CSS_CODE,
    FEATURE_CARDS,
    GOOD_TO_KNOW,
    INSTALL_STEPS,
    LICENSE_CARDS,
    MODEL_STATS,
    MOOD_COPY,
    PROMPT,
    USAGE_CODE,
    WEB_CARDS,
} from '../content';

interface CopyButtonProps {
    text: string;
    label: string;
    onToast: (message: string) => void;
    variant?: 'ghost' | 'primary';
}

function CopyButton({ text, label, onToast, variant = 'ghost' }: CopyButtonProps) {
    const [copied, setCopied] = useState(false);
    return (
        <button
            type="button"
            className={`mr-copy ${variant === 'primary' ? 'is-primary' : ''} ${copied ? 'is-copied' : ''}`}
            onClick={async () => {
                const ok = await copyText(text);
                onToast(ok ? `${label} copied` : 'Copy failed — select and copy manually');
                if (ok) {
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1600);
                }
            }}
        >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? 'Copied' : label}
        </button>
    );
}

export function ModelSection() {
    return (
        <section className="mr-section" id="model">
            <div className="mr-section-head">
                <div>
                    <span className="mr-eyebrow">The model</span>
                    <h2>One model, reading how someone is doing</h2>
                    <p>
                        One model reads how someone is using the page, four times a second, and tells your UI how they
                        are doing: frustrated, confused, lost, or neutral. It is input only: pair it with any
                        component, and let the screen bring forward what helps.
                    </p>
                </div>
                <div className="mr-file-card">
                    <span className="mr-file-name">MoodRecognition.json</span>
                    <span>v0.4 beta · 142 KB (32 KB gzipped)</span>
                    <span>360 trees · 43 measures · 8 s window</span>
                    <a href="https://github.com/Jakubantalik/Libraries.dev/blob/main/LICENSE-MODEL.md" target="_blank" rel="noreferrer">
                        Model License <ArrowUpRight size={11} />
                    </a>
                </div>
            </div>

            <div className="mr-mood-grid">
                {MOOD_COPY.map((mood) => (
                    <article key={mood.key} className="mr-mood-card">
                        <span className="mr-mood-square" style={{ background: mood.color }} />
                        <div>
                            <h3>{mood.name}</h3>
                            <p>{mood.text}</p>
                        </div>
                    </article>
                ))}
            </div>

            <div className="mr-stat-grid">
                {MODEL_STATS.map((stat) => (
                    <article key={stat.title} className="mr-stat-card">
                        <div className="mr-stat-value">{stat.value}<span>{stat.unit}</span></div>
                        <h3>{stat.title}</h3>
                        <p>{stat.text}</p>
                    </article>
                ))}
            </div>

            <div className="mr-feature-grid">
                {FEATURE_CARDS.map((card) => (
                    <article key={card.title} className="mr-feature-card">
                        <h3>{card.title}</h3>
                        <dl>
                            {card.rows.map(([term, text]) => (
                                <div key={term}>
                                    <dt>{term}</dt>
                                    <dd>{text}</dd>
                                </div>
                            ))}
                        </dl>
                    </article>
                ))}
                <article className="mr-feature-card mr-curve-card">
                    <h3>The reaction, as a curve</h3>
                    <svg viewBox="0 0 240 96" className="mr-curve" aria-hidden>
                        <line x1="8" y1="20" x2="232" y2="20" className="mr-chart-threshold is-alert" />
                        <line x1="8" y1="66" x2="232" y2="66" className="mr-chart-threshold" />
                        <text x="10" y="16" className="mr-chart-label">full · 0.65</text>
                        <text x="10" y="62" className="mr-chart-label">start · 0.30</text>
                        <path
                            d="M8 88 C 16 88, 18 44, 26 34 C 34 24, 60 20, 88 20 C 100 20, 104 34, 110 48 C 118 62, 140 76, 170 82 C 196 86, 214 88, 232 88"
                            fill="none"
                            stroke="#7aa4ff"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                        />
                    </svg>
                    <div className="mr-curve-labels">
                        <span>rises ~0.1 s</span>
                        <span>holds 1 s</span>
                        <span>eases back</span>
                    </div>
                    <p>The fast signals and the model are merged into one number, every 66 ms.</p>
                </article>
            </div>
        </section>
    );
}

export function BuiltSection() {
    return (
        <section className="mr-section" id="built">
            <div className="mr-section-head">
                <div>
                    <span className="mr-eyebrow">Built for the web</span>
                    <h2>On-device, quiet, and small</h2>
                    <p>Bundled with your app. No LLM, no server, no network request at runtime.</p>
                </div>
                <div className="mr-badges">
                    <span><ShieldCheck size={13} /> Nothing recorded</span>
                    <span><Cpu size={13} /> 360 trees</span>
                    <span><Timer size={13} /> 66 ms reaction</span>
                    <span><EyeOff size={13} /> No permission prompt</span>
                </div>
            </div>
            <div className="mr-web-grid">
                {WEB_CARDS.map((card) => (
                    <article key={card.title} className="mr-web-card">
                        <h3>{card.title}</h3>
                        <p>{card.text}</p>
                    </article>
                ))}
            </div>
        </section>
    );
}

export function UsageSection({ onToast }: { onToast: (message: string) => void }) {
    const [tab, setTab] = useState<'usage' | 'css'>('usage');
    const code = tab === 'usage' ? USAGE_CODE : CSS_CODE;

    return (
        <section className="mr-section" id="usage">
            <div className="mr-section-head">
                <div>
                    <span className="mr-eyebrow">Pair it with any component</span>
                    <h2>Three states, one small pattern</h2>
                    <p>
                        The mood and the reaction are plain values. Dim the locked Pay and lift the terms that unlock
                        it, show a hint, open a way out — and keep everything reversible.
                    </p>
                </div>
            </div>

            <div className="mr-usage-grid">
                <div className="mr-code-card">
                    <div className="mr-code-head">
                        <div className="mr-code-tabs">
                            <button type="button" className={tab === 'usage' ? 'is-active' : ''} onClick={() => setTab('usage')}>
                                React kit
                            </button>
                            <button type="button" className={tab === 'css' ? 'is-active' : ''} onClick={() => setTab('css')}>
                                CSS states
                            </button>
                        </div>
                        <CopyButton text={code} label="Copy code" onToast={onToast} />
                    </div>
                    <pre className="mr-code">{code}</pre>
                </div>

                <div className="mr-pattern">
                    <article className="mr-pattern-card">
                        <span className="mr-pattern-num">01</span>
                        <div>
                            <h3>Neutral</h3>
                            <p>Pay is the next step. Nothing moves.</p>
                        </div>
                        <div className="mr-pattern-ui">
                            <span className="mr-mini-pay">Pay $97.54</span>
                            <span className="mr-mini-check" />
                        </div>
                    </article>
                    <article className="mr-pattern-card">
                        <span className="mr-pattern-num">02</span>
                        <div>
                            <h3>Confused or lost</h3>
                            <p>The locked Pay steps back, so it stops looking like the next step.</p>
                        </div>
                        <div className="mr-pattern-ui">
                            <span className="mr-mini-pay is-dim">Pay $97.54</span>
                            <span className="mr-mini-check" />
                        </div>
                    </article>
                    <article className="mr-pattern-card">
                        <span className="mr-pattern-num">03</span>
                        <div>
                            <h3>Frustrated</h3>
                            <p>The terms — the one thing that unlocks Pay — come forward too.</p>
                        </div>
                        <div className="mr-pattern-ui">
                            <span className="mr-mini-pay is-dim">Pay $97.54</span>
                            <span className="mr-mini-check is-lit" />
                        </div>
                    </article>
                    <div className="mr-pattern-notes">
                        <h4>Also in the kit</h4>
                        <ul>
                            <li><code>data-mood-ignore</code> skips regions like your own help panel.</li>
                            <li><code>baselineKey</code> keeps the person’s own pace in localStorage; <code>null</code> keeps it in memory.</li>
                            <li><code>reactTo</code> picks which moods raise the reaction — frustrated, confused and lost by default.</li>
                        </ul>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function ReadingsSection() {
    return (
        <section className="mr-section" id="readings">
            <div className="mr-section-head">
                <div>
                    <span className="mr-eyebrow">Each reading</span>
                    <h2>Everything your UI gets, every 66 ms</h2>
                    <p>One hook, one number to react to, and the full belief when you want to inspect it.</p>
                </div>
            </div>

            <div className="mr-table-wrap">
                <table className="mr-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Type</th>
                            <th>What it is</th>
                        </tr>
                    </thead>
                    <tbody>
                        {API_ROWS.map((row) => (
                            <tr key={row.field}>
                                <td><code>{row.field}</code></td>
                                <td><code>{row.type}</code></td>
                                <td>{row.text}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mr-config">
                <h3>Provider props</h3>
                <div className="mr-config-rows">
                    {CONFIG_ROWS.map(([name, text]) => (
                        <div key={name}>
                            <code>{name}</code>
                            <span>{text}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="mr-good">
                <h3>Good to know</h3>
                <ul>
                    {GOOD_TO_KNOW.map((item) => <li key={item}>{item}</li>)}
                </ul>
            </div>
        </section>
    );
}

export function LicenseSection() {
    return (
        <section className="mr-section" id="license">
            <div className="mr-section-head">
                <div>
                    <span className="mr-eyebrow">One license</span>
                    <h2>Free to build, licensed to ship</h2>
                    <p>
                        The model, its trees and values, and the kits are under the Libraries.dev Model License. This
                        is a summary — the full license is what applies.
                    </p>
                </div>
                <a className="mr-textlink" href="https://github.com/Jakubantalik/Libraries.dev/blob/main/LICENSE-MODEL.md" target="_blank" rel="noreferrer">
                    Read the full license <ArrowUpRight size={12} />
                </a>
            </div>
            <div className="mr-license-grid">
                {LICENSE_CARDS.map((card) => (
                    <article key={card.title} className="mr-license-card">
                        <h3>{card.title}</h3>
                        <ul>
                            {card.lines.map((line) => <li key={line}>{line}</li>)}
                        </ul>
                    </article>
                ))}
            </div>
        </section>
    );
}

export function InstallSection({ onToast }: { onToast: (message: string) => void }) {
    return (
        <section className="mr-section" id="install">
            <div className="mr-section-head">
                <div>
                    <span className="mr-eyebrow">Get it</span>
                    <h2>Two downloads, one provider</h2>
                    <p>
                        The kit and the model are free with an account — not npm packages. Download both, put the
                        model next to the kit, and wrap the page once.
                    </p>
                </div>
                <a className="mr-btn is-primary" href="https://libraries.dev/mood-recognition" target="_blank" rel="noreferrer">
                    Open on libraries.dev <ArrowUpRight size={14} />
                </a>
            </div>

            <div className="mr-install-grid">
                <ol className="mr-steps">
                    {INSTALL_STEPS.map(([title, text], index) => (
                        <li key={title}>
                            <span className="mr-step-num">{String(index + 1).padStart(2, '0')}</span>
                            <div>
                                <h3>{title}</h3>
                                <p>{text}</p>
                            </div>
                        </li>
                    ))}
                </ol>

                <div className="mr-prompt-card">
                    <div className="mr-prompt-head">
                        <div>
                            <h3>Every library ships as a prompt</h3>
                            <p>Paste it into Claude Code, Cursor or Codex and make it yours.</p>
                        </div>
                        <CopyButton text={PROMPT} label="Copy prompt" onToast={onToast} variant="primary" />
                    </div>
                    <pre className="mr-prompt">{PROMPT}</pre>
                </div>
            </div>

            <p className="mr-install-note">
                Free for development, prototypes and non-commercial apps. A commercial release needs Pro (up to 10,000
                monthly users) or Business (up to 50,000). Ship the model and kit inside your app’s bundle only.
            </p>
        </section>
    );
}
