import React, { useState } from 'react';
import { Activity, ChevronDown, ChevronUp, X } from 'lucide-react';
import { MOOD_ORDER, PROB_KEYS, type Mood, type Reading } from '../moodEngine';
import { MOOD_COLOR, MOOD_CN, MOOD_EN, SCENARIOS, type ScenarioId } from '../moodUi';

interface MoodDockProps {
    reading: Reading;
    manual: Mood | null;
    onManual: (mood: Mood | null) => void;
    open: boolean;
    onToggle: () => void;
    onScenario: (id: ScenarioId) => void;
    active: ScenarioId | null;
    guideEnabled: boolean;
    onToggleGuide: () => void;
    quietWhileEditing: boolean;
    onToggleQuiet: () => void;
    popoverThreshold: number;
    onThresholdChange: (value: number) => void;
}

export function MoodDock({
    reading,
    manual,
    onManual,
    open,
    onToggle,
    onScenario,
    active,
    guideEnabled,
    onToggleGuide,
    quietWhileEditing,
    onToggleQuiet,
    popoverThreshold,
    onThresholdChange,
}: MoodDockProps) {
    const [showCode, setShowCode] = useState(false);
    const [showHow, setShowHow] = useState(false);
    const color = MOOD_COLOR[reading.mood];
    const probabilities = reading.probabilities;

    return (
        <div className="me-dock" data-mood-ignore>
            {open ? (
                <div className="me-dock-panel">
                    <div className="me-dock-head">
                        <div className="me-dock-title">
                            <span className="me-dock-logo" />
                            Mood recognition
                            <span className="me-demo-tag">演示</span>
                        </div>
                        <button type="button" className="me-dock-close" onClick={onToggle} aria-label="收起">
                            <X size={14} />
                        </button>
                    </div>

                    <div className="me-dock-mood" style={{ '--mood-color': color } as React.CSSProperties}>
                        <i />
                        <b>{MOOD_CN[reading.mood]}</b>
                        <span>{MOOD_EN[reading.mood]} · mood {reading.apiMood === null ? 'null' : reading.apiMood}</span>
                        <em>{reading.score.toFixed(2)}</em>
                    </div>

                    <div className="me-dock-guide">
                        <span>自动引导</span>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={guideEnabled}
                            className={`me-switch ${guideEnabled ? 'is-on' : ''}`}
                            onClick={onToggleGuide}
                        >
                            <i />
                        </button>
                        <em>{guideEnabled ? 'ON' : 'OFF'}</em>
                    </div>
                    <p className="me-dock-guide-note">
                        {guideEnabled
                            ? '字段帮助、底栏协助与资料清单按情绪出现。'
                            : '无引导模式：仍识别情绪，但界面不出现任何提醒。'}
                    </p>

                    <div className="me-dock-params">
                        <div className="me-dock-param-row">
                            <span>输入时不打扰</span>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={quietWhileEditing}
                                className={`me-switch ${quietWhileEditing ? 'is-on' : ''}`}
                                onClick={onToggleQuiet}
                            >
                                <i />
                            </button>
                            <em>{quietWhileEditing ? 'ON' : 'OFF'}</em>
                        </div>
                        <div className="me-dock-param-row">
                            <span>困惑弹出阈值</span>
                            <input
                                type="range"
                                min="0.2"
                                max="1"
                                step="0.05"
                                value={popoverThreshold}
                                onChange={(event) => onThresholdChange(Number(event.target.value))}
                            />
                            <em>{popoverThreshold.toFixed(2)}</em>
                        </div>
                        <p>低于阈值不弹；输入/编辑时不打扰。建议内容按当前板块与鼠标所在字段匹配。</p>
                    </div>

                    <div className="me-dock-reaction">
                        <div className="me-dock-row-label">
                            <span>reaction</span>
                            <b>{reading.reaction.toFixed(2)}</b>
                        </div>
                        <div className="me-dock-meter">
                            <span style={{ width: `${reading.reaction * 100}%`, background: color }} />
                            <i style={{ left: '30%' }} />
                            <i className="is-alert" style={{ left: '65%' }} />
                        </div>
                        <div className="me-dock-meter-labels"><span>0.30</span><span>alert 0.65</span><span>1.0</span></div>
                    </div>

                    <div className="me-dock-probs">
                        <div className="me-dock-row-label"><span>probabilities</span><span>每 250ms</span></div>
                        {PROB_KEYS.map((key) => (
                            <div key={key} className="me-dock-prob">
                                <span>{key}</span>
                                <div><i style={{ width: `${(probabilities?.[key] ?? 0) * 100}%`, background: color }} /></div>
                                <b>{probabilities ? probabilities[key].toFixed(2) : '—'}</b>
                            </div>
                        ))}
                    </div>

                    <div className="me-dock-fast">
                        <span>fast · {reading.fastKind ?? '—'}</span>
                        <b>{reading.fast.toFixed(2)}</b>
                        <span>{reading.isModelLoaded ? 'model loaded' : 'model off'}</span>
                    </div>

                    <div className="me-dock-sec">
                        <span className="me-dock-sec-title">预览状态</span>
                        <div className="me-dock-seg">
                            {MOOD_ORDER.map((mood) => (
                                <button
                                    key={mood}
                                    type="button"
                                    className={manual === mood ? 'is-active' : ''}
                                    onClick={() => onManual(manual === mood ? null : mood)}
                                >
                                    <i style={{ background: MOOD_COLOR[mood] }} />
                                    {MOOD_CN[mood]}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="me-dock-sec">
                        <span className="me-dock-sec-title">触发动机</span>
                        <div className="me-dock-chips">
                            {SCENARIOS.map((scenario) => (
                                <button
                                    key={scenario.id}
                                    type="button"
                                    className={active === scenario.id ? 'is-active' : ''}
                                    onClick={() => onScenario(scenario.id)}
                                >
                                    {scenario.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <p className="me-dock-note">
                        读数由演示引擎模拟，正式接入由官方 <code>MoodProvider / useMood</code> 提供。演示面板已加{' '}
                        <code>data-mood-ignore</code>，不会被计入输入。
                    </p>

                    <button type="button" className="me-dock-code-toggle" onClick={() => setShowHow((value) => !value)}>
                        实现说明：哪些是预设的？
                        {showHow ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                    {showHow ? (
                        <div className="me-dock-how">
                            <p>模型只输出 <code>mood</code>、<code>reaction</code>、<code>score</code>、<code>probabilities</code> 和 <code>fast</code>，不生成任何文案。</p>
                            <p>常驻只有必填标记和全局帮助；具体帮助都收在帮助中心抽屉里（已还原 camelcaptainbi.com 的帮助章节，并补充了发布页文章）。</p>
                            <ul>
                                <li><b>困惑</b> → 鼠标旁弹出 3 个对应疑问，点击直达帮助中心文章</li>
                                <li><b>困扰</b> → 底栏协助 + 一键补齐</li>
                                <li><b>迷失</b> → 右侧展开「发布资料」清单</li>
                                <li><b>离开</b> → 不改界面</li>
                            </ul>
                            <p>建议文案、板块映射、阈值与「输入时不打扰」都是业务规则，不用模型也能实现类似效果。模型的价值是更稳地判断何时触发、减少误报，而不是提供内容。</p>
                            <p>打开「自动引导」开关，对比有/无引导的界面差异；关闭后情绪仍被识别，但不会出现提示。</p>
                        </div>
                    ) : null}

                    <button type="button" className="me-dock-code-toggle" onClick={() => setShowCode((value) => !value)}>
                        接入方式
                        {showCode ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                    {showCode ? (
                        <pre className="me-dock-code">{`<MoodProvider model={model}>
  <PublishPage />
</MoodProvider>

const { mood, reaction } = useMood();

<button
  aria-disabled={!ready}
  data-state={assistState}
>
  保存并发布
</button>`}</pre>
                    ) : null}
                </div>
            ) : null}

            <button type="button" className="me-dock-pill" onClick={onToggle} aria-expanded={open}>
                <Activity size={13} />
                <span>Mood</span>
                <i style={{ background: color }} />
                <b>{MOOD_CN[reading.mood]}</b>
                <em>演示</em>
            </button>
        </div>
    );
}
