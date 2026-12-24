"use client";

import React, { useMemo } from "react";
import type { EmotionType, Gender } from "@/types/mediation";

export interface ProceduralAvatarProps {
  seed: string;
  role: "avatarA" | "avatarB";
  genero: Gender;
  edad?: number;
  emocion?: EmotionType;
  estres?: number;
  isSpeaking?: boolean;
  size?: "sm" | "md" | "lg";
  alt?: string;
}

const SKIN_TONES = [
  { base: "#F6D5BE", shade: "#E5BFA5", cheek: "#E28B7D" },
  { base: "#ECC09F", shade: "#D9A885", cheek: "#D98374" },
  { base: "#DDA881", shade: "#C68F68", cheek: "#C87262" },
  { base: "#C98D67", shade: "#B07551", cheek: "#B56254" },
  { base: "#B27754", shade: "#99603F", cheek: "#9E5144" },
  { base: "#F3CEB2", shade: "#DFB697", cheek: "#DC8A7D" },
] as const;

const HAIR_COLORS = [
  { main: "#231D1A", highlight: "#3B312C" }, // Negro suave
  { main: "#3E2A20", highlight: "#5A3F31" }, // Castaño oscuro
  { main: "#5C3D2E", highlight: "#7A5441" }, // Castaño cálido
  { main: "#4A2E23", highlight: "#6C4535" }, // Chocolate
  { main: "#2B2623", highlight: "#443D39" }, // Espresso
  { main: "#7A5238", highlight: "#996B4E" }, // Castaño claro
] as const;

const MATURE_HAIR_COLORS = [
  { main: "#5E5955", highlight: "#8B847E" }, // Entrecano
  { main: "#9A9590", highlight: "#BEB9B3" }, // Canoso elegante
] as const;

const OUTFIT_COLORS = [
  "#7C2D12", // Terracota
  "#006A63", // Verde azulado sereno
  "#00334F", // Azul profundo
  "#55423D", // Taupe oscuro
  "#4A5D4E", // Verde salvia profundo
  "#6B2737", // Vino institucional
  "#9A6B2F", // Ocre cálido
] as const;

const BACKDROPS = [
  "#F9DCD4", // Terracota suave
  "#E0EFF8", // Azul sereno
  "#D8F3EF", // Menta cálida
  "#FEF3C7", // Ámbar arena
  "#EFE7DF", // Piedra cálida
  "#E6EAE4", // Salvia clara
] as const;

const GLASSES_COLORS = ["#2B2623", "#4A525A", "#8B6F47"] as const;

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function nextRand(state: { value: number }): number {
  // Mulberry32 deterministic PRNG
  let t = (state.value += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pickIndex(state: { value: number }, len: number): number {
  return Math.floor(nextRand(state) * len) % len;
}

interface AvatarTraits {
  skin: (typeof SKIN_TONES)[number];
  hair: { main: string; highlight: string };
  hairStyle: number; // 0..5
  facialHair: number; // 0=none, 1=beard, 2=goatee, 3=mustache
  glasses: number; // 0=none, 1=round, 2=rect
  glassesColor: string;
  earrings: boolean;
  outfitStyle: number; // 0=blazer, 1=vneck, 2=buttonShirt, 3=turtleneck, 4=cardigan
  outfitColor: string;
  backdrop: string;
}

function generateTraits(
  seed: string,
  role: "avatarA" | "avatarB",
  genero: Gender,
  edad?: number
): AvatarTraits {
  // Use base session seed for collision-free A vs B colors/backdrops
  const baseKey = seed.replace(/:avatar[AB].*$/, "");
  const pairState = { value: hashSeed(`pair:${baseKey}`) };
  const outfitIdxA = pickIndex(pairState, OUTFIT_COLORS.length);
  const outfitIdxB =
    (outfitIdxA + 1 + pickIndex(pairState, OUTFIT_COLORS.length - 1)) %
    OUTFIT_COLORS.length;
  const backdropIdxA = pickIndex(pairState, BACKDROPS.length);
  const backdropIdxB =
    (backdropIdxA + 1 + pickIndex(pairState, BACKDROPS.length - 1)) %
    BACKDROPS.length;

  const state = { value: hashSeed(`${seed}|${role}|${genero}`) };
  const skin = SKIN_TONES[pickIndex(state, SKIN_TONES.length)];

  const isMature = typeof edad === "number" && edad >= 52;
  const hair =
    isMature && nextRand(state) < 0.65
      ? MATURE_HAIR_COLORS[pickIndex(state, MATURE_HAIR_COLORS.length)]
      : HAIR_COLORS[pickIndex(state, HAIR_COLORS.length)];

  // Role offset guarantees distinct silhouettes even for same-gender cases
  const hairBase = pickIndex(state, 6);
  const hairStyle = role === "avatarA" ? hairBase : (hairBase + 3) % 6;

  const facialHair =
    genero === "M" ? (nextRand(state) < 0.45 ? 0 : 1 + pickIndex(state, 3)) : 0;

  const glassesRoll = nextRand(state);
  const glasses = glassesRoll < 0.58 ? 0 : glassesRoll < 0.8 ? 1 : 2;
  const glassesColor = GLASSES_COLORS[pickIndex(state, GLASSES_COLORS.length)];
  const earrings = genero === "F" && nextRand(state) < 0.6;
  const outfitStyle = pickIndex(state, 5);

  return {
    skin,
    hair,
    hairStyle,
    facialHair,
    glasses,
    glassesColor,
    earrings,
    outfitStyle,
    outfitColor: OUTFIT_COLORS[role === "avatarA" ? outfitIdxA : outfitIdxB],
    backdrop: BACKDROPS[role === "avatarA" ? backdropIdxA : backdropIdxB],
  };
}

function getSizeClasses(size: "sm" | "md" | "lg"): string {
  switch (size) {
    case "sm":
      return "h-8 w-8";
    case "lg":
      return "h-16 w-16";
    case "md":
    default:
      return "h-12 w-12";
  }
}

export default function ProceduralAvatar({
  seed,
  role,
  genero,
  edad,
  emocion = "calmado",
  estres = 40,
  isSpeaking = false,
  size = "md",
  alt = "Avatar",
}: ProceduralAvatarProps) {
  const traits = useMemo(
    () => generateTraits(seed, role, genero, edad),
    [seed, role, genero, edad]
  );

  const clipId = useMemo(
    () => `av-clip-${hashSeed(`${seed}|${role}|${size}`).toString(36)}`,
    [seed, role, size]
  );

  const renderBackHair = () => {
    if (genero !== "F") return null;
    const { main } = traits.hair;
    switch (traits.hairStyle) {
      case 0: // Long straight
        return (
          <path
            d="M23 48 C22 24, 34 15, 50 15 C66 15, 78 24, 77 48 L79 84 C73 86, 66 84, 64 78 L36 78 C34 84, 27 86, 21 84 Z"
            fill={main}
          />
        );
      case 1: // Wavy bob
        return (
          <path
            d="M23 47 C22 25, 34 16, 50 16 C66 16, 78 25, 77 47 C79 58, 76 68, 70 72 L30 72 C24 68, 21 58, 23 47 Z"
            fill={main}
          />
        );
      case 2: // High bun / chongo
        return (
          <>
            <circle cx="50" cy="14" r="10.5" fill={main} />
            <ellipse cx="50" cy="21" rx="7" ry="2.2" fill={traits.outfitColor} opacity="0.85" />
          </>
        );
      case 3: // Side ponytail
        return (
          <>
            <path
              d="M66 36 C78 36, 86 48, 84 68 C82 74, 77 77, 73 74 C76 65, 74 52, 65 44 Z"
              fill={main}
            />
            <circle cx="67" cy="40" r="3" fill={traits.outfitColor} />
          </>
        );
      case 4: // Voluminous curls
        return (
          <g fill={main}>
            <circle cx="26" cy="40" r="11" />
            <circle cx="74" cy="40" r="11" />
            <circle cx="24" cy="54" r="10" />
            <circle cx="76" cy="54" r="10" />
            <circle cx="29" cy="65" r="9" />
            <circle cx="71" cy="65" r="9" />
            <circle cx="50" cy="27" r="18" />
          </g>
        );
      case 5: // Short layered
      default:
        return (
          <path
            d="M25 46 C24 25, 35 17, 50 17 C65 17, 76 25, 75 46 L73 61 L27 61 Z"
            fill={main}
          />
        );
    }
  };

  const renderFrontHair = () => {
    const { main, highlight } = traits.hair;
    if (genero === "F") {
      switch (traits.hairStyle) {
        case 0: // Side part long
          return (
            <g>
              <path
                d="M28 46 C28 28, 41 21, 56 22 C67 24, 72 34, 72 46 C66 35, 55 31, 41 34 C34 36, 30 41, 28 46 Z"
                fill={main}
              />
              <path
                d="M36 28 Q49 23 62 29"
                stroke={highlight}
                strokeWidth="2"
                fill="none"
                strokeLinecap="round"
                opacity="0.7"
              />
            </g>
          );
        case 1: // Bob with soft bangs
          return (
            <path
              d="M27 46 C27 27, 38 20, 50 20 C62 20, 73 27, 73 46 C68 38, 61 36, 54 37 C46 38, 39 36, 27 46 Z"
              fill={main}
            />
          );
        case 2: // Slicked back bun
        case 3: // Side ponytail
          return (
            <path
              d="M29 45 C29 27, 40 20, 50 20 C60 20, 71 27, 71 45 C65 34, 57 30, 50 30 C43 30, 35 34, 29 45 Z"
              fill={main}
            />
          );
        case 4: // Curls crown
          return (
            <g fill={main}>
              <circle cx="34" cy="30" r="8" />
              <circle cx="44" cy="25" r="9" />
              <circle cx="56" cy="25" r="9" />
              <circle cx="66" cy="30" r="8" />
            </g>
          );
        case 5: // Short layered fringe
        default:
          return (
            <path
              d="M28 46 C27 28, 38 20, 51 21 C64 22, 72 30, 72 46 C65 36, 57 33, 47 35 C38 37, 32 39, 28 46 Z"
              fill={main}
            />
          );
      }
    }

    // Male hairstyles (0..5)
    switch (traits.hairStyle) {
      case 0: // Classic side part
        return (
          <g>
            <path
              d="M28 47 C26 28, 36 19, 51 19 C65 19, 74 28, 72 47 C68 36, 61 31, 47 32 C37 33, 31 39, 28 47 Z"
              fill={main}
            />
            <path
              d="M36 27 Q49 22 61 27"
              stroke={highlight}
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
              opacity="0.7"
            />
          </g>
        );
      case 1: // Short textured crop
        return (
          <path
            d="M29 44 C28 29, 37 22, 50 22 C63 22, 72 29, 71 44 L67 36 L60 32 L50 34 L40 32 L33 36 Z"
            fill={main}
          />
        );
      case 2: // Wavy volume top
        return (
          <path
            d="M28 46 C26 27, 35 16, 48 16 C59 16, 69 21, 72 30 C73 36, 73 42, 72 46 C67 36, 60 31, 49 32 C38 32, 32 37, 28 46 Z"
            fill={main}
          />
        );
      case 3: // Executive combed-back
        return (
          <g>
            <path
              d="M28 46 C28 26, 38 19, 50 19 C62 19, 72 26, 72 46 C69 36, 63 29, 50 29 C37 29, 31 36, 28 46 Z"
              fill={main}
            />
            <path
              d="M39 24 L42 29 M50 22 L50 28 M61 24 L58 29"
              stroke={highlight}
              strokeWidth="1.4"
              opacity="0.6"
              strokeLinecap="round"
            />
          </g>
        );
      case 4: // Curly top
        return (
          <g fill={main}>
            <circle cx="34" cy="30" r="7.5" />
            <circle cx="43" cy="24" r="8.5" />
            <circle cx="54" cy="23" r="8.5" />
            <circle cx="65" cy="29" r="7.5" />
            <circle cx="30" cy="40" r="5" />
            <circle cx="70" cy="40" r="5" />
          </g>
        );
      case 5: // Mature receding sides
      default:
        return (
          <path
            d="M28 46 C27 32, 32 23, 39 22 C43 21, 46 25, 50 25 C54 25, 57 21, 61 22 C68 23, 73 32, 72 46 C69 37, 64 33, 59 33 C55 33, 53 30, 50 30 C47 30, 45 33, 41 33 C36 33, 31 37, 28 46 Z"
            fill={main}
          />
        );
    }
  };

  const renderFacialHair = () => {
    if (genero !== "M" || traits.facialHair === 0) return null;
    const { main } = traits.hair;
    if (traits.facialHair === 1) {
      // Full neat beard
      return (
        <path
          d="M31 54 C30 67, 38 76, 50 76 C62 76, 70 67, 69 54 L65 55 C64 62, 59 68, 50 68 C41 68, 36 62, 35 55 Z"
          fill={main}
          opacity="0.88"
        />
      );
    }
    if (traits.facialHair === 2) {
      // Goatee
      return (
        <g fill={main} opacity="0.88">
          <path d="M41 63 Q50 59 59 63 L57 65 Q50 63 43 65 Z" />
          <path d="M43 68 Q50 76 57 68 Q54 71 50 71 Q46 71 43 68 Z" />
        </g>
      );
    }
    // Subtle mustache
    return (
      <path
        d="M41 62 Q46 58.5 50 61 Q54 58.5 59 62 Q54 62.5 50 62 Q46 62.5 41 62 Z"
        fill={main}
        opacity="0.85"
      />
    );
  };

  const renderOutfit = () => {
    const c = traits.outfitColor;
    switch (traits.outfitStyle) {
      case 0: // Blazer + white inner collar
        return (
          <g>
            <path d="M14 100 C18 78, 33 74, 50 74 C67 74, 82 78, 86 100 Z" fill={c} />
            <path d="M42 74 L50 93 L58 74 Z" fill="#FFFFFF" />
            <path d="M36 75 L44 92 L41 74 Z" fill="#1B1C1A" opacity="0.16" />
            <path d="M64 75 L56 92 L59 74 Z" fill="#1B1C1A" opacity="0.16" />
          </g>
        );
      case 1: // V-neck sweater
        return (
          <g>
            <path d="M14 100 C18 78, 33 74, 50 74 C67 74, 82 78, 86 100 Z" fill={c} />
            <path d="M41 74 L50 86 L59 74 Z" fill={traits.skin.shade} />
            <path
              d="M41 74 L50 86 L59 74"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              opacity="0.45"
            />
          </g>
        );
      case 2: // Buttoned shirt
        return (
          <g>
            <path d="M14 100 C18 78, 33 74, 50 74 C67 74, 82 78, 86 100 Z" fill={c} />
            <path d="M42 74 L50 82 L44 85 Z" fill="#FFFFFF" opacity="0.9" />
            <path d="M58 74 L50 82 L56 85 Z" fill="#FFFFFF" opacity="0.9" />
            <circle cx="50" cy="87" r="1.2" fill="#FFFFFF" opacity="0.8" />
            <circle cx="50" cy="93" r="1.2" fill="#FFFFFF" opacity="0.8" />
          </g>
        );
      case 3: // Turtleneck
        return (
          <g>
            <path d="M14 100 C18 78, 33 74, 50 74 C67 74, 82 78, 86 100 Z" fill={c} />
            <rect x="40" y="69" width="20" height="10" rx="4" fill={c} />
            <path
              d="M40 74 L60 74"
              stroke="#000000"
              strokeWidth="1.2"
              opacity="0.15"
            />
          </g>
        );
      case 4: // Cardigan over cream shirt
      default:
        return (
          <g>
            <path d="M14 100 C18 78, 33 74, 50 74 C67 74, 82 78, 86 100 Z" fill={c} />
            <path d="M43 74 L43 100 L57 100 L57 74 Z" fill="#FBF9F6" />
          </g>
        );
    }
  };

  const renderEyebrows = () => {
    const stroke = traits.hair.main;
    switch (emocion) {
      case "enojado":
        return (
          <>
            <path d="M36 43 L46 46.5" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M64 43 L54 46.5" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case "defensivo":
      case "frustrado":
        return (
          <>
            <path d="M36 44 L46 45.8" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M64 42.5 L54 45.2" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case "ansioso":
      case "triste":
        return (
          <>
            <path d="M36 46.5 Q41 43 46 44.2" stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M64 46.5 Q59 43 54 44.2" stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );
      case "reflexivo":
        return (
          <>
            <path d="M36 44.5 Q41 42.5 46 44.2" stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M54 42.5 Q59 40.5 64 43.2" stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );
      case "calmado":
      default:
        return (
          <>
            <path d="M36 44 Q41 41.8 46 44" stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M54 44 Q59 41.8 64 44" stroke={stroke} strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        );
    }
  };

  const renderMouth = () => {
    const lipStroke = genero === "F" ? "#8E3B35" : "#4A2B24";
    if (isSpeaking) {
      return (
        <ellipse
          cx="50"
          cy="65.5"
          rx="5.2"
          ry="3.6"
          fill="#7F2929"
          stroke={lipStroke}
          strokeWidth="1.2"
        />
      );
    }

    switch (emocion) {
      case "enojado":
        return (
          <path d="M43 67 Q50 61.5 57 67" stroke={lipStroke} strokeWidth="2.1" fill="none" strokeLinecap="round" />
        );
      case "frustrado":
      case "defensivo":
        return (
          <path d="M43.5 66 L56.5 64.5" stroke={lipStroke} strokeWidth="2.1" fill="none" strokeLinecap="round" />
        );
      case "ansioso":
        return (
          <path d="M43.5 66 Q46.5 63.8 50 66 Q53.5 68 56.5 65.8" stroke={lipStroke} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        );
      case "triste":
        return (
          <path d="M43.5 67.5 Q50 62.5 56.5 67.5" stroke={lipStroke} strokeWidth="2" fill="none" strokeLinecap="round" />
        );
      case "reflexivo":
        return (
          <path d="M44.5 65 Q50 66.5 55.5 64.2" stroke={lipStroke} strokeWidth="1.9" fill="none" strokeLinecap="round" />
        );
      case "calmado":
      default:
        return (
          <path d="M43 63.5 Q50 69.5 57 63.5" stroke={lipStroke} strokeWidth="2" fill="none" strokeLinecap="round" />
        );
    }
  };

  return (
    <div className={`relative shrink-0 ${getSizeClasses(size)}`}>
      {isSpeaking && (
        <span
          className="animate-speak-pulse pointer-events-none absolute -inset-1 rounded-full ring-2 ring-[#006A63]/75"
          aria-hidden="true"
        />
      )}
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full rounded-full ring-1 ring-[#1B1C1A]/10"
        role="img"
        aria-label={alt}
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="50" cy="50" r="50" />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {/* Warm soft backdrop */}
          <circle cx="50" cy="50" r="50" fill={traits.backdrop} />
          {/* Subtle inner light arc */}
          <circle cx="50" cy="36" r="38" fill="#FFFFFF" opacity="0.18" />

          {renderBackHair()}
          {renderOutfit()}

          {/* Neck */}
          <rect x="44" y="66" width="12" height="12" rx="4" fill={traits.skin.shade} />

          {/* Ears */}
          <circle cx="29.5" cy="53" r="4" fill={traits.skin.base} />
          <circle cx="70.5" cy="53" r="4" fill={traits.skin.base} />

          {/* Subtle earrings */}
          {traits.earrings && (
            <>
              <circle cx="29" cy="57.2" r="1.6" fill="#E6C27A" />
              <circle cx="71" cy="57.2" r="1.6" fill="#E6C27A" />
            </>
          )}

          {/* Face */}
          <ellipse cx="50" cy="51.5" rx="20.5" ry="22.5" fill={traits.skin.base} />

          {/* Blush (subtle normally, stronger with high stress) */}
          <circle
            cx="37"
            cy="58"
            r="3.6"
            fill={traits.skin.cheek}
            opacity={estres >= 70 ? 0.34 : 0.16}
          />
          <circle
            cx="63"
            cy="58"
            r="3.6"
            fill={traits.skin.cheek}
            opacity={estres >= 70 ? 0.34 : 0.16}
          />

          {/* Subtle nose */}
          <path
            d="M49.5 52 Q48.2 57.5 51.2 57.8"
            stroke={traits.skin.shade}
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
          />

          {renderFacialHair()}

          {/* Eyes */}
          <circle cx="41.8" cy="51" r="2.6" fill="#1B1C1A" />
          <circle cx="58.2" cy="51" r="2.6" fill="#1B1C1A" />
          <circle cx="42.7" cy="50" r="0.9" fill="#FFFFFF" />
          <circle cx="59.1" cy="50" r="0.9" fill="#FFFFFF" />

          {renderEyebrows()}
          {renderMouth()}

          {/* Optional glasses */}
          {traits.glasses === 1 && (
            <g fill="none" stroke={traits.glassesColor} strokeWidth="1.8">
              <circle cx="41.8" cy="51" r="6.8" />
              <circle cx="58.2" cy="51" r="6.8" />
              <path d="M48.6 50.8 L51.4 50.8" />
              <path d="M35 50 L29.5 49.5 M65 50 L70.5 49.5" opacity="0.7" />
            </g>
          )}
          {traits.glasses === 2 && (
            <g fill="none" stroke={traits.glassesColor} strokeWidth="1.8">
              <rect x="34.5" y="45.8" width="14" height="9.8" rx="2.6" />
              <rect x="51.5" y="45.8" width="14" height="9.8" rx="2.6" />
              <path d="M48.5 49.8 L51.5 49.8" />
              <path d="M34.5 49.5 L29.5 49 M65.5 49.5 L70.5 49" opacity="0.7" />
            </g>
          )}

          {renderFrontHair()}

          {/* Sweat drop when anxious or very high stress */}
          {(emocion === "ansioso" || estres >= 80) && (
            <path
              d="M68 37 C70 40.5, 71 43.5, 68 44.5 C65 43.5, 66 40.5, 68 37 Z"
              fill="#67B7DC"
              opacity="0.9"
            />
          )}
        </g>
      </svg>
    </div>
  );
}
