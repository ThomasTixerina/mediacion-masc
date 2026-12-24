"use client";

import React from "react";
import { Lock, MessageSquare, Volume2 } from "lucide-react";
import ProceduralAvatar from "@/components/ProceduralAvatar";
import type { AvatarProfile, AvatarState, EmotionType } from "@/types/mediation";

interface AvatarCardProps {
  role: "avatarA" | "avatarB";
  profile: AvatarProfile;
  state: AvatarState;
  avatarSeed?: string;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getEmotionBadgeClasses(emocion: EmotionType, estres: number): {
  badge: string;
  bar: string;
  score: string;
} {
  if (emocion === "enojado" || estres >= 75) {
    return {
      badge: "bg-[#FFDAD6] text-[#93000A]",
      bar: "bg-[#BA1A1A]",
      score: "text-[#93000A]",
    };
  }
  if (
    emocion === "defensivo" ||
    emocion === "frustrado" ||
    emocion === "ansioso" ||
    estres >= 50
  ) {
    return {
      badge: "bg-[#FEF3C7] text-[#78350F]",
      bar: "bg-[#B45309]",
      score: "text-[#78350F]",
    };
  }
  if (emocion === "triste") {
    return {
      badge: "bg-[#E0EFF8] text-[#00334F]",
      bar: "bg-[#00334F]",
      score: "text-[#00334F]",
    };
  }
  return {
    badge: "bg-[#DCFCE7] text-[#14532D]",
    bar: "bg-[#15803D]",
    score: "text-[#14532D]",
  };
}

export default function AvatarCard({
  role,
  profile,
  state,
  avatarSeed,
  isSpeaking,
  isSelectedRecipient,
  isInCaucusWithThis,
  isExcludedByCaucus,
  participationPct,
  onSelectDirect,
  onToggleCaucus,
  disabled = false,
}: AvatarCardProps) {
  const palette = getEmotionBadgeClasses(state.emocion, state.estres);
  const emotionText =
    profile.genero === "F"
      ? EMOTION_LABELS[state.emocion].f
      : EMOTION_LABELS[state.emocion].m;
  const resolvedSeed = avatarSeed ?? `${role}:${profile.nombre}:${profile.edad}`;

  return (
    <article
      className={`relative rounded-xl border bg-white p-2.5 transition-all sm:p-3 ${
        isExcludedByCaucus
          ? "border-[#DFD9D4] bg-[#F5F3F0]/80 opacity-55"
          : isInCaucusWithThis
            ? "border-[#00334F] ring-2 ring-[#00334F]/15"
            : isSelectedRecipient
              ? "border-[#006A63] ring-2 ring-[#006A63]/15"
              : "border-[#DFD9D4] hover:border-[#89726C]/60"
      }`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="shrink-0 sm:hidden">
            <ProceduralAvatar
              seed={resolvedSeed}
              role={role}
              genero={profile.genero}
              edad={profile.edad}
              emocion={state.emocion}
              estres={state.estres}
              isSpeaking={isSpeaking}
              size="sm"
              alt={`Avatar de ${profile.nombre}`}
            />
          </div>
          <div className="hidden shrink-0 sm:block">
            <ProceduralAvatar
              seed={resolvedSeed}
              role={role}
              genero={profile.genero}
              edad={profile.edad}
              emocion={state.emocion}
              estres={state.estres}
              isSpeaking={isSpeaking}
              size="md"
              alt={`Avatar de ${profile.nombre}`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="truncate text-[13px] font-semibold text-[#1B1C1A] sm:text-sm">
                <span className="sm:hidden">{profile.nombre.split(" ")[0]}</span>
                <span className="hidden sm:inline">{profile.nombre}</span>
              </h3>
              <span
                className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold sm:px-2 ${palette.badge}`}
              >
                {emotionText}
              </span>
            </div>

            <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-[#55423D]">
              <span
                className="truncate lg:line-clamp-2 lg:whitespace-normal"
                title={`${role === "avatarA" ? "Parte A" : "Parte B"} · ${profile.ocupacion}`}
              >
                {role === "avatarA" ? "Parte A" : "Parte B"}
                <span className="hidden sm:inline"> · {profile.ocupacion}</span>
              </span>
              <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#7A655F]">
                · {participationPct}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {isSpeaking ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#D8F3EF] px-2 py-1 text-[10px] font-semibold text-[#004D47]">
              <Volume2 className="h-3 w-3" />
              <span className="inline-flex h-2.5 items-end gap-0.5">
                <span className="animate-sound-bar-1 w-0.5 rounded-full bg-[#006A63]" />
                <span className="animate-sound-bar-2 w-0.5 rounded-full bg-[#006A63]" />
                <span className="animate-sound-bar-3 w-0.5 rounded-full bg-[#006A63]" />
              </span>
            </span>
          ) : isExcludedByCaucus ? (
            <span className="rounded-full bg-[#EFEEEB] px-2 py-0.5 text-[10px] font-medium text-[#55423D]">
              Espera
            </span>
          ) : null}

          <button
            type="button"
            onClick={onSelectDirect}
            disabled={disabled || isExcludedByCaucus}
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition sm:h-7 sm:w-7 ${
              isSelectedRecipient && !isExcludedByCaucus
                ? "border-[#006A63] bg-[#006A63] text-white"
                : "border-[#DFD9D4] bg-[#F5F3F0] text-[#55423D] hover:bg-[#EFEEEB] hover:text-[#1B1C1A]"
            } disabled:cursor-not-allowed disabled:opacity-40`}
            title={`Dirigirse directamente a ${profile.nombre}`}
            aria-label={`Hablar directo con ${profile.nombre}`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleCaucus}
            disabled={disabled}
            className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition sm:min-h-7 sm:flex-none ${
              isInCaucusWithThis
                ? "border-[#00334F] bg-[#00334F] text-white hover:bg-[#00446A]"
                : "border-[#DFD9D4] bg-[#F5F3F0] text-[#1B1C1A] hover:bg-[#E0EFF8] hover:text-[#00334F]"
            } disabled:cursor-not-allowed disabled:opacity-40`}
            title={
              isInCaucusWithThis
                ? "Salir de sesión privada (Caucus)"
                : `Iniciar sesión privada (Caucus) con ${profile.nombre}`
            }
          >
            <Lock className="h-3 w-3" />
            <span>{isInCaucusWithThis ? "Salir" : "Caucus"}</span>
          </button>
        </div>
      </div>

      {/* Slim Stress Indicator */}
      <div className="mt-2 flex items-center gap-2 sm:mt-2.5">
        <span className="text-[10px] font-medium text-[#55423D]">Estrés</span>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EFEEEB]">
          <div
            className={`h-full rounded-full transition-all duration-500 ${palette.bar}`}
            style={{ width: `${Math.min(100, Math.max(0, state.estres))}%` }}
          />
        </div>
        <span
          className={`font-mono text-[10px] font-semibold tabular-nums ${palette.score}`}
        >
          {state.estres}/100
        </span>
      </div>
    </article>
  );
}
