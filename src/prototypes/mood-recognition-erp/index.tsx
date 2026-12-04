/**
 * @name Mood recognition · ERP 发布页集成演示
 */

import React, { useEffect, useRef, useState } from 'react';
import './style.css';
import {
    AlertCircle,
    Bell,
    Check,
    CheckCircle2,
    ChevronDown,
    Circle,
    Crown,
    HelpCircle,
    Image as ImageIcon,
    Loader2,
    Plus,
    UploadCloud,
    X,
} from 'lucide-react';
import logoBadge from './assets/logo-badge.png';
import storeLogo from './assets/store-logo.png';
import productMain from './assets/product-main.jpg';
import { useMoodEngine, type Mood } from './moodEngine';
import { MoodDock } from './components/MoodDock';
import { HelpCenterDrawer } from './components/HelpCenterDrawer';
import { ConfusionPopover } from './components/ConfusionPopover';
import { MOOD_CN, MOOD_COLOR, type ScenarioId } from './moodUi';
import {
    FIELD_HELP,
    HEADER_HELP_SECTION,
    RESOURCES_SECTION,
    SECTION_HELP,
    SECTION_LABEL,
    type HelpAction,
} from './helpCenter';

const NAV_ITEMS = ['首页', '商品', '交易', '采购', '物流', '报表', '系统', '工具箱', '即时咨询'];

type FieldKey = 'title' | 'category' | 'price' | 'image' | 'weight' | 'hs' | 'brand' | 'compliance';

type ComplianceState = 'idle' | 'checking' | 'passed';

const INITIAL = {
    title: '宠物 PU 皮革项圈 · 四叶草镶钻款',
    category: '宠物用品 > 狗用品 > 狗项圈和牵引带 > 狗项圈',
    brand: 'CAMEL CAPTAIN',
    desc: '柔软 PU 皮革，四叶草锆石装饰，5 档可调节，适合小型犬与猫。',
    price: '33.39',
    comparePrice: '39.90',
    stock: '120',
    costPrice: '18.20',
    weight: '',
    hs: '',
    declaredValue: '12.00',
    dims: { length: '30', width: '20', height: '10' },
};

const SKUS = [
    { name: '棕色 / S', code: 'CC-COL-BR-S', price: '33.39', stock: '60' },
    { name: '黑色 / M', code: 'CC-COL-BK-M', price: '33.39', stock: '60' },
];

const RESOURCES: Array<{ sectionId: string; title: string; note: string }> = [
    { sectionId: 'demo-image', title: '商品实拍图规范', note: '白底 800×800，5MB 以内' },
    { sectionId: 'demo-weight', title: '包裹称重方法', note: '含包装，精确到 0.01kg' },
    { sectionId: 'demo-hs', title: 'HS 编码查询', note: '按材质与用途查询 6–10 位' },
    { sectionId: 'demo-brand', title: '品牌授权材料', note: '商标证 + 授权书' },
    { sectionId: 'demo-compliance', title: '合规检测说明', note: '侵权 / 敏感词 / 类目资质' },
];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export default function MoodRecognitionErp() {
    const { reading, manual, setManual, engineRef } = useMoodEngine();
    const [title, setTitle] = useState(INITIAL.title);
    const [category, setCategory] = useState(INITIAL.category);
    const [brand, setBrand] = useState(INITIAL.brand);
    const [desc, setDesc] = useState(INITIAL.desc);
    const [price, setPrice] = useState(INITIAL.price);
    const [comparePrice, setComparePrice] = useState(INITIAL.comparePrice);
    const [stock, setStock] = useState(INITIAL.stock);
    const [costPrice, setCostPrice] = useState(INITIAL.costPrice);
    const [weight, setWeight] = useState(INITIAL.weight);
    const [hsCode, setHsCode] = useState(INITIAL.hs);
    const [declaredValue, setDeclaredValue] = useState(INITIAL.declaredValue);
    const [dims, setDims] = useState(INITIAL.dims);
    const [mainImage, setMainImage] = useState<string | null>(null);
    const [brandAuth, setBrandAuth] = useState(false);
    const [compliance, setCompliance] = useState<ComplianceState>('idle');

    const [helpOpen, setHelpOpen] = useState(false);
    const [helpArticle, setHelpArticle] = useState(RESOURCES_SECTION);
    const [popoverDismissed, setPopoverDismissed] = useState(false);
    const [dockOpen, setDockOpen] = useState(false);
    const [guideEnabled, setGuideEnabled] = useState(true);
    const [quietWhileEditing, setQuietWhileEditing] = useState(true);
    const [popoverThreshold, setPopoverThreshold] = useState(0.7);
    const [activeScenario, setActiveScenario] = useState<ScenarioId | null>(null);
    const [fakeCursor, setFakeCursor] = useState<{ x: number; y: number } | null>(null);
    const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number }>>([]);
    const [hintShown, setHintShown] = useState(false);
    const [assistDismissed, setAssistDismissed] = useState<Mood | null>(null);
    const [located, setLocated] = useState<FieldKey | null>(null);
    const [success, setSuccess] = useState(false);
    const [published, setPublished] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const [nudged, setNudged] = useState(false);

    const pageRef = useRef<HTMLDivElement | null>(null);
    const lastPointerRef = useRef({ x: window.innerWidth * 0.6, y: window.innerHeight * 0.5 });
    const hoveredFieldRef = useRef<string | null>(null);
    const hoveredSectionRef = useRef<string | null>(null);
    const visibleSectionRef = useRef<string>('basic');
    const isEditingRef = useRef(false);
    const lastTypingAtRef = useRef(0);
    const quietRef = useRef(true);
    const publishRef = useRef<HTMLButtonElement | null>(null);
    const checklistRef = useRef<HTMLElement | null>(null);
    const resourcesRef = useRef<HTMLElement | null>(null);
    const mediaRef = useRef<HTMLButtonElement | null>(null);
    const titleRef = useRef<HTMLInputElement | null>(null);
    const priceRef = useRef<HTMLInputElement | null>(null);
    const weightRef = useRef<HTMLInputElement | null>(null);
    const hsRef = useRef<HTMLInputElement | null>(null);
    const categoryRef = useRef<HTMLButtonElement | null>(null);
    const brandRef = useRef<HTMLDivElement | null>(null);
    const complianceRef = useRef<HTMLDivElement | null>(null);
    const fileRef = useRef<HTMLInputElement | null>(null);
    const awayTimerRef = useRef(0);
    const rafRef = useRef(0);
    const timersRef = useRef<number[]>([]);
    const rippleIdRef = useRef(0);
    const toastTimerRef = useRef(0);
    const nudgeTimerRef = useRef(0);
    const complianceTimerRef = useRef(0);

    const checks = [
        { key: 'title' as FieldKey, label: '商品标题', done: title.trim().length > 0 },
        { key: 'category' as FieldKey, label: '商品类目', done: category.trim().length > 0 },
        { key: 'price' as FieldKey, label: '售价', done: price.trim().length > 0 },
        { key: 'image' as FieldKey, label: '商品主图', done: Boolean(mainImage) },
        { key: 'weight' as FieldKey, label: '包裹重量', done: weight.trim().length > 0 },
        { key: 'hs' as FieldKey, label: 'HS 编码', done: hsCode.trim().length >= 6 },
        { key: 'brand' as FieldKey, label: '品牌授权', done: brandAuth },
        { key: 'compliance' as FieldKey, label: '合规检测', done: compliance === 'passed' },
    ];
    const missingChecks = checks.filter((item) => !item.done);
    const canPublish = missingChecks.length === 0;
    const missingLabels = missingChecks.map((item) => item.label);
    const limitCount = missingChecks.length;
    const adaptedLevel = !published && !canPublish
        ? reading.mood === 'frustrated'
            ? 3
            : reading.mood === 'confused' || reading.mood === 'lost'
                ? 2
                : 0
        : 0;
    const editingQuiet = quietWhileEditing && (isEditingRef.current || performance.now() - lastTypingAtRef.current < 1500);
    const uiAdapt = guideEnabled && !editingQuiet ? adaptedLevel : 0;
    const assistVisible = uiAdapt > 0
        && (reading.mood === 'frustrated' || reading.mood === 'lost')
        && assistDismissed !== reading.mood
        && reading.reaction >= 0.05;
    const firstMissing = missingChecks[0];
    const fillableMissing = missingChecks.some((item) => item.key === 'image' || item.key === 'weight' || item.key === 'hs' || item.key === 'brand');
    const resolved = checks.length - missingChecks.length;

    const missingHelpOptions = missingChecks
        .map((item) => {
            const help = FIELD_HELP[item.key];
            return help ? { key: item.key, sectionId: help.sectionId, question: help.question } : null;
        })
        .filter((item): item is { key: FieldKey; sectionId: string; question: string } => Boolean(item));
    const hoveredField = hoveredFieldRef.current;
    const firstMissingSection = firstMissing ? (FIELD_HELP[firstMissing.key]?.sectionId ?? RESOURCES_SECTION) : RESOURCES_SECTION;
    const activeSectionKey = hoveredSectionRef.current || visibleSectionRef.current || 'basic';
    const activeSectionLabel = SECTION_LABEL[activeSectionKey] || '当前板块';
    const sectionOptions = activeSectionKey === 'check'
        ? missingHelpOptions
        : (SECTION_HELP[activeSectionKey] || []);
    const fieldOption = hoveredField && FIELD_HELP[hoveredField]
        ? { question: FIELD_HELP[hoveredField].question, sectionId: FIELD_HELP[hoveredField].sectionId }
        : null;
    const popoverOptions: Array<{ question: string; sectionId: string }> = [];
    const usedSections = new Set<string>();
    for (const option of [
        ...(fieldOption ? [fieldOption] : []),
        ...sectionOptions,
        { question: '发布前资料准备清单', sectionId: RESOURCES_SECTION },
    ]) {
        if (usedSections.has(option.sectionId)) continue;
        usedSections.add(option.sectionId);
        popoverOptions.push(option);
        if (popoverOptions.length === 3) break;
    }
    const showConfusionPopover = uiAdapt > 0
        && reading.mood === 'confused'
        && reading.reaction >= popoverThreshold
        && !helpOpen
        && !success
        && !popoverDismissed
        && popoverOptions.length > 0;
    const popoverAnchor = fakeCursor ?? lastPointerRef.current;

    const showHint = (key: FieldKey) => uiAdapt > 0 && missingChecks.some((item) => item.key === key);

    const showToast = (message: string) => {
        setToast(message);
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
    };

    const noteProgress = () => {
        engineRef.current?.noteProgress();
        setHintShown(false);
    };

    const openHelp = (sectionId: string) => {
        setHelpArticle(sectionId);
        setHelpOpen(true);
    };

    const runCompliance = () => {
        if (compliance !== 'idle') return;
        setCompliance('checking');
        showToast('合规检测已发起，约需 1–2 秒');
        window.clearTimeout(complianceTimerRef.current);
        complianceTimerRef.current = window.setTimeout(() => {
            setCompliance('passed');
            engineRef.current?.noteProgress();
            showToast('合规检测通过，可以发布了');
        }, 1400);
    };

    const applyImage = () => {
        setMainImage(productMain);
        noteProgress();
        showToast('已使用示例主图');
    };
    const applyWeight = () => {
        setWeight('0.45');
        noteProgress();
        showToast('已填入推荐重量 0.45kg');
    };
    const applyHs = () => {
        setHsCode('4202.31.00');
        noteProgress();
        showToast('已填入推荐 HS 编码 4202.31.00');
    };
    const applyBrand = () => {
        setBrandAuth(true);
        noteProgress();
        showToast('已标记为品牌已授权（演示）');
    };
    const applyRecommendations = () => {
        if (!mainImage) setMainImage(productMain);
        if (!weight.trim()) setWeight('0.45');
        if (hsCode.trim().length < 6) setHsCode('4202.31.00');
        if (!brandAuth) setBrandAuth(true);
        noteProgress();
        if (compliance === 'idle') runCompliance();
        showToast('已填入推荐值（示例），其余资料入口在帮助里');
    };

    const handleHelpAction = (action: HelpAction) => {
        if (action === 'apply-image') applyImage();
        if (action === 'apply-weight') applyWeight();
        if (action === 'apply-hs') applyHs();
        if (action === 'apply-brand') applyBrand();
        if (action === 'run-compliance') runCompliance();
        if (action === 'apply-all') applyRecommendations();
        setHelpOpen(false);
    };

    useEffect(() => {
        setAssistDismissed(null);
        setPopoverDismissed(false);
    }, [reading.mood]);

    useEffect(() => () => {
        window.clearTimeout(awayTimerRef.current);
        window.clearTimeout(toastTimerRef.current);
        window.clearTimeout(nudgeTimerRef.current);
        window.clearTimeout(complianceTimerRef.current);
        cancelAnimationFrame(rafRef.current);
        timersRef.current.forEach((id) => window.clearTimeout(id));
    }, []);

    useEffect(() => {
        const onScroll = () => engineRef.current?.pushScroll(window.scrollY);
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, [engineRef]);

    useEffect(() => {
        const onVisibility = () => engineRef.current?.setAway(document.hidden);
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, [engineRef]);

    useEffect(() => {
        quietRef.current = quietWhileEditing;
    }, [quietWhileEditing]);

    useEffect(() => {
        const isEditable = (target: EventTarget | null) => target instanceof HTMLElement
            && Boolean(target.closest('input,textarea,select,[contenteditable="true"]'));
        const isDemoControl = (target: EventTarget | null) => target instanceof HTMLElement
            && Boolean(target.closest('[data-mood-ignore]'));

        const onFocusIn = (event: FocusEvent) => {
            if (!isEditable(event.target) || isDemoControl(event.target)) return;
            isEditingRef.current = true;
            lastTypingAtRef.current = performance.now();
            if (quietRef.current) {
                engineRef.current?.noteTyping();
                setManual(null);
            }
        };
        const onFocusOut = () => {
            window.setTimeout(() => {
                isEditingRef.current = isEditable(document.activeElement) && !isDemoControl(document.activeElement);
            }, 0);
        };
        const onInput = (event: Event) => {
            if (isDemoControl(event.target)) return;
            lastTypingAtRef.current = performance.now();
            if (quietRef.current) {
                engineRef.current?.noteTyping();
                setManual(null);
            }
        };

        document.addEventListener('focusin', onFocusIn);
        document.addEventListener('focusout', onFocusOut);
        document.addEventListener('input', onInput);
        return () => {
            document.removeEventListener('focusin', onFocusIn);
            document.removeEventListener('focusout', onFocusOut);
            document.removeEventListener('input', onInput);
        };
    }, [engineRef, setManual]);

    useEffect(() => {
        const updateVisibleSection = () => {
            const centerElement = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2) as HTMLElement | null;
            const centeredSection = centerElement?.closest('[data-section]')?.getAttribute('data-section');
            if (centeredSection) {
                visibleSectionRef.current = centeredSection;
                return;
            }
            const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'));
            const center = window.innerHeight / 2;
            let best: string | null = null;
            let bestScore = Number.POSITIVE_INFINITY;
            for (const node of nodes) {
                const rect = node.getBoundingClientRect();
                if (rect.bottom < 80 || rect.top > window.innerHeight - 80) continue;
                const score = Math.abs((rect.top + rect.bottom) / 2 - center);
                if (score < bestScore) {
                    bestScore = score;
                    best = node.dataset.section || null;
                }
            }
            if (best) visibleSectionRef.current = best;
        };
        let frame = 0;
        const onScroll = () => {
            hoveredSectionRef.current = null;
            hoveredFieldRef.current = null;
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(updateVisibleSection);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        updateVisibleSection();
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', onScroll);
        };
    }, []);

    const normalise = (clientX: number, clientY: number) => {
        const rect = pageRef.current?.getBoundingClientRect();
        const width = rect?.width || window.innerWidth;
        const height = rect?.height || window.innerHeight;
        const left = rect?.left || 0;
        const top = rect?.top || 0;
        return {
            x: clamp((clientX - left) / width, 0, 1),
            y: clamp((clientY - top) / height, 0, 1),
        };
    };

    const pushPointer = (clientX: number, clientY: number) => {
        const point = normalise(clientX, clientY);
        engineRef.current?.pushPointer(point.x, point.y);
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const target = event.target as HTMLElement;
        if (target.closest('[data-mood-ignore]')) return;
        lastPointerRef.current = { x: event.clientX, y: event.clientY };
        hoveredFieldRef.current = target.closest('[data-field]')?.getAttribute('data-field') || null;
        hoveredSectionRef.current = target.closest('[data-section]')?.getAttribute('data-section') || null;
        pushPointer(event.clientX, event.clientY);
        window.clearTimeout(awayTimerRef.current);
        engineRef.current?.setAway(false);
    };

    const handlePointerLeave = () => {
        hoveredFieldRef.current = null;
        hoveredSectionRef.current = null;
        window.clearTimeout(awayTimerRef.current);
        awayTimerRef.current = window.setTimeout(() => engineRef.current?.setAway(true), 1300);
    };

    const handlePointerEnter = () => {
        window.clearTimeout(awayTimerRef.current);
        engineRef.current?.setAway(false);
    };

    const addRipple = (clientX: number, clientY: number) => {
        rippleIdRef.current += 1;
        const id = rippleIdRef.current;
        setRipples((list) => [...list.slice(-3), { id, x: clientX, y: clientY }]);
        window.setTimeout(() => setRipples((list) => list.filter((item) => item.id !== id)), 700);
    };

    const cancelScript = () => {
        cancelAnimationFrame(rafRef.current);
        timersRef.current.forEach((id) => window.clearTimeout(id));
        timersRef.current = [];
        setActiveScenario(null);
        setFakeCursor(null);
    };

    const resetDemo = () => {
        cancelScript();
        setTitle(INITIAL.title);
        setCategory(INITIAL.category);
        setBrand(INITIAL.brand);
        setDesc(INITIAL.desc);
        setPrice(INITIAL.price);
        setComparePrice(INITIAL.comparePrice);
        setStock(INITIAL.stock);
        setCostPrice(INITIAL.costPrice);
        setWeight('');
        setHsCode('');
        setDeclaredValue(INITIAL.declaredValue);
        setDims(INITIAL.dims);
        setMainImage(null);
        setBrandAuth(false);
        setCompliance('idle');
        window.clearTimeout(complianceTimerRef.current);
        setHelpOpen(false);
        setHintShown(false);
        setAssistDismissed(null);
        setLocated(null);
        setSuccess(false);
        setPublished(false);
        setGuideEnabled(true);
        setQuietWhileEditing(true);
        setPopoverThreshold(0.7);
        isEditingRef.current = false;
        lastTypingAtRef.current = 0;
        setManual(null);
        engineRef.current?.reset();
        window.scrollTo(0, 0);
        showToast('演示已重置');
    };

    const startScenario = (id: ScenarioId) => {
        cancelScript();
        setManual(null);
        engineRef.current?.reset();
        setHintShown(false);
        setAssistDismissed(null);
        setPopoverDismissed(false);
        setFakeCursor(null);
        setRipples([]);
        hoveredFieldRef.current = null;
        hoveredSectionRef.current = null;
        window.scrollTo(0, 0);
        if (id === 'reset') {
            resetDemo();
            return;
        }
        setActiveScenario(id);
        const engine = engineRef.current;
        if (!engine) return;

        const finish = () => {
            setFakeCursor(null);
            setActiveScenario(null);
        };
        const later = (fn: () => void, ms: number) => {
            const timer = window.setTimeout(fn, ms);
            timersRef.current.push(timer);
        };

        if (id === 'shake') {
            const start = performance.now();
            const baseX = window.innerWidth * 0.56;
            const baseY = window.innerHeight * 0.46;
            const loop = (now: number) => {
                const elapsed = now - start;
                if (elapsed > 1900) {
                    finish();
                    return;
                }
                const seconds = elapsed / 1000;
                const x = baseX + Math.sin(seconds * 42) * 46;
                const y = baseY + Math.cos(seconds * 33) * 26;
                pushPointer(x, y);
                lastPointerRef.current = { x, y };
                setFakeCursor({ x, y });
                rafRef.current = requestAnimationFrame(loop);
            };
            rafRef.current = requestAnimationFrame(loop);
            return;
        }

        if (id === 'press') {
            const target = publishRef.current?.getBoundingClientRect();
            const x = target ? target.left + target.width / 2 : window.innerWidth - 160;
            const y = target ? target.top + target.height / 2 : window.innerHeight - 32;
            lastPointerRef.current = { x, y };
            setFakeCursor({ x, y });
            [120, 430, 740].forEach((delay) => {
                later(() => {
                    const point = normalise(x, y);
                    engine.pushPress(point.x, point.y, true);
                    addRipple(x, y);
                }, delay);
            });
            later(() => setFakeCursor(null), 1800);
            later(finish, 3000);
            return;
        }

        if (id === 'orbit') {
            const target = checklistRef.current?.getBoundingClientRect();
            const cx = target ? target.left + target.width / 2 : window.innerWidth - 260;
            const cy = target ? target.top + target.height / 2 : window.innerHeight * 0.4;
            const start = performance.now();
            const loop = (now: number) => {
                const elapsed = now - start;
                if (elapsed > 2500) {
                    finish();
                    return;
                }
                const angle = (elapsed / 1000) * Math.PI * 2 * 0.95;
                const x = cx + Math.cos(angle) * 74;
                const y = cy + Math.sin(angle) * 92;
                pushPointer(x, y);
                lastPointerRef.current = { x, y };
                setFakeCursor({ x, y });
                rafRef.current = requestAnimationFrame(loop);
            };
            rafRef.current = requestAnimationFrame(loop);
            return;
        }

        if (id === 'scroll') {
            const start = performance.now();
            const max = Math.max(220, document.documentElement.scrollHeight - window.innerHeight - 40);
            const loop = (now: number) => {
                const elapsed = now - start;
                if (elapsed > 3600) {
                    finish();
                    return;
                }
                const progress = elapsed / 3600;
                window.scrollTo(0, (max * 0.65) * (0.5 - 0.5 * Math.cos(progress * Math.PI * 4)));
                lastPointerRef.current = { x: window.innerWidth - 130, y: window.innerHeight * 0.42 };
                setFakeCursor({ x: window.innerWidth - 130, y: window.innerHeight * 0.42 });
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

    const locateField = (key: FieldKey) => {
        setLocated(key);
        window.setTimeout(() => setLocated(null), 1600);
        if (key === 'image') {
            mediaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        if (key === 'weight') {
            weightRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            window.setTimeout(() => weightRef.current?.focus(), 350);
            return;
        }
        if (key === 'hs') {
            hsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            window.setTimeout(() => hsRef.current?.focus(), 350);
            return;
        }
        if (key === 'brand') {
            brandRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        if (key === 'compliance') {
            complianceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        if (key === 'title') {
            titleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            window.setTimeout(() => titleRef.current?.focus(), 350);
            return;
        }
        if (key === 'price') {
            priceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            window.setTimeout(() => priceRef.current?.focus(), 350);
            return;
        }
        categoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    const locateFirstMissing = () => {
        if (firstMissing) locateField(firstMissing.key);
    };

    const handlePublish = (event: React.MouseEvent<HTMLButtonElement>) => {
        if (published) return;
        const point = normalise(event.clientX || 0, event.clientY || 0);
        if (!canPublish) {
            engineRef.current?.pushPress(point.x, point.y, true);
            setHintShown(true);
            addRipple(event.clientX || 0, event.clientY || 0);
            setNudged(true);
            window.clearTimeout(nudgeTimerRef.current);
            nudgeTimerRef.current = window.setTimeout(() => setNudged(false), 320);
            return;
        }
        engineRef.current?.noteProgress();
        setPublished(true);
        setSuccess(true);
    };

    const handleUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const url = URL.createObjectURL(file);
        setMainImage(url);
        noteProgress();
        showToast('主图已上传');
        event.target.value = '';
    };

    const assistText = reading.mood === 'frustrated'
        ? `发布被 ${limitCount} 项拦住了。已把缺失项和可补齐项带到你面前。`
        : reading.mood === 'confused'
            ? '不确定怎么填？右侧检查项的 ? 已点亮，点「逐项填写说明」查看。'
            : '找不到资料？右侧已展开「发布资料」，或打开帮助中心查看资料清单。';

    const moodColor = MOOD_COLOR[reading.mood];
    const productTitle = title.trim() || '未命名商品';
    const productPrice = price.trim() || '0.00';

    return (
        <div
            className="me-page"
            ref={pageRef}
            data-adapt={uiAdapt}
            data-mood={reading.mood}
            style={{ '--reaction': reading.reaction, '--mood-color': moodColor } as React.CSSProperties}
            onPointerMove={handlePointerMove}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
        >
            <header className="me-topbar">
                <img className="me-logo" src={logoBadge} alt="" />
                <div className="me-brand">
                    骆驼队长
                    <span>跨境 ERP</span>
                </div>
                <nav className="me-nav">
                    {NAV_ITEMS.map((item) => (
                        <span key={item} className={item === '商品' ? 'is-active' : ''}>{item}</span>
                    ))}
                </nav>
                <div className="me-top-right">
                    <span className="me-task"><Crown size={14} /> 任务 <b>12</b></span>
                    <button type="button" className="me-top-icon me-icon-btn" onClick={() => openHelp(HEADER_HELP_SECTION)} aria-label="帮助中心">
                        <HelpCircle size={17} />
                    </button>
                    <span className="me-bell"><Bell size={17} /><i /></span>
                    <span className="me-avatar">L</span>
                </div>
            </header>

            <div className="me-crumb">
                <span>商品</span><i>/</i><span>商品管理</span><i>/</i><span className="is-current">发布商品</span>
            </div>

            <main className="me-content">
                <div className="me-pagehead">
                    <div className="me-title-row">
                        <h1>发布商品</h1>
                        <span className="me-status">未发布</span>
                    </div>
                    <div className="me-head-meta">
                        <span className="me-store"><img src={storeLogo} alt="" />骆驼队长旗舰店</span>
                        <span>最近保存 10:24</span>
                    </div>
                </div>

                <div className="me-grid">
                    <div className="me-form-col">
                        <section className="me-card" data-section="basic">
                            <div className="me-card-head">
                                <h2>基础信息</h2>
                                <span>商品标题、类目与品牌会展示在店铺前台</span>
                            </div>
                            <div className="me-card-body">
                                <div className={`me-field ${located === 'title' ? 'is-located' : ''}`}>
                                    <label className="me-label"><i>*</i>商品标题</label>
                                    <div className="me-control">
                                        <input
                                            ref={titleRef}
                                            className="me-input"
                                            value={title}
                                            maxLength={80}
                                            onChange={(event) => { setTitle(event.target.value); noteProgress(); }}
                                        />
                                        <span className="me-help">建议 20–60 个字符，{title.length}/80</span>
                                    </div>
                                </div>
                                <div className={`me-field ${located === 'category' ? 'is-located' : ''}`}>
                                    <label className="me-label"><i>*</i>商品类目</label>
                                    <div className="me-control">
                                        <button ref={categoryRef} type="button" className="me-input me-select">
                                            <span>{category}</span>
                                            <ChevronDown size={14} />
                                        </button>
                                        <span className="me-help">发布后类目不可修改</span>
                                    </div>
                                </div>
                                <div className="me-field">
                                    <label className="me-label">品牌</label>
                                    <div className="me-control">
                                        <input className="me-input" value={brand} onChange={(event) => { setBrand(event.target.value); noteProgress(); }} />
                                    </div>
                                </div>
                                <div
                                    className={`me-field ${located === 'brand' ? 'is-located' : ''} ${showHint('brand') && !brandAuth ? 'is-adaptive' : ''}`}
                                    ref={brandRef}
                                    data-field="brand"
                                >
                                    <label className="me-label"><i>*</i>品牌授权</label>
                                    <div className="me-control me-inline">
                                        <span className={`me-auth ${brandAuth ? 'is-ok' : ''}`}>
                                            {brandAuth ? '已授权' : '未授权'}
                                        </span>
                                    </div>
                                </div>
                                <div className="me-field">
                                    <label className="me-label">商品描述</label>
                                    <div className="me-control">
                                        <textarea className="me-input me-textarea" value={desc} onChange={(event) => { setDesc(event.target.value); noteProgress(); }} />
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="me-card" data-section="price">
                            <div className="me-card-head">
                                <h2>价格与库存</h2>
                                <span>币种 USD</span>
                            </div>
                            <div className="me-card-body">
                                <div className={`me-field ${located === 'price' ? 'is-located' : ''}`}>
                                    <label className="me-label"><i>*</i>售价</label>
                                    <div className="me-control me-inline">
                                        <div className="me-input-wrap">
                                            <span>$</span>
                                            <input ref={priceRef} className="me-input" value={price} onChange={(event) => { setPrice(event.target.value); noteProgress(); }} />
                                        </div>
                                        <span className="me-help">平台按美元结算</span>
                                    </div>
                                </div>
                                <div className="me-field">
                                    <label className="me-label">采购价</label>
                                    <div className="me-control me-inline">
                                        <div className="me-input-wrap">
                                            <span>$</span>
                                            <input className="me-input" value={costPrice} onChange={(event) => setCostPrice(event.target.value)} />
                                        </div>
                                        <span className="me-help">仅自己可见</span>
                                    </div>
                                </div>
                                <div className="me-field">
                                    <label className="me-label">划线价</label>
                                    <div className="me-control me-inline">
                                        <div className="me-input-wrap">
                                            <span>$</span>
                                            <input className="me-input" value={comparePrice} onChange={(event) => setComparePrice(event.target.value)} />
                                        </div>
                                    </div>
                                </div>
                                <div className="me-field">
                                    <label className="me-label">库存</label>
                                    <div className="me-control me-inline">
                                        <input className="me-input me-input-short" value={stock} onChange={(event) => setStock(event.target.value)} />
                                        <span className="me-help">共 2 个 SKU</span>
                                    </div>
                                </div>
                                <div className="me-sku">
                                    <div className="me-sku-head"><span>规格</span><span>SKU 编码</span><span>售价</span><span>库存</span></div>
                                    {SKUS.map((sku) => (
                                        <div key={sku.code} className="me-sku-row">
                                            <span>{sku.name}</span>
                                            <span className="me-sku-code">{sku.code}</span>
                                            <span>$ {sku.price}</span>
                                            <span>{sku.stock}</span>
                                        </div>
                                    ))}
                                    <div className="me-sku-foot">
                                        <span>SKU 由规格自动生成</span>
                                        <button type="button" className="me-textbtn">管理规格</button>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="me-card" data-section="media">
                            <div className="me-card-head">
                                <h2>图片与视频</h2>
                                <span>首图用于店铺列表与广告</span>
                            </div>
                            <div className="me-card-body">
                                <div className={`me-field ${located === 'image' ? 'is-located' : ''}`} data-field="image">
                                    <label className="me-label"><i>*</i>商品主图</label>
                                    <div className="me-control">
                                        <div className="me-upload">
                                            <button
                                                ref={mediaRef}
                                                type="button"
                                                className={`me-upload-main ${!mainImage && uiAdapt > 0 ? 'is-missing-hint' : ''}`}
                                                onClick={() => fileRef.current?.click()}
                                            >
                                                {mainImage ? (
                                                    <>
                                                        <img src={mainImage} alt="" />
                                                        <span className="me-upload-replace">替换</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <UploadCloud size={20} />
                                                        <span>上传主图</span>
                                                    </>
                                                )}
                                            </button>
                                            <div className="me-upload-subs">
                                                {[0, 1, 2].map((index) => (
                                                    <button key={index} type="button" className="me-upload-sub" onClick={() => fileRef.current?.click()}>
                                                        <Plus size={14} />
                                                    </button>
                                                ))}
                                            </div>
                                            <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUpload} />
                                        </div>
                                        <div className="me-help-row">
                                            <span className="me-help">建议 800×800，JPG / PNG，单张不超过 5MB</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="me-field">
                                    <label className="me-label">主图视频</label>
                                    <div className="me-control">
                                        <button type="button" className="me-upload-video">
                                            <UploadCloud size={16} /> 上传主图视频（选填）
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="me-card" data-section="logistics">
                            <div className="me-card-head">
                                <h2>物流与合规</h2>
                                <span>重量与编码会直接影响运费和清关</span>
                            </div>
                            <div className="me-card-body">
                                <div className={`me-field ${located === 'weight' ? 'is-located' : ''}`} data-field="weight">
                                    <label className="me-label"><i>*</i>包裹重量</label>
                                    <div className="me-control">
                                        <div className={`me-input-wrap me-input-weight ${!weight.trim() && uiAdapt > 0 ? 'is-missing-hint' : ''}`}>
                                            <input
                                                ref={weightRef}
                                                className="me-input"
                                                value={weight}
                                                placeholder="请输入"
                                                onChange={(event) => { setWeight(event.target.value); noteProgress(); }}
                                            />
                                            <span>kg</span>
                                        </div>
                                        <div className="me-help-row">
                                            <span className="me-help">含包装，精确到 0.01kg</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="me-field">
                                    <label className="me-label">包裹尺寸</label>
                                    <div className="me-control me-inline">
                                        <div className="me-dims">
                                            <input className="me-input" value={dims.length} onChange={(event) => setDims({ ...dims, length: event.target.value })} />
                                            <i>×</i>
                                            <input className="me-input" value={dims.width} onChange={(event) => setDims({ ...dims, width: event.target.value })} />
                                            <i>×</i>
                                            <input className="me-input" value={dims.height} onChange={(event) => setDims({ ...dims, height: event.target.value })} />
                                            <span>cm</span>
                                        </div>
                                    </div>
                                </div>
                                <div className={`me-field ${located === 'hs' ? 'is-located' : ''}`} data-field="hs">
                                    <label className="me-label"><i>*</i>HS 编码</label>
                                    <div className="me-control">
                                        <div className="me-inline">
                                            <input
                                                ref={hsRef}
                                                className={`me-input me-input-hs ${!hsCode.trim() && uiAdapt > 0 ? 'is-missing-hint' : ''}`}
                                                value={hsCode}
                                                placeholder="6–10 位，如 4202.31.00"
                                                onChange={(event) => { setHsCode(event.target.value); noteProgress(); }}
                                            />
                                        </div>
                                        <span className="me-help">按材质与用途申报，拿不准时请报关行确认</span>
                                    </div>
                                </div>
                                <div className="me-field">
                                    <label className="me-label">申报价值</label>
                                    <div className="me-control me-inline">
                                        <div className="me-input-wrap">
                                            <span>$</span>
                                            <input className="me-input" value={declaredValue} onChange={(event) => setDeclaredValue(event.target.value)} />
                                        </div>
                                        <span className="me-help">用于海关申报</span>
                                    </div>
                                </div>
                                <div className="me-field">
                                    <label className="me-label">运费模板</label>
                                    <div className="me-control">
                                        <button type="button" className="me-input me-select">
                                            <span>美国标准运费模板</span>
                                            <ChevronDown size={14} />
                                        </button>
                                    </div>
                                </div>
                                <div
                                    className={`me-field ${located === 'compliance' ? 'is-located' : ''} ${showHint('compliance') && compliance !== 'passed' ? 'is-adaptive' : ''}`}
                                    ref={complianceRef}
                                    data-field="compliance"
                                >
                                    <label className="me-label"><i>*</i>合规检测</label>
                                    <div className="me-control me-inline">
                                        <span className={`me-check-status ${compliance}`}>
                                            {compliance === 'idle' ? '未检测' : compliance === 'checking' ? '检测中…' : '已通过'}
                                        </span>
                                        <button
                                            type="button"
                                            className="me-btn-sm"
                                            onClick={runCompliance}
                                            aria-disabled={compliance !== 'idle'}
                                        >
                                            {compliance === 'checking' ? <Loader2 size={13} className="me-spin" /> : null}
                                            {compliance === 'idle' ? '发起检测' : compliance === 'checking' ? '检测中' : '已通过'}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>

                    <aside className="me-side-col">
                        <section className={`me-card me-check ${uiAdapt > 0 ? 'is-assisted' : ''}`} ref={checklistRef} data-section="check">
                            <div className="me-card-head">
                                <h2>发布检查</h2>
                                <span className="me-check-count">{resolved} / {checks.length}</span>
                            </div>
                            <div className="me-card-body">
                                <div className="me-progress">
                                    <span style={{ width: `${(resolved / checks.length) * 100}%` }} />
                                </div>

                                {missingChecks.length > 0 ? (
                                <div className="me-check-group">
                                    <span className="me-check-group-title">待处理（{missingChecks.length}）</span>
                                    <ul className="me-check-list">
                                        {missingChecks.map((item) => (
                                            <li key={item.key} className="is-todo">
                                                <span className="me-check-icon"><Circle size={12} /></span>
                                                <span className="me-check-label">{item.label}</span>
                                                <span className="me-check-right">
                                                    <em>{item.key === 'compliance' && compliance === 'checking' ? '检测中' : '必填'}</em>
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                ) : null}

                                <div className="me-check-group">
                                    <span className="me-check-group-title">已完成（{resolved}）</span>
                                    <ul className="me-check-list">
                                        {checks.filter((item) => item.done).map((item) => (
                                            <li key={item.key} className="is-done">
                                                <span className="me-check-icon"><Check size={12} /></span>
                                                <span className="me-check-label">{item.label}</span>
                                                <em>已完成</em>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <p className={`me-check-tip ${canPublish ? 'is-ready' : ''}`}>
                                    {canPublish ? '全部必填项已完成，可以发布。' : `还差 ${missingChecks.length} 项，补齐后即可发布。`}
                                </p>

                                {uiAdapt > 0 && reading.mood === 'frustrated' ? (
                                    <div className="me-check-help-box">
                                        <span><CheckCircle2 size={13} /> 缺少：{missingLabels.join('、')}</span>
                                        <div>
                                            <button type="button" onClick={() => openHelp(firstMissingSection)} data-mood-ignore>
                                                查看怎么填
                                            </button>
                                            <button type="button" onClick={locateFirstMissing} data-mood-ignore>
                                                带我去补齐
                                            </button>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
                        </section>

                        {uiAdapt > 0 && reading.mood === 'lost' ? (
                            <section className="me-card me-resources is-spotlight" ref={resourcesRef} data-section="resources">
                                <div className="me-card-head">
                                    <h2>发布资料</h2>
                                    <span>缺什么，去哪拿</span>
                                </div>
                                <div className="me-resource-list">
                                    {RESOURCES.map((resource) => (
                                        <button key={resource.sectionId} type="button" className="me-resource-row" onClick={() => openHelp(resource.sectionId)}>
                                            <span>
                                                <b>{resource.title}</b>
                                                <em>{resource.note}</em>
                                            </span>
                                            <span className="me-resource-go">查看</span>
                                        </button>
                                    ))}
                                </div>
                                <p className="me-resource-tip">以上资料入口均跳转到帮助中心对应章节。</p>
                            </section>
                        ) : null}

                        <section className="me-card me-preview" data-section="preview">
                            <div className="me-card-head">
                                <h2>商品预览</h2>
                                <span>草稿</span>
                            </div>
                            <div className="me-preview-body">
                                <div className="me-preview-thumb">
                                    {mainImage ? <img src={mainImage} alt="" /> : <ImageIcon size={22} />}
                                </div>
                                <div className="me-preview-info">
                                    <b>{productTitle}</b>
                                    <span className="me-preview-price">$ {productPrice}</span>
                                    <span className="me-preview-store"><img src={storeLogo} alt="" />骆驼队长旗舰店</span>
                                </div>
                            </div>
                        </section>
                    </aside>
                </div>
            </main>

            <div className="me-actionbar">
                <div className="me-action-inner">
                    <div className="me-action-status">
                        {assistVisible ? (
                            <div className={`me-assist ${uiAdapt === 3 ? 'is-strong' : 'is-soft'}`} data-mood-ignore>
                                <span className="me-assist-mood" style={{ '--mood-color': moodColor } as React.CSSProperties}>
                                    <i /> {MOOD_CN[reading.mood]} {reading.score.toFixed(2)}
                                </span>
                                <span className="me-assist-text">{assistText}</span>
                                {reading.mood === 'frustrated' ? (
                                    <>
                                        <button type="button" className="me-link" onClick={() => openHelp(firstMissingSection)}>
                                            查看怎么填
                                        </button>
                                        {fillableMissing ? (
                                            <button type="button" className="me-link is-demo" onClick={applyRecommendations}>
                                                一键使用推荐值（示例）
                                            </button>
                                        ) : null}
                                    </>
                                ) : null}
                                {reading.mood === 'lost' ? (
                                    <>
                                        <button type="button" className="me-link" onClick={() => openHelp(RESOURCES_SECTION)}>
                                            资料准备清单
                                        </button>
                                        <button type="button" className="me-link" onClick={locateFirstMissing}>
                                            带我去补齐
                                        </button>
                                    </>
                                ) : null}
                                <button type="button" className="me-assist-close" onClick={() => setAssistDismissed(reading.mood)} aria-label="关闭提示">
                                    <X size={12} />
                                </button>
                            </div>
                        ) : hintShown ? (
                            <span className="me-validate">
                                <AlertCircle size={14} /> 请先补齐必填项后再发布（还差 {missingChecks.length} 项）
                            </span>
                        ) : (
                            <span className="me-action-note">保存草稿不会提交审核，可随时回来继续编辑</span>
                        )}
                    </div>
                    <div className="me-action-buttons">
                        <button type="button" className="me-btn" onClick={() => { engineRef.current?.noteProgress(); showToast('草稿已保存'); }}>
                            保存草稿
                        </button>
                        <button
                            ref={publishRef}
                            type="button"
                            className={`me-btn me-btn-primary ${canPublish && !published ? '' : 'is-locked'} ${nudged ? 'is-nudged' : ''}`}
                            aria-disabled={!canPublish || published}
                            onClick={handlePublish}
                            data-adapt={uiAdapt}
                        >
                            {published ? '已发布' : canPublish ? '保存并发布' : `保存并发布（${missingChecks.length} 项待处理）`}
                        </button>
                    </div>
                </div>
            </div>

            {fakeCursor ? (
                <span className="me-fake-cursor" style={{ left: fakeCursor.x, top: fakeCursor.y }} aria-hidden>
                    <svg viewBox="0 0 24 24"><path d="M5 3l14 8.2-6.1 1.4L9.8 19 5 3z" /></svg>
                </span>
            ) : null}
            {ripples.map((ripple) => (
                <span key={ripple.id} className="me-ripple" style={{ left: ripple.x, top: ripple.y }} aria-hidden />
            ))}

            {success ? (
                <div className="me-overlay" data-mood-ignore>
                    <div className="me-modal" role="dialog" aria-modal="true" aria-label="发布成功">
                        <span className="me-modal-icon"><Check size={22} /></span>
                        <h3>发布成功</h3>
                        <p>「{productTitle}」已提交发布，预计 24 小时内同步到店铺。</p>
                        <div className="me-modal-actions">
                            <button type="button" className="me-btn" onClick={() => setSuccess(false)}>查看商品</button>
                            <button type="button" className="me-btn me-btn-primary" onClick={resetDemo}>继续发布</button>
                        </div>
                    </div>
                </div>
            ) : null}

            <ConfusionPopover
                visible={showConfusionPopover}
                x={popoverAnchor.x}
                y={popoverAnchor.y}
                options={popoverOptions.map((option) => ({ sectionId: option.sectionId, label: option.question }))}
                context={activeSectionLabel}
                color={moodColor}
                onSelect={(sectionId) => { setPopoverDismissed(true); openHelp(sectionId); }}
                onOpenAll={() => { setPopoverDismissed(true); openHelp(HEADER_HELP_SECTION); }}
                onClose={() => setPopoverDismissed(true)}
            />

            <HelpCenterDrawer
                open={helpOpen}
                sectionId={helpArticle}
                onSelect={setHelpArticle}
                onClose={() => setHelpOpen(false)}
                onAction={handleHelpAction}
            />

            <MoodDock
                reading={reading}
                manual={manual}
                onManual={(mood) => {
                    cancelScript();
                    setManual(mood);
                }}
                open={dockOpen}
                onToggle={() => setDockOpen((open) => !open)}
                onScenario={startScenario}
                active={activeScenario}
                guideEnabled={guideEnabled}
                onToggleGuide={() => setGuideEnabled((enabled) => !enabled)}
                quietWhileEditing={quietWhileEditing}
                onToggleQuiet={() => setQuietWhileEditing((quiet) => !quiet)}
                popoverThreshold={popoverThreshold}
                onThresholdChange={setPopoverThreshold}
            />

            {toast ? <div className="me-toast" role="status">{toast}</div> : null}
        </div>
    );
}
