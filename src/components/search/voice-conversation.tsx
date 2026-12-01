"use client";

import * as React from "react";
import { Mic, MicOff, X, Plane, Loader2, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { buildSearchHref } from "@/lib/search-query";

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
  | "navigating"
  | "error";

interface Message {
  from: "user" | "bot";
  text: string;
}

interface VoiceConversationProps {
  onClose: () => void;
  initialQuery?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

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
  if (!fields.origin) return "Where are you flying from? Say a city like 'Delhi' or 'Mumbai'.";
  if (!fields.destination) return "Where would you like to fly to?";
  if (!fields.departureDate) return "What date would you like to depart? Say 'tomorrow', 'next Friday', or a date like 'November 20th'.";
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

async function nlpParse(query: string): Promise<ParsedFields | null> {
  try {
    const res = await fetch("/api/nlp-search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query }),
    });
    const data = await res.json() as { success?: boolean; parsedCriteria?: ParsedFields };
    if (data.success && data.parsedCriteria) return data.parsedCriteria;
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

// ─── Component ────────────────────────────────────────────────────────────────

export function VoiceConversation({ onClose, initialQuery }: VoiceConversationProps) {
  const router = useRouter();
  const [state, setState] = React.useState<ConvState>("idle");
  const [fields, setFields] = React.useState<ParsedFields>({});
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [transcript, setTranscript] = React.useState("");
  const [pulseLevel, setPulseLevel] = React.useState(0);
  const recognitionRef = React.useRef<SpeechRecognition | null>(null);
  const fieldsRef = React.useRef<ParsedFields>({});
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const animFrameRef = React.useRef<number>(0);

  // Keep fieldsRef in sync with fields state for use inside closures
  React.useEffect(() => {
    fieldsRef.current = fields;
  }, [fields]);

  // Scroll messages to bottom
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Cleanup
  React.useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Animate pulse while listening
  React.useEffect(() => {
    if (state !== "listening") { setPulseLevel(0); return; }
    const tick = () => {
      setPulseLevel(0.3 + Math.random() * 0.7);
      animFrameRef.current = requestAnimationFrame(tick);
    };
    animFrameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [state]);

  const addMessage = (from: "user" | "bot", text: string) =>
    setMessages((prev) => [...prev, { from, text }]);

  // ── Navigate to search results ─────────────────────────────────────────────
  const navigateToResults = React.useCallback(
    (resolved: ParsedFields) => {
      const summary = `Searching ${displayCode(resolved.origin)} to ${displayCode(resolved.destination)} on ${resolved.departureDate}, ${resolved.tripType === "round_trip" ? "round trip" : "one way"}, ${resolved.passengers ?? 1} passenger, ${(resolved.cabin ?? "economy").replace("_", " ")}.`;
      addMessage("bot", summary);
      speakText(summary);
      setState("confirming");
      setTimeout(() => {
        setState("navigating");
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
      }, 2000);
    },
    [router]
  );

  // ── Start listening via Web Speech API ────────────────────────────────────
  const startListening = React.useCallback(() => {
    const SR = getSpeechRecognition();
    if (!SR) {
      addMessage("bot", "Voice recognition is not supported in this browser. Please type your query instead.");
      setState("error");
      return;
    }

    const recognition = new SR();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;

    let lastTranscript = "";

    recognition.onstart = () => setState("listening");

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
      setState("asking");
      addMessage("bot", "I didn't catch that — please tap the mic and try again.");
    };

    recognition.onend = async () => {
      setTranscript("");
      const heard = lastTranscript.trim();

      if (!heard) {
        setState("asking");
        return;
      }

      addMessage("user", heard);
      setState("processing");

      const parsed = await nlpParse(heard);
      if (!parsed) {
        addMessage("bot", "Sorry, I couldn't understand that. Please try again.");
        setState("asking");
        return;
      }

      const current = fieldsRef.current;
      const merged: ParsedFields = {
        ...current,
        ...(parsed.origin && !current.origin ? { origin: parsed.origin } : {}),
        ...(parsed.destination && !current.destination ? { destination: parsed.destination } : {}),
        ...(parsed.departureDate && !current.departureDate ? { departureDate: parsed.departureDate } : {}),
        ...(parsed.returnDate != null && !current.returnDate ? { returnDate: parsed.returnDate } : {}),
        ...(parsed.tripType && !current.tripType ? { tripType: parsed.tripType } : {}),
        ...(parsed.passengers && !current.passengers ? { passengers: parsed.passengers } : {}),
        ...(parsed.cabin && !current.cabin ? { cabin: parsed.cabin } : {}),
      };

      setFields(merged);
      fieldsRef.current = merged;

      const next = nextQuestion(merged);
      if (!next) {
        navigateToResults(merged);
      } else {
        addMessage("bot", next);
        speakText(next);
        setState("asking");
      }
    };

    recognition.start();
  }, [navigateToResults]);

  // ── Boot: process initial query or greet ──────────────────────────────────
  React.useEffect(() => {
    const boot = async () => {
      if (initialQuery?.trim()) {
        addMessage("user", initialQuery);
        setState("processing");
        const parsed = await nlpParse(initialQuery);
        const resolved: ParsedFields = parsed ?? {};
        setFields(resolved);
        fieldsRef.current = resolved;
        const next = nextQuestion(resolved);
        if (!next) {
          navigateToResults(resolved);
        } else {
          addMessage("bot", next);
          speakText(next);
          setState("asking");
        }
      } else {
        const greeting = "Hi! Tell me where you'd like to fly. Say something like 'flight from Delhi to Mumbai next Friday'.";
        addMessage("bot", greeting);
        speakText(greeting);
        setState("asking");
      }
    };
    boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMicClick = () => {
    if (state === "listening") {
      recognitionRef.current?.stop();
      return;
    }
    if (state === "asking") startListening();
  };

  const isListening = state === "listening";
  const isBusy = state === "processing" || state === "navigating";
  const canTap = state === "asking" || state === "listening";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-foreground/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md mx-4 rounded-[2rem] bg-background border border-border shadow-[0_40px_100px_-20px_rgba(0,0,0,0.4)] overflow-hidden animate-in zoom-in-95 duration-300">

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft">
              <Plane className="size-4 text-primary" />
            </span>
            <div>
              <p className="text-[10px] font-black tracking-[0.2em] text-primary-hover uppercase">AIRDEX Voice</p>
              <p className="text-xs font-semibold text-muted">
                {state === "listening" ? "Listening…" :
                 state === "processing" ? "Processing…" :
                 state === "navigating" ? "Searching flights…" :
                 state === "confirming" ? "All set!" :
                 "Tap mic to speak"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="focus-ring flex size-8 items-center justify-center rounded-full hover:bg-surface-subtle text-muted hover:text-foreground transition-colors"
            aria-label="Close voice search"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Chat messages */}
        <div className="h-56 overflow-y-auto px-5 py-4 flex flex-col gap-3">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.from === "user" ? "justify-end" : "justify-start"} animate-in slide-in-from-bottom-2 duration-200`}
            >
              {msg.from === "bot" && (
                <span className="mr-2 mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft">
                  <Volume2 className="size-3 text-primary" />
                </span>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.from === "user"
                    ? "bg-primary text-white rounded-br-sm font-semibold"
                    : "bg-surface-subtle text-foreground rounded-bl-sm"
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {/* Interim transcript bubble */}
          {isListening && transcript && (
            <div className="flex justify-end animate-in fade-in duration-100">
              <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-primary/20 border border-primary/30 px-4 py-2.5 text-sm text-primary font-semibold italic">
                {transcript}…
              </div>
            </div>
          )}

          {/* Processing dots */}
          {state === "processing" && (
            <div className="flex justify-start animate-in fade-in">
              <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-surface-subtle px-4 py-2.5">
                <Loader2 className="size-4 text-primary animate-spin" />
                <span className="text-sm text-muted">Understanding…</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Collected fields summary */}
        <div className="border-t border-border bg-surface/40 px-5 py-3">
          {(fields.origin || fields.destination || fields.departureDate) ? (
            <div className="flex flex-wrap gap-2 justify-center mb-3">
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
                  {fields.departureDate}
                </span>
              )}
              {fields.cabin && fields.cabin !== "economy" && (
                <span className="rounded-full bg-surface-subtle border border-border px-3 py-1 text-xs font-black text-muted capitalize">
                  {fields.cabin.replace("_", " ")}
                </span>
              )}
            </div>
          ) : (
            <div className="mb-3" />
          )}

          {/* Mic button */}
          <div className="flex flex-col items-center gap-3">
            <button
              onClick={handleMicClick}
              disabled={isBusy}
              aria-label={isListening ? "Stop listening" : "Start voice input"}
              className="relative flex items-center justify-center focus:outline-none disabled:opacity-50"
            >
              {isListening && (
                <>
                  <span
                    className="absolute rounded-full bg-primary/20 animate-ping"
                    style={{ width: `${80 + pulseLevel * 28}px`, height: `${80 + pulseLevel * 28}px` }}
                  />
                  <span
                    className="absolute rounded-full bg-primary/10 animate-ping"
                    style={{ width: `${105 + pulseLevel * 36}px`, height: `${105 + pulseLevel * 36}px`, animationDelay: "0.15s" }}
                  />
                </>
              )}
              <span
                className={`relative z-10 flex size-16 items-center justify-center rounded-full transition-all duration-300 shadow-lg ${
                  isListening
                    ? "bg-danger scale-110 shadow-danger/30"
                    : isBusy
                    ? "bg-muted/30"
                    : canTap
                    ? "bg-primary hover:scale-105 hover:bg-primary-hover shadow-primary/20"
                    : "bg-surface-subtle"
                }`}
              >
                {isBusy ? (
                  <Loader2 className="size-7 text-muted animate-spin" />
                ) : isListening ? (
                  <MicOff className="size-7 text-white" />
                ) : (
                  <Mic className="size-7 text-white" />
                )}
              </span>
            </button>

            <p className="text-[11px] text-muted text-center font-medium pb-2">
              {isListening
                ? "Listening — tap to stop"
                : state === "asking"
                ? "Tap the mic to answer"
                : state === "navigating" || state === "confirming"
                ? "Taking you to results…"
                : ""}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
