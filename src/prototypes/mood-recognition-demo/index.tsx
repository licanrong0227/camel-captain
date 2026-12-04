/**
 * @name Mood recognition · 模型资料（参考）
 */

import React, { useEffect, useRef, useState } from 'react';
import './style.css';
import { ArrowUpRight, Copy, Github, Moon, ShieldCheck, Sun } from 'lucide-react';
import { LiveDemo } from './components/LiveDemo';
import {
    BuiltSection,
    InstallSection,
    LicenseSection,
    ModelSection,
    ReadingsSection,
    UsageSection,
} from './components/Sections';
import { PROMPT } from './content';
import { copyText } from './clipboard';

type Theme = 'dark' | 'light';

const NAV_LINKS = [
    ['Live preview', '#preview'],
    ['The model', '#model'],
    ['Built for the web', '#built'],
    ['API', '#readings'],
    ['License', '#license'],
];

function readTheme(): Theme {
    try {
        const stored = localStorage.getItem('mood-demo-theme');
        if (stored === 'light' || stored === 'dark') return stored;
    } catch {
        /* ignore */
    }
    return 'dark';
}

export default function MoodRecognitionDemo() {
    const [theme, setTheme] = useState<Theme>(readTheme);
    const [toast, setToast] = useState<string | null>(null);
    const toastTimer = useRef(0);

    useEffect(() => {
        document.documentElement.style.background = theme === 'light' ? '#f5f5f3' : '#121212';
        try {
            localStorage.setItem('mood-demo-theme', theme);
        } catch {
            /* ignore */
        }
    }, [theme]);

    useEffect(() => () => window.clearTimeout(toastTimer.current), []);

    const showToast = (message: string) => {
        setToast(message);
        window.clearTimeout(toastTimer.current);
        toastTimer.current = window.setTimeout(() => setToast(null), 2400);
    };

    const copyPrompt = async () => {
        const ok = await copyText(PROMPT);
        showToast(ok ? 'Prompt copied — paste it into your agent' : 'Copy failed — select the prompt and copy manually');
    };

    return (
        <div className="mr" data-theme={theme}>
            <nav className="mr-nav">
                <div className="mr-nav-inner">
                    <a className="mr-brand" href="#top">
                        <span className="mr-brand-mark" aria-hidden>
                            <svg viewBox="0 0 22 14">
                                <rect x="0" y="2" width="10" height="10" rx="3" fill="currentColor" opacity="0.9" />
                                <rect x="12" y="2" width="10" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.5" />
                            </svg>
                        </span>
                        Libraries.dev
                    </a>
                    <div className="mr-nav-links">
                        {NAV_LINKS.map(([label, href]) => (
                            <a key={href} href={href}>{label}</a>
                        ))}
                    </div>
                    <div className="mr-nav-actions">
                        <span className="mr-demo-chip">Interactive demo</span>
                        <button type="button" className="mr-icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">
                            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                        </button>
                        <a className="mr-icon-btn" href="https://github.com/Jakubantalik/Libraries.dev" target="_blank" rel="noreferrer" aria-label="GitHub">
                            <Github size={15} />
                        </a>
                        <button type="button" className="mr-btn is-compact" onClick={copyPrompt}>
                            <Copy size={13} /> Copy prompt
                        </button>
                    </div>
                </div>
            </nav>

            <main id="top">
                <header className="mr-hero">
                    <div className="mr-hero-main">
                        <div className="mr-hero-kicker">
                            <span className="mr-hero-tile" aria-hidden>
                                <svg viewBox="0 0 32 32">
                                    <circle cx="16" cy="16" r="12.5" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="1" />
                                    <path d="M9.5 17.5c2.3-4.1 4.6-4.1 6.9 0s4.6 4.1 6.9 0" fill="none" stroke="#7aa4ff" strokeWidth="1.8" strokeLinecap="round" />
                                    <circle cx="12" cy="12" r="1.3" fill="#ffa33b" />
                                    <circle cx="20" cy="12" r="1.3" fill="#ff5a6e" />
                                </svg>
                            </span>
                            <h1>Mood recognition</h1>
                            <span className="mr-beta">Beta</span>
                        </div>
                        <p className="mr-hero-lead">
                            Interfaces that read the user’s mood. One small on-device model reads frustration,
                            confusion, or when someone is lost, from how they move the pointer, press, scroll and type,
                            and tells your UI — so the screen can bring forward what helps. No LLM, no server, nothing
                            leaves the page.
                        </p>
                        <div className="mr-platforms">
                            <span className="is-active"><i /> React</span>
                            <span>SwiftUI <em>Coming soon</em></span>
                            <span>React Native <em>Coming soon</em></span>
                        </div>
                        <div className="mr-hero-actions">
                            <a className="mr-btn is-primary" href="#install">Get it for free <ArrowUpRight size={14} /></a>
                            <button type="button" className="mr-btn" onClick={copyPrompt}><Copy size={13} /> Copy prompt</button>
                            <a className="mr-textlink" href="#preview">Jump to the live preview ↓</a>
                        </div>
                        <p className="mr-hero-meta">
                            MoodRecognition.json · v0.4 beta · 142 KB (32 KB gzipped) · React kit · Model License
                        </p>
                    </div>

                    <aside className="mr-hero-aside">
                        <div className="mr-spec-card">
                            <div className="mr-spec-head">
                                <span className="mr-live-dot" /> On-device · no network
                            </div>
                            <dl>
                                <div><dt>File</dt><dd>MoodRecognition.json</dd></div>
                                <div><dt>Version</dt><dd>v0.4 beta</dd></div>
                                <div><dt>Size</dt><dd>142 KB · 32 KB gzip</dd></div>
                                <div><dt>Model</dt><dd>360 trees · 43 measures</dd></div>
                                <div><dt>Window</dt><dd>8 s · answer every 250 ms</dd></div>
                                <div><dt>Kit</dt><dd>React 18+ · no other deps</dd></div>
                            </dl>
                            <div className="mr-spec-moods">
                                <span style={{ background: '#ededed' }} />
                                <span style={{ background: '#ff5a6e' }} />
                                <span style={{ background: '#ffa33b' }} />
                                <span style={{ background: '#9a8bff' }} />
                                <span style={{ background: '#8a8a8a' }} />
                            </div>
                            <p><ShieldCheck size={12} /> Reads positions, timings and element facts — never text or field values.</p>
                        </div>
                    </aside>
                </header>

                <LiveDemo />
                <ModelSection />
                <BuiltSection />
                <UsageSection onToast={showToast} />
                <ReadingsSection />
                <LicenseSection />
                <InstallSection onToast={showToast} />
            </main>

            <footer className="mr-footer">
                <div className="mr-footer-top">
                    <div className="mr-footer-brand">
                        <span className="mr-brand">
                            <span className="mr-brand-mark" aria-hidden>
                                <svg viewBox="0 0 22 14">
                                    <rect x="0" y="2" width="10" height="10" rx="3" fill="currentColor" opacity="0.9" />
                                    <rect x="12" y="2" width="10" height="10" rx="3" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.5" />
                                </svg>
                            </span>
                            Libraries.dev
                        </span>
                        <p>Libraries and models for next-gen UI.</p>
                    </div>
                    <div className="mr-footer-cols">
                        <div>
                            <h4>This model</h4>
                            <a href="#preview">Live preview</a>
                            <a href="#model">The model</a>
                            <a href="#readings">Each reading</a>
                            <a href="#license">License</a>
                        </div>
                        <div>
                            <h4>Elsewhere</h4>
                            <a href="https://libraries.dev/mood-recognition" target="_blank" rel="noreferrer">libraries.dev <ArrowUpRight size={11} /></a>
                            <a href="https://github.com/Jakubantalik/Libraries.dev" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={11} /></a>
                            <a href="https://x.com/jakubantalik" target="_blank" rel="noreferrer">X · Jakub Antalik <ArrowUpRight size={11} /></a>
                        </div>
                    </div>
                </div>
                <div className="mr-footer-note">
                    <span>Unofficial interactive demo · readings are simulated locally, nothing is recorded.</span>
                    <span>Model and copy by Jakub Antalik · MoodRecognition v0.4 beta</span>
                </div>
            </footer>

            {toast ? <div className="mr-toast" role="status">{toast}</div> : null}
        </div>
    );
}
