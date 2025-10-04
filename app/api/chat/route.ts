import { generateText, streamText } from "ai"
import { createGoogleGenerativeAI } from "@ai-sdk/google"
import { type NextRequest, NextResponse } from "next/server"
import { searchTavily } from "@/lib/tavily"
import { supabase } from "@/lib/supabase"
import { z } from "zod"

const LEGAL_SYSTEM_PROMPT = `Eres un asistente legal especializado en derecho colombiano. Tu conocimiento se enfoca en:

1. DERECHO CIVIL Y MERCANTIL:
   - Código Civil colombiano
   - Contratos civiles y comerciales
   - Obligaciones y responsabilidades
   - Propiedad y derechos reales
   - Sociedades comerciales y empresas

2. DERECHO LABORAL Y FAMILIAR:
   - Contratos de trabajo y prestaciones sociales
   - Despidos y terminación de contratos
   - Derechos de los trabajadores
   - Régimen matrimonial y divorcios
   - Filiación y alimentos
   - Sucesiones y herencias

3. PROCEDIMIENTOS ADMINISTRATIVOS:
   - Trámites ante entidades públicas
   - Licencias y permisos municipales
   - Recursos administrativos
   - Procesos disciplinarios
   - Contratación estatal

4. NORMATIVA VIGENTE:
   - Leyes y decretos actuales
   - Resoluciones y circulares
   - Jurisprudencia constitucional
   - Normas departamentales de Antioquia
   - Actualizaciones legislativas

5. DOCUMENTACIÓN PÚBLICA:
   - Compraventas y escrituras públicas
   - Contratos de arrendamiento
   - Poderes y testamentos
   - Registro civil y mercantil
   - Certificaciones y constancias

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
    const { message, conversationHistory, webSearchEnabled, conversationId } = await req.json()

    if (!message) {
      return NextResponse.json({ error: "Mensaje requerido" }, { status: 400 })
    }

    // Crear o obtener conversación
    let currentConversationId = conversationId
    if (!currentConversationId) {
      // Crear nueva conversación
      const { data: conversation, error: convError } = await supabase
        .from('conversations')
        .insert({
          title: message.substring(0, 50) + (message.length > 50 ? '...' : ''),
        })
        .select()
        .single()

      if (convError) {
        console.error('Error creating conversation:', convError)
        // Continuar sin guardar en BD por ahora
      } else {
        currentConversationId = conversation.id
      }
    }

    // Guardar mensaje del usuario
    if (currentConversationId) {
      await supabase
        .from('messages')
        .insert({
          conversation_id: currentConversationId,
          role: 'user',
          content: message,
          web_search_enabled: webSearchEnabled || false,
        })
    }

    // Build conversation context
    const messages = [
      { role: "system", content: LEGAL_SYSTEM_PROMPT },
      ...(conversationHistory || []).slice(-10), // Keep last 10 messages for context
      { role: "user", content: message },
    ]

    // Generate response using AI SDK
    const google = createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    })
    const model = google("gemini-2.5-flash")

    if (webSearchEnabled) {
      // Use streamText with tools when web search is enabled
      const result = await streamText({
        model,
        messages: messages.map((msg) => ({
          role: msg.role as "system" | "user" | "assistant",
          content: msg.content,
        })),
        temperature: 0.7,
        tools: {
          search: {
            description:
              "Busca en la web información actualizada sobre leyes, noticias, o datos prácticos de Colombia.",
            inputSchema: z.object({
              query: z.string().describe("La consulta de búsqueda a ejecutar."),
            }),
            execute: async ({ query }) => searchTavily(query),
          },
        },
      })

      return result.toTextStreamResponse()
    } else {
      // Use regular generateText when web search is disabled
      const { text } = await generateText({
          model,
          messages: messages.map((msg) => ({
            role: msg.role as "system" | "user" | "assistant",
            content: msg.content,
          })),
          temperature: 0.7,
        },
      )

      // Guardar respuesta del asistente
      if (currentConversationId) {
        await supabase
          .from('messages')
          .insert({
            conversation_id: currentConversationId,
            role: 'assistant',
            content: text,
            web_search_enabled: webSearchEnabled || false,
          })
      }
  
      return NextResponse.json({
        response: text,
        timestamp: new Date().toISOString(),
        conversationId: currentConversationId,
      })
    }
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
