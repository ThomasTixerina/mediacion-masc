"use client";

import React from "react";
import {
  Lock,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { AvatarProfile, AvatarState, EmotionType } from "@/types/mediation";

interface AvatarCardProps {
  role: "avatarA" | "avatarB";
  profile: AvatarProfile;
  state: AvatarState;
  isSpeaking: boolean;
  isSelectedRecipient: boolean;
  isInCaucusWithThis: boolean;
  isExcludedByCaucus: boolean;
  participationPct: number;
  onSelectDirect: () => void;
  onToggleCaucus: () => void;
  disabled?: boolean;
}

const EMOTION_LABELS: Record<EmotionType, { m: string; f: string }> = {
  enojado: { m: "Enojado", f: "Enojada" },
  frustrado: { m: "Frustrado", f: "Frustrada" },
  ansioso: { m: "Ansioso", f: "Ansiosa" },
  defensivo: { m: "Defensivo", f: "Defensiva" },
  triste: { m: "Triste", f: "Triste" },
  calmado: { m: "Calmado", f: "Calmada" },
  reflexivo: { m: "Reflexivo", f: "Reflexiva" },
};

function getEmotionPalette(emocion: EmotionType, estres: number) {
  if (emocion === "enojado" || estres >= 75) {
    return {
      ring: "ring-red-500/70",
      auraBg: "#FEE2E2",
      badge: "bg-red-50 text-red-700 border-red-200",
      bar: "bg-red-500",
    };
  }
  if (
    emocion === "defensivo" ||
    emocion === "frustrado" ||
    emocion === "ansioso" ||
    estres >= 50
  ) {
    return {
      ring: "ring-amber-500/70",
      auraBg: "#FEF3C7",
      badge: "bg-amber-50 text-amber-800 border-amber-200",
      bar: "bg-amber-500",
    };
  }
  if (emocion === "triste") {
    return {
      ring: "ring-sky-500/60",
      auraBg: "#E0F2FE",
      badge: "bg-sky-50 text-sky-800 border-sky-200",
      bar: "bg-sky-500",
    };
  }
  return {
    ring: "ring-emerald-500/70",
    auraBg: "#D1FAE5",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    bar: "bg-emerald-600",
  };
}

function ExpressiveAvatarSVG({
  role,
  genero,
  emocion,
  estres,
  isSpeaking,
}: {
  role: "avatarA" | "avatarB";
  genero: "M" | "F";
  emocion: EmotionType;
  estres: number;
  isSpeaking: boolean;
}) {
  const palette = getEmotionPalette(emocion, estres);
  const skin = role === "avatarA" ? "#F2C6A0" : "#E5B48C";
  const hair = role === "avatarA" ? "#1E293B" : "#3B2820";
  const shirt = role === "avatarA" ? "#0F172A" : "#1E40AF";

  // Eyebrow angles based on emotion
  const renderEyebrows = () => {
    switch (emocion) {
      case "enojado":
        return (
          <>
            <path d="M36 44 L47 48" stroke={hair} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M64 44 L53 48" stroke={hair} strokeWidth="2.8" strokeLinecap="round" />
          </>
        );
      case "defensivo":
      case "frustrado":
        return (
          <>
            <path d="M36 45 L47 47" stroke={hair} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M64 43 L53 46" stroke={hair} strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case "ansioso":
      case "triste":
        return (
          <>
            <path d="M36 48 Q41 44 47 45" stroke={hair} strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M64 48 Q59 44 53 45" stroke={hair} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );
      case "reflexivo":
        return (
          <>
            <path d="M36 45 Q41 43 47 45" stroke={hair} strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M53 43 Q59 41 64 44" stroke={hair} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );
      default:
        return (
          <>
            <path d="M36 45 Q41 42 47 45" stroke={hair} strokeWidth="2.2" fill="none" strokeLinecap="round" />
            <path d="M53 45 Q59 42 64 45" stroke={hair} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        );
    }
  };

  // Mouth path based on emotion & speaking
  const renderMouth = () => {
    if (isSpeaking) {
      return (
        <ellipse
          cx="50"
          cy="66"
          rx="6"
          ry="4.2"
          fill="#7F1D1D"
          stroke="#1E293B"
          strokeWidth="1.4"
        />
      );
    }

    switch (emocion) {
      case "enojado":
        return (
          <path
            d="M42 68 Q50 61 58 68"
            stroke="#1E293B"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        );
      case "frustrado":
      case "defensivo":
        return (
          <path
            d="M43 67 L57 65"
            stroke="#1E293B"
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
        );
      case "ansioso":
        return (
          <path
            d="M43 67 Q46 64 50 67 Q54 70 57 67"
            stroke="#1E293B"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        );
      case "triste":
        return (
          <path
            d="M43 69 Q50 63 57 69"
            stroke="#1E293B"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
        );
      case "reflexivo":
        return (
          <path
            d="M44 66 Q50 68 56 65"
            stroke="#1E293B"
            strokeWidth="2.1"
            fill="none"
            strokeLinecap="round"
          />
        );
      case "calmado":
      default:
        return (
          <path
            d="M42 64 Q50 71 58 64"
            stroke="#1E293B"
            strokeWidth="2.3"
            fill="none"
            strokeLinecap="round"
          />
        );
    }
  };

  return (
    <div className="relative shrink-0">
      {isSpeaking && (
        <span
          className="animate-speak-pulse pointer-events-none absolute -inset-1 rounded-full ring-2 ring-emerald-500/80"
          aria-hidden="true"
        />
      )}
      <svg
        viewBox="0 0 100 100"
        className={`h-16 w-16 rounded-full ring-2 ${palette.ring} transition-all duration-300`}
        role="img"
        aria-label={`Avatar expresivo (${emocion})`}
      >
        <circle cx="50" cy="50" r="50" fill={palette.auraBg} />

        {/* Shoulders */}
        <path
          d="M16 98 C20 78, 34 75, 50 75 C66 75, 80 78, 84 98 Z"
          fill={shirt}
        />

        {/* Back hair for female */}
        {genero === "F" && (
          <path
            d="M24 48 C22 24, 34 16, 50 16 C66 16, 78 24, 76 48 L77 74 C70 76, 65 73, 64 68 L36 68 C35 73, 30 76, 23 74 Z"
            fill={hair}
          />
        )}

        {/* Neck */}
        <rect x="44" y="68" width="12" height="12" rx="4" fill={skin} />

        {/* Ears */}
        <circle cx="29" cy="54" r="4.2" fill={skin} />
        <circle cx="71" cy="54" r="4.2" fill={skin} />

        {/* Face */}
        <ellipse cx="50" cy="52" rx="21" ry="23" fill={skin} />

        {/* Top Hair */}
        {genero === "F" ? (
          <path
            d="M28 47 C30 28, 44 21, 56 23 C66 25, 72 34, 72 47 C66 36, 56 32, 43 34 C35 35, 31 41, 28 47 Z"
            fill={hair}
          />
        ) : (
          <path
            d="M28 47 C27 29, 37 21, 50 21 C63 21, 73 29, 72 47 C69 37, 63 32, 50 32 C38 32, 31 37, 28 47 Z"
            fill={hair}
          />
        )}

        {/* High stress blush / tension */}
        {estres >= 70 && (
          <>
            <circle cx="37" cy="59" r="3.5" fill="#EF4444" opacity="0.22" />
            <circle cx="63" cy="59" r="3.5" fill="#EF4444" opacity="0.22" />
          </>
        )}

        {/* Eyes */}
        <circle cx="42" cy="52" r="2.7" fill="#0F172A" />
        <circle cx="58" cy="52" r="2.7" fill="#0F172A" />
        <circle cx="43" cy="51" r="0.9" fill="#FFFFFF" />
        <circle cx="59" cy="51" r="0.9" fill="#FFFFFF" />

        {renderEyebrows()}
        {renderMouth()}

        {/* Sweat drop when anxious or very high stress */}
        {(emocion === "ansioso" || estres >= 80) && (
          <path
            d="M68 38 C70 41, 71 44, 68 45 C65 44, 66 41, 68 38 Z"
            fill="#38BDF8"
            opacity="0.85"
          />
        )}
      </svg>
    </div>
  );
}

export default function AvatarCard({
  role,
  profile,
  state,
  isSpeaking,
  isSelectedRecipient,
  isInCaucusWithThis,
  isExcludedByCaucus,
  participationPct,
  onSelectDirect,
  onToggleCaucus,
  disabled = false,
}: AvatarCardProps) {
  const palette = getEmotionPalette(state.emocion, state.estres);
  const emotionText =
    profile.genero === "F"
      ? EMOTION_LABELS[state.emocion].f
      : EMOTION_LABELS[state.emocion].m;

  return (
    <div
      className={`relative rounded-xl border bg-white p-3.5 shadow-xs transition-all ${
        isExcludedByCaucus
          ? "border-slate-200 bg-slate-50/80 opacity-55"
          : isInCaucusWithThis
            ? "border-indigo-500 ring-2 ring-indigo-500/20"
            : isSelectedRecipient
              ? "border-emerald-600 ring-2 ring-emerald-500/20"
              : "border-slate-200 hover:border-slate-300"
      }`}
    >
      {/* Top Row: Avatar + Identity + Speaking Indicator */}
      <div className="flex items-start gap-3">
        <ExpressiveAvatarSVG
          role={role}
          genero={profile.genero}
          emocion={state.emocion}
          estres={state.estres}
          isSpeaking={isSpeaking}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              {role === "avatarA" ? "Parte A" : "Parte B"}
            </span>
            {isSpeaking ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <Volume2 className="h-3 w-3" />
                Hablando
                <span className="inline-flex h-3 items-end gap-0.5">
                  <span className="animate-sound-bar-1 w-0.5 rounded-full bg-emerald-600" />
                  <span className="animate-sound-bar-2 w-0.5 rounded-full bg-emerald-600" />
                  <span className="animate-sound-bar-3 w-0.5 rounded-full bg-emerald-600" />
                </span>
              </span>
            ) : isInCaucusWithThis ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                <Lock className="h-3 w-3" />
                En Caucus
              </span>
            ) : isExcludedByCaucus ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                En sala de espera
              </span>
            ) : (
              <span className="text-[11px] font-medium text-slate-400">
                Participación: {participationPct}%
              </span>
            )}
          </div>

          <h3 className="truncate text-sm font-bold text-slate-900">
            {profile.nombre}
          </h3>
          <p className="truncate text-xs text-slate-500">
            {profile.edad} años · {profile.ocupacion}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${palette.badge}`}
            >
              {state.estres >= 70 ? (
                <ShieldAlert className="h-3 w-3" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              {emotionText}
            </span>
          </div>
        </div>
      </div>

      {/* Stress Bar */}
      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="font-medium text-slate-600">Nivel de estrés</span>
          <span
            className={`font-bold ${
              state.estres >= 75
                ? "text-red-600"
                : state.estres >= 50
                  ? "text-amber-600"
                  : "text-emerald-700"
            }`}
          >
            {state.estres}/100
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${palette.bar}`}
            style={{ width: `${Math.min(100, Math.max(0, state.estres))}%` }}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onSelectDirect}
          disabled={disabled || isExcludedByCaucus}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
            isSelectedRecipient && !isExcludedByCaucus
              ? "bg-slate-900 text-white"
              : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
          } disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Hablar directo
        </button>
        <button
          type="button"
          onClick={onToggleCaucus}
          disabled={disabled}
          className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
            isInCaucusWithThis
              ? "bg-indigo-600 text-white hover:bg-indigo-700"
              : "border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100"
          } disabled:cursor-not-allowed disabled:opacity-40`}
          title={
            isInCaucusWithThis
              ? "Salir de sesión privada (Caucus)"
              : `Iniciar sesión privada (Caucus) con ${profile.nombre}`
          }
        >
          <Lock className="h-3.5 w-3.5" />
          {isInCaucusWithThis ? "Salir Caucus" : "Caucus"}
        </button>
      </div>
    </div>
  );
}
