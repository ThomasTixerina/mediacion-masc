import { z } from "zod";
import {
  createCompletedDamChecklist,
  createEmptyDamChecklist,
} from "@/lib/damStructure";
import {
  createEmptyStageChecklists,
  type StageChecklists,
} from "@/lib/stageStructure";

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

export const InstitutionModeSchema = z.enum(["publico", "privado"]);
export type InstitutionMode = z.infer<typeof InstitutionModeSchema>;

export const InitialStageSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);
export type InitialStage = z.infer<typeof InitialStageSchema>;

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
  contextoPrevio: z.string().min(1).optional(),
  tercerosAfectados: z.array(z.string().min(1)).optional(),
  criteriosObjetivos: z.array(z.string().min(1)).optional(),
  trampaPruebaRealidad: z.string().min(1).optional(),
});
export type AvatarProfile = z.infer<typeof AvatarProfileSchema>;

export const PotentialAgendaThemeSchema = z.object({
  tema: z.string().min(1),
  complejidad: z.enum(["baja", "media", "alta"]),
});
export type PotentialAgendaTheme = z.infer<typeof PotentialAgendaThemeSchema>;

export const GeneratedCaseSchema = z.object({
  titulo: z.string().min(1),
  materia: MateriaSchema,
  involucraNNA: z.boolean(),
  resumenPublico: z.string().min(1),
  avatarA: AvatarProfileSchema,
  avatarB: AvatarProfileSchema,
  temasPotencialesAgenda: z.array(PotentialAgendaThemeSchema).optional(),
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

export const InteresItemSchema = z.object({
  id: z.string(),
  parte: z.enum(["avatarA", "avatarB", "comun"]),
  texto: z.string(),
  validado: z.boolean(),
});
export type InteresItem = z.infer<typeof InteresItemSchema>;

export const AcuerdoColumnaRowSchema = z.object({
  id: z.string(),
  tema: z.string(),
  compromisoA: z.string(),
  compromisoB: z.string(),
  acuerdoAmbos: z.string(),
});
export type AcuerdoColumnaRow = z.infer<typeof AcuerdoColumnaRowSchema>;

export const AgendaItemSchema = z.object({
  id: z.string(),
  tema: z.string(),
  complejidad: z.enum(["baja", "media", "alta"]),
  orden: z.number(),
  validadoA: z.boolean().optional(),
  validadoB: z.boolean().optional(),
  estado: z
    .enum(["pendiente", "en_curso", "acordado", "sin_acuerdo"])
    .optional(),
});
export type AgendaItem = z.infer<typeof AgendaItemSchema>;

export const OptionMatrixRowSchema = z.object({
  id: z.string(),
  tema: z.string(),
  opcion: z.string(),
  posturaA: z.string(),
  posturaB: z.string(),
  viabilidad: z.string(),
  temaId: z.string().optional(),
  propuestaPor: z.enum(["avatarA", "avatarB", "ambos"]).optional(),
  criterioObjetivo: z.string().optional(),
  ventajasDesventajas: z.string().optional(),
  estatus: z
    .enum(["lluvia", "en_evaluacion", "acordada", "descartada"])
    .optional(),
});
export type OptionMatrixRow = z.infer<typeof OptionMatrixRowSchema>;

export const RotafolioStateSchema = z.object({
  agendaItems: z.array(AgendaItemSchema),
  optionMatrix: z.array(OptionMatrixRowSchema),
  intereses: z.array(InteresItemSchema).optional(),
  acuerdosColumnas: z.array(AcuerdoColumnaRowSchema).optional(),
});
export type RotafolioState = z.infer<typeof RotafolioStateSchema>;

export const TipoCierreSchema = z.enum([
  "pendiente",
  "acuerdo_total",
  "acuerdo_parcial",
  "sin_acuerdo",
]);
export type TipoCierre = z.infer<typeof TipoCierreSchema>;

export const ConvenioClauseSchema = z.object({
  id: z.string(),
  que: z.string(),
  quien: z.string(),
  como: z.string(),
  cuando: z.string(),
  donde: z.string(),
});
export type ConvenioClause = z.infer<typeof ConvenioClauseSchema>;

export const ConvenioStateSchema = z.object({
  declaraciones: z.string(),
  clausulas: z.array(ConvenioClauseSchema),
  planContingencia: z.string(),
  avisoCosaJuzgadaConfirmado: z.boolean(),
  alertaValidacionNNAConfirmada: z.boolean(),
  tipoCierre: TipoCierreSchema.optional(),
  clausulasMorales: z.string().optional(),
  temasPendientes: z.string().optional(),
  motivoSinAcuerdo: z.string().optional(),
  avisoEjecucionIncumplimientoConfirmado: z.boolean().optional(),
  confirmacionLibreA: z.boolean().optional(),
  confirmacionLibreB: z.boolean().optional(),
  verificacionLeyTercerosConfirmada: z.boolean().optional(),
  constanciaSinAcuerdoConfirmada: z.boolean().optional(),
});
export type ConvenioState = z.infer<typeof ConvenioStateSchema>;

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

export const Stage2ChecklistSchema = z.object({
  n2_1: z.boolean().default(false),
  n2_2: z.boolean().default(false),
  n2_3_1: z.boolean().default(false),
  n2_3_2: z.boolean().default(false),
  n2_3_3: z.boolean().default(false),
  n2_3_4: z.boolean().default(false),
  n2_4: z.boolean().default(false),
  n2_5: z.boolean().default(false),
  n2_6: z.boolean().default(false),
  n2_7: z.boolean().default(false),
  n2_8: z.boolean().default(false),
  n2_9: z.boolean().default(false),
});
export type Stage2Checklist = z.infer<typeof Stage2ChecklistSchema>;

export const Stage3ChecklistSchema = z.object({
  c3_1: z.boolean().default(false),
  c3_2: z.boolean().default(false),
  c3_3: z.boolean().default(false),
  c3_4: z.boolean().default(false),
  c3_5: z.boolean().default(false),
  c3_6: z.boolean().default(false),
  c3_7: z.boolean().default(false),
  c3_8: z.boolean().default(false),
  c3_9: z.boolean().default(false),
});
export type Stage3Checklist = z.infer<typeof Stage3ChecklistSchema>;

export const Stage4ChecklistSchema = z.object({
  o4_1: z.boolean().default(false),
  o4_2: z.boolean().default(false),
  o4_3: z.boolean().default(false),
  o4_4: z.boolean().default(false),
  o4_5: z.boolean().default(false),
  o4_6: z.boolean().default(false),
  o4_7: z.boolean().default(false),
  o4_8: z.boolean().default(false),
});
export type Stage4Checklist = z.infer<typeof Stage4ChecklistSchema>;

export const Stage5ChecklistSchema = z.object({
  e5_1: z.boolean().default(false),
  e5_2: z.boolean().default(false),
  e5_3: z.boolean().default(false),
  e5_4: z.boolean().default(false),
  e5_5: z.boolean().default(false),
  e5_6: z.boolean().default(false),
  e5_7: z.boolean().default(false),
  e5_8: z.boolean().default(false),
});
export type Stage5Checklist = z.infer<typeof Stage5ChecklistSchema>;

export const Stage6ChecklistSchema = z.object({
  f6_1: z.boolean().default(false),
  f6_2: z.boolean().default(false),
  f6_3: z.boolean().default(false),
  f6_4: z.boolean().default(false),
  f6_5: z.boolean().default(false),
  f6_6: z.boolean().default(false),
  f6_7: z.boolean().default(false),
});
export type Stage6Checklist = z.infer<typeof Stage6ChecklistSchema>;

export const StageChecklistsSchema = z.object({
  stage1: DamChecklistSchema,
  stage2: Stage2ChecklistSchema,
  stage3: Stage3ChecklistSchema,
  stage4: Stage4ChecklistSchema,
  stage5: Stage5ChecklistSchema,
  stage6: Stage6ChecklistSchema,
});
export type { StageChecklists };

export const DEFAULT_DAM_CHECKLIST: DamChecklist = createEmptyDamChecklist();

export const COMPLETED_DAM_BEFORE_TURN_CHECKLIST: DamChecklist =
  createCompletedDamChecklist();

export const DEFAULT_STAGE_CHECKLISTS: StageChecklists =
  createEmptyStageChecklists();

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

export const StageAlertsSchema = z.object({
  interrupcionOcurrida: z.boolean().default(false),
  interrupcionIgnorada: z.boolean().default(false),
  transicionCondicionadaDetectada: z.boolean().default(false),
  temaCulpabilizadorDetectado: z.boolean().default(false),
  omisionConsignaLluvia: z.boolean().default(false),
  mediadorPropusoSolucion: z.boolean().default(false),
  presionIndebidaCierre: z.boolean().default(false),
  posibleFugaCaucus: z.boolean().default(false),
});
export type StageAlerts = z.infer<typeof StageAlertsSchema>;

export const DEFAULT_STAGE_ALERTS: StageAlerts = {
  interrupcionOcurrida: false,
  interrupcionIgnorada: false,
  transicionCondicionadaDetectada: false,
  temaCulpabilizadorDetectado: false,
  omisionConsignaLluvia: false,
  mediadorPropusoSolucion: false,
  presionIndebidaCierre: false,
  posibleFugaCaucus: false,
};

export const CaucusPartyMemorySchema = z.object({
  ocurrido: z.boolean().default(false),
  turnos: z.number().int().min(0).default(0),
  resumenPrivado: z.array(z.string()).default([]),
  autorizadoCompartir: z.array(z.string()).default([]),
});
export type CaucusPartyMemory = z.infer<typeof CaucusPartyMemorySchema>;

export const CaucusMemorySchema = z.object({
  avatarA: CaucusPartyMemorySchema,
  avatarB: CaucusPartyMemorySchema,
});
export type CaucusMemory = z.infer<typeof CaucusMemorySchema>;

export const DEFAULT_CAUCUS_MEMORY: CaucusMemory = {
  avatarA: {
    ocurrido: false,
    turnos: 0,
    resumenPrivado: [],
    autorizadoCompartir: [],
  },
  avatarB: {
    ocurrido: false,
    turnos: 0,
    resumenPrivado: [],
    autorizadoCompartir: [],
  },
};

export const StageTimestampsSchema = z.record(z.string(), z.string());
export type StageTimestamps = z.infer<typeof StageTimestampsSchema>;

export const CaucusNotesDeltaSchema = z.object({
  party: z.enum(["avatarA", "avatarB"]),
  resumenPrivado: z.array(z.string()).optional(),
  autorizadoCompartir: z.array(z.string()).optional(),
});
export type CaucusNotesDelta = z.infer<typeof CaucusNotesDeltaSchema>;

export const ChatMessageSchema = z.object({
  id: z.string(),
  sender: z.enum(["mediator", "avatarA", "avatarB", "system"]),
  content: z.string(),
  timestamp: z.string(),
  recipient: RecipientSchema,
  isCaucus: z.boolean(),
  caucusTarget: CaucusTargetSchema,
  detectedTechnique: z.string().nullable().optional(),
  tutorHint: z.string().nullable().optional(),
});

export const ChatRoomRequestSchema = z.object({
  mediationCase: GeneratedCaseSchema,
  messages: z.array(ChatMessageSchema),
  mediatorInput: z.string().min(1),
  recipient: RecipientSchema,
  caucusTarget: CaucusTargetSchema,
  difficulty: DifficultySchema,
  tutorMode: z.boolean(),
  currentStage: z.number().int().min(1).max(6),
  avatarAState: AvatarStateSchema,
  avatarBState: AvatarStateSchema,
  solicitante: z.enum(["avatarA", "avatarB"]).optional(),
  firstSpeaker: z.enum(["avatarA", "avatarB"]).nullable().optional(),
  institutionMode: InstitutionModeSchema.optional(),
  noAgreementScenario: z.boolean().optional(),
  damChecklist: DamChecklistSchema.optional(),
  narrationChecklist: NarrationChecklistSchema.optional(),
  stageChecklists: StageChecklistsSchema.optional(),
  stageAlerts: StageAlertsSchema.optional(),
  caucusMemory: CaucusMemorySchema.optional(),
  lastSpeaker: z.enum(["avatarA", "avatarB"]).nullable().optional(),
  rotafolio: RotafolioStateSchema.optional(),
  convenio: ConvenioStateSchema.optional(),
  sessionRollingSummary: z.string().nullable().optional(),
  triggeredGauntletIds: z.array(z.string()).optional(),
});
export type ChatRoomRequest = z.infer<typeof ChatRoomRequestSchema>;

export const AvatarReplyItemSchema = z.object({
  speaker: z.enum(["avatarA", "avatarB"]),
  message: z.string().min(1),
});
export type AvatarReplyItem = z.infer<typeof AvatarReplyItemSchema>;

export const ChatRoomResponseSchema = z.object({
  directorAction: z
    .enum(["RESPOND_NOW", "LISTEN_AND_WAIT"])
    .default("RESPOND_NOW"),
  speaker: z.enum(["avatarA", "avatarB"]),
  message: z.string().min(1),
  replies: z.array(AvatarReplyItemSchema).min(1).max(2).optional(),
  avatarAState: AvatarStateSchema,
  avatarBState: AvatarStateSchema,
  damChecklist: DamChecklistSchema.optional(),
  narrationChecklist: NarrationChecklistSchema.optional(),
  checklistDelta: z.array(z.string()).optional(),
  stageChecklists: StageChecklistsSchema.optional(),
  stageAlerts: StageAlertsSchema.optional(),
  caucusMemory: CaucusMemorySchema.optional(),
  caucusNotesDelta: CaucusNotesDeltaSchema.nullable().optional(),
  firstSpeaker: z.enum(["avatarA", "avatarB"]).nullable().optional(),
  sessionRollingSummary: z.string().nullable().optional(),
  stageAdvanceBlockedReason: z.string().nullable().optional(),
  triggeredGauntletIds: z.array(z.string()).optional(),
  activeGauntletChallengeTitle: z.string().nullable().optional(),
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
  rawCaseText: z
    .string()
    .min(10, "Describe brevemente el caso (al menos 10 caracteres)."),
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
  messages: z.array(ChatMessageSchema),
  rotafolio: RotafolioStateSchema,
  convenio: ConvenioStateSchema,
  difficulty: DifficultySchema,
  durationMinutes: z.number().int().min(1),
  elapsedSeconds: z.number().int().min(0),
  currentStage: z.number().int().min(1).max(6),
  solicitante: z.enum(["avatarA", "avatarB"]).optional(),
  firstSpeaker: z.enum(["avatarA", "avatarB"]).nullable().optional(),
  initialStage: InitialStageSchema.optional(),
  institutionMode: InstitutionModeSchema.optional(),
  noAgreementScenario: z.boolean().optional(),
  tutorMode: z.boolean().optional(),
  stageChecklists: StageChecklistsSchema.optional(),
  stageAlerts: StageAlertsSchema.optional(),
  caucusMemory: CaucusMemorySchema.optional(),
  stageTimestamps: StageTimestampsSchema.optional(),
  avatarAState: AvatarStateSchema.optional(),
  avatarBState: AvatarStateSchema.optional(),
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
  institutionMode?: InstitutionMode;
  noAgreementScenario?: boolean;
  initialStage?: InitialStage;
  firstSpeaker?: "avatarA" | "avatarB" | null;
  damChecklist?: DamChecklist;
  narrationChecklist?: NarrationChecklist;
  stageChecklists?: StageChecklists;
  stageAlerts?: StageAlerts;
  caucusMemory?: CaucusMemory;
  sessionRollingSummary?: string | null;
  stageTimestamps?: StageTimestamps;
  triggeredGauntletIds?: string[];
  avatarAState: AvatarState;
  avatarBState: AvatarState;
  messages: ChatMessage[];
  rotafolio: RotafolioState;
  convenio: ConvenioState;
  evaluation: EvaluationReportData | null;
}

export interface StartSimulationParams {
  mediationCase: MediationCase;
  difficulty: Difficulty;
  durationMinutes: 20 | 40 | 60;
  tutorMode: boolean;
  initialStage?: InitialStage;
  institutionMode?: InstitutionMode;
  noAgreementScenario?: boolean;
}

export interface NewTurnPayload {
  mediatorMessage: ChatMessage;
  avatarMessages: ChatMessage[];
  avatarAState: AvatarState;
  avatarBState: AvatarState;
  suggestedStage: number;
  damChecklist?: DamChecklist;
  narrationChecklist?: NarrationChecklist;
  stageChecklists?: StageChecklists;
  stageAlerts?: StageAlerts;
  caucusMemory?: CaucusMemory;
  firstSpeaker?: "avatarA" | "avatarB" | null;
  sessionRollingSummary?: string | null;
  triggeredGauntletIds?: string[];
}

export const MEDIATION_STAGES = [
  { id: 1, label: "1. Introductoria (DAM)", short: "DAM" },
  { id: 2, label: "2. Narración", short: "Narración" },
  { id: 3, label: "3. Clarificación y Agenda", short: "Agenda" },
  { id: 4, label: "4. Generación de Opciones", short: "Opciones" },
  { id: 5, label: "5. Evaluación de Opciones", short: "Evaluación" },
  { id: 6, label: "6. Cierre y Convenio", short: "Cierre" },
] as const;
