import { z } from "zod";
import {
  createCompletedDamChecklist,
  createEmptyDamChecklist,
} from "@/lib/damStructure";

export const MateriaSchema = z.enum([
  "Civil",
  "Familiar",
  "Mercantil",
  "Vecinal",
  "Escolar",
  "Administrativa",
]);
export type Materia = z.infer<typeof MateriaSchema>;

export const DifficultySchema = z.enum(["estandar", "gauntlet"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const EmotionSchema = z.enum([
  "enojado",
  "frustrado",
  "ansioso",
  "defensivo",
  "triste",
  "calmado",
  "reflexivo",
]);
export type EmotionType = z.infer<typeof EmotionSchema>;

export const GenderSchema = z.enum(["M", "F"]);
export type Gender = z.infer<typeof GenderSchema>;

export const AvatarProfileSchema = z.object({
  nombre: z.string().min(1),
  edad: z.number().int().min(18).max(99),
  ocupacion: z.string().min(1),
  genero: GenderSchema,
  relacionConContraparte: z.string().min(1),
  posicionInicial: z.string().min(1),
  interesesOcultos: z.array(z.string().min(1)).min(1),
  hechosOcultos: z.array(z.string().min(1)).min(1),
  emocionInicial: EmotionSchema,
  estresInicial: z.number().min(30).max(90),
  estiloComunicacion: z.string().min(1),
  zopa: z.string().min(1),
});
export type AvatarProfile = z.infer<typeof AvatarProfileSchema>;

export const GeneratedCaseSchema = z.object({
  titulo: z.string().min(1),
  materia: MateriaSchema,
  involucraNNA: z.boolean(),
  resumenPublico: z.string().min(1),
  avatarA: AvatarProfileSchema,
  avatarB: AvatarProfileSchema,
});
export type GeneratedCase = z.infer<typeof GeneratedCaseSchema>;

export interface MediationCase extends GeneratedCase {
  id: string;
  isCustom?: boolean;
}

export const AvatarStateSchema = z.object({
  emocion: EmotionSchema,
  estres: z.number().min(0).max(100),
});
export type AvatarState = z.infer<typeof AvatarStateSchema>;

export const RecipientSchema = z.enum(["both", "avatarA", "avatarB"]);
export type Recipient = z.infer<typeof RecipientSchema>;

export const CaucusTargetSchema = z.enum(["avatarA", "avatarB"]).nullable();
export type CaucusTarget = z.infer<typeof CaucusTargetSchema>;

export interface ChatMessage {
  id: string;
  sender: "mediator" | "avatarA" | "avatarB" | "system";
  content: string;
  timestamp: string;
  recipient: Recipient;
  isCaucus: boolean;
  caucusTarget: CaucusTarget;
  detectedTechnique?: string | null;
  tutorHint?: string | null;
}

export interface AgendaItem {
  id: string;
  tema: string;
  complejidad: "baja" | "media" | "alta";
  orden: number;
}

export interface OptionMatrixRow {
  id: string;
  tema: string;
  opcion: string;
  posturaA: string;
  posturaB: string;
  viabilidad: string;
}

export interface RotafolioState {
  agendaItems: AgendaItem[];
  optionMatrix: OptionMatrixRow[];
}

export interface ConvenioClause {
  id: string;
  que: string;
  quien: string;
  como: string;
  cuando: string;
  donde: string;
}

export interface ConvenioState {
  declaraciones: string;
  clausulas: ConvenioClause[];
  planContingencia: string;
  avisoCosaJuzgadaConfirmado: boolean;
  alertaValidacionNNAConfirmada: boolean;
}

export const DamChecklistSchema = z.object({
  s1_1_1: z.boolean().default(false),
  s1_1_2: z.boolean().default(false),
  s1_1_3: z.boolean().default(false),
  s1_1_4: z.boolean().default(false),
  s1_2_1: z.boolean().default(false),
  s1_2_2: z.boolean().default(false),
  s1_3_1: z.boolean().default(false),
  s1_3_2: z.boolean().default(false),
  s1_3_3: z.boolean().default(false),
  s1_3_4: z.boolean().default(false),
  s1_4_1: z.boolean().default(false),
  s1_4_2: z.boolean().default(false),
  s1_4_3: z.boolean().default(false),
  s1_4_4: z.boolean().default(false),
  s1_4_5: z.boolean().default(false),
  s1_4_6: z.boolean().default(false),
  s1_4_7: z.boolean().default(false),
  s1_5_1: z.boolean().default(false),
  s1_5_2: z.boolean().default(false),
  s1_6_1: z.boolean().default(false),
  s1_6_2: z.boolean().default(false),
  s1_6_3: z.boolean().default(false),
  s1_6_4: z.boolean().default(false),
  s1_6_5: z.boolean().default(false),
  s1_7_1: z.boolean().default(false),
  s1_7_2: z.boolean().default(false),
  s1_7_3: z.boolean().default(false),
});
export type DamChecklist = z.infer<typeof DamChecklistSchema>;

export const DEFAULT_DAM_CHECKLIST: DamChecklist = createEmptyDamChecklist();

export const COMPLETED_DAM_BEFORE_TURN_CHECKLIST: DamChecklist =
  createCompletedDamChecklist();

export const NarrationChecklistSchema = z.object({
  turnoInicioAcordado: z.boolean().default(false),
  narracionParteA: z.boolean().default(false),
  preguntasParteA: z.boolean().default(false),
  parafraseoYValidacionA: z.boolean().default(false),
  transicionYNarracionB: z.boolean().default(false),
  preguntasParafraseoB: z.boolean().default(false),
  resumenIntegrador: z.boolean().default(false),
});
export type NarrationChecklist = z.infer<typeof NarrationChecklistSchema>;

export const DEFAULT_NARRATION_CHECKLIST: NarrationChecklist = {
  turnoInicioAcordado: false,
  narracionParteA: false,
  preguntasParteA: false,
  parafraseoYValidacionA: false,
  transicionYNarracionB: false,
  preguntasParafraseoB: false,
  resumenIntegrador: false,
};

export const ChatRoomRequestSchema = z.object({
  mediationCase: GeneratedCaseSchema,
  messages: z.array(
    z.object({
      id: z.string(),
      sender: z.enum(["mediator", "avatarA", "avatarB", "system"]),
      content: z.string(),
      timestamp: z.string(),
      recipient: RecipientSchema,
      isCaucus: z.boolean(),
      caucusTarget: CaucusTargetSchema,
      detectedTechnique: z.string().nullable().optional(),
      tutorHint: z.string().nullable().optional(),
    })
  ),
  mediatorInput: z.string().min(1),
  recipient: RecipientSchema,
  caucusTarget: CaucusTargetSchema,
  difficulty: DifficultySchema,
  tutorMode: z.boolean(),
  currentStage: z.number().int().min(1).max(6),
  avatarAState: AvatarStateSchema,
  avatarBState: AvatarStateSchema,
  solicitante: z.enum(["avatarA", "avatarB"]).optional(),
  damChecklist: DamChecklistSchema.optional(),
  narrationChecklist: NarrationChecklistSchema.optional(),
  lastSpeaker: z.enum(["avatarA", "avatarB"]).nullable().optional(),
  rotafolio: z
    .object({
      agendaItems: z.array(
        z.object({
          id: z.string(),
          tema: z.string(),
          complejidad: z.enum(["baja", "media", "alta"]),
          orden: z.number(),
        })
      ),
      optionMatrix: z.array(
        z.object({
          id: z.string(),
          tema: z.string(),
          opcion: z.string(),
          posturaA: z.string(),
          posturaB: z.string(),
          viabilidad: z.string(),
        })
      ),
    })
    .optional(),
});
export type ChatRoomRequest = z.infer<typeof ChatRoomRequestSchema>;

export const AvatarReplyItemSchema = z.object({
  speaker: z.enum(["avatarA", "avatarB"]),
  message: z.string().min(1),
});
export type AvatarReplyItem = z.infer<typeof AvatarReplyItemSchema>;

export const ChatRoomResponseSchema = z.object({
  directorAction: z.enum(["RESPOND_NOW", "LISTEN_AND_WAIT"]).default("RESPOND_NOW"),
  speaker: z.enum(["avatarA", "avatarB"]),
  message: z.string().min(1),
  replies: z.array(AvatarReplyItemSchema).min(1).max(2).optional(),
  avatarAState: AvatarStateSchema,
  avatarBState: AvatarStateSchema,
  damChecklist: DamChecklistSchema.optional(),
  narrationChecklist: NarrationChecklistSchema.optional(),
  cleanedMediatorText: z.string().optional(),
  latencyMs: z.number().optional(),
  modelUsed: z.string().optional(),
  ragHitsCount: z.number().int().min(0).optional(),
  detectedTechnique: z.string().min(1),
  tutorHint: z.string().nullable(),
  suggestedStage: z.number().int().min(1).max(6),
});
export type ChatRoomResponse = z.infer<typeof ChatRoomResponseSchema>;

export const GenerateCaseRequestSchema = z.object({
  rawCaseText: z.string().min(10, "Describe brevemente el caso (al menos 10 caracteres)."),
  materia: MateriaSchema,
  difficulty: DifficultySchema,
});
export type GenerateCaseRequest = z.infer<typeof GenerateCaseRequestSchema>;

export const RubricNumericScoreSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(4),
  z.literal(5),
]);
export type RubricNumericScore = z.infer<typeof RubricNumericScoreSchema>;

export const RubricScoreValueSchema = z.union([
  RubricNumericScoreSchema,
  z.literal("N/A"),
]);
export type RubricScoreValue = z.infer<typeof RubricScoreValueSchema>;

export const RubricCriterionEvaluationSchema = z.object({
  id: z.number().int().min(1).max(20),
  score: RubricScoreValueSchema,
  observacion: z.string().min(1),
  evidencia: z.string().optional().default(""),
});
export type RubricCriterionEvaluation = z.infer<
  typeof RubricCriterionEvaluationSchema
>;

export const EvaluationResponseSchema = z.object({
  criterios: z.array(RubricCriterionEvaluationSchema).length(20),
  fortalezas: z.array(z.string().min(1)).min(1),
  areasMejora: z.array(z.string().min(1)).min(1),
  comentarioGeneral: z.string().min(1),
});
export type EvaluationResponse = z.infer<typeof EvaluationResponseSchema>;

export interface EvaluationReportData extends EvaluationResponse {
  evaluadoEn: string;
}

export const EvaluateRequestSchema = z.object({
  mediationCase: GeneratedCaseSchema,
  messages: z.array(
    z.object({
      id: z.string(),
      sender: z.enum(["mediator", "avatarA", "avatarB", "system"]),
      content: z.string(),
      timestamp: z.string(),
      recipient: RecipientSchema,
      isCaucus: z.boolean(),
      caucusTarget: CaucusTargetSchema,
      detectedTechnique: z.string().nullable().optional(),
      tutorHint: z.string().nullable().optional(),
    })
  ),
  rotafolio: z.object({
    agendaItems: z.array(
      z.object({
        id: z.string(),
        tema: z.string(),
        complejidad: z.enum(["baja", "media", "alta"]),
        orden: z.number(),
      })
    ),
    optionMatrix: z.array(
      z.object({
        id: z.string(),
        tema: z.string(),
        opcion: z.string(),
        posturaA: z.string(),
        posturaB: z.string(),
        viabilidad: z.string(),
      })
    ),
  }),
  convenio: z.object({
    declaraciones: z.string(),
    clausulas: z.array(
      z.object({
        id: z.string(),
        que: z.string(),
        quien: z.string(),
        como: z.string(),
        cuando: z.string(),
        donde: z.string(),
      })
    ),
    planContingencia: z.string(),
    avisoCosaJuzgadaConfirmado: z.boolean(),
    alertaValidacionNNAConfirmada: z.boolean(),
  }),
  difficulty: DifficultySchema,
  durationMinutes: z.number().int().min(1),
  elapsedSeconds: z.number().int().min(0),
  currentStage: z.number().int().min(1).max(6),
});
export type EvaluateRequest = z.infer<typeof EvaluateRequestSchema>;

export interface MediationSessionRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  mediationCase: MediationCase;
  difficulty: Difficulty;
  durationMinutes: 20 | 40 | 60;
  elapsedSeconds: number;
  currentStage: number;
  tutorMode: boolean;
  solicitante?: "avatarA" | "avatarB";
  damChecklist?: DamChecklist;
  narrationChecklist?: NarrationChecklist;
  avatarAState: AvatarState;
  avatarBState: AvatarState;
  messages: ChatMessage[];
  rotafolio: RotafolioState;
  convenio: ConvenioState;
  evaluation: EvaluationReportData | null;
}

export const MEDIATION_STAGES = [
  { id: 1, label: "1. Introductoria (DAM)", short: "DAM" },
  { id: 2, label: "2. Narración", short: "Narración" },
  { id: 3, label: "3. Clarificación y Agenda", short: "Agenda" },
  { id: 4, label: "4. Generación de Opciones", short: "Opciones" },
  { id: 5, label: "5. Evaluación de Opciones", short: "Evaluación" },
  { id: 6, label: "6. Cierre y Convenio", short: "Cierre" },
] as const;
