import type { Gender } from "@/types/mediation";

export interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: {
        transcript: string;
      };
    };
  };
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function isTTSSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined"
  );
}

export function isSTTSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function createSpeechRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const Ctor = (w.SpeechRecognition || w.webkitSpeechRecognition) as
    | (new () => SpeechRecognitionLike)
    | undefined;
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = "es-MX";
  recognition.continuous = true;
  recognition.interimResults = true;
  return recognition;
}

function getSpanishVoices(): SpeechSynthesisVoice[] {
  if (!isTTSSupported()) return [];
  const allVoices = window.speechSynthesis.getVoices();
  const mxVoices = allVoices.filter((v) =>
    v.lang.toLowerCase().startsWith("es-mx")
  );
  const esVoices = allVoices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith("es") &&
      !v.lang.toLowerCase().startsWith("es-mx")
  );
  return [...mxVoices, ...esVoices];
}

function matchesGenderHint(voiceName: string, gender: Gender): boolean {
  const lower = voiceName.toLowerCase();
  const femaleHints = [
    "dalia",
    "sabina",
    "paulina",
    "monica",
    "mónica",
    "helena",
    "laura",
    "elena",
    "paloma",
    "sofia",
    "sofía",
    "female",
    "mujer",
  ];
  const maleHints = [
    "jorge",
    "raul",
    "raúl",
    "diego",
    "carlos",
    "pablo",
    "alvaro",
    "álvaro",
    "andres",
    "andrés",
    "male",
    "hombre",
  ];
  const hints = gender === "F" ? femaleHints : maleHints;
  return hints.some((h) => lower.includes(h));
}

export function pickAvatarVoice(
  role: "avatarA" | "avatarB",
  gender: Gender
): { voice: SpeechSynthesisVoice | null; pitch: number; rate: number } {
  const voices = getSpanishVoices();

  const genderMatched = voices.filter((v) => matchesGenderHint(v.name, gender));
  let selected: SpeechSynthesisVoice | null = null;

  if (role === "avatarA") {
    selected = genderMatched[0] ?? voices[0] ?? null;
  } else {
    // Pick a different voice for Avatar B if available
    const firstAvatarVoice = voices[0] ?? null;
    selected =
      genderMatched.find((v) => v.name !== firstAvatarVoice?.name) ??
      genderMatched[0] ??
      voices[1] ??
      voices[0] ??
      null;
  }

  // Distinct pitch & rate per avatar & gender so both voices sound clearly different even on systems with 1 Spanish voice
  const basePitch = gender === "F" ? 1.12 : 0.88;
  const pitch =
    role === "avatarA" ? basePitch : Math.max(0.75, Math.min(1.3, basePitch + (gender === "F" ? 0.08 : -0.06)));
  const rate = role === "avatarA" ? 1.0 : 0.96;

  return { voice: selected, pitch, rate };
}

export function stopSpeaking(): void {
  if (isTTSSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakAvatarMessage(params: {
  text: string;
  role: "avatarA" | "avatarB";
  gender: Gender;
  onStart?: () => void;
  onEnd?: () => void;
}): void {
  if (!isTTSSupported()) {
    params.onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(params.text);
  utterance.lang = "es-MX";

  const { voice, pitch, rate } = pickAvatarVoice(params.role, params.gender);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang || "es-MX";
  }
  utterance.pitch = pitch;
  utterance.rate = rate;

  utterance.onstart = () => params.onStart?.();
  utterance.onend = () => params.onEnd?.();
  utterance.onerror = () => params.onEnd?.();

  window.speechSynthesis.speak(utterance);
}
