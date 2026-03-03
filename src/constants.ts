import { ReportData } from "./types";

export const DEFAULT_DATA: ReportData = {
  candidateName: "LEONARDO ARROYAVE",
  candidateRole: "Candidato al Senado - Nacional 2026",
  candidatePhoto: "https://picsum.photos/seed/candidate/200/200",
  themeColor: "#C8102E", // Red from PDF
  
  totalRegistros: 46514,
  conPuesto: 40353,
  sinPuesto: 6162,
  usuariosError: 1149,

  zoneProgress: [
    { empresa: "Supergiros Bolivar", fechaCapacitacion: "09-feb-26", usuarios: 31, registrosAsociados: 14549, meta: 28000, progreso: 51.96 },
    { empresa: "Supergiros Norte de Santander", fechaCapacitacion: "12-feb-26", usuarios: 50, registrosAsociados: 5899, meta: 8150, progreso: 72.38 },
    { empresa: "Supergiros Atlantico", fechaCapacitacion: "09-feb-26", usuarios: 35, registrosAsociados: 5779, meta: 21284, progreso: 27.18 },
    { empresa: "Supergiros Nariño y Putumayo", fechaCapacitacion: "12-feb-26", usuarios: 24, registrosAsociados: 4350, meta: 12460, progreso: 34.91 },
    { empresa: "Supergiros Orinoquia y Caribe", fechaCapacitacion: "11-feb-26", usuarios: 60, registrosAsociados: 3188, meta: 8340, progreso: 38.20 },
    { empresa: "Supergiros Guajira", fechaCapacitacion: "10-feb-26", usuarios: 188, registrosAsociados: 2706, meta: 6677, progreso: 40.53 },
    { empresa: "Supergiros Choco", fechaCapacitacion: "11-feb-26", usuarios: 3, registrosAsociados: 2624, meta: 2520, progreso: 104.13 },
    { empresa: "Supergiros Magdalena", fechaCapacitacion: "10-feb-26", usuarios: 228, registrosAsociados: 2004, meta: 14880, progreso: 13.87 },
    { empresa: "Supergiros Sucre", fechaCapacitacion: "11-feb-26", usuarios: 229, registrosAsociados: 1906, meta: 11290, progreso: 16.88 },
    { empresa: "Supergiros Centro del Valle", fechaCapacitacion: "11-feb-26", usuarios: 97, registrosAsociados: 1671, meta: 5820, progreso: 28.71 },
    { empresa: "Supergiros Administrativo", fechaCapacitacion: "16-feb-26", usuarios: 27, registrosAsociados: 595, meta: 0, progreso: 0 },
    { empresa: "Superservicios del Valle", fechaCapacitacion: "10-feb-26", usuarios: 9, registrosAsociados: 350, meta: 4790, progreso: 7.31 },
    { empresa: "Estrategias Empresariales", fechaCapacitacion: "12-feb-26", usuarios: 8, registrosAsociados: 338, meta: 0, progreso: 0 },
    { empresa: "Supergiros Caqueta", fechaCapacitacion: "11-feb-26", usuarios: 18, registrosAsociados: 276, meta: 2760, progreso: 10.00 },
    { empresa: "Supergiros Cauca", fechaCapacitacion: "10-feb-26", usuarios: 10, registrosAsociados: 203, meta: 4500, progreso: 4.51 },
    { empresa: "CODESA", fechaCapacitacion: "18-feb-26", usuarios: 16, registrosAsociados: 20, meta: 0, progreso: 0 },
    { empresa: "Redcolsa", fechaCapacitacion: "25-feb-26", usuarios: 0, registrosAsociados: 0, meta: 0, progreso: 0 },
  ],

  registrationDetails: [
    { campana: "Supergiros Bolivar", totalVotantes: 14927, conPuesto: 11780, sinPuesto: 3147, usuariosError: 427 },
    { campana: "Supergiros Norte de Santander", totalVotantes: 5899, conPuesto: 5024, sinPuesto: 875, usuariosError: 136 },
    { campana: "Supergiros Atlantico", totalVotantes: 5779, conPuesto: 5464, sinPuesto: 315, usuariosError: 103 },
    { campana: "Supergiros Nariño y Putumayo", totalVotantes: 4350, conPuesto: 4054, sinPuesto: 296, usuariosError: 84 },
    { campana: "Supergiros Orinoquia y Caribe", totalVotantes: 3193, conPuesto: 2882, sinPuesto: 311, usuariosError: 105 },
    { campana: "Supergiros Guajira", totalVotantes: 2706, conPuesto: 2556, sinPuesto: 150, usuariosError: 79 },
    { campana: "Supergiros Choco", totalVotantes: 2624, conPuesto: 2331, sinPuesto: 293, usuariosError: 94 },
    { campana: "Supergiros Magdalena", totalVotantes: 2071, conPuesto: 1902, sinPuesto: 169, usuariosError: 67 },
    { campana: "Supergiros Sucre", totalVotantes: 1906, conPuesto: 1901, sinPuesto: 5, usuariosError: 4 },
    { campana: "Supergiros Centro del Valle", totalVotantes: 1681, conPuesto: 1241, sinPuesto: 440, usuariosError: 13 },
    { campana: "Supergiros Administrativo", totalVotantes: 595, conPuesto: 368, sinPuesto: 227, usuariosError: 6 },
    { campana: "Superservicios del Valle", totalVotantes: 350, conPuesto: 203, sinPuesto: 147, usuariosError: 12 },
    { campana: "Estrategias Empresariales", totalVotantes: 337, conPuesto: 318, sinPuesto: 19, usuariosError: 5 },
    { campana: "Supergiros Caqueta", totalVotantes: 276, conPuesto: 261, sinPuesto: 15, usuariosError: 14 },
    { campana: "Supergiros Cauca", totalVotantes: 203, conPuesto: 60, sinPuesto: 143, usuariosError: 0 },
    { campana: "CODESA", totalVotantes: 20, conPuesto: 8, sinPuesto: 12, usuariosError: 0 },
    { campana: "Redcolsa", totalVotantes: 0, conPuesto: 0, sinPuesto: 0, usuariosError: 0 },
  ],

  surveyQuestion: "¿Por cuál de los siguientes candidatos votaría usted para el Senado?",
  surveyMetrics: {
    encuestasEfectivas: 643,
    intencionLeonardo: 39.35,
    zonasCubiertas: 10,
    contactados: 388,
  },
  candidateRanking: [
    { name: "Leonardo Arroyave", votes: 253, percentage: 39.3, color: "#C8102E" },
    { name: "No sabe no responde", votes: 215, percentage: 33.4, color: "#94a3b8" },
    { name: "Pacto histórico", votes: 65, percentage: 10.1, color: "#f59e0b" },
    { name: "Otros", votes: 49, percentage: 8.5, color: "#3b82f6" },
    { name: "Centro democrático", votes: 38, percentage: 5.9, color: "#1e40af" },
    { name: "Jorge Benedetti", votes: 18, percentage: 2.8, color: "#64748b" },
  ],

  zoneRankings: [
    { zona: "1. Bolívar", n: 230, results: { "Leonardo": 45.2, "No sabe": 25.2, "Pacto His.": 12.2, "Centro D": 6.1, "Motoa": 1.3, "Otros": 10.0 } },
    { zona: "2. Chocó", n: 133, results: { "Leonardo": 12.0, "No sabe": 53.4, "Pacto His.": 15.0, "Centro D": 5.3, "Motoa": 0.8, "Otros": 13.5 } },
    { zona: "3. Sucre", n: 90, results: { "Leonardo": 75.6, "No sabe": 10.0, "Pacto His.": 4.4, "Centro D": 2.2, "Motoa": 1.1, "Otros": 6.7 } },
    { zona: "4. Guajira", n: 78, results: { "Leonardo": 0.0, "No sabe": 3.8, "Pacto His.": 1.3, "Centro D": 1.3, "Motoa": 0.0, "Otros": 14.1 } },
    { zona: "5. Nariño Putumayo", n: 50, results: { "Leonardo": 40.0, "No sabe": 50.0, "Pacto His.": 0.0, "Centro D": 0.0, "Motoa": 0.0, "Otros": 10.0 } },
    { zona: "6. Orinoquía Caribe", n: 44, results: { "Leonardo": 22.7, "No sabe": 40.9, "Pacto His.": 9.1, "Centro D": 13.6, "Motoa": 0.0, "Otros": 13.6 } },
    { zona: "7. Norte de Santander", n: 35, results: { "Leonardo": 25.7, "No sabe": 34.3, "Pacto His.": 8.6, "Centro D": 22.9, "Motoa": 0.0, "Otros": 8.6 } },
    { zona: "8. Magdalena", n: 28, results: { "Leonardo": 71.4, "No sabe": 25.0, "Pacto His.": 3.6, "Centro D": 0.0, "Motoa": 0.0, "Otros": 0.0 } },
    { zona: "9. Atlántico", n: 26, results: { "Leonardo": 23.1, "No sabe": 46.2, "Pacto His.": 15.4, "Centro D": 3.8, "Motoa": 0.0, "Otros": 11.5 } },
    { zona: "10. Centro Valle", n: 7, results: { "Leonardo": 0.0, "No sabe": 42.9, "Pacto His.": 14.3, "Centro D": 0.0, "Motoa": 14.3, "Otros": 28.6 } },
  ],

  presidentialConsultation: {
    base: "19.278 personas marcadas de las cuales 153 encuestas efectivas (contestadas)",
    results: [
      {
        question: "¿Sabe usted que el próximo 8 de marzo se realizarán consultas para escoger candidatos presidenciales?",
        responses: [
          { label: "Sí", count: 141, percentage: 92.2 },
          { label: "No", count: 12, percentage: 7.8 }
        ]
      },
      {
        question: "¿Tiene usted intención de votar en alguna de las consultas del 8 de marzo?",
        responses: [
          { label: "Definitivamente no", count: 10, percentage: 6.5 },
          { label: "Definitivamente sí", count: 112, percentage: 73.2 },
          { label: "No sabe", count: 4, percentage: 2.6 },
          { label: "Probablemente no", count: 15, percentage: 9.8 },
          { label: "Probablemente sí", count: 12, percentage: 7.8 }
        ]
      }
    ],
    politicalCurrents: [
      { label: "Centro", count: 16 },
      { label: "Derecha", count: 57 },
      { label: "Izquierda", count: 41 },
      { label: "Ninguna", count: 24 },
      { label: "No sabe", count: 15 }
    ],
    departmentResults: []
  },

  whatsappChannels: [
    { name: "Bolívar - Leonardo Arroyave", followers: 1250 },
    { name: "Atlántico - Leonardo Arroyave", followers: 840 },
    { name: "Norte de Santander - Leonardo", followers: 620 },
    { name: "Sucre - Leonardo Arroyave", followers: 450 },
    { name: "Nariño - Leonardo Arroyave", followers: 310 },
    { name: "Magdalena - Leonardo Arroyave", followers: 280 },
    { name: "Guajira - Leonardo Arroyave", followers: 190 },
    { name: "Valle del Cauca - Leonardo", followers: 150 },
    { name: "Chocó - Leonardo Arroyave", followers: 120 },
    { name: "Caquetá - Leonardo Arroyave", followers: 85 },
    { name: "Cauca - Leonardo Arroyave", followers: 45 },
    { name: "Putumayo - Leonardo Arroyave", followers: 32 },
  ],

  communicationGrid: [
    { day: "Lunes", activity: "Video Mensaje Leonardo", channel: "WhatsApp / SMS", status: "Completado" },
    { day: "Martes", activity: "Infografía Propuestas", channel: "Facebook / Instagram", status: "Completado" },
    { day: "Miércoles", activity: "Live Preguntas y Respuestas", channel: "TikTok / Instagram", status: "Completado" },
    { day: "Jueves", activity: "Testimonios Ciudadanos", channel: "WhatsApp", status: "En Progreso" },
    { day: "Viernes", activity: "Gran Cierre de Semana", channel: "Todos los canales", status: "Pendiente" },
  ],

  metrics: {
    sms: 19278,
    calls: 50372,
    videosSent: 6,
    whatsappChannelsCount: 12
  }
};
