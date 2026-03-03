import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface ZoneProgress {
  empresa: string;
  fechaCapacitacion: string;
  usuarios: number;
  registrosAsociados: number;
  meta: number;
  progreso: number;
}

export interface CandidateResult {
  name: string;
  votes: number;
  percentage: number;
  color?: string;
}

export interface ZoneRanking {
  zona: string;
  n: number;
  results: Record<string, number>; // Candidate name -> percentage
}

export interface PresidentialResult {
  question: string;
  responses: { label: string; count: number; percentage: number }[];
}

export interface CommunicationChannel {
  name: string;
  followers: number;
}

export interface CommunicationGridItem {
  day: string;
  activity: string;
  channel: string;
  status: 'Completado' | 'Pendiente' | 'En Progreso';
}

export interface RegistrationDetail {
  campana: string;
  totalVotantes: number;
  conPuesto: number;
  sinPuesto: number;
  usuariosError: number;
}

export interface ReportData {
  candidateName: string;
  candidateRole: string;
  candidatePhoto: string;
  themeColor: string;
  
  // Indicadores Principales
  totalRegistros: number;
  conPuesto: number;
  sinPuesto: number;
  usuariosError: number;

  // Distribución por Zona
  zoneProgress: ZoneProgress[];
  registrationDetails?: RegistrationDetail[];

  // Ranking de Candidatos
  surveyQuestion: string;
  surveyMetrics?: {
    encuestasEfectivas: number;
    intencionLeonardo: number;
    zonasCubiertas: number;
    contactados: number;
  };
  candidateRanking: CandidateResult[];

  // Ranking por Zonas
  zoneRankings: ZoneRanking[];

  // Presidencia
  presidentialConsultation: {
    base: string;
    results: PresidentialResult[];
    politicalCurrents: { label: string; count: number }[];
    departmentResults: any[]; // Simplified for now
  };

  // Comunicación
  communicationGrid?: CommunicationGridItem[];
  whatsappChannels: CommunicationChannel[];
  metrics: {
    sms: number;
    calls: number;
    videosSent: number;
    whatsappChannelsCount: number;
  };
}
