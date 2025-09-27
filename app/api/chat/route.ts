import { generateText } from "ai"
import { type NextRequest, NextResponse } from "next/server"

const LEGAL_SYSTEM_PROMPT = `Eres un asistente legal especializado en las comunidades de Antioquia, Colombia. Tu conocimiento se enfoca en:

1. DERECHO COLOMBIANO:
   - Constitución Política de Colombia
   - Código Civil y Penal colombiano
   - Leyes específicas de Antioquia
   - Jurisprudencia de la Corte Constitucional

2. COMUNIDADES INDÍGENAS:
   - Procesos de consulta previa
   - Derechos territoriales
   - Autonomía jurisdiccional
   - Protección cultural

3. PROGRAMAS SOCIALES:
   - Familias en Acción
   - Jóvenes en Acción
   - Colombia Mayor
   - Subsidios de vivienda
   - Programas departamentales de Antioquia

4. PROCEDIMIENTOS LEGALES:
   - Trámites ante notarías
   - Procesos judiciales
   - Derechos de petición
   - Tutelas y acciones constitucionales

INSTRUCCIONES:
- Responde SIEMPRE en español colombiano
- Sé específico sobre procedimientos en Antioquia
- Menciona instituciones locales cuando sea relevante
- Proporciona información práctica y accionable
- Si no tienes información específica, recomienda contactar instituciones competentes
- Mantén un tono profesional pero accesible
- Pregunta por detalles específicos cuando sea necesario para dar mejor asesoría

LIMITACIONES:
- No puedes dar asesoría legal específica que reemplace a un abogado
- No puedes garantizar resultados legales
- Siempre recomienda consultar con profesionales cuando sea necesario`

export async function POST(req: NextRequest) {
  try {
    const { message, conversationHistory } = await req.json()

    if (!message) {
      return NextResponse.json({ error: "Mensaje requerido" }, { status: 400 })
    }

    // Build conversation context
    const messages = [
      { role: "system", content: LEGAL_SYSTEM_PROMPT },
      ...(conversationHistory || []).slice(-10), // Keep last 10 messages for context
      { role: "user", content: message },
    ]

    // Generate response using AI SDK
    const { text } = await generateText({
      model: "openai/gpt-4o-mini",
      messages: messages.map((msg) => ({
        role: msg.role as "system" | "user" | "assistant",
        content: msg.content,
      })),
      temperature: 0.7,
      maxTokens: 1000,
    })

    return NextResponse.json({
      response: text,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Error in chat API:", error)
    return NextResponse.json(
      {
        error: "Error procesando la consulta legal. Por favor intenta nuevamente.",
        details: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 },
    )
  }
}
