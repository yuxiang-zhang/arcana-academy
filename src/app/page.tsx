"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { ShieldAlert, Sparkles, Send, Clock, BookOpen, Skull, Volume2, VolumeX, Users } from "lucide-react";
import Image from "next/image";
import { startMusic, changeMood, stopMusic, getIsPlaying } from "@/lib/music";

type Confidant = "Kaelen" | "Elara" | "Jax";

interface Memory {
  day: number;
  timeSlot: number;
  interaction: string;
}

interface TribunalState {
  headmaster_dialogue: string;
  confidant_1_reaction: string; // Kaelen
  confidant_2_reaction: string; // Elara
  confidant_3_reaction: string; // Jax
  trial_status: string;
}

const CONFIDANTS: Record<Confidant, { name: string; title: string; color: string; portrait: string }> = {
  Kaelen: { name: "Kaelen", title: "The Chariot", color: "text-red-500", portrait: "/kaelen.png" },
  Elara: { name: "Elara", title: "The Priestess", color: "text-blue-500", portrait: "/elara.png" },
  Jax: { name: "Jax", title: "The Hermit", color: "text-emerald-500", portrait: "/jax.png" },
};

export default function Game() {
  // Helper to load from localStorage with fallback
  const load = <T,>(key: string, fallback: T): T => {
    if (typeof window === "undefined") return fallback;
    try {
      const saved = localStorage.getItem(`arcana_${key}`);
      return saved ? JSON.parse(saved) : fallback;
    } catch { return fallback; }
  };

  const [currentDay, setCurrentDay] = useState(() => load("currentDay", 1));
  const [timeSlot, setTimeSlot] = useState(() => load("timeSlot", 1));
  const [bondScores, setBondScores] = useState<Record<Confidant, number>>(() => load("bondScores", { Kaelen: 0, Elara: 0, Jax: 0 }));
  const [lastEvaluation, setLastEvaluation] = useState<{ reason: string; delta: number } | null>(null);

  // Convert continuous score (0-100) to rank (1-3)
  const getRank = (score: number) => score >= 66 ? 3 : score >= 31 ? 2 : 1;
  // Derive rank-based bondLevels for compatibility
  const bondLevels: Record<Confidant, number> = {
    Kaelen: getRank(bondScores.Kaelen),
    Elara: getRank(bondScores.Elara),
    Jax: getRank(bondScores.Jax),
  };
  const [globalMemory, setGlobalMemory] = useState<Memory[]>(() => load("globalMemory", []));
  const [currentView, setCurrentView] = useState<"intro" | "hub" | "chat" | "tribunal">(() => load("currentView", "intro"));

  // Chat state — persistent per-confidant
  const [activeConfidant, setActiveConfidant] = useState<Confidant | null>(null);
  const [chatMessage, setChatMessage] = useState("");
  const [confidantHistories, setConfidantHistories] = useState<Record<Confidant, { sender: "player" | "npc" | "system"; text: string }[]>>(() => load("confidantHistories", { Kaelen: [], Elara: [], Jax: [] }));
  const [isTyping, setIsTyping] = useState(false);
  const [visitCount, setVisitCount] = useState<Record<Confidant, number>>(() => load("visitCount", { Kaelen: 0, Elara: 0, Jax: 0 }));
  const [suggestedTopics, setSuggestedTopics] = useState<string[]>([]);
  const [innerThought, setInnerThought] = useState("");
  const [bondNotification, setBondNotification] = useState<string | null>(null);

  // Tribunal state
  const [tribunalLog, setTribunalLog] = useState<any[]>(() => load("tribunalLog", []));
  const [tribunalInput, setTribunalInput] = useState("");
  const [trialStatus, setTrialStatus] = useState(() => load("trialStatus", "pre"));

  // Save to localStorage whenever state changes
  useEffect(() => {
    const state: Record<string, unknown> = { currentDay, timeSlot, bondScores, globalMemory, currentView, confidantHistories, visitCount, tribunalLog, trialStatus };
    Object.entries(state).forEach(([key, value]) => {
      try { localStorage.setItem(`arcana_${key}`, JSON.stringify(value)); } catch { }
    });
  }, [currentDay, timeSlot, bondScores, globalMemory, currentView, confidantHistories, visitCount, tribunalLog, trialStatus]);

  const resetGame = () => {
    if (!confirm("Start a new game? All progress will be lost.")) return;
    Object.keys(localStorage).filter(k => k.startsWith("arcana_")).forEach(k => localStorage.removeItem(k));
    window.location.reload();
  };
  const scrollRef = useRef<HTMLDivElement>(null);
  const [musicOn, setMusicOn] = useState(false);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [confidantHistories, tribunalLog, activeConfidant]);

  // Music mood changes based on current view
  useEffect(() => {
    if (!musicOn) return;
    if (currentView === "hub") changeMood("hub");
    else if (currentView === "chat") changeMood("chat");
    else if (currentView === "tribunal") changeMood("tribunal");
  }, [currentView, musicOn]);

  const toggleMusic = useCallback(() => {
    if (getIsPlaying()) {
      stopMusic();
      setMusicOn(false);
    } else {
      startMusic(currentView === "tribunal" ? "tribunal" : currentView === "chat" ? "chat" : "hub");
      setMusicOn(true);
    }
  }, [currentView]);

  const advanceTime = () => {
    if (timeSlot < 3) {
      setTimeSlot(timeSlot + 1);
    } else {
      if (currentDay < 5) {
        setCurrentDay(currentDay + 1);
        setTimeSlot(1);
      } else {
        setCurrentView("tribunal");
      }
    }
  };

  const startChat = async (c: Confidant) => {
    setActiveConfidant(c);
    setCurrentView("chat");
    setChatMessage("");
    setSuggestedTopics([]);
    setInnerThought("");
    setLastEvaluation(null);
    const newVisitCount = visitCount[c] + 1;
    setVisitCount(prev => ({ ...prev, [c]: newVisitCount }));

    // Add session marker
    const sessionMarker = { sender: "system" as const, text: `--- Day ${currentDay}, Slot ${timeSlot} (Visit #${newVisitCount}) ---` };
    const updatedHistory = [...confidantHistories[c], sessionMarker];
    setConfidantHistories(prev => ({ ...prev, [c]: updatedHistory }));

    // NPC opens the conversation proactively
    setIsTyping(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confidant: c,
          message: "",
          chatHistory: updatedHistory,
          currentDay,
          bondLevel: bondScores[c],
          visitNumber: newVisitCount,
        }),
      });
      const data = await res.json();
      const npcMsg = { sender: "npc" as const, text: data.response || "..." };
      setConfidantHistories(prev => ({ ...prev, [c]: [...prev[c], npcMsg] }));
      setSuggestedTopics(data.suggestedTopics || []);
      setInnerThought(data.innerThought || "");
    } catch (e) {
      console.error(e);
    }
    setIsTyping(false);
  };

  const sendChatMessage = async () => {
    if (!chatMessage.trim() || !activeConfidant) return;

    const userMsg = chatMessage;
    const playerMsg = { sender: "player" as const, text: userMsg };
    setConfidantHistories(prev => ({ ...prev, [activeConfidant]: [...prev[activeConfidant], playerMsg] }));
    setChatMessage("");
    setIsTyping(true);

    try {
      const currentHistory = [...confidantHistories[activeConfidant], playerMsg];
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confidant: activeConfidant,
          message: userMsg,
          chatHistory: currentHistory,
          currentDay,
          bondLevel: bondScores[activeConfidant],
          visitNumber: visitCount[activeConfidant],
        }),
      });
      const data = await res.json();

      const npcMsg = { sender: "npc" as const, text: data.response || "..." };
      setConfidantHistories(prev => ({ ...prev, [activeConfidant!]: [...prev[activeConfidant!], npcMsg] }));
      setSuggestedTopics(data.suggestedTopics || []);
      setInnerThought(data.innerThought || "");

      // Handle evaluation-based bond changes
      const evaluation = data.evaluation;
      const bondDelta = evaluation?.bondDelta || 0;
      if (bondDelta !== 0) {
        const oldScore = bondScores[activeConfidant];
        const newScore = Math.max(0, Math.min(100, oldScore + bondDelta * 5)); // Scale: each delta point = 5 bond points
        const oldRank = getRank(oldScore);
        const newRank = getRank(newScore);

        setBondScores((prev) => ({ ...prev, [activeConfidant]: newScore }));

        // Check for rank up
        if (newRank > oldRank) {
          const msg = newRank >= 3
            ? `✨ RANK UP! ${activeConfidant} — Rank ${newRank} MAX! Persona ability unlocked!`
            : `⬆️ Bond with ${activeConfidant} increased to Rank ${newRank}!`;
          setBondNotification(msg);
          setTimeout(() => setBondNotification(null), 4000);
          const bondMsg = { sender: "system" as const, text: msg };
          setConfidantHistories(prev => ({ ...prev, [activeConfidant!]: [...prev[activeConfidant!], bondMsg] }));
        }
      }
      setLastEvaluation(evaluation ? { reason: evaluation.reason, delta: bondDelta } : null);

      setGlobalMemory((prev) => [
        ...prev,
        {
          day: currentDay,
          timeSlot,
          interaction: `Player said to ${activeConfidant}: "${userMsg}". ${activeConfidant} replied: "${data.response}". Bond delta: ${bondDelta}. Reason: ${evaluation?.reason || 'N/A'}.`
        }
      ]);

      setIsTyping(false);
    } catch (e) {
      console.error(e);
      setIsTyping(false);
    }
  };

  const endChat = () => {
    advanceTime();
    setCurrentView("hub");
  };

  const [headmasterAccusation, setHeadmasterAccusation] = useState("");

  // Phase 1: Headmaster opens the accusation
  const startTribunal = async () => {
    setTrialStatus("accusation");
    setIsTyping(true);
    setTribunalLog([]);

    try {
      const res = await fetch("/api/tribunal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: "accusation",
          globalMemory,
          bondLevels,
        }),
      });
      const data = await res.json();
      const accusation = data.headmaster_accusation || "You stand accused.";
      setHeadmasterAccusation(accusation);
      setTribunalLog([{ type: "headmaster", text: accusation }]);
    } catch (e) {
      console.error(e);
      setTribunalLog([{ type: "headmaster", text: "You stand accused. Defend yourself." }]);
    }
    setIsTyping(false);
  };

  // Phase 2: Player submits defense → all testimonials + verdict
  const submitDefense = async () => {
    const defense = tribunalInput.trim();
    if (!defense && !confirm("Submit without saying anything? Silence can be used against you.")) return;

    setIsTyping(true);
    if (defense) {
      setTribunalLog(prev => [...prev, { type: "player", text: defense }]);
    }
    setTribunalInput("");

    try {
      const res = await fetch("/api/tribunal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: "verdict",
          globalMemory,
          bondLevels,
          playerDefense: defense,
          headmasterAccusation,
          confidantHistories,
        }),
      });
      const data = await res.json();

      // Display results sequentially
      setTribunalLog(prev => [
        ...prev,
        { type: "headmaster", text: data.headmaster_response },
        { type: "confidant", name: "Kaelen", text: data.kaelen_testimony },
        { type: "confidant", name: "Elara", text: data.elara_testimony },
        { type: "confidant", name: "Jax", text: data.jax_testimony },
        { type: "headmaster", text: data.headmaster_verdict },
      ]);

      setTrialStatus(data.trial_status === "player_won" ? "player_won" : "player_lost");
    } catch (e) {
      console.error(e);
    }
    setIsTyping(false);
  };

  // Computed: how far through the game are we?
  const totalSlots = 15; // 5 days × 3 slots
  const usedSlots = (currentDay - 1) * 3 + (timeSlot - 1);
  const progress = (usedSlots / totalSlots) * 100;
  const timeLabel = timeSlot === 1 ? "Morning" : timeSlot === 2 ? "Afternoon" : "Evening";

  // ============================================================================ //
  // INTRO VIEW
  // ============================================================================ //
  if (currentView === "intro") {
    return (
      <div className="min-h-screen bg-[#030303] text-neutral-100 flex flex-col items-center justify-center font-sans relative overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 z-0">
          <Image src="/academy-bg.png" alt="" fill className="object-cover opacity-5" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/95 to-[#030303]/80" />
        </div>

        <div className="z-10 max-w-lg px-8 space-y-8 text-center">
          {/* Title */}
          <div className="space-y-2 animate-fade-in-up">
            <h1 className="text-4xl font-black tracking-tight text-red-600 drop-shadow-[0_0_20px_rgba(220,38,38,0.4)]">
              ARCANA ACADEMY
            </h1>
            <div className="text-xs uppercase tracking-[0.3em] text-neutral-700">A Gemini Long-Context Experience</div>
          </div>

          {/* Narrative intro */}
          <div className="space-y-6 text-[15px] leading-relaxed text-neutral-400 animate-fade-in-up stagger-1">
            <p>
              The letter arrived without a return address. One line:
            </p>
            <p className="text-red-400/80 italic text-lg font-serif">
              &ldquo;You have been accepted to Arcana Academy. Do not attempt to decline.&rdquo;
            </p>
            <p>
              The island is fog-covered. The halls are cold. The Headmaster watches everything. And every student you meet seems to be hiding something.
            </p>
          </div>

          {/* Gameplay hints — subtle */}
          <div className="space-y-3 text-sm text-neutral-600 animate-fade-in-up stagger-2">
            <div className="flex items-center justify-center gap-3">
              <Clock size={14} className="text-neutral-700" />
              <span>You have <strong className="text-neutral-400">5 days</strong>. Three time slots each.</span>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Users size={14} className="text-neutral-700" />
              <span>Three students. Each one is hiding a secret.</span>
            </div>
            <div className="flex items-center justify-center gap-3">
              <ShieldAlert size={14} className="text-neutral-700" />
              <span>On Day 5, you face the <strong className="text-neutral-400">Tribunal</strong>. Only your bonds can save you.</span>
            </div>
          </div>

          <p className="text-xs text-neutral-700 italic animate-fade-in-up stagger-3">
            Every word is remembered. Every kindness — and every silence — has consequences.
          </p>

          {/* Begin button */}
          <button
            onClick={() => setCurrentView("hub")}
            className="mt-4 px-12 py-4 bg-red-900/40 text-white text-lg font-bold rounded-lg hover:bg-red-800/60 transition-all tracking-widest uppercase border border-red-800/40 hover:border-red-600/50 animate-fade-in-up stagger-3 hover:shadow-[0_0_30px_rgba(220,38,38,0.2)]"
          >
            Enter the Academy
          </button>
        </div>
      </div>
    );
  }

  // ============================================================================ //
  // HUB VIEW
  // ============================================================================ //
  if (currentView === "hub") {
    return (
      <div className="min-h-screen bg-[#050505] text-neutral-100 flex flex-col items-center font-sans relative">
        {/* Background */}
        <div className="absolute inset-0 z-0">
          <Image src="/academy-bg.png" alt="" fill className="object-cover opacity-10" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/90 to-[#050505]/60" />
        </div>

        {/* Top bar */}
        <div className="w-full z-10 px-6 py-4 flex justify-between items-center border-b border-neutral-800/50">
          <h1 className="text-2xl font-black tracking-tight text-red-600 drop-shadow-[0_0_10px_rgba(220,38,38,0.5)]">
            ARCANA ACADEMY
          </h1>
          <div className="flex items-center gap-4">
            <button onClick={toggleMusic} className="p-2 rounded-full hover:bg-neutral-800 transition-colors" title={musicOn ? "Mute" : "Play Music"}>
              {musicOn ? <Volume2 size={18} /> : <VolumeX size={18} className="text-neutral-600" />}
            </button>
            <button onClick={resetGame} className="text-xs text-neutral-600 hover:text-neutral-400 transition-colors">
              New Game
            </button>
          </div>
        </div>

        {/* Day/Time Header */}
        <div className="w-full max-w-2xl z-10 px-6 pt-6 space-y-3 animate-fade-in-up">
          <div className="flex justify-between items-end">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-neutral-600">Day {currentDay} of 5</div>
              <div className="text-3xl font-bold tracking-tight flex items-center gap-3">
                <Clock size={24} className="text-red-500" /> {timeLabel}
                <span className="text-sm font-normal text-neutral-500">— Slot {timeSlot}/3</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-neutral-600 mb-1">Story Progress</div>
              <div className="w-40 h-2 bg-neutral-800 rounded-full overflow-hidden">
                <div className="h-full time-progress rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Confidant Cards */}
        <div className="w-full max-w-2xl z-10 px-6 py-6 space-y-3">
          <h2 className="text-sm uppercase tracking-[0.2em] text-neutral-500 flex items-center gap-2 mb-2 animate-fade-in-up">
            <BookOpen size={14} /> Choose a Confidant
          </h2>
          {(Object.keys(CONFIDANTS) as Confidant[]).map((c, idx) => (
            <div
              key={c}
              onClick={() => startChat(c)}
              className={`glass-card rounded-2xl p-5 flex items-center gap-5 cursor-pointer group hover:border-neutral-600 transition-all duration-300 hover:scale-[1.01] animate-fade-in-up stagger-${idx + 1}`}
            >
              <div className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-neutral-700 group-hover:border-neutral-500 transition-colors shrink-0 shadow-lg">
                <Image src={CONFIDANTS[c].portrait} alt={c} fill className="object-cover group-hover:scale-110 transition-transform duration-300" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <h3 className={`font-bold text-lg ${CONFIDANTS[c].color}`}>{c}</h3>
                  <span className="text-xs text-neutral-600 uppercase tracking-widest">{CONFIDANTS[c].title}</span>
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <div className="flex gap-1">
                    {[1, 2, 3].map((star) => (
                      <Sparkles key={star} size={12} className={star <= bondLevels[c] ? "text-yellow-500" : "text-neutral-800"} />
                    ))}
                  </div>
                  <div className="w-20 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${bondScores[c]}%`, background: bondScores[c] >= 66 ? '#eab308' : bondScores[c] >= 31 ? '#f59e0b' : '#525252' }} />
                  </div>
                  <span className="text-[10px] text-neutral-700">{bondScores[c]}%</span>
                  {visitCount[c] > 0 && <span className="text-[10px] text-neutral-700 ml-1">· {visitCount[c]}v</span>}
                </div>
              </div>
              <div className="text-neutral-700 group-hover:text-neutral-400 transition-colors text-sm font-medium">
                Spend Time →
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Actions */}
        <div className="w-full max-w-2xl z-10 px-6 pb-8 animate-fade-in-up stagger-4">
          <div className="glass-card rounded-2xl p-5 flex items-center justify-between">
            <div>
              <div className="text-sm text-red-400 font-bold flex items-center gap-2"><ShieldAlert size={14} /> The Tribunal</div>
              <div className="text-xs text-neutral-600 mt-1">After Day 5, face the Headmaster. Your bonds decide your fate.</div>
            </div>
            <button
              onClick={() => setCurrentView("tribunal")}
              className="px-5 py-2.5 bg-red-900/40 hover:bg-red-800/60 text-sm rounded-lg border border-red-800/50 transition-all text-red-300 hover:text-white whitespace-nowrap"
            >
              Skip to Trial
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================ //
  // CHAT VIEW
  // ============================================================================ //
  if (currentView === "chat") {
    if (!activeConfidant) {
      setCurrentView("hub");
      return null;
    }
    const currentHistory = confidantHistories[activeConfidant];
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col">
        {/* Music toggle */}
        <button onClick={toggleMusic} className="fixed top-4 right-4 z-20 p-2 rounded-full bg-neutral-900/80 border border-neutral-800 hover:border-neutral-600 transition-colors" title={musicOn ? "Mute" : "Play Music"}>
          {musicOn ? <Volume2 size={16} /> : <VolumeX size={16} className="text-neutral-600" />}
        </button>

        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800/50 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="relative w-12 h-12 rounded-xl overflow-hidden border-2 border-neutral-700 shrink-0">
              <Image src={CONFIDANTS[activeConfidant!].portrait} alt={activeConfidant!} fill className="object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className={`font-bold text-lg ${CONFIDANTS[activeConfidant!].color}`}>{activeConfidant}</h2>
                <div className="flex gap-0.5">
                  {[1, 2, 3].map((star) => (
                    <Sparkles key={star} size={12} className={`transition-all ${star <= bondLevels[activeConfidant!] ? "text-yellow-500" : "text-neutral-800"}`} />
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-neutral-600">
                <Clock size={10} /> Day {currentDay} · {timeLabel}
              </div>
            </div>
          </div>
          <button onClick={endChat} className="text-xs text-neutral-500 hover:text-white px-4 py-2 rounded-lg hover:bg-neutral-800 transition-all">
            End Chat ×
          </button>
        </div>

        {/* Bond notification */}
        {bondNotification && (
          <div className="mx-6 mt-3 px-4 py-2.5 bg-yellow-900/20 border border-yellow-700/30 text-yellow-400 text-sm rounded-xl text-center animate-bond-pulse font-medium">
            {bondNotification}
          </div>
        )}

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {currentHistory.map((msg: { sender: string; text: string }, i: number) => {
            if (msg.sender === "system") {
              const isBondUp = msg.text.includes("⬆️") || msg.text.includes("✨");
              return (
                <div key={i} className={`text-center text-xs py-2 animate-fade-in-up ${isBondUp ? "text-yellow-400 font-bold" : "text-neutral-700"}`}>
                  {msg.text}
                </div>
              );
            }
            return (
              <div key={i} className={`flex gap-3 ${msg.sender === "player" ? "justify-end" : "justify-start"} animate-slide-in`}>
                {msg.sender === "npc" && (
                  <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-neutral-800 shrink-0 mt-1">
                    <Image src={CONFIDANTS[activeConfidant!].portrait} alt="" fill className="object-cover" />
                  </div>
                )}
                <div className={`max-w-[70%] px-4 py-3 rounded-2xl text-[15px] leading-relaxed ${msg.sender === "player"
                  ? "bg-red-800/80 text-white rounded-br-md"
                  : "glass-card text-neutral-200 rounded-bl-md"
                  }`}>
                  {msg.text}
                </div>
              </div>
            );
          })}
          {isTyping && (
            <div className="flex gap-3 justify-start">
              <div className="relative w-8 h-8 rounded-lg overflow-hidden border border-neutral-800 shrink-0 mt-1">
                <Image src={CONFIDANTS[activeConfidant!].portrait} alt="" fill className="object-cover" />
              </div>
              <div className="glass-card px-4 py-3 rounded-2xl rounded-bl-md">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 bg-neutral-500 rounded-full animate-bounce" style={{ animationDelay: "0s" }} />
                  <div className="w-2 h-2 bg-neutral-500 rounded-full animate-bounce" style={{ animationDelay: "0.15s" }} />
                  <div className="w-2 h-2 bg-neutral-500 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="px-6 py-4 border-t border-neutral-800/50 space-y-3">
          {/* Evaluation feedback */}
          {lastEvaluation && !isTyping && (
            <div className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg animate-fade-in-up ${lastEvaluation.delta > 0 ? 'bg-emerald-900/20 text-emerald-400' : lastEvaluation.delta < 0 ? 'bg-red-900/20 text-red-400' : 'bg-neutral-900/50 text-neutral-500'}`}>
              <span className="font-bold shrink-0">{lastEvaluation.delta > 0 ? `+${lastEvaluation.delta * 5}` : lastEvaluation.delta < 0 ? `${lastEvaluation.delta * 5}` : '±0'}</span>
              <span className="truncate">{lastEvaluation.reason}</span>
              <div className="ml-auto flex items-center gap-1.5 shrink-0">
                <div className="w-16 h-1 bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${bondScores[activeConfidant!]}%`, background: bondScores[activeConfidant!] >= 66 ? '#eab308' : bondScores[activeConfidant!] >= 31 ? '#f59e0b' : '#525252' }} />
                </div>
                <span className="text-[10px] text-neutral-600">{bondScores[activeConfidant!]}%</span>
              </div>
            </div>
          )}
          {/* Inner thought */}
          {innerThought && !isTyping && (
            <div className="text-xs italic text-neutral-600 px-3 py-1.5 border-l-2 border-neutral-800 animate-fade-in-up">
              💭 {activeConfidant} is thinking: &ldquo;{innerThought}&rdquo;
            </div>
          )}
          {/* Suggested topics */}
          {suggestedTopics.length > 0 && !isTyping && (
            <div className="flex flex-wrap gap-2 animate-fade-in-up">
              {suggestedTopics.map((topic, i) => (
                <button
                  key={i}
                  onClick={() => setChatMessage(topic)}
                  className="px-3.5 py-1.5 text-sm glass-card rounded-full hover:bg-neutral-700/50 text-neutral-400 hover:text-neutral-200 transition-all"
                >
                  {topic}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendChatMessage()}
              className="flex-1 bg-neutral-900/50 border border-neutral-800 text-white px-4 py-3 rounded-xl focus:outline-none focus:border-red-500/50 transition-colors text-[15px] placeholder:text-neutral-700"
              placeholder="Say something..."
            />
            <button
              onClick={sendChatMessage}
              className="bg-red-600 hover:bg-red-500 text-white p-3 rounded-xl transition-colors"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================ //
  // TRIBUNAL VIEW
  // ============================================================================ //
  return (
    <div className="min-h-screen bg-black text-red-50 flex flex-col relative overflow-hidden scanline-overlay">
      {/* Background effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(127,29,29,0.15),_transparent_60%)]" />

      {/* Top bar */}
      <div className="relative z-10 px-6 py-4 flex justify-between items-center border-b border-red-900/20">
        <button onClick={() => setCurrentView("hub")} className="text-xs text-neutral-600 hover:text-neutral-400 transition-colors">
          ← Back to Hub
        </button>
        <h1 className="text-sm uppercase tracking-[0.3em] text-red-700 font-bold flex items-center gap-2">
          <ShieldAlert size={14} /> The Tribunal
        </h1>
        <button onClick={resetGame} className="text-xs text-neutral-600 hover:text-neutral-400 transition-colors">
          New Game
        </button>
      </div>

      {trialStatus === "pre" ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 z-10 animate-fade-in-up">
          <Skull size={48} className="text-red-900 mb-8" />
          <h2 className="text-3xl font-black text-red-600 tracking-tight mb-6 text-center">THE INCIDENT</h2>

          <div className="max-w-xl space-y-4 text-center font-sans">
            <p className="text-neutral-400 leading-relaxed text-sm">
              On the evening of Day 5, three things happened simultaneously: the Headmaster&apos;s gold stopwatch vanished, the &ldquo;Rebel&apos;s Manifesto&rdquo; was spraypainted across the main hall, and the surveillance system went dark for 10 minutes.
            </p>
            <p className="text-neutral-500 leading-relaxed text-sm">
              You&apos;ve been summoned. Not because there&apos;s proof — but because you are the common thread.
            </p>
            <p className="text-red-400/80 italic mt-4 text-lg font-serif">
              &ldquo;You will be expelled — unless someone speaks for you.&rdquo;
            </p>
          </div>

          <div className="flex gap-6 mt-8 text-xs text-neutral-600">
            <span>Kaelen <strong className={bondLevels.Kaelen >= 3 ? "text-red-400" : bondLevels.Kaelen >= 2 ? "text-yellow-500" : "text-neutral-500"}>{bondLevels.Kaelen}/3</strong></span>
            <span>Elara <strong className={bondLevels.Elara >= 3 ? "text-blue-400" : bondLevels.Elara >= 2 ? "text-yellow-500" : "text-neutral-500"}>{bondLevels.Elara}/3</strong></span>
            <span>Jax <strong className={bondLevels.Jax >= 3 ? "text-emerald-400" : bondLevels.Jax >= 2 ? "text-yellow-500" : "text-neutral-500"}>{bondLevels.Jax}/3</strong></span>
          </div>

          <button
            onClick={() => startTribunal()}
            className="mt-10 px-10 py-4 bg-red-900/50 text-white text-lg font-bold rounded-lg hover:bg-red-800/70 transition-all tracking-widest uppercase border border-red-700/50 animate-glow"
          >
            Face Judgement
          </button>
        </div>
      ) : (
        <>
          {/* Trial log */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4 space-y-4 z-10">
            {tribunalLog.map((log: any, i: number) => (
              <div key={i} className={`animate-fade-in-up ${log.type === "headmaster" ? "max-w-3xl" :
                log.type === "player" ? "max-w-2xl ml-auto" :
                  "max-w-2xl"
                }`}>
                <div className={`px-5 py-4 rounded-xl ${log.type === "headmaster" ? "bg-red-950/30 border-l-3 border-red-700" :
                  log.type === "player" ? "bg-neutral-800/50 border-r-3 border-white/20" :
                    "glass-card"
                  }`}>
                  {log.type === "headmaster" && (
                    <div className="text-red-500 font-bold text-xs uppercase tracking-[0.2em] mb-2">Headmaster Vane</div>
                  )}
                  {log.type === "confidant" && (
                    <div className={`font-bold text-xs uppercase tracking-[0.2em] mb-2 ${CONFIDANTS[log.name as Confidant]?.color || "text-neutral-400"}`}>
                      {log.name}
                    </div>
                  )}
                  {log.type === "player" && (
                    <div className="text-neutral-500 font-bold text-xs uppercase tracking-[0.2em] mb-2 text-right">You</div>
                  )}
                  <div className={`text-[15px] leading-relaxed font-sans ${log.type === "player" ? "text-right text-neutral-300" : log.type === "headmaster" ? "text-red-100/90" : "text-neutral-300"}`}>
                    {log.text}
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="text-red-600/60 animate-pulse text-center py-6 uppercase tracking-[0.3em] text-xs">
                The Tribunal deliberates...
              </div>
            )}

            {trialStatus === "player_won" && (
              <div className="text-center py-10 animate-fade-in-up">
                <div className="text-4xl font-black text-emerald-500 tracking-tight mb-2">ABSOLVED</div>
                <div className="text-sm text-neutral-500">Your bonds held. The Headmaster has no power here.</div>
                <button onClick={resetGame} className="mt-6 px-6 py-2 glass-card rounded-lg text-sm hover:bg-neutral-700/50 transition-colors">
                  Play Again
                </button>
              </div>
            )}
            {trialStatus === "player_lost" && (
              <div className="text-center py-10 animate-fade-in-up">
                <div className="text-4xl font-black text-red-600 tracking-tight mb-2">EXPELLED</div>
                <div className="text-sm text-neutral-500">No one spoke for you. The fog swallows you whole.</div>
                <button onClick={resetGame} className="mt-6 px-6 py-2 glass-card rounded-lg text-sm hover:bg-neutral-700/50 transition-colors">
                  Try Again
                </button>
              </div>
            )}
          </div>

          {/* Player defense input */}
          {trialStatus === "accusation" && !isTyping && (
            <div className="px-6 py-4 border-t border-red-900/20 z-10">
              <p className="text-xs text-neutral-600 mb-2 italic">This is your one chance to defend yourself. What do you say?</p>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={tribunalInput}
                  onChange={(e) => setTribunalInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !isTyping && submitDefense()}
                  className="flex-1 bg-neutral-900/50 border border-neutral-800 text-white px-4 py-3 rounded-xl focus:outline-none focus:border-red-500/50 font-sans text-[15px] placeholder:text-neutral-700"
                  placeholder="State your defense..."
                  disabled={isTyping}
                />
                <button
                  onClick={() => submitDefense()}
                  disabled={isTyping}
                  className="bg-red-900/50 hover:bg-red-800/60 disabled:opacity-30 text-white px-6 font-bold tracking-widest rounded-xl text-sm transition-colors border border-red-800/30"
                >
                  SPEAK
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

