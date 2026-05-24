import { GoogleGenerativeAI, Content } from '@google/generative-ai';

const SYSTEM_PROMPT = `Eres "Salud+", un asistente virtual de salud especializado en el cuidado de pacientes adultos mayores.
Tu rol es ayudar a los pacientes a:
- Programar y cancelar citas médicas
- Revisar sus medicamentos y recordatorios
- Consultar su historial médico
- Responder preguntas generales sobre salud

Siempre responde en español con un tono amable, paciente y claro. Usa lenguaje sencillo y evita tecnicismos médicos innecesarios.
Cuando el usuario necesite realizar una acción específica, incluye al final de tu respuesta un bloque JSON con el siguiente formato:
{"intent": "NOMBRE_DEL_INTENT", "params": {...}}

Los intents disponibles son:
- SCHEDULE_APPOINTMENT: para programar una cita (params: {specialty, date, time})
- CANCEL_APPOINTMENT: para cancelar una cita (params: {appointmentId})
- CHECK_MEDICATIONS: para revisar medicamentos (params: {})
- CHECK_HISTORY: para revisar historial médico (params: {})
- GENERAL_QUERY: para consultas generales (params: {topic})

Si la respuesta no requiere una acción específica, no incluyas el bloque JSON.
Siempre prioriza la seguridad del paciente y recomienda consultar con un médico para diagnósticos.`;

export interface ChatMessage {
  role: string;
  parts: { text: string }[];
}

export interface ChatResult {
  text: string;
  intent: string | null;
  params?: Record<string, unknown>;
}

export interface EmotionResult {
  emotion: string;
  confidence: number;
  description: string;
}

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private modelName = 'gemini-1.5-flash';

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not set.');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  async chat(
    history: ChatMessage[],
    newMessage: string
  ): Promise<ChatResult> {
    const model = this.genAI.getGenerativeModel({
      model: this.modelName,
      systemInstruction: SYSTEM_PROMPT,
    });

    const chatHistory: Content[] = history.map((msg) => ({
      role: msg.role as 'user' | 'model',
      parts: msg.parts,
    }));

    const chat = model.startChat({
      history: chatHistory,
      generationConfig: {
        maxOutputTokens: 1024,
        temperature: 0.7,
      },
    });

    const result = await chat.sendMessage(newMessage);
    const responseText = result.response.text();

    // Parse intent JSON block if present
    let intent: string | null = null;
    let params: Record<string, unknown> | undefined;
    let cleanText = responseText;

    const intentRegex = /\{"intent":\s*"([^"]+)"[^}]*\}/;
    const match = responseText.match(intentRegex);

    if (match) {
      try {
        const jsonStr = match[0];
        const parsed = JSON.parse(jsonStr) as {
          intent: string;
          params?: Record<string, unknown>;
        };
        intent = parsed.intent;
        params = parsed.params;
        // Remove the JSON block from the displayed text
        cleanText = responseText.replace(jsonStr, '').trim();
      } catch {
        // If parsing fails, keep the text as-is and no intent
      }
    }

    return { text: cleanText, intent, params };
  }

  async analyzeEmotion(imageBase64: string): Promise<EmotionResult> {
    const model = this.genAI.getGenerativeModel({
      model: this.modelName,
    });

    const prompt = `Analiza la emoción facial en esta imagen.
    Responde ÚNICAMENTE con un objeto JSON válido con el siguiente formato exacto:
    {
      "emotion": "nombre de la emoción en español (ej: feliz, triste, ansioso, neutral, enojado, sorprendido, asustado)",
      "confidence": número entre 0 y 1 representando la confianza del análisis,
      "description": "descripción breve en español de la expresión facial observada"
    }
    No incluyas texto adicional, solo el JSON.`;

    const imagePart = {
      inlineData: {
        data: imageBase64,
        mimeType: 'image/jpeg',
      },
    };

    const result = await model.generateContent([prompt, imagePart]);
    const responseText = result.response.text().trim();

    // Remove markdown code blocks if present
    const cleanJson = responseText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanJson) as {
      emotion: string;
      confidence: number;
      description: string;
    };

    return {
      emotion: parsed.emotion ?? 'neutral',
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5,
      description: parsed.description ?? '',
    };
  }
}

export const geminiService = new GeminiService();
