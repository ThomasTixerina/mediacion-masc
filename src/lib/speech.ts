import type { Gender } from "@/types/mediation";

export interface SpeechRecognitionEventLike {
  resultIndex: number;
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

export function describeSpeechError(errorCode: string): string {
  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "El navegador bloqueó el acceso al micrófono. Haz clic en el ícono de candado/micrófono en la barra de direcciones y permite el acceso.";
    case "audio-capture":
      return "No se detectó ningún micrófono conectado o disponible en tu dispositivo.";
    case "no-speech":
      return "No se detectó voz en el micrófono. Acércate un poco e intenta hablar de nuevo.";
    case "network":
      return "El servicio de reconocimiento de voz del navegador tuvo un corte de red. Intenta de nuevo o usa la caja de texto.";
    default:
      return `Error de reconocimiento de voz (${errorCode}). Puedes volver a intentar o escribir tu intervención.`;
  }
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
    const firstAvatarVoice = voices[0] ?? null;
    selected =
      genderMatched.find((v) => v.name !== firstAvatarVoice?.name) ??
      genderMatched[0] ??
      voices[1] ??
      voices[0] ??
      null;
  }

  const basePitch = gender === "F" ? 1.12 : 0.88;
  const pitch =
    role === "avatarA"
      ? basePitch
      : Math.max(
          0.75,
          Math.min(1.3, basePitch + (gender === "F" ? 0.08 : -0.06))
        );
  const rate = role === "avatarA" ? 1.0 : 0.96;

  return { voice: selected, pitch, rate };
}

let activeQueueToken = 0;
let activePauseTimer: number | null = null;

export function stopSpeaking(): void {
  activeQueueToken += 1;
  if (activePauseTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(activePauseTimer);
    activePauseTimer = null;
  }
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
  speakAvatarQueue(
    [{ text: params.text, role: params.role, gender: params.gender }],
    {
      onRoleStart: () => params.onStart?.(),
      onComplete: () => params.onEnd?.(),
    }
  );
}

export function speakAvatarQueue(
  items: Array<{ text: string; role: "avatarA" | "avatarB"; gender: Gender }>,
  callbacks?: {
    onRoleStart?: (role: "avatarA" | "avatarB") => void;
    onComplete?: () => void;
  }
): void {
  if (!isTTSSupported() || items.length === 0) {
    callbacks?.onComplete?.();
    return;
  }

  stopSpeaking();
  const token = activeQueueToken;

  const speakIndex = (idx: number) => {
    if (token !== activeQueueToken) return;
    if (idx >= items.length) {
      callbacks?.onComplete?.();
      return;
    }

    const current = items[idx];
    const utterance = new SpeechSynthesisUtterance(current.text);
    utterance.lang = "es-MX";

    const { voice, pitch, rate } = pickAvatarVoice(
      current.role,
      current.gender
    );
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang || "es-MX";
    }
    utterance.pitch = pitch;
    utterance.rate = rate;

    utterance.onstart = () => {
      if (token !== activeQueueToken) return;
      callbacks?.onRoleStart?.(current.role);
    };

    const advance = () => {
      if (token !== activeQueueToken) return;
      if (idx + 1 < items.length) {
        activePauseTimer = window.setTimeout(() => {
          activePauseTimer = null;
          speakIndex(idx + 1);
        }, 350);
      } else {
        callbacks?.onComplete?.();
      }
    };

    utterance.onend = advance;
    utterance.onerror = advance;

    window.speechSynthesis.speak(utterance);
  };

  speakIndex(0);
}
