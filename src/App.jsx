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
  Download,
  UserPlus,
} from "lucide-react";

const STORAGE_KEY = "padel_saved_draw_v2";

// Format: "Name" or "Name, M" / "Name, F" (also accepts "(M)" / "(F)")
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
  "Danijela, F",
  "Adam",
];

const GROUP_B1 = [
  "Warran",
  "Ashni",
  "Quoc",
  "Liam",
  "Samir",
  "Arnis",
  "Lesley, F",
  "Ahmed",
  "Vaida, F",
  "Elita, F",
];

const GROUP_A2 = [
  "Nicholas",
  "Marios",
  "Kristy, F",
  "Pilar, F",
  "Anitak, F",
  "Hasan Er",
  "Chris D",
  "Naomi, F",
  "Darren",
  "Neil M",
];

const GROUP_B2 = [
  "Simon E",
  "Katrina, F",
  "Zaki",
  "Danny L",
  "Richard",
  "Sandra M, F",
  "Laura, F",
  "Moty",
  "Egle, F",
  "Dik, F",
  "Goisa, F",
];

const EXTRA_MALE = [];
const EXTRA_FEMALE = [];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Parses "Name, M", "Name, F", "Name (M)", "Name (F)" -> { name, gender }
function parseList(text, defaultGender = null) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(.*?)(?:,\s*|\s*\()(m|f|male|female)\)?$/i);
      if (match) {
        return {
          name: match[1].trim(),
          gender: match[2].toLowerCase().startsWith("f") ? "F" : "M",
        };
      }
      return { name: line, gender: defaultGender };
    });
}

function pairLists(firstList, secondList, shuffleBoth, pairOffset = 0, mode = "mixed") {
  const poolA = shuffleBoth ? shuffleArray(firstList) : [...firstList];
  const poolB = shuffleArray(secondList);
  const usedB = new Set();
  const pairs = [];

  if (mode === "any") {
    const unmatchedA = [];
    for (const pA of poolA) {
      const matchIdx = poolB.findIndex((pB, idx) => {
        if (usedB.has(idx)) return false;
        if (pA.gender === "F" && pB.gender === "F") return false;
        return true;
      });

      if (matchIdx !== -1) {
        usedB.add(matchIdx);
        pairs.push({
          id: pairs.length + 1 + pairOffset,
          playerA: pA,
          playerB: poolB[matchIdx],
        });
      } else {
        unmatchedA.push(pA);
      }
    }
    const unmatchedB = poolB.filter((_, idx) => !usedB.has(idx));
    return resolveUnmatchedFemales(pairs, [...unmatchedA, ...unmatchedB], pairOffset);
  }

  // Pass 1: Strict gender matching ("mixed" => M x F, "same" => M x M / F x F)
  const leftoverA = [];
  for (const pA of poolA) {
    const targetGender =
      mode === "mixed"
        ? pA.gender === "M"
          ? "F"
          : pA.gender === "F"
          ? "M"
          : null
        : pA.gender;

    const matchIdx = targetGender
      ? poolB.findIndex((pB, idx) => !usedB.has(idx) && pB.gender === targetGender)
      : -1;

    if (matchIdx !== -1) {
      usedB.add(matchIdx);
      pairs.push({
        id: pairs.length + 1 + pairOffset,
        playerA: pA,
        playerB: poolB[matchIdx],
      });
    } else {
      leftoverA.push(pA);
    }
  }

  // Pass 2: Pair remaining players, strictly blocking F x F in "mixed" mode
  const leftoverB = poolB.filter((_, idx) => !usedB.has(idx));
  const usedLeftB = new Set();
  const unmatchedA = [];

  for (const pA of leftoverA) {
    const matchIdx = leftoverB.findIndex((pB, idx) => {
      if (usedLeftB.has(idx)) return false;
      if (mode === "mixed" && pA.gender === "F" && pB.gender === "F") {
        return false;
      }
      return true;
    });

    if (matchIdx !== -1) {
      usedLeftB.add(matchIdx);
      pairs.push({
        id: pairs.length + 1 + pairOffset,
        playerA: pA,
        playerB: leftoverB[matchIdx],
      });
    } else {
      unmatchedA.push(pA);
    }
  }

  const unmatchedB = leftoverB.filter((_, idx) => !usedLeftB.has(idx));
  const allUnmatched = [...unmatchedA, ...unmatchedB];

  // Pass 3: Split non-female pairs (e.g., M x M) so unmatched F players get paired
  if (mode === "mixed") {
    return resolveUnmatchedFemales(pairs, allUnmatched, pairOffset);
  }

  return { pairs, unmatched: allUnmatched };
}

// Helper: splits an existing non-female pair (M x M or untagged) to absorb unmatched F players
function resolveUnmatchedFemales(pairs, unmatched, pairOffset = 0) {
  const remainingUnmatched = [];
  const unmatchedFemales = unmatched.filter((p) => p.gender === "F");
  const others = unmatched.filter((p) => p.gender !== "F");

  for (let i = 0; i < unmatchedFemales.length; i++) {
    const fPlayer = unmatchedFemales[i];

    // If there is another unmatched non-female player, pair them directly
    if (others.length > 0) {
      const partner = others.shift();
      pairs.push({
        id: pairs.length + 1 + pairOffset,
        playerA: fPlayer,
        playerB: partner,
      });
      continue;
    }

    // Otherwise, find a pair where NEITHER player is female (e.g. M x M) and split it
    const splitIdx = pairs.findIndex(
      (pair) => pair.playerA.gender !== "F" && pair.playerB.gender !== "F"
    );

    if (splitIdx !== -1) {
      const [removedPair] = pairs.splice(splitIdx, 1);
      // Pair the unmatched female with playerA, and free playerB for the next unmatched female
      pairs.push({
        id: pairs.length + 1 + pairOffset,
        playerA: fPlayer,
        playerB: removedPair.playerA,
      });
      others.push(removedPair.playerB);
    } else {
      remainingUnmatched.push(fPlayer);
    }
  }

  // Re-number IDs cleanly
  const renumbered = pairs.map((pair, idx) => ({
    ...pair,
    id: idx + 1 + pairOffset,
  }));

  return {
    pairs: renumbered,
    unmatched: [...remainingUnmatched, ...others],
  };
}

export default function App() {
  const [a1Text, setA1Text] = useState(GROUP_A1.join("\n"));
  const [b2Text, setB2Text] = useState(GROUP_B2.join("\n"));
  const [a2Text, setA2Text] = useState(GROUP_A2.join("\n"));
  const [b1Text, setB1Text] = useState(GROUP_B1.join("\n"));
  const [extraMaleText, setExtraMaleText] = useState(EXTRA_MALE.join("\n"));
  const [extraFemaleText, setExtraFemaleText] = useState(EXTRA_FEMALE.join("\n"));

  const [pairsA1B2, setPairsA1B2] = useState([]);
  const [pairsA2B1, setPairsA2B1] = useState([]);
  const [pairsExtra, setPairsExtra] = useState([]);
  const [unmatchedPlayers, setUnmatchedPlayers] = useState([]);

  const [shuffleBoth, setShuffleBoth] = useState(true);
  const [pairMode, setPairMode] = useState("mixed"); // "any" | "mixed" | "same"
  const [copied, setCopied] = useState(false);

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
  const listExtraM = useMemo(() => parseList(extraMaleText, "M"), [extraMaleText]);
  const listExtraF = useMemo(() => parseList(extraFemaleText, "F"), [extraFemaleText]);

  const totalPlayers =
    listA1.length +
    listB2.length +
    listA2.length +
    listB1.length +
    listExtraM.length +
    listExtraF.length;

  const handleDraw = () => {
    const res1 = pairLists(listA1, listB2, shuffleBoth, 0, pairMode);
    const res2 = pairLists(listA2, listB1, shuffleBoth, res1.pairs.length, pairMode);
    const resExtra = pairLists(
      listExtraM,
      listExtraF,
      shuffleBoth,
      res1.pairs.length + res2.pairs.length,
      "mixed" // Keeps Extra M x F strict as well
    );

    setPairsA1B2(res1.pairs);
    setPairsA2B1(res2.pairs);
    setPairsExtra(resExtra.pairs);
    setUnmatchedPlayers([...res1.unmatched, ...res2.unmatched, ...resExtra.unmatched]);
    setCopied(false);
  };

  const handleSaveAndOpen = () => {
    const drawData = {
      savedAt: new Date().toLocaleString(),
      pairsA1B2,
      pairsA2B1,
      pairsExtra,
      unmatchedPlayers,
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
    setExtraMaleText(EXTRA_MALE.join("\n"));
    setExtraFemaleText(EXTRA_FEMALE.join("\n"));
    setPairsA1B2([]);
    setPairsA2B1([]);
    setPairsExtra([]);
    setUnmatchedPlayers([]);
    setCopied(false);
  };

  const handleExport = () => {
    const tournamentData = {
      appName: "PadelMix",
      version: "2.0",
      exportDate: new Date().toISOString(),
      pairMode,
      groups: {
        A1: listA1,
        B2: listB2,
        A2: listA2,
        B1: listB1,
        ExtraMale: listExtraM,
        ExtraFemale: listExtraF,
      },
      currentPairs: {
        pairsA1B2,
        pairsA2B1,
        pairsExtra,
        unmatchedPlayers,
      },
      savedDraw: savedDraw || null,
    };

    const dataString = JSON.stringify(tournamentData, null, 2);
    const blob = new Blob([dataString], { type: "application/octet-stream" });
    const downloadLink = document.createElement("a");
    downloadLink.href = URL.createObjectURL(blob);

    const timestamp = new Date().toISOString().slice(0, 10);
    downloadLink.download = `padelmix-tournament-${timestamp}.rsbkp`;

    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(downloadLink.href);
  };

  const formatPlayerText = (p) => (p.gender ? `${p.name} (${p.gender})` : p.name);

  const handleCopy = async (draw1, draw2, drawExtra = []) => {
    if (draw1.length === 0 && draw2.length === 0 && drawExtra.length === 0) return;

    const formatSection = (title, pairs) => {
      const lines = pairs.map(
        (p) => `Pair ${p.id}. ${formatPlayerText(p.playerA)} & ${formatPlayerText(p.playerB)}`
      );
      return `*${title} (${pairs.length} Pairs)*\n${lines.join("\n")}`;
    };

    const sections = [`🎾 *PADEL PAIR DRAW*`, ""];
    if (draw1.length > 0) sections.push(formatSection("Group A1 × Group B2", draw1), "");
    if (draw2.length > 0) sections.push(formatSection("Group A2 × Group B1", draw2), "");
    if (drawExtra.length > 0) sections.push(formatSection("Extra Group (M × F)", drawExtra));

    await navigator.clipboard.writeText(sections.join("\n").trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasResults = pairsA1B2.length > 0 || pairsA2B1.length > 0 || pairsExtra.length > 0;
  const mismatch1 = Math.abs(listA1.length - listB2.length);
  const mismatch2 = Math.abs(listA2.length - listB1.length);
  const mismatchExtra = Math.abs(listExtraM.length - listExtraF.length);

  // SAVED PAIRS PAGE
  if (view === "saved" && savedDraw) {
    const savedExtra = savedDraw.pairsExtra || [];
    const savedUnmatched = savedDraw.unmatchedPlayers || [];
    const totalSavedPairs =
      savedDraw.pairsA1B2.length + savedDraw.pairsA2B1.length + savedExtra.length;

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
                onClick={() =>
                  handleCopy(savedDraw.pairsA1B2, savedDraw.pairsA2B1, savedExtra)
                }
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
            {savedExtra.length > 0 && (
              <ResultsSection
                title="Extra Group (Male × Female)"
                pairs={savedExtra}
                badgeColor="bg-fuchsia-200 text-slate-900"
              />
            )}
            {savedUnmatched.length > 0 && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-200 print:border-amber-400 print:bg-amber-50 print:text-amber-900">
                <p className="font-semibold mb-1">
                  ⚠️ Unmatched Players ({savedUnmatched.length}) — avoided F × F pairing:
                </p>
                <p>
                  {savedUnmatched
                    .map((p) => (p.gender ? `${p.name} (${p.gender})` : p.name))
                    .join(", ")}
                </p>
              </div>
            )}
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
                A1 × B2, A2 × B1 &amp; Extras • {totalPlayers} total players
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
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

        <p className="text-xs text-blue-200/70">
          Tip: Tag players with <code className="rounded bg-blue-900/60 px-1.5 py-0.5 text-lime-300">, M</code> or{" "}
          <code className="rounded bg-blue-900/60 px-1.5 py-0.5 text-pink-300">, F</code> (e.g.{" "}
          <em>Alex, M</em> or <em>Katrina, F</em>) to enable Mixed or Same-Gender pairing.
        </p>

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

        {/* Additional Group: Extra Male / Female */}
        <div className="space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-fuchsia-300">
            <UserPlus className="h-4 w-4" />
            Additional Group: Extra Players (Male × Female)
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <ListBox
              label="Extra Male Players (M)"
              count={listExtraM.length}
              value={extraMaleText}
              onChange={setExtraMaleText}
              accent="text-blue-300"
              rows={4}
              placeholder="One male player per line..."
            />
            <ListBox
              label="Extra Female Players (F)"
              count={listExtraF.length}
              value={extraFemaleText}
              onChange={setExtraFemaleText}
              accent="text-pink-300"
              rows={4}
              placeholder="One female player per line..."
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

            <label className="flex items-center gap-2">
              <span className="text-blue-200/80">Mode:</span>
              <select
                value={pairMode}
                onChange={(e) => setPairMode(e.target.value)}
                className="rounded-lg border border-blue-700 bg-slate-950 px-2.5 py-1.5 text-sm text-white focus:border-lime-400 focus:outline-none"
              >
                <option value="any">Any (Random)</option>
                <option value="mixed">Mixed (M × F)</option>
                <option value="same">Same Gender (M×M / F×F)</option>
              </select>
            </label>

            {(mismatch1 > 0 ||
              mismatch2 > 0 ||
              (listExtraM.length > 0 && listExtraF.length > 0 && mismatchExtra > 0)) && (
              <span className="text-xs font-medium text-amber-300">
                ⚠️ Uneven list sizes detected
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hasResults && (
              <>
                <button
                  onClick={() => handleCopy(pairsA1B2, pairsA2B1, pairsExtra)}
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
            {pairsExtra.length > 0 && (
              <ResultsSection
                title="Extra Group (Male × Female)"
                pairs={pairsExtra}
                badgeColor="bg-fuchsia-200 text-slate-900"
              />
            )}
            {unmatchedPlayers.length > 0 && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-200">
                <p className="font-semibold mb-1">
                  ⚠️ Unmatched Players ({unmatchedPlayers.length}) — avoided F × F pairing:
                </p>
                <p>
                  {unmatchedPlayers
                    .map((p) => (p.gender ? `${p.name} (${p.gender})` : p.name))
                    .join(", ")}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ListBox({
  label,
  count,
  value,
  onChange,
  accent,
  rows = 6,
  placeholder = "One player per line (optional: Name, M or Name, F)...",
}) {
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
        rows={rows}
        placeholder={placeholder}
        className="w-full rounded-xl border border-blue-800/70 bg-slate-950/70 p-3 text-sm text-slate-100 placeholder-slate-500 focus:border-lime-400 focus:outline-none focus:ring-1 focus:ring-lime-400"
      />
    </div>
  );
}

function GenderBadge({ gender }) {
  if (!gender) return null;
  const styles =
    gender === "F"
      ? "bg-pink-100 text-pink-700 border-pink-200"
      : "bg-blue-100 text-blue-700 border-blue-200";
  return (
    <span className={`ml-1.5 inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold ${styles}`}>
      {gender}
    </span>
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
            key={`${title}-${pair.id}-${pair.playerA.name}-${pair.playerB.name}`}
            style={{ animationDelay: `${idx * 25}ms` }}
            className="animate-fade-in-up opacity-0 rounded-xl bg-white p-4 text-slate-900 shadow-md print:opacity-100 print:border print:border-slate-300 print:shadow-none"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeColor}`}>
                Pair #{pair.id}
              </span>
            </div>
            <div className="flex flex-col gap-1 text-sm font-semibold">
              <div className="flex items-center truncate">
                <span className="truncate">{pair.playerA.name}</span>
                <GenderBadge gender={pair.playerA.gender} />
              </div>
              <span className="text-xs font-medium text-slate-400">&amp;</span>
              <div className="flex items-center truncate">
                <span className="truncate">{pair.playerB.name}</span>
                <GenderBadge gender={pair.playerB.gender} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}