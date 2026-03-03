import { GoogleGenAI, Type } from "@google/genai";
import { ReportData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export const extractReportData = async (fileContent: string, mimeType: string, currentData: ReportData): Promise<Partial<ReportData>> => {
  const prompt = `
    Eres un analista de datos experto en gestión electoral. 
    Se te ha proporcionado un archivo (puede ser texto de un PDF, Excel o una imagen analizada).
    Tu tarea es extraer información relevante para actualizar un reporte electoral.
    
    ESTRUCTURA DEL REPORTE ACTUAL:
    ${JSON.stringify(currentData, null, 2)}

    INSTRUCCIONES:
    1. Identifica qué secciones del reporte pueden ser actualizadas con la nueva información.
    2. Si la información es sobre "Progreso de Registros" o "Distribución por Zona", actualiza 'zoneProgress'.
    3. Si la información detalla votantes con/sin puesto por campaña, actualiza 'registrationDetails'.
    4. Si es sobre encuestas o intención de voto, actualiza 'candidateRanking', 'zoneRankings' o 'surveyMetrics'.
    5. Si es sobre la consulta presidencial, actualiza 'presidentialConsultation'.
    6. Si es sobre métricas de comunicación (SMS, llamadas, WhatsApp), actualiza 'metrics' y 'whatsappChannels'.
    7. Si es sobre el plan o parrilla de comunicación semanal, actualiza 'communicationGrid'.
    8. Devuelve ÚNICAMENTE un objeto JSON con las propiedades que deben ser actualizadas. No incluyas explicaciones.
    9. Sé inteligente: si ves nombres de empresas como "Supergiros", asocia eso a 'zoneProgress' o 'registrationDetails'. Si ves nombres de candidatos, asocia a 'candidateRanking'.
    10. Mantén la consistencia de los tipos de datos (números como números, porcentajes como números de 0-100).
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType,
              data: fileContent
            }
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
    }
  });

  try {
    return JSON.parse(response.text || "{}");
  } catch (e) {
    console.error("Error parsing Gemini response", e);
    return {};
  }
};
