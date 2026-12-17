import React, { useState, useMemo, useEffect } from "react";
import {
  Shuffle,
  Copy,
  Check,
  RotateCcw,
  Users,
  Trophy,
  Lock,
  ArrowLeft,
  Trash2,
  Printer,
} from "lucide-react";

const STORAGE_KEY = "padel_saved_draw_v1";

// Replace these arrays with your real player names
const GROUP_A1 = [
  "Tois",
  "Allan",
  "Louis",
  "Davut",
  "Paul C",
  "Memnos",
  "Kevin",
  "Oliver",
  "Chris L",
  "Danijela",
  "Adam",
];

const GROUP_B1 = [
  "Warran",
  "Ashni",
  "Quoc",
  "Nicola",
  "Samir",
  "Arnis",
  "Lesley",
  "Ahmed",
  "Vaida",
  "Elita",
];

const GROUP_A2 = [
  "Nicholas",
  "Marios",
  "Kristy",
  "Pilar",
  "Anitak",
  "Hasan Er",
  "Chris D",
  "Liam",
  "Darran",
  "Neil M",
];

const GROUP_B2 = [
  "Simon E",
  "Katrina",
  "Zaki",
  "Danny L",
  "Richard",
  "Sandra M",
  "Laura",
  "Moty",
  "Egle",
  "Dik",
  "Goisa",
];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function parseList(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function pairLists(firstList, secondList, shuffleBoth, pairOffset = 0) {
  const poolFirst = shuffleBoth ? shuffleArray(firstList) : [...firstList];
  const poolSecond = shuffleArray(secondList);
  const total = Math.min(poolFirst.length, poolSecond.length);

  return Array.from({ length: total }, (_, i) => ({
    id: i + 1 + pairOffset,
    playerA: poolFirst[i],
    playerB: poolSecond[i],
  }));
}

export default function App() {
  const [a1Text, setA1Text] = useState(GROUP_A1.join("\n"));
  const [b2Text, setB2Text] = useState(GROUP_B2.join("\n"));
  const [a2Text, setA2Text] = useState(GROUP_A2.join("\n"));
  const [b1Text, setB1Text] = useState(GROUP_B1.join("\n"));

  const [pairsA1B2, setPairsA1B2] = useState([]);
  const [pairsA2B1, setPairsA2B1] = useState([]);
  const [shuffleBoth, setShuffleBoth] = useState(true);
  const [copied, setCopied] = useState(false);

  // Saved draw state (persisted in localStorage)
  const [savedDraw, setSavedDraw] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [view, setView] = useState(() => (savedDraw ? "saved" : "draw"));

  useEffect(() => {
    try {
      if (savedDraw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(savedDraw));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [savedDraw]);

  const listA1 = useMemo(() => parseList(a1Text), [a1Text]);
  const listB2 = useMemo(() => parseList(b2Text), [b2Text]);
  const listA2 = useMemo(() => parseList(a2Text), [a2Text]);
  const listB1 = useMemo(() => parseList(b1Text), [b1Text]);

  const totalPlayers = listA1.length + listB2.length + listA2.length + listB1.length;

  const handleDraw = () => {
    const draw1 = pairLists(listA1, listB2, shuffleBoth, 0);
    const draw2 = pairLists(listA2, listB1, shuffleBoth, draw1.length);
    setPairsA1B2(draw1);
    setPairsA2B1(draw2);
    setCopied(false);
  };

  const handleSaveAndOpen = () => {
    const drawData = {
      savedAt: new Date().toLocaleString(),
      pairsA1B2,
      pairsA2B1,
    };
    setSavedDraw(drawData);
    setCopied(false);
    setView("saved");
  };

  const handleDeleteSaved = () => {
    if (window.confirm("Delete the saved pairs list? You cannot undo this.")) {
      setSavedDraw(null);
      setView("draw");
    }
  };

  const handleReset = () => {
    setA1Text(GROUP_A1.join("\n"));
    setB2Text(GROUP_B2.join("\n"));
    setA2Text(GROUP_A2.join("\n"));
    setB1Text(GROUP_B1.join("\n"));
    setPairsA1B2([]);
    setPairsA2B1([]);
    setCopied(false);
  };

  const handleCopy = async (draw1, draw2) => {
    if (draw1.length === 0 && draw2.length === 0) return;

    const formatSection = (title, pairs) => {
      const lines = pairs.map((p) => `Pair ${p.id}. ${p.playerA} & ${p.playerB}`);
      return `*${title} (${pairs.length} Pairs)*\n${lines.join("\n")}`;
    };

    const output = [
      `🎾 *PADEL PAIR DRAW*`,
      "",
      formatSection("Group A1 × Group B2", draw1),
      "",
      formatSection("Group A2 × Group B1", draw2),
    ].join("\n");

    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasResults = pairsA1B2.length > 0 || pairsA2B1.length > 0;
  const mismatch1 = Math.abs(listA1.length - listB2.length);
  const mismatch2 = Math.abs(listA2.length - listB1.length);

  // SAVED PAIRS PAGE
  if (view === "saved" && savedDraw) {
    const totalSavedPairs = savedDraw.pairsA1B2.length + savedDraw.pairsA2B1.length;

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-4 md:p-8 print:bg-white print:p-0">
        <div className="mx-auto max-w-6xl space-y-6">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-blue-800/60 pb-5 print:border-slate-300">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime-400 text-slate-950 shadow-lg shadow-lime-400/20">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white print:text-slate-900">
                  Official Saved Pairs
                </h1>
                <p className="text-sm text-blue-200/80 print:text-slate-600">
                  {totalSavedPairs} pairs locked • Saved {savedDraw.savedAt}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button
                onClick={() => setView("draw")}
                className="inline-flex items-center gap-2 rounded-lg border border-blue-700/70 bg-blue-900/40 px-3.5 py-2 text-sm font-medium text-blue-100 transition hover:bg-blue-800/60"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Draw
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg border border-blue-700/70 bg-blue-900/40 px-3.5 py-2 text-sm font-medium text-blue-100 transition hover:bg-blue-800/60"
              >
                <Printer className="h-4 w-4" />
                Print
              </button>
              <button
                onClick={() => handleCopy(savedDraw.pairsA1B2, savedDraw.pairsA2B1)}
                className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-lime-300"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy for WhatsApp
                  </>
                )}
              </button>
              <button
                onClick={handleDeleteSaved}
                title="Delete saved draw"
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm font-medium text-red-200 transition hover:bg-red-900/50"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>
            </div>
          </header>

          <div className="space-y-8">
            <ResultsSection
              title="Group A1 × Group B2"
              pairs={savedDraw.pairsA1B2}
              badgeColor="bg-lime-200 text-slate-900"
            />
            <ResultsSection
              title="Group A2 × Group B1"
              pairs={savedDraw.pairsA2B1}
              badgeColor="bg-sky-200 text-slate-900"
            />
          </div>
        </div>
      </div>
    );
  }

  // DRAW PAGE
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-blue-800/60 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-lime-400 text-slate-950 shadow-lg shadow-lime-400/20">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                Padel Pair Draw
              </h1>
              <p className="text-sm text-blue-200/80">
                A1 × B2 &amp; A2 × B1 • {totalPlayers} total players
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start">
            {savedDraw && (
              <button
                onClick={() => setView("saved")}
                className="inline-flex items-center gap-2 rounded-lg border border-lime-400/50 bg-lime-400/10 px-3.5 py-2 text-sm font-semibold text-lime-300 transition hover:bg-lime-400/20"
              >
                <Lock className="h-4 w-4" />
                View Saved Pairs
              </button>
            )}
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-700/70 bg-blue-900/40 px-3.5 py-2 text-sm font-medium text-blue-100 transition hover:bg-blue-800/60"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Lists
            </button>
          </div>
        </header>

        {/* Bracket 1: A1 x B2 */}
        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-lime-300">
            Draw 1: Group A1 × Group B2
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <ListBox
              label="Group A1"
              count={listA1.length}
              value={a1Text}
              onChange={setA1Text}
              accent="text-lime-300"
            />
            <ListBox
              label="Group B2"
              count={listB2.length}
              value={b2Text}
              onChange={setB2Text}
              accent="text-sky-300"
            />
          </div>
        </div>

        {/* Bracket 2: A2 x B1 */}
        <div className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-sky-300">
            Draw 2: Group A2 × Group B1
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <ListBox
              label="Group A2"
              count={listA2.length}
              value={a2Text}
              onChange={setA2Text}
              accent="text-lime-300"
            />
            <ListBox
              label="Group B1"
              count={listB1.length}
              value={b1Text}
              onChange={setB1Text}
              accent="text-sky-300"
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-800/60 bg-slate-900/50 p-4">
          <div className="flex flex-wrap items-center gap-5 text-sm text-blue-100">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={shuffleBoth}
                onChange={(e) => setShuffleBoth(e.target.checked)}
                className="h-4 w-4 accent-lime-400"
              />
              Shuffle both lists
            </label>
            {(mismatch1 > 0 || mismatch2 > 0) && (
              <span className="text-xs font-medium text-amber-300">
                ⚠️ Uneven list sizes in{" "}
                {mismatch1 > 0 && mismatch2 > 0
                  ? "both draws"
                  : mismatch1 > 0
                  ? "A1 × B2"
                  : "A2 × B1"}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hasResults && (
              <>
                <button
                  onClick={() => handleCopy(pairsA1B2, pairsA2B1)}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-700 bg-blue-900/50 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-lime-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy for WhatsApp
                    </>
                  )}
                </button>
                <button
                  onClick={handleSaveAndOpen}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-400/20 transition hover:bg-emerald-300"
                >
                  <Lock className="h-4 w-4" />
                  Save &amp; Lock Pairs
                </button>
              </>
            )}
            <button
              onClick={handleDraw}
              className="inline-flex items-center gap-2 rounded-xl bg-lime-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-lime-400/20 transition hover:bg-lime-300"
            >
              <Shuffle className="h-4 w-4" />
              {hasResults ? "Redraw All Pairs" : "Draw All Pairs"}
            </button>
          </div>
        </div>

        {/* Results */}
        {hasResults && (
          <div className="space-y-8">
            <ResultsSection
              title="Group A1 × Group B2"
              pairs={pairsA1B2}
              badgeColor="bg-lime-200 text-slate-900"
            />
            <ResultsSection
              title="Group A2 × Group B1"
              pairs={pairsA2B1}
              badgeColor="bg-sky-200 text-slate-900"
            />
          </div>
        )}
      </div>
    </div>
  );
}

function ListBox({ label, count, value, onChange, accent }) {
  return (
    <div className="rounded-2xl border border-blue-800/60 bg-slate-900/60 p-4 backdrop-blur">
      <div className="mb-2 flex items-center justify-between">
        <label className={`flex items-center gap-2 text-sm font-semibold ${accent}`}>
          <Users className="h-4 w-4" />
          {label}
        </label>
        <span className="rounded-full bg-blue-900/80 px-2.5 py-0.5 text-xs font-medium text-blue-200">
          {count} players
        </span>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={6}
        placeholder="One player per line..."
        className="w-full rounded-xl border border-blue-800/70 bg-slate-950/70 p-3 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none focus:ring-1 focus:ring-lime-400"
      />
    </div>
  );
}

function ResultsSection({ title, pairs, badgeColor }) {
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold text-white print:text-slate-900">
        {title} ({pairs.length} Pairs)
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {pairs.map((pair, idx) => (
          <div
            key={`${title}-${pair.id}-${pair.playerA}-${pair.playerB}`}
            style={{ animationDelay: `${idx * 25}ms` }}
            className="animate-fade-in-up opacity-0 rounded-xl bg-white p-4 text-slate-900 shadow-md print:opacity-100 print:border print:border-slate-300 print:shadow-none"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeColor}`}>
                Pair #{pair.id}
              </span>
            </div>
            <div className="flex flex-col gap-1 text-sm font-semibold">
              <span className="truncate">{pair.playerA}</span>
              <span className="text-xs font-medium text-slate-400">&amp;</span>
              <span className="truncate">{pair.playerB}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}