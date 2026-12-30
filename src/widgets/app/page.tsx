'use client';
import { useEffect, useState } from 'react';
import {
    Bookmark,
    ArrowRight,
    Plus,
    Download,
    Printer,
    Repeat,
    Trash2,
    Radar,
    PlayCircle,
} from 'lucide-react';
import type {
    RunCompetitiveResearchInput as Input,
    RunCompetitiveResearchOutput as Result,
} from '../../types/pipeline.types';
import Report from '../components/Report';

type Entry = { id: string; input: Input; result: Result; saved: boolean };
const storageKey = 'gapfinder.research.v1';
const blank = { idea: '', industry: '', geography: '', targetAudience: '' };

function download(entry: Entry) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(entry, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gapfinder-' + entry.result.mode + '-' + entry.id + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Dashboard() {
    const [input, setInput] = useState<Input>(blank);
    const [ready, setReady] = useState(false);
    const [history, setHistory] = useState<Entry[]>([]);
    const [active, setActive] = useState('');
    const [savedOnly, setSavedOnly] = useState(false);
    const [progress, setProgress] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const current = history.find((e) => e.id === active);

    useEffect(() => {
        try {
            const rows = JSON.parse(localStorage.getItem(storageKey) || '[]');
            if (Array.isArray(rows)) setHistory(rows.filter((e) => e?.result?.report && e.input?.idea));
        } catch {
            setNotice('Browser history is unavailable. Download reports to keep them.');
        }
        fetch('/api/status')
            .then((r) => r.json())
            .then((s) => setReady(s.ready))
            .catch(() => setError('Cannot reach the local server. Start it with npm run web.'));
    }, []);

    function persist(rows: Entry[]) {
        setHistory(rows);
        try {
            localStorage.setItem(storageKey, JSON.stringify(rows));
            setNotice('');
        } catch {
            setNotice('Storage is full or disabled. Changes are temporary. Download the report to keep it.');
        }
    }
    function open(entry?: Entry) {
        setActive(entry?.id || '');
        setInput(entry?.input || blank);
        setError('');
        window.scrollTo(0, 0);
    }
    async function run(mode: 'demo' | 'live', params: Input = input) {
        if (progress) return;
        setProgress('Starting research…');
        setError('');
        try {
            const response = await fetch('/api/research', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(mode === 'demo' ? { mode } : { mode, input: params }),
            });
            if (!response.ok) throw new Error((await response.json()).error);
            const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
            let buffer = '';
            while (true) {
                const { value, done } = await reader.read();
                if (done) throw new Error('The connection closed before the report arrived.');
                buffer += value;
                const events = buffer.split('\n');
                buffer = events.pop()!;
                for (const line of events) {
                    const { step, input, result, error } = JSON.parse(line);
                    if (error) throw new Error(error);
                    if (step) setProgress(step.stepNumber + ' / 7 · ' + step.stepName);
                    if (!result) continue;
                    if (!result.success) throw new Error(result.message);
                    const entry = { id: crypto.randomUUID(), input, result, saved: false };
                    persist([entry, ...history]);
                    setSavedOnly(false);
                    open(entry);
                    return;
                }
            }
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Research failed. Try again.');
        } finally {
            setProgress('');
        }
    }
    const items = history.filter((e) => !savedOnly || e.saved);
    return (
        <main className="gf dashboard">
            <nav>
                <div className="brand">
                    <Radar size={28} />
                    GapFinder
                </div>
                <button disabled={!!progress} onClick={() => open()}>
                    <Plus size={16} />
                    New research
                </button>
                <div className="filters">
                    <button aria-pressed={!savedOnly} onClick={() => setSavedOnly(false)}>
                        History
                    </button>
                    <button aria-pressed={savedOnly} onClick={() => setSavedOnly(true)}>
                        Saved
                    </button>
                </div>
                <div className="entries">
                    {items.map((e) => (
                        <button
                            className={active === e.id ? 'selected' : ''}
                            key={e.id}
                            disabled={!!progress}
                            onClick={() => open(e)}
                        >
                            <span>
                                {e.saved && '★ '}
                                {e.result.report?.title}
                            </span>
                            <small>
                                {e.result.mode} · {new Date(e.result.generatedAt!).toLocaleString()}
                            </small>
                        </button>
                    ))}
                    {!items.length && (
                        <p>
                            {savedOnly ? 'Save a report to pin it here.' : 'Your reports will appear here.'}
                        </p>
                    )}
                </div>
                <small>History and saved projects stay in this browser.</small>
            </nav>
            <div className="workspace">
                {notice && <p role="alert">{notice}</p>}
                {error && <p role="alert">{error}</p>}
                {progress && (
                    <div className="running" role="status">
                        {progress}
                        <progress />
                    </div>
                )}
                {!current ? (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            run('live');
                        }}
                    >
                        <div className="eyebrow">COMPETITIVE RESEARCH</div>
                        <h1>Where does your idea fit?</h1>
                        <p>Compare products, check their sources and find opportunities to test.</p>
                        <label>
                            Product idea
                            <textarea
                                required
                                minLength={1}
                                maxLength={2000}
                                value={input.idea}
                                onChange={(e) => setInput({ ...input, idea: e.target.value })}
                                placeholder="An interview coach that works on slow mobile connections…"
                            />
                        </label>
                        <div className="fields">
                            {(
                                [
                                    ['industry', 'Industry', 'Education'],
                                    ['geography', 'Region', 'India'],
                                    ['targetAudience', 'Audience', 'College students'],
                                ] as const
                            ).map(([key, label, hint]) => (
                                <label key={key}>
                                    {label}
                                    <input
                                        maxLength={150}
                                        value={input[key] || ''}
                                        placeholder={hint}
                                        onChange={(e) => setInput({ ...input, [key]: e.target.value })}
                                    />
                                </label>
                            ))}
                        </div>
                        <div className="actions">
                            <button className="primary" disabled={!ready || !!progress || !input.idea.trim()}>
                                Run research
                                <ArrowRight size={17} />
                            </button>
                            <button type="button" disabled={!!progress} onClick={() => run('demo')}>
                                <PlayCircle size={17} />
                                Try sample report
                            </button>
                        </div>
                        <small>
                            {ready
                                ? 'Live runs send research data to Gemini and search terms to Tavily.'
                                : 'For live research, add GEMINI_API_KEY and TAVILY_API_KEY to .env and restart.'}{' '}
                            The sample always uses fictional interview tools.
                        </small>
                    </form>
                ) : (
                    <>
                        <div className="actions toolbar">
                            <button
                                onClick={() =>
                                    persist(
                                        history.map((e) => (e === current ? { ...e, saved: !e.saved } : e)),
                                    )
                                }
                            >
                                <Bookmark size={16} />
                                {current.saved ? 'Unsave' : 'Save project'}
                            </button>
                            <button onClick={() => download(current)}>
                                <Download size={16} />
                                JSON
                            </button>
                            <button onClick={() => window.print()}>
                                <Printer size={16} />
                                Print / PDF
                            </button>
                            <button
                                disabled={!!progress || (current.result.mode === 'live' && !ready)}
                                onClick={() => run(current.result.mode!, current.input)}
                            >
                                <Repeat size={16} />
                                Run again
                            </button>
                            <button
                                disabled={!!progress}
                                onClick={() => {
                                    setActive('');
                                    setError('');
                                }}
                            >
                                Edit idea
                            </button>
                            <button
                                aria-label="Delete report"
                                disabled={!!progress}
                                onClick={() => {
                                    if (confirm('Delete this report from this browser?')) {
                                        persist(history.filter((e) => e !== current));
                                        open();
                                    }
                                }}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                        <p className="original">{current.input.idea}</p>
                        <Report data={current.result} />
                    </>
                )}
            </div>
        </main>
    );
}
