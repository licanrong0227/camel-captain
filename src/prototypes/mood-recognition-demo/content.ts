export interface Scenario {
    id: 'shake' | 'press' | 'orbit' | 'scroll' | 'away' | 'reset';
    label: string;
    hint: string;
}

export const SCENARIOS: Scenario[] = [
    { id: 'shake', label: 'Shake the pointer', hint: 'fast signal · shake' },
    { id: 'press', label: 'Press the locked Pay', hint: 'fast signal · disabled' },
    { id: 'orbit', label: 'Circle the terms', hint: 'fast signal · orbit' },
    { id: 'scroll', label: 'Scroll back and forth', hint: 'slow signal · lost' },
    { id: 'away', label: 'Walk away', hint: 'plain rule · away' },
    { id: 'reset', label: 'Reset', hint: 'back to neutral' },
];

export const ACCEPTANCE = 'I agree to the terms of sale and the return policy';

export const MOOD_COPY = [
    {
        key: 'neutral',
        name: 'Neutral',
        color: '#ededed',
        text: 'Getting on with it: moving, pressing, scrolling and typing with no sign of trouble. The starting point, and where every mood eases back to. Your UI gets null, so the screen stays as it is.',
    },
    {
        key: 'frustrated',
        name: 'Frustrated',
        color: '#ff5a6e',
        text: 'Fighting the interface: pressing a locked or disabled control, quick repeated presses on one spot or on nothing, the pointer shaken back and forth, a field typed and sent the same way after it failed. A blocked step reads as frustrated.',
    },
    {
        key: 'confused',
        name: 'Confused',
        color: '#ffa33b',
        text: 'Unsure what to do next, read from how the pointer moves alone, its speed and its path: circling one spot or hovering round a control without pressing it, slowing down and turning back.',
    },
    {
        key: 'lost',
        name: 'Lost',
        color: '#9a8bff',
        text: 'Looking for something: returning to the same few places without pressing, opening section after section, scrolling back and forth, a long time since any progress.',
    },
    {
        key: 'away',
        name: 'Away',
        color: '#8a8a8a',
        text: 'Not looking: the tab hidden, the pointer out of the window, or nothing moving for a while. A plain rule rather than the model, so the screen can stay as it is.',
    },
];

export const MODEL_STATS = [
    {
        value: '43',
        unit: 'measures',
        title: 'The last 8 seconds',
        text: 'Pointer speed, wiggle, shaking, circling, revisits, presses on one spot or on disabled controls, scrolling, typing, deletes and invalid entries — some look back 15, 30 or 60 seconds.',
    },
    {
        value: '6',
        unit: 'classes',
        title: 'A new answer every 250 ms',
        text: 'The belief in none, blocked, lost, confused, waiting and frustrated, summing to 1, plus one score for all of them together.',
    },
    {
        value: '48/60',
        unit: 'caught',
        title: 'Tested on people it never saw',
        text: 'Planted problems (a Pay that stays locked, a strict date format, a buried setting, a silent slow save): 48 of 60 caught at the alert line, 2.3 % of calm time flagged.',
    },
];

export const FEATURE_CARDS = [
    {
        title: 'The obvious cases, at once',
        rows: [
            ['Reads', 'The last second or two: the pointer shaken back and forth at speed, circling one spot, three quick presses on one spot or on no control, a press on a disabled control.'],
            ['Answers', 'Frustrated, or confused for circling, within a few hundred milliseconds — what the 8 second model is slow to see.'],
        ],
    },
    {
        title: 'A reaction that never flickers',
        rows: [
            ['Reads', 'The model and the fast signals together, every 66 ms.'],
            ['Answers', 'One number 0 → 1. It starts at 0.30 of the reading and is at full strength at the 0.65 alert line. It rises in about a tenth of a second and, once calm, holds a second, then eases back over a few seconds.'],
        ],
    },
];

export const WEB_CARDS = [
    {
        title: 'Trained on simulated and real sessions',
        text: '80 simulated people with planted episodes (shaking, circling, revisiting, retrying) and sessions of more than 10 people on mouse, trackpad and touch — so it stays quiet when nothing is wrong.',
    },
    {
        title: 'Beta, with known weak spots',
        text: 'A short lost search under about 20 seconds can stay under the line. A blocked checkout is often read as lost. Someone exploring many sections of an easy flow can read as lost.',
    },
    {
        title: 'In the browser, four times a second',
        text: '142 KB of trees, 32 KB gzipped, bundled with your app. No LLM, no server, no network request at runtime.',
    },
    {
        title: 'Nothing recorded',
        text: 'It reads positions, timings and facts about the elements under the pointer (a button, disabled, invalid) — never text, field values or the screen. Nothing leaves the page, and no permission prompt.',
    },
    {
        title: 'Pair it with any component',
        text: 'The mood and the reaction are plain values: dim the locked Pay and lift the terms that unlock it, show a hint, open a way out, or slow an animation down. React 18 or newer, any modern browser.',
    },
    {
        title: 'Inside, no magic',
        text: '360 small gradient-boosted trees in plain JSON. One call is a few hundred comparisons, with no dependencies.',
    },
];

export const API_ROWS = [
    {
        field: 'mood',
        type: '"frustrated" | "confused" | "lost" | "away" | null',
        text: 'null while calm or without input. A mood holds for a second before it fades. A blocked step reads as frustrated.',
    },
    {
        field: 'reaction',
        type: 'number',
        text: 'How strongly the UI should react, 0 … 1: from 0.30 of the reading, full at the 0.65 alert line. Also set as --mood for the CSS inside the provider.',
    },
    {
        field: 'score',
        type: 'number',
        text: 'The strength behind the mood, 0 … 1: the higher of the model and the fast signals.',
    },
    {
        field: 'probabilities',
        type: '{ none, blocked, lost, confused, waiting, frustrated } | null',
        text: 'The model’s belief in each reading, summing to 1; null without input or a model.',
    },
    {
        field: 'fast / fastKind',
        type: 'number · "shake" | "orbit" | "rage" | "disabled" | null',
        text: 'The instant signals and what kind they are; null when none.',
    },
    {
        field: 'isModelLoaded',
        type: 'boolean',
        text: 'Whether the model passed in could be read. Without it, only the fast signals and away work.',
    },
];

export const CONFIG_ROWS = [
    ['model', 'The imported MoodRecognition.json.'],
    ['baselineKey', 'Where the person’s own pace is kept, in localStorage. null keeps it in memory only.'],
    ['reactTo', 'Which moods raise the reaction. Default: frustrated, confused and lost.'],
    ['data-mood-ignore', 'Mark any region the model should skip, such as your own help panel.'],
];

export const GOOD_TO_KNOW = [
    'It reads the whole page, wherever the provider sits. Use one provider per page.',
    'It learns the person’s own pointer speed and presses as they go, kept in localStorage.',
    'React to frustrated, confused and lost — not to away. Someone away is not looking.',
    'Keep the reaction small and reversible: bring forward what unlocks, a hint or a way out. Never block or move things from under the pointer.',
    'The 8 second window means slow patterns take a few seconds to show; the fast signals see shaking and repeated presses within a few hundred milliseconds.',
    'Without React: createMoodReader({ model, scope, onReading }).start().',
];

export const LICENSE_CARDS = [
    {
        title: 'Free, no plan needed',
        lines: ['Development, testing and evaluation.', 'Prototypes, demos and internal tools that are not released to the public.', 'Personal, non-commercial and open-source projects that earn no revenue.'],
    },
    {
        title: 'Commercial release',
        lines: ['Pro — one person, unlimited products, up to 10,000 monthly users.', 'Business — a company, unlimited products, up to 50,000 monthly users.', 'Enterprise — signed agreement above that, custom training or volume deals.'],
    },
    {
        title: 'Conditions',
        lines: ['Ship the model and kit only inside the app that uses them — never on their own, in a public repo or as a standalone download.', 'Don’t sublicense, sell or lend them, or use them to train a model that does the same job.', 'Not for EU products aimed at employees at work, job candidates or students.'],
    },
];

export const INSTALL_STEPS = [
    ['Download the kit', 'MoodRecognition-React-0.5.zip — the kit’s TypeScript source and its license. Unzip it into your app, for example as src/mood-recognition/.'],
    ['Add the model', 'MoodRecognition-0.4.zip — the model (MoodRecognition.json) and its license. Put the model next to the kit and import it, so it ships inside your bundle.'],
    ['Wrap the page', 'One MoodProvider per page; the components that adapt sit inside it. Read with useMood(). React 18+, no other dependency.'],
];

export const USAGE_CODE = `import { useState } from "react";
import { MoodProvider, useMood } from "./mood-recognition";
import model from "./mood-recognition/MoodRecognition.json";

export function Checkout() {
  return (
    <MoodProvider model={model}>
      <PayForm />
    </MoodProvider>
  );
}

function PayForm() {
  // mood: "frustrated" | "confused" | "lost" | "away" | null
  const { mood } = useMood();
  const [agreed, setAgreed] = useState(false);
  // 1 neutral, 2 confused or lost, 3 frustrated
  const state = agreed ? 1
    : mood === "frustrated" ? 3
    : mood === "confused" || mood === "lost" ? 2
    : 1;

  return (
    <form data-state={state}>
      <button disabled={!agreed}>Pay $97.54</button>
      <label className="terms">
        <input type="checkbox" checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)} />
        I agree to the terms of sale and the return policy
      </label>
    </form>
  );
}`;

export const CSS_CODE = `/* Confused or lost: the locked Pay steps back,
   so it stops looking like the next step. */
form[data-state="2"] button:disabled,
form[data-state="3"] button:disabled { opacity: 0.2; }

/* Frustrated: the terms, the one thing that
   unlocks Pay, come forward too. */
form[data-state="3"] .terms { color: #e8e8e8; }

/* Or blend a calm and an emphatic style by the
   reaction the provider sets as --mood. */
.hint { opacity: var(--mood, 0); }`;

export const PROMPT = `Add Mood recognition (beta) from Libraries.dev to my React app: a UI that notices when the user is frustrated, confused or lost, read on-device from how the pointer, presses, scrolling and typing behave, and adapts the screen to help.

Install: the React kit and the model are downloads, not npm packages. Ask the user to download both from https://libraries.dev/mood-recognition (Install tab, free account): MoodRecognition-React-0.5.zip (the kit's TypeScript source) unzipped into src/mood-recognition/, and MoodRecognition-0.4.zip (MoodRecognition.json) placed next to it. Import the model so it ships inside the bundle (needs resolveJsonModule). React 18+, no other deps.

Usage:
import { MoodProvider, useMood } from "./mood-recognition";
import model from "./mood-recognition/MoodRecognition.json";
<MoodProvider model={model}>...</MoodProvider>   // one per page; reads the whole page
const { mood, reaction } = useMood();
Props: model, baselineKey (default "mood-baseline"; null keeps the person's pace in memory), reactTo (default ["frustrated", "confused", "lost"]).
Without React: createMoodReader({ model, scope, onReading }).start().

Moods:
- neutral: getting on with it, no sign of trouble; given as mood null, so leave the screen as it is
- frustrated: fighting the interface (pressing a locked or disabled control, rapid presses on one spot or on nothing, shaking the pointer, retyping what failed); a blocked step reads as frustrated
- confused: unsure what to do next, from the pointer's speed and path alone (circling one spot, hovering round a control without pressing it, slowing down and turning back)
- lost: looking for something (returning to the same places without pressing, opening section after section, scrolling back and forth)
- away: not looking (tab hidden, pointer out of the window, nothing moving); a plain rule, don't react to it

Readings (update about every 66 ms):
- mood: "frustrated", "confused", "lost", "away" or null (null while neutral or without input; a mood holds 1 s before fading)
- reaction: 0-1, how strongly the UI should react: from 0.30 of the reading, full at the 0.65 alert line; rises in ~0.1 s, eases back over a few seconds once calm (about half a minute while the pointer rests); away doesn't raise it. The provider also sets it as --mood for the CSS inside it.
- score: 0-1, the strength behind the mood (higher of model and fast signals)
- probabilities: none, blocked, lost, confused, waiting, frustrated (sum to 1), or null without input or a model
- fast / fastKind: instant signals 0-1, "shake" | "orbit" | "rage" | "disabled"
- isModelLoaded
data-mood-ignore on an element skips it (e.g. your own help panel).

How to adapt: keep it small and reversible: bring forward what unlocks the blocked step, show a hint or a way out; never block or move things from under the pointer. A pattern with three states, for a Pay locked behind a terms box:
state = agreed ? 1 : mood === "frustrated" ? 3 : mood === "confused" || mood === "lost" ? 2 : 1
state 2: the locked Pay steps back (opacity 0.2); state 3: the terms that unlock it also brighten. Or blend styles by var(--mood, 0).

The model (MoodRecognition.json v0.4 beta, 142 KB / 32 KB gzipped; 360 gradient-boosted trees over 43 behaviour measures of the last 8 s, a new answer every 250 ms) runs in the browser: no LLM, no server, no network request. It reads positions, timings and element facts, never text or field values. Beta: trained on 80 simulated people and real sessions of more than 10 people; on people it had never seen, 48 of 60 planted problems caught at the alert line and 2.3% of calm time flagged. Short lost searches (under ~20 s) can stay under the line; a blocked checkout is often read as lost. Model License, the kit and the model: free for development and non-commercial apps; a commercial release needs Libraries.dev Pro (up to 10,000 monthly users) or Business (up to 50,000); Enterprise above. Never commit either to a public repo or serve it as a standalone download. Not allowed in the EU in products aimed at or used by employees at work, job candidates or students.
Docs: https://libraries.dev/mood-recognition`;

export const MOOD_LEGEND = [
    ['neutral', '#ededed'],
    ['frustrated', '#ff5a6e'],
    ['confused', '#ffa33b'],
    ['lost', '#9a8bff'],
    ['away', '#8a8a8a'],
] as const;
