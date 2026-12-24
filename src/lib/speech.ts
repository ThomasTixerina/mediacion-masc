import type { EmotionType, Gender } from "@/types/mediation";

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

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerRegistered = false;

function ensureVoicesLoaded(): void {
  if (!isTTSSupported()) return;
  cachedVoices = window.speechSynthesis.getVoices();
  if (!voicesListenerRegistered && typeof window.speechSynthesis.addEventListener === "function") {
    voicesListenerRegistered = true;
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      if (isTTSSupported()) {
        cachedVoices = window.speechSynthesis.getVoices();
      }
    });
  }
}

function isNaturalVoice(voice: SpeechSynthesisVoice): boolean {
  const lower = voice.name.toLowerCase();
  return (
    !voice.localService ||
    lower.includes("natural") ||
    lower.includes("online") ||
    lower.includes("google") ||
    lower.includes("neural")
  );
}

function getSpanishVoices(): SpeechSynthesisVoice[] {
  if (!isTTSSupported()) return [];
  ensureVoicesLoaded();
  const allVoices =
    cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices();

  const isEsMx = (v: SpeechSynthesisVoice) =>
    v.lang.toLowerCase().startsWith("es-mx");
  const isEsOther = (v: SpeechSynthesisVoice) =>
    v.lang.toLowerCase().startsWith("es") && !isEsMx(v);

  const mxNatural = allVoices.filter((v) => isEsMx(v) && isNaturalVoice(v));
  const esNatural = allVoices.filter((v) => isEsOther(v) && isNaturalVoice(v));
  const mxLocal = allVoices.filter((v) => isEsMx(v) && !isNaturalVoice(v));
  const esLocal = allVoices.filter((v) => isEsOther(v) && !isNaturalVoice(v));

  return [...mxNatural, ...esNatural, ...mxLocal, ...esLocal];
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
let activeWatchdogTimer: number | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeTtsAbort: AbortController | null = null;

function releaseActiveAudio(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.src = "";
      activeAudio.load();
    } catch {
      // Ignore cleanup errors
    }
    activeAudio = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // Ignore
    }
    activeAudioUrl = null;
  }
}

function clearSpeechTimers(): void {
  if (typeof window === "undefined") return;
  if (activePauseTimer !== null) {
    window.clearTimeout(activePauseTimer);
    activePauseTimer = null;
  }
  if (activeWatchdogTimer !== null) {
    window.clearTimeout(activeWatchdogTimer);
    activeWatchdogTimer = null;
  }
}

export function isCurrentlySpeaking(): boolean {
  if (activeAudio !== null && !activeAudio.paused && !activeAudio.ended) {
    return true;
  }
  if (!isTTSSupported()) return false;
  return Boolean(window.speechSynthesis.speaking || activeUtterance !== null);
}

/**
 * Splits long Spanish text into short, natural sentence chunks (<= maxChars)
 * to prevent Chromium/Windows speechSynthesis stalls, cuts (~14s bug) and stutters.
 */
function splitIntoSpeechChunks(text: string, maxChars = 170): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  // Split first by sentence boundaries
  const rawSentences = clean
    .split(/(?<=[.!?;\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of rawSentences) {
    if (sentence.length <= maxChars) {
      chunks.push(sentence);
      continue;
    }

    // Break long sentences by comma or word boundary near maxChars
    const clauses = sentence
      .split(/(?<=,)\s+/)
      .map((c) => c.trim())
      .filter(Boolean);

    let buffer = "";
    for (const clause of clauses) {
      if (clause.length > maxChars) {
        if (buffer) {
          chunks.push(buffer);
          buffer = "";
        }
        const words = clause.split(/\s+/);
        let wordBuf = "";
        for (const w of words) {
          const candidate = wordBuf ? `${wordBuf} ${w}` : w;
          if (candidate.length > maxChars && wordBuf) {
            chunks.push(wordBuf);
            wordBuf = w;
          } else {
            wordBuf = candidate;
          }
        }
        if (wordBuf) chunks.push(wordBuf);
        continue;
      }

      const candidate = buffer ? `${buffer} ${clause}` : clause;
      if (candidate.length > maxChars && buffer) {
        chunks.push(buffer);
        buffer = clause;
      } else {
        buffer = candidate;
      }
    }
    if (buffer) chunks.push(buffer);
  }

  return chunks.length > 0 ? chunks : [clean];
}

export function stopSpeaking(): void {
  activeQueueToken += 1;
  clearSpeechTimers();
  if (activeTtsAbort) {
    activeTtsAbort.abort();
    activeTtsAbort = null;
  }
  releaseActiveAudio();
  activeUtterance = null;
  if (isTTSSupported()) {
    window.speechSynthesis.cancel();
  }
}

export interface AvatarSpeechItem {
  text: string;
  role: "avatarA" | "avatarB";
  gender: Gender;
  emotion?: EmotionType;
  useNeural?: boolean;
}

const CLIENT_TTS_TIMEOUT_MS = 4500;

async function fetchNeuralTtsBlob(
  item: AvatarSpeechItem,
  outerSignal: AbortSignal
): Promise<Blob | null> {
  if (typeof window === "undefined" || item.useNeural === false) return null;
  const cleanText = item.text.replace(/\s+/g, " ").trim();
  if (!cleanText || cleanText.length > 1200) return null;

  const itemController = new AbortController();
  const timeoutId = window.setTimeout(
    () => itemController.abort(),
    CLIENT_TTS_TIMEOUT_MS
  );
  const onOuterAbort = () => itemController.abort();
  outerSignal.addEventListener("abort", onOuterAbort, { once: true });

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: cleanText,
        role: item.role,
        gender: item.gender,
        emotion: item.emotion,
      }),
      signal: itemController.signal,
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (blob.size < 256) return null;
    return blob;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
    outerSignal.removeEventListener("abort", onOuterAbort);
  }
}

function playAudioBlob(blob: Blob, token: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (token !== activeQueueToken || typeof window === "undefined") {
      resolve(false);
      return;
    }

    releaseActiveAudio();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    activeAudioUrl = url;
    activeAudio = audio;

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (activeAudio === audio) {
        releaseActiveAudio();
      } else {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore
        }
      }
      resolve(ok);
    };

    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => finish(false));
    }
  });
}

function speakItemWithBrowserFallback(
  item: AvatarSpeechItem,
  token: number
): Promise<void> {
  return new Promise((resolve) => {
    if (!isTTSSupported() || token !== activeQueueToken) {
      resolve();
      return;
    }

    const parts = splitIntoSpeechChunks(item.text, 170);
    if (parts.length === 0) {
      resolve();
      return;
    }

    const speakChunk = (idx: number) => {
      if (token !== activeQueueToken) {
        resolve();
        return;
      }
      if (idx >= parts.length) {
        activeUtterance = null;
        clearSpeechTimers();
        resolve();
        return;
      }

      const textPart = parts[idx];
      const utterance = new SpeechSynthesisUtterance(textPart);
      utterance.lang = "es-MX";

      const { voice, pitch, rate } = pickAvatarVoice(item.role, item.gender);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || "es-MX";
      }
      utterance.pitch = pitch;
      utterance.rate = rate;

      activeUtterance = utterance;
      let settled = false;

      const advance = () => {
        if (settled) return;
        settled = true;
        clearSpeechTimers();
        activeUtterance = null;
        if (token !== activeQueueToken) {
          resolve();
          return;
        }
        if (idx + 1 < parts.length) {
          activePauseTimer = window.setTimeout(() => {
            activePauseTimer = null;
            speakChunk(idx + 1);
          }, 70);
        } else {
          resolve();
        }
      };

      utterance.onend = advance;
      utterance.onerror = advance;

      const watchdogMs = Math.max(
        5500,
        Math.min(18000, textPart.length * 105 + 3500)
      );
      activeWatchdogTimer = window.setTimeout(() => {
        if (token !== activeQueueToken || settled) return;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
        advance();
      }, watchdogMs);

      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utterance);
      } catch {
        advance();
      }
    };

    // Short delay after cancel() avoids clipped syllables in Chromium/Windows
    activePauseTimer = window.setTimeout(() => {
      activePauseTimer = null;
      speakChunk(0);
    }, 80);
  });
}

export function speakAvatarMessage(params: {
  text: string;
  role: "avatarA" | "avatarB";
  gender: Gender;
  emotion?: EmotionType;
  useNeural?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}): void {
  speakAvatarQueue(
    [
      {
        text: params.text,
        role: params.role,
        gender: params.gender,
        emotion: params.emotion,
        useNeural: params.useNeural,
      },
    ],
    {
      onRoleStart: () => params.onStart?.(),
      onComplete: () => params.onEnd?.(),
    }
  );
}

export function speakAvatarQueue(
  items: AvatarSpeechItem[],
  callbacks?: {
    onRoleStart?: (role: "avatarA" | "avatarB") => void;
    onComplete?: () => void;
  }
): void {
  const validItems = items.filter((i) => i.text.trim().length > 0);
  if (typeof window === "undefined" || validItems.length === 0) {
    callbacks?.onComplete?.();
    return;
  }

  stopSpeaking();
  const token = activeQueueToken;
  const abortController = new AbortController();
  activeTtsAbort = abortController;

  // Prefetch all neural MP3 clips in parallel so multi-avatar replies play seamlessly
  const audioPromises = validItems.map((item) =>
    fetchNeuralTtsBlob(item, abortController.signal)
  );

  void (async () => {
    try {
      for (let idx = 0; idx < validItems.length; idx++) {
        if (token !== activeQueueToken) return;
        const item = validItems[idx];

        const blob = await audioPromises[idx];
        if (token !== activeQueueToken) return;

        callbacks?.onRoleStart?.(item.role);

        let playedNeural = false;
        if (blob) {
          playedNeural = await playAudioBlob(blob, token);
        }
        if (!playedNeural && token === activeQueueToken) {
          await speakItemWithBrowserFallback(item, token);
        }

        if (token !== activeQueueToken) return;
        if (idx + 1 < validItems.length) {
          await new Promise<void>((resolve) => {
            activePauseTimer = window.setTimeout(() => {
              activePauseTimer = null;
              resolve();
            }, 240);
          });
        }
      }
      if (token === activeQueueToken) {
        callbacks?.onComplete?.();
      }
    } finally {
      if (activeTtsAbort === abortController) {
        activeTtsAbort = null;
      }
    }
  })();
}
