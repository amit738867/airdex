"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Mic,
  MicOff,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  X,
  Volume2,
  Sparkles,
} from "lucide-react";

import { SearchForm } from "@/components/search/search-form";
import { buildSearchHref } from "@/lib/search-query";
import { cn } from "@/lib/cn";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ParsedFields {
  origin?: string;
  destination?: string;
  departureDate?: string;
  returnDate?: string | null;
  tripType?: "round_trip" | "one_way";
  passengers?: number;
  cabin?: "economy" | "premium_economy" | "business" | "first";
}

type ConvState =
  | "idle"
  | "listening"
  | "processing"
  | "asking"
  | "confirming"
  | "navigating";

interface Message {
  from: "user" | "bot";
  text: string;
}

const SUGGESTIONS = [
  "flight from bombay to delhi",
  "delhi to bangalore round trip",
  "mumbai to goa next weekend",
  "delhi to kolkata 2 passengers business class",
];

const CITY_DISPLAY: Record<string, string> = {
  DEL: "Delhi (DEL)", BOM: "Mumbai (BOM)", BLR: "Bangalore (BLR)",
  MAA: "Chennai (MAA)", CCU: "Kolkata (CCU)", HYD: "Hyderabad (HYD)",
  GOI: "Goa (GOI)", PNQ: "Pune (PNQ)", AMD: "Ahmedabad (AMD)",
  COK: "Kochi (COK)", JAI: "Jaipur (JAI)", LKO: "Lucknow (LKO)",
  ATQ: "Amritsar (ATQ)", GOX: "Mopa Goa (GOX)", IXC: "Chandigarh (IXC)",
  VNS: "Varanasi (VNS)", PAT: "Patna (PAT)", GAU: "Guwahati (GAU)",
  SXR: "Srinagar (SXR)",
};

function displayCode(code?: string): string {
  if (!code) return "";
  return CITY_DISPLAY[code] ?? code;
}

function nextQuestion(fields: ParsedFields): string | null {
  if (!fields.origin) return "Where are you flying from? (e.g. Delhi, Mumbai)";
  if (!fields.destination) return "Where would you like to fly to?";
  if (!fields.departureDate) return "What date would you like to depart? (e.g. tomorrow, 10 Nov, next Friday)";
  return null;
}

function speakText(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = "en-IN";
  utt.rate = 1.05;
  utt.pitch = 1;
  window.speechSynthesis.speak(utt);
}

interface NlpParseResult {
  parsedCriteria: ParsedFields;
  reply?: string;
  isReadyToSearch?: boolean;
}

async function nlpParse(
  query: string,
  currentFields?: ParsedFields,
  messages?: Message[]
): Promise<NlpParseResult | null> {
  try {
    const res = await fetch("/api/nlp-search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
        currentFields: currentFields || {},
        messages: (messages || []).map((m) => ({ from: m.from, text: m.text })),
      }),
    });
    const data = (await res.json()) as {
      success?: boolean;
      parsedCriteria?: ParsedFields;
      reply?: string;
      isReadyToSearch?: boolean;
    };
    if (data.success && data.parsedCriteria) {
      return {
        parsedCriteria: data.parsedCriteria,
        reply: data.reply,
        isReadyToSearch: data.isReadyToSearch,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function getSpeechRecognition(): (new () => SpeechRecognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as Window;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface SmartSearchInterfaceProps {
  className?: string;
  variant?: "hero" | "compact";
}

export function SmartSearchInterface({
  className,
  variant = "hero",
}: SmartSearchInterfaceProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = React.useState(false);

  // In-place expanding conversation state
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [convState, setConvState] = React.useState<ConvState>("idle");
  const [fields, setFields] = React.useState<ParsedFields>({});
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [transcript, setTranscript] = React.useState("");
  const [pulseLevel, setPulseLevel] = React.useState(0);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const recognitionRef = React.useRef<SpeechRecognition | null>(null);
  const fieldsRef = React.useRef<ParsedFields>({});
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const animFrameRef = React.useRef<number>(0);

  React.useEffect(() => {
    fieldsRef.current = fields;
  }, [fields]);

  React.useEffect(() => {
    if (isExpanded) {
      // Keep scroll within the conversation stream, do not scroll window/page
      const container = messagesEndRef.current?.parentElement;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [messages, isExpanded, transcript]);

  // Pulse ring animation while listening
  React.useEffect(() => {
    if (convState !== "listening") {
      setPulseLevel(0);
      return;
    }
    const tick = () => {
      setPulseLevel(0.3 + Math.random() * 0.7);
      animFrameRef.current = requestAnimationFrame(tick);
    };
    animFrameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [convState]);

  // Cleanup speech & animation
  React.useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const addMessage = (from: "user" | "bot", text: string) =>
    setMessages((prev) => [...prev, { from, text }]);

  // Navigate to results
  const navigateToResults = React.useCallback(
    (resolved: ParsedFields) => {
      const summary = `Got it! Searching ${displayCode(resolved.origin)} → ${displayCode(resolved.destination)} on ${resolved.departureDate}…`;
      addMessage("bot", summary);
      speakText(summary);
      setConvState("confirming");
      setTimeout(() => {
        setConvState("navigating");
        router.push(
          buildSearchHref({
            origin: resolved.origin!,
            destination: resolved.destination!,
            departureDate: resolved.departureDate!,
            returnDate: resolved.returnDate ?? null,
            tripType: resolved.tripType ?? "one_way",
            passengers: resolved.passengers ?? 1,
            cabin: resolved.cabin ?? "economy",
          })
        );
      }, 1500);
    },
    [router]
  );

  // Start listening with mic
  const startListening = React.useCallback(() => {
    const SR = getSpeechRecognition();
    if (!SR) {
      addMessage("bot", "Voice input is not supported in this browser. Please type below.");
      setConvState("asking");
      return;
    }

    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    let lastTranscript = "";

    recognition.onstart = () => setConvState("listening");

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interimText += result[0].transcript;
        }
      }
      lastTranscript = finalText || interimText;
      setTranscript(lastTranscript);
    };

    recognition.onerror = () => {
      setConvState("asking");
      addMessage("bot", "I didn't catch that. Please type or tap mic again.");
    };

    recognition.onend = async () => {
      setTranscript("");
      const heard = lastTranscript.trim();

      if (!heard) {
        setConvState("asking");
        return;
      }

      addMessage("user", heard);
      setConvState("processing");

      const result = await nlpParse(heard, fieldsRef.current, messages);
      if (!result || !result.parsedCriteria) {
        addMessage("bot", "Could not understand that. Please try typing or rephrasing.");
        setConvState("asking");
        return;
      }

      const merged = result.parsedCriteria;
      setFields(merged);
      fieldsRef.current = merged;

      if (result.isReadyToSearch && merged.origin && merged.destination) {
        if (result.reply) {
          addMessage("bot", result.reply);
          speakText(result.reply);
        }
        navigateToResults(merged);
      } else {
        const next = result.reply || nextQuestion(merged) || "Where would you like to fly to?";
        addMessage("bot", next);
        speakText(next);
        setConvState("asking");
      }
    };

    recognition.start();
  }, [navigateToResults]);

  // Main submission handler
  const handleTextSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    // If already in expanded conversation mode, treat input as conversation reply
    if (isExpanded) {
      addMessage("user", trimmed);
      setQuery("");
      setConvState("processing");

      const result = await nlpParse(trimmed, fieldsRef.current, messages);
      if (!result || !result.parsedCriteria) {
        const fallbackMsg = "Could not understand that. Please specify the city or date.";
        addMessage("bot", fallbackMsg);
        speakText(fallbackMsg);
        setConvState("asking");
        return;
      }

      const merged = result.parsedCriteria;
      setFields(merged);
      fieldsRef.current = merged;

      if (result.isReadyToSearch && merged.origin && merged.destination) {
        if (result.reply) {
          addMessage("bot", result.reply);
          speakText(result.reply);
        }
        navigateToResults(merged);
      } else {
        const next = result.reply || nextQuestion(merged) || "Where would you like to fly to?";
        addMessage("bot", next);
        speakText(next);
        setConvState("asking");
      }
      return;
    }

    // Initial query submission
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/nlp-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(
          data.error ??
            "Couldn't parse flight details. Try 'DEL to BOM' or 'flight from Bombay to Delhi'."
        );
        setLoading(false);
        return;
      }

      const { origin, destination, departureDate, returnDate, tripType, passengers, cabin } =
        data.parsedCriteria;

      // Complete query or route known (if departure date not provided, default to tomorrow): proceed directly to search
      const resolvedDate = departureDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      if (origin && destination) {
        router.push(
          buildSearchHref({
            origin,
            destination,
            departureDate: resolvedDate,
            returnDate,
            tripType,
            passengers,
            cabin,
          })
        );
        return;
      }

      // Missing compulsory route (e.g. origin or destination missing) -> Smoothly expand search bar into inline conversation
      const initialFields: ParsedFields = {
        origin,
        destination,
        departureDate: resolvedDate,
        returnDate,
        tripType,
        passengers,
        cabin,
      };

      setFields(initialFields);
      fieldsRef.current = initialFields;
      setLoading(false);
      setIsExpanded(true);
      setMessages([
        { from: "user", text: trimmed },
      ]);

      const question = data.reply || nextQuestion(initialFields);
      if (question) {
        setMessages((prev) => [...prev, { from: "bot", text: question }]);
        speakText(question);
        setConvState("asking");
      }
      setQuery("");
    } catch {
      setError("Search request failed. Please check your connection.");
      setLoading(false);
    }
  };

  const handleMicClick = () => {
    if (!isExpanded) {
      setIsExpanded(true);
      setConvState("asking");
      setMessages([
        { from: "bot", text: "Hi! Tell me your flight route. Say something like 'Delhi to Mumbai next Friday'." },
      ]);
      speakText("Hi! Tell me your flight route.");
      setTimeout(() => startListening(), 600);
      return;
    }

    if (convState === "listening") {
      recognitionRef.current?.stop();
    } else {
      startListening();
    }
  };

  const handleCloseConversation = () => {
    setIsExpanded(false);
    setConvState("idle");
    setMessages([]);
    setFields({});
    fieldsRef.current = {};
    window.speechSynthesis?.cancel();
    recognitionRef.current?.stop();
  };

  const isHero = variant === "hero";
  const isListening = convState === "listening";
  const isNavigating = convState === "navigating" || convState === "confirming";
  const isTyping = query.trim().length > 0;

  return (
    <div className={cn("w-full relative", className)}>
      {/* ── Multi-Color Vivid Radiant Ambient Aura (Shows brightly when typing) ── */}
      <div
        className={cn(
          "pointer-events-none absolute -inset-2.5 sm:-inset-4 rounded-[42px] sm:rounded-[50px] transition-all duration-700 ease-out -z-10",
          isTyping
            ? "opacity-100 scale-100 blur-xl sm:blur-2xl bg-gradient-to-r from-pink-500/35 via-purple-500/30 via-cyan-400/30 to-emerald-400/35 animate-pulse"
            : "opacity-0 scale-95 blur-lg"
        )}
      />

      {/* ── Main Expanding Search Container ───────────────────────────────── */}
      <div
        style={{
          transition: "border-radius 1800ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 1800ms cubic-bezier(0.22, 1, 0.36, 1), border-color 600ms ease",
        }}
        className={cn(
          "relative w-full bg-white overflow-hidden will-change-[transform,contents]",
          /* When typing: Bright, multi-color iridescent border gradient glow */
          isTyping && !isExpanded
            ? "rounded-[28px] sm:rounded-[34px] border-2 border-transparent shadow-[0_0_0_2px_rgba(236,72,153,0.3),0_0_0_4px_rgba(168,85,247,0.25),0_0_0_6px_rgba(6,182,212,0.2),0_25px_80px_-10px_rgba(168,85,247,0.22),0_10px_35px_-5px_rgba(236,72,153,0.18)]"
            : isExpanded
            ? "rounded-[36px] sm:rounded-[42px] shadow-[0_35px_100px_-20px_rgba(15,23,42,0.12),0_4px_24px_rgba(15,23,42,0.04)] border border-black/[0.06]"
            : isHero
            ? "rounded-[28px] sm:rounded-[34px] border border-black/[0.04] shadow-[0_20px_60px_-15px_rgba(15,23,42,0.08),0_2px_8px_rgba(15,23,42,0.02)] focus-within:shadow-[0_25px_80px_-15px_rgba(5,150,105,0.14),0_2px_12px_rgba(5,150,105,0.04)] focus-within:border-primary/20"
            : "rounded-[22px] border border-border/80 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.06)] focus-within:border-primary/30"
        )}
      >
        {/* Top Bar Header (when expanded) with CSS grid height transition */}
        <div
          style={{
            display: "grid",
            gridTemplateRows: isExpanded ? "1fr" : "0fr",
            transition: "grid-template-rows 1800ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div className="overflow-hidden">
            <div
              style={{
                transition: "opacity 1200ms cubic-bezier(0.22, 1, 0.36, 1) 300ms, transform 1400ms cubic-bezier(0.22, 1, 0.36, 1) 300ms",
                opacity: isExpanded ? 1 : 0,
                transform: isExpanded ? "translateY(0)" : "translateY(-12px)",
              }}
              className="flex items-center justify-between px-6 sm:px-8 pt-5 pb-3 border-b border-slate-100 bg-slate-50/60"
            >
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Sparkles className="size-3.5" />
                </span>
                <span className="text-[11px] font-black tracking-wider text-slate-500 uppercase">
                  AIRDEX Flight Assistant
                </span>
              </div>
              <button
                type="button"
                onClick={handleCloseConversation}
                className="focus-ring flex size-8 items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
                aria-label="Close conversation"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Conversation Stream (slow, silk-smooth expansion using grid-template-rows) */}
        <div
          style={{
            display: "grid",
            gridTemplateRows: isExpanded ? "1fr" : "0fr",
            transition: "grid-template-rows 2000ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div className="overflow-hidden">
            <div
              style={{
                transition: "opacity 1400ms cubic-bezier(0.22, 1, 0.36, 1) 250ms, transform 1600ms cubic-bezier(0.22, 1, 0.36, 1) 250ms",
                opacity: isExpanded ? 1 : 0,
                transform: isExpanded ? "translateY(0)" : "translateY(16px)",
              }}
              className="max-h-60 sm:max-h-72 overflow-y-auto px-6 sm:px-8 py-4 flex flex-col gap-3 scroll-smooth"
            >
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "flex transition-all duration-300",
                    msg.from === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.from === "bot" && (
                    <span className="mr-2 mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft">
                      <Volume2 className="size-3 text-primary" />
                    </span>
                  )}
                  <div
                    className={cn(
                      "max-w-[82%] rounded-2xl px-4 py-2.5 text-sm sm:text-base leading-relaxed font-semibold",
                      msg.from === "user"
                        ? "bg-primary text-white rounded-br-sm shadow-sm"
                        : "bg-slate-100 text-slate-800 rounded-bl-sm"
                    )}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {/* Interim live speech transcript */}
              {isListening && transcript && (
                <div className="flex justify-end animate-in fade-in duration-100">
                  <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-primary/10 border border-primary/25 px-4 py-2.5 text-sm sm:text-base text-primary font-semibold italic">
                    {transcript}…
                  </div>
                </div>
              )}

              {/* Processing loader */}
              {convState === "processing" && (
                <div className="flex justify-start animate-in fade-in">
                  <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-2.5 text-sm text-slate-500 font-semibold">
                    <Loader2 className="size-4 text-primary animate-spin" />
                    Thinking…
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>

        {/* Selected Criteria Badges (silk-smooth slide down) */}
        <div
          style={{
            display: "grid",
            gridTemplateRows: isExpanded && (fields.origin || fields.destination || fields.departureDate) ? "1fr" : "0fr",
            transition: "grid-template-rows 1600ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          <div className="overflow-hidden">
            <div className="px-6 sm:px-8 py-2.5 flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/40">
              {fields.origin && (
                <span className="rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-black text-primary">
                  From: {displayCode(fields.origin)}
                </span>
              )}
              {fields.destination && (
                <span className="rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-black text-primary">
                  To: {displayCode(fields.destination)}
                </span>
              )}
              {fields.departureDate && (
                <span className="rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-black text-primary">
                  Depart: {fields.departureDate}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── Input Row ────────────────────────────────────────────────────── */}
        <form onSubmit={handleTextSearch} className="relative">
          <div
            style={{
              transition: "padding 1800ms cubic-bezier(0.22, 1, 0.36, 1), min-height 1800ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className={cn(
              "flex items-center w-full",
              isExpanded
                ? "px-3.5 sm:px-7 py-3 sm:py-4.5 border-t border-slate-100 bg-white"
                : isHero
                ? "min-h-[62px] sm:min-h-[88px] px-3.5 sm:px-8"
                : "min-h-[52px] sm:min-h-[58px] px-3 sm:px-5"
            )}
          >
            {/* Search Magnifying Glass Icon */}
            <div className="flex items-center pr-2.5 sm:pr-5 pointer-events-none select-none">
              {loading ? (
                <Loader2 className={cn("animate-spin text-primary", isHero ? "size-5 sm:size-7" : "size-4 sm:size-5")} />
              ) : (
                <Search
                  strokeWidth={2.4}
                  className={cn(
                    "text-slate-400 group-focus-within:text-slate-700 transition-colors duration-300",
                    isHero && !isExpanded ? "size-5 sm:size-7" : "size-4 sm:size-5"
                  )}
                />
              )}
            </div>

            {/* Input field */}
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (error) setError(null);
              }}
              placeholder={
                isExpanded
                  ? "Reply here or speak (e.g. '10 Nov', 'tomorrow')..."
                  : isHero
                  ? "SEARCH FOR FLIGHTS..."
                  : "Search flights (e.g. DEL to BOM)..."
              }
              disabled={loading || isNavigating}
              className={cn(
                "flex-1 min-w-0 bg-transparent font-black tracking-[0.02em] sm:tracking-[0.03em] text-foreground focus:outline-none placeholder:text-slate-300 placeholder:font-black disabled:opacity-60 transition-all duration-300",
                isExpanded
                  ? "text-xs sm:text-base placeholder:text-[11px] sm:placeholder:text-sm"
                  : isHero
                  ? "text-sm sm:text-lg md:text-xl placeholder:text-xs sm:placeholder:text-base md:placeholder:text-lg"
                  : "text-xs sm:text-base placeholder:text-[11px] sm:placeholder:text-sm"
              )}
            />

            {/* Mic Button with Pulse */}
            <div className="relative flex items-center shrink-0">
              {isListening && (
                <span
                  className="absolute rounded-full bg-danger/20 animate-ping inset-0 scale-125"
                  style={{ transform: `scale(${1.2 + pulseLevel * 0.4})` }}
                />
              )}
              <button
                type="button"
                onClick={handleMicClick}
                disabled={loading || isNavigating}
                title={isListening ? "Listening... (tap to stop)" : "Speak"}
                aria-label="Voice input"
                className={cn(
                  "focus-ring relative z-10 flex items-center justify-center rounded-full transition-all duration-300",
                  isListening
                    ? "bg-danger text-white scale-105"
                    : "text-slate-400 hover:text-primary hover:bg-primary-soft",
                  isHero && !isExpanded ? "size-9 sm:size-13" : "size-8 sm:size-10"
                )}
              >
                {isListening ? (
                  <MicOff strokeWidth={2.2} className="size-4 sm:size-5" />
                ) : (
                  <Mic strokeWidth={2.2} className={cn(isHero && !isExpanded ? "size-4.5 sm:size-6" : "size-4 sm:size-5")} />
                )}
              </button>
            </div>

            {/* Submit Arrow button */}
            <button
              type="submit"
              disabled={loading || isNavigating || !query.trim()}
              aria-label="Send query"
              className={cn(
                "focus-ring ml-1 sm:ml-2 flex items-center justify-center rounded-full bg-primary text-white font-black transition-all duration-300 hover:bg-primary-hover hover:scale-105 active:scale-95 disabled:opacity-25 disabled:hover:scale-100 disabled:hover:bg-primary shadow-sm shrink-0",
                isHero && !isExpanded ? "size-9 sm:size-13" : "size-8 sm:size-10"
              )}
            >
              {loading ? (
                <Loader2 className="size-3.5 sm:size-4 animate-spin" />
              ) : (
                <ArrowRight strokeWidth={2.6} className={cn(isHero && !isExpanded ? "size-4 sm:size-6" : "size-3.5 sm:size-4")} />
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Error message */}
      {error && (
        <p className="mt-3 px-6 text-xs sm:text-sm font-semibold text-danger animate-in fade-in slide-in-from-top-1">
          {error}
        </p>
      )}

      {/* ── Suggested Prompts & Advanced Button ───────────────────────── */}
      {isHero && !isExpanded && (
        <div className="mt-8 flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-2.5 px-2">
            <span className="text-[10px] font-black tracking-[0.24em] text-slate-400 uppercase flex items-center gap-2 mr-1">
              <span className="size-1.5 rounded-full bg-primary" />
              Suggested flights
            </span>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setQuery(s);
                  inputRef.current?.focus();
                }}
                className="focus-ring rounded-full border border-black/[0.06] bg-white hover:border-primary/40 px-4 py-2 text-xs font-bold text-slate-600 hover:text-primary shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all duration-200"
              >
                &ldquo;{s}&rdquo;
              </button>
            ))}
          </div>

          {/* Advanced Search Toggle */}
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="focus-ring mt-3 group inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white hover:border-primary/30 px-5 py-2.5 text-[11px] font-black tracking-[0.18em] text-slate-500 hover:text-primary uppercase shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all duration-200"
          >
            {showAdvanced ? (
              <ChevronUp className="size-3.5 text-primary" strokeWidth={2.5} />
            ) : (
              <ChevronDown className="size-3.5 group-hover:text-primary transition-colors" strokeWidth={2.5} />
            )}
            {showAdvanced ? "Hide advanced search" : "Advanced search"}
          </button>
        </div>
      )}

      {/* Advanced Search Panel */}
      {showAdvanced && !isExpanded && (
        <div className="mt-6 rounded-[28px] border border-black/[0.06] bg-white shadow-[0_20px_60px_-15px_rgba(15,23,42,0.06)] overflow-hidden animate-in fade-in slide-in-from-top-3 duration-300">
          <div className="px-7 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
            <p className="text-[10px] font-black tracking-[0.22em] text-primary uppercase">
              Structured flight filter
            </p>
            <span className="text-[11px] font-medium text-slate-400">Specify dates, passengers, and cabin</span>
          </div>
          <div className="p-7">
            <SearchForm />
          </div>
        </div>
      )}
    </div>
  );
}
