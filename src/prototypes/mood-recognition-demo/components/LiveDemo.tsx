import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, LifeBuoy, Lock, MessageCircle } from 'lucide-react';
import {
    MOOD_INFO,
    MOOD_ORDER,
    PROB_KEYS,
    useMoodEngine,
    type Mood,
} from '../moodEngine';
import { ACCEPTANCE, SCENARIOS } from '../content';
import { Inspector } from './Inspector';

type ScenarioId = (typeof SCENARIOS)[number]['id'];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

interface CursorState {
    x: number;
    y: number;
}

interface RippleState {
    id: number;
    x: number;
    y: number;
}

export function LiveDemo() {
    const { reading, history, manual, setManual, engineRef } = useMoodEngine();
    const [agreed, setAgreed] = useState(false);
    const [paid, setPaid] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const [supportOpen, setSupportOpen] = useState(false);
    const [active, setActive] = useState<ScenarioId | null>(null);
    const [fake, setFake] = useState<CursorState | null>(null);
    const [real, setReal] = useState<CursorState | null>(null);
    const [ripples, setRipples] = useState<RippleState[]>([]);
    const [nudged, setNudged] = useState(false);

    const stageRef = useRef<HTMLDivElement | null>(null);
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const payRef = useRef<HTMLButtonElement | null>(null);
    const termsRef = useRef<HTMLDivElement | null>(null);
    const rafRef = useRef(0);
    const timersRef = useRef<number[]>([]);
    const awayTimerRef = useRef(0);
    const rippleIdRef = useRef(0);

    const cancelScript = useCallback(() => {
        cancelAnimationFrame(rafRef.current);
        timersRef.current.forEach((id) => window.clearTimeout(id));
        timersRef.current = [];
    }, []);

    useEffect(() => () => {
        cancelAnimationFrame(rafRef.current);
        timersRef.current.forEach((id) => window.clearTimeout(id));
        window.clearTimeout(awayTimerRef.current);
    }, []);

    useEffect(() => {
        const onVisibility = () => engineRef.current?.setAway(document.hidden);
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, [engineRef]);

    const later = (fn: () => void, ms: number) => {
        const id = window.setTimeout(fn, ms);
        timersRef.current.push(id);
    };

    const stagePoint = (clientX: number, clientY: number) => {
        const stage = stageRef.current;
        if (!stage) return { x: 0.5, y: 0.5 };
        const rect = stage.getBoundingClientRect();
        return {
            x: clamp((clientX - rect.left) / rect.width, 0, 1),
            y: clamp((clientY - rect.top) / rect.height, 0, 1),
        };
    };

    const centerOf = (element: HTMLElement | null) => {
        const stage = stageRef.current;
        if (!element || !stage) return { x: 0.5, y: 0.6 };
        const stageRect = stage.getBoundingClientRect();
        const rect = element.getBoundingClientRect();
        return {
            x: (rect.left + rect.width / 2 - stageRect.left) / stageRect.width,
            y: (rect.top + rect.height / 2 - stageRect.top) / stageRect.height,
        };
    };

    const addRipple = (x: number, y: number) => {
        rippleIdRef.current += 1;
        const id = rippleIdRef.current;
        setRipples((list) => [...list.slice(-5), { id, x, y }]);
        window.setTimeout(() => {
            setRipples((list) => list.filter((ripple) => ripple.id !== id));
        }, 760);
    };

    const handleStageMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const target = event.target as HTMLElement;
        if (target.closest('[data-mood-ignore]')) return;
        const point = stagePoint(event.clientX, event.clientY);
        engineRef.current?.pushPointer(point.x, point.y);
        setReal(point);
        window.clearTimeout(awayTimerRef.current);
        engineRef.current?.setAway(false);
    };

    const handleStageLeave = () => {
        setReal(null);
        window.clearTimeout(awayTimerRef.current);
        awayTimerRef.current = window.setTimeout(() => {
            engineRef.current?.setAway(true);
        }, 1300);
    };

    const handleStageEnter = () => {
        window.clearTimeout(awayTimerRef.current);
        engineRef.current?.setAway(false);
    };

    const handlePay = (event: React.MouseEvent<HTMLButtonElement>) => {
        if (paid) return;
        const point = stagePoint(event.clientX, event.clientY);
        if (!agreed) {
            engineRef.current?.pushPress(point.x, point.y, true);
            addRipple(point.x, point.y);
            setNudged(true);
            window.setTimeout(() => setNudged(false), 320);
            return;
        }
        engineRef.current?.noteProgress();
        addRipple(point.x, point.y);
        setPaid(true);
        setHelpOpen(false);
    };

    const handleTerms = (checked: boolean) => {
        setAgreed(checked);
        if (checked) {
            engineRef.current?.noteProgress();
            setHelpOpen(false);
        }
    };

    const autoAgree = () => {
        setAgreed(true);
        engineRef.current?.noteProgress();
        setHelpOpen(false);
    };

    const resetCheckout = () => {
        setPaid(false);
        setAgreed(false);
        setHelpOpen(false);
        setSupportOpen(false);
        engineRef.current?.reset();
        setManual(null);
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
    };

    const startScenario = (id: ScenarioId) => {
        cancelScript();
        setManual(null);
        setHelpOpen(false);
        setSupportOpen(false);
        setRipples([]);
        setFake(null);
        setActive(null);
        const engine = engineRef.current;
        if (!engine) return;
        engine.setAway(false);
        engine.reset();
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        if (id === 'reset') {
            setPaid(false);
            setAgreed(false);
            return;
        }
        setActive(id);

        const finish = () => {
            setFake(null);
            setActive(null);
        };

        if (id === 'shake') {
            const start = performance.now();
            const loop = (now: number) => {
                const elapsed = now - start;
                if (elapsed > 1900) {
                    finish();
                    return;
                }
                const seconds = elapsed / 1000;
                const x = 0.5 + Math.sin(seconds * 40) * 0.055;
                const y = 0.52 + Math.cos(seconds * 31) * 0.035;
                engine.pushPointer(clamp(x, 0, 1), clamp(y, 0, 1), now);
                setFake({ x, y });
                rafRef.current = requestAnimationFrame(loop);
            };
            rafRef.current = requestAnimationFrame(loop);
            return;
        }

        if (id === 'press') {
            const target = centerOf(payRef.current);
            setFake(target);
            [140, 460, 780].forEach((delay, index) => {
                later(() => {
                    engine.pushPress(target.x, target.y, true);
                    addRipple(target.x + (index - 1) * 0.008, target.y);
                }, delay);
            });
            later(() => setFake(null), 1900);
            later(finish, 3200);
            return;
        }

        if (id === 'orbit') {
            const center = centerOf(termsRef.current);
            const start = performance.now();
            const loop = (now: number) => {
                const elapsed = now - start;
                if (elapsed > 2600) {
                    finish();
                    return;
                }
                const angle = (elapsed / 1000) * Math.PI * 2 * 0.9;
                const x = clamp(center.x + Math.cos(angle) * 0.075, 0, 1);
                const y = clamp(center.y + Math.sin(angle) * 0.11, 0, 1);
                engine.pushPointer(x, y, now);
                setFake({ x, y });
                rafRef.current = requestAnimationFrame(loop);
            };
            rafRef.current = requestAnimationFrame(loop);
            return;
        }

        if (id === 'scroll') {
            const scroller = scrollRef.current;
            if (!scroller) {
                finish();
                return;
            }
            const start = performance.now();
            const loop = (now: number) => {
                const elapsed = now - start;
                if (elapsed > 3600) {
                    finish();
                    return;
                }
                const progress = elapsed / 3600;
                scroller.scrollTop = 180 * (0.5 - 0.5 * Math.cos(progress * Math.PI * 4));
                const x = 0.82 + Math.sin(progress * Math.PI * 3) * 0.02;
                const y = 0.35 + progress * 0.2;
                engine.pushPointer(x, y, now);
                setFake({ x, y });
                rafRef.current = requestAnimationFrame(loop);
            };
            rafRef.current = requestAnimationFrame(loop);
            return;
        }

        if (id === 'away') {
            engine.setAway(true);
            later(() => {
                engine.setAway(false);
                finish();
            }, 3000);
        }
    };

    const mood = reading.mood;
    const meta = MOOD_INFO[mood];
    const state = paid ? 4 : agreed ? 1 : mood === 'frustrated' ? 3 : mood === 'confused' || mood === 'lost' ? 2 : 1;

    return (
        <section className="mr-live" id="preview">
            <div className="mr-section-head">
                <div>
                    <h2>Live preview</h2>
                    <p>
                        Shake the pointer, press the locked Pay three times, circle the terms or scroll back and forth.
                        The checkout reacts the way the kit tells it to.
                    </p>
                </div>
                <span className="mr-chip is-live"><i /> SIMULATED READINGS</span>
            </div>

            <div className="mr-live-grid">
                <div className="mr-demo-panel">
                    <div
                        className="mr-stage"
                        ref={stageRef}
                        style={{ '--mood-color': meta.color, '--reaction': reading.reaction } as React.CSSProperties}
                        onPointerMove={handleStageMove}
                        onPointerEnter={handleStageEnter}
                        onPointerLeave={handleStageLeave}
                    >
                        <div className="mr-stage-grid" aria-hidden />

                        <div className="mr-hud" data-mood-ignore>
                            <span className="mr-hud-pill">
                                <i style={{ background: meta.color }} />
                                {meta.label.toUpperCase()}
                                <b>{reading.score.toFixed(2)}</b>
                                {manual ? <em>PREVIEW</em> : null}
                            </span>
                            <span className="mr-hud-probs">
                                {reading.probabilities
                                    ? PROB_KEYS.map((key) => (
                                        <i key={key} title={key}>{reading.probabilities![key].toFixed(2)}</i>
                                    ))
                                    : '—'}
                            </span>
                        </div>

                        <div className={`mr-checkout ${paid ? 'is-paid' : ''}`} data-state={state}>
                            {paid ? (
                                <div className="mr-paid">
                                    <span className="mr-paid-check"><Check size={20} /></span>
                                    <h4>Payment complete</h4>
                                    <p>$97.54 · A receipt was sent to alex@studio.co</p>
                                    <button type="button" onClick={resetCheckout} data-mood-ignore>
                                        Back to the locked checkout
                                    </button>
                                </div>
                            ) : (
                                <div
                                    className="mr-checkout-scroll"
                                    ref={scrollRef}
                                    onScroll={(event) => engineRef.current?.pushScroll((event.target as HTMLDivElement).scrollTop)}
                                >
                                    <div className="mr-co-head">
                                        <span className="mr-co-secure"><Lock size={11} /> Secure checkout</span>
                                        <span className="mr-co-step">02 / 03</span>
                                    </div>

                                    <div className="mr-co-items">
                                        <div className="mr-co-item">
                                            <i className="mr-co-thumb is-one" />
                                            <div><b>Studio lamp</b><span>Warm white · Qty 1</span></div>
                                            <em>$64.00</em>
                                        </div>
                                        <div className="mr-co-item">
                                            <i className="mr-co-thumb is-two" />
                                            <div><b>Linen throw</b><span>Sand · Qty 1</span></div>
                                            <em>$33.54</em>
                                        </div>
                                    </div>

                                    <div className="mr-co-total"><span>Total</span><b>$97.54</b></div>

                                    <div className="mr-co-field">
                                        <span>Deliver to</span>
                                        <b>Alex Morgan · 18 Bond St, New York</b>
                                        <ChevronDown size={13} />
                                    </div>
                                    <div className="mr-co-field">
                                        <span>Pay with</span>
                                        <b>•••• 4242 · Visa</b>
                                        <ChevronDown size={13} />
                                    </div>

                                    <div className="mr-co-paywrap">
                                        <button
                                            type="button"
                                            ref={payRef}
                                            className={`mr-pay ${agreed ? 'is-enabled' : ''} ${nudged ? 'is-nudged' : ''}`}
                                            aria-disabled={!agreed}
                                            onClick={handlePay}
                                        >
                                            Pay $97.54
                                            <ArrowRight size={15} />
                                        </button>
                                        <p className="mr-unlock-hint">Agree to the terms to unlock payment.</p>
                                    </div>

                                    <div className={`mr-terms ${state === 3 ? 'is-highlighted' : ''}`} ref={termsRef}>
                                        <label>
                                            <input
                                                type="checkbox"
                                                checked={agreed}
                                                onChange={(event) => handleTerms(event.target.checked)}
                                            />
                                            <span>{ACCEPTANCE}</span>
                                        </label>
                                    </div>

                                    {state === 3 ? (
                                        <div className={`mr-help ${helpOpen ? 'is-open' : ''}`} data-mood-ignore>
                                            <button type="button" className="mr-help-pill" onClick={() => setHelpOpen((open) => !open)}>
                                                <LifeBuoy size={13} /> Need a hand?
                                                <ChevronDown size={12} className="mr-help-chevron" />
                                            </button>
                                            {helpOpen ? (
                                                <div className="mr-help-panel">
                                                    <button type="button" onClick={autoAgree}>Tick the box for me</button>
                                                    <button type="button" onClick={() => { setSupportOpen(true); setHelpOpen(false); }}>
                                                        <MessageCircle size={12} /> Chat with support
                                                    </button>
                                                    <p>Small and reversible — the screen never blocks what you were doing.</p>
                                                </div>
                                            ) : null}
                                        </div>
                                    ) : null}

                                    {supportOpen ? (
                                        <div className="mr-support" data-mood-ignore>
                                            <div><b>Support · online</b><span>A specialist will pick this up in ~2 min.</span></div>
                                            <button type="button" onClick={() => setSupportOpen(false)}>Close</button>
                                        </div>
                                    ) : null}

                                    <div className="mr-co-extra">
                                        <h4>Delivery options</h4>
                                        <div className="mr-option is-on">
                                            <i />
                                            <div><b>Standard · Free</b><span>Arrives Nov 3 – Nov 5</span></div>
                                            <Check size={12} />
                                        </div>
                                        <div className="mr-option">
                                            <i />
                                            <div><b>Express · $12.00</b><span>Arrives tomorrow</span></div>
                                        </div>
                                        <h4>Returns</h4>
                                        <p>30 days free returns. Items must be unused, with tags attached. Refunds go back to the original payment method within 5 business days.</p>
                                        <h4>Need to change something?</h4>
                                        <p>You can edit the address or payment method until the order ships. This is the scrollable part of the demo — scroll up and down to let the model see a search.</p>
                                    </div>
                                </div>
                            )}

                        </div>

                        {fake ? (
                            <span
                                className="mr-fake-cursor"
                                style={{ left: `${fake.x * 100}%`, top: `${fake.y * 100}%`, '--mood-color': meta.color } as React.CSSProperties}
                                aria-hidden
                            >
                                <span className="mr-fake-halo" />
                                <svg viewBox="0 0 24 24"><path d="M5 3l14 8.2-6.1 1.4L9.8 19 5 3z" /></svg>
                            </span>
                        ) : null}

                        {real && reading.reaction > 0.08 ? (
                            <span
                                className="mr-real-halo"
                                style={{ left: `${real.x * 100}%`, top: `${real.y * 100}%`, '--mood-color': meta.color } as React.CSSProperties}
                                aria-hidden
                            />
                        ) : null}

                        {ripples.map((ripple) => (
                            <span
                                key={ripple.id}
                                className="mr-ripple"
                                style={{ left: `${ripple.x * 100}%`, top: `${ripple.y * 100}%`, '--mood-color': meta.color } as React.CSSProperties}
                                aria-hidden
                            />
                        ))}
                    </div>

                    <div className="mr-stage-controls">
                        <div className="mr-control-row">
                            <span className="mr-control-label">Trigger a behaviour</span>
                            <div className="mr-chips">
                                {SCENARIOS.map((scenario) => (
                                    <button
                                        key={scenario.id}
                                        type="button"
                                        className={`mr-chipbtn ${active === scenario.id ? 'is-active' : ''}`}
                                        onClick={() => startScenario(scenario.id)}
                                    >
                                        <i />
                                        {scenario.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="mr-control-row">
                            <span className="mr-control-label">Preview state</span>
                            <div className="mr-seg">
                                {MOOD_ORDER.map((option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        className={`mr-segbtn ${manual === option ? 'is-active' : ''}`}
                                        onClick={() => {
                                            cancelScript();
                                            setFake(null);
                                            setActive(null);
                                            setManual(manual === option ? null : (option as Mood));
                                        }}
                                    >
                                        <i style={{ background: MOOD_INFO[option].color }} />
                                        {MOOD_INFO[option].label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <p className="mr-stage-note">
                            Try it yourself in the checkout above. Demo controls carry <code>data-mood-ignore</code>, so
                            they don’t count as input — the same way you’d skip your own help panel.
                        </p>
                    </div>
                </div>

                <Inspector reading={reading} history={history} manual={manual} />
            </div>
        </section>
    );
}
