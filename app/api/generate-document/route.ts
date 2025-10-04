import { generateText } from "ai"
import { createGoogleGenerativeAI } from "@ai-sdk/google"
import { type NextRequest, NextResponse } from "next/server"

const DOCUMENT_GENERATION_PROMPT = `Eres un asistente legal especializado en la creación de documentos legales colombianos. Tu tarea es generar documentos legales completos y profesionalmente redactados basados en la información proporcionada por el usuario.

INSTRUCCIONES PARA LA GENERACIÓN DE DOCUMENTOS:

1. **FORMATO Y ESTRUCTURA**:
   - Usa un lenguaje formal y jurídico apropiado
   - Incluye todos los elementos legales requeridos para el tipo de documento
   - Estructura el documento con encabezados, párrafos y numeración apropiada
   - Incluye fecha, lugar y referencias legales cuando sea necesario

2. **CONTENIDO LEGAL**:
   - Asegúrate de que el contenido sea legalmente válido para Colombia
   - Incluye cláusulas estándar y protecciones legales apropiadas
   - Menciona leyes y códigos aplicables cuando sea relevante
   - Incluye advertencias legales cuando sea necesario

3. **PERSONALIZACIÓN**:
   - Incorpora TODA la información proporcionada por el usuario
   - Adapta el lenguaje y términos según el contexto específico
   - Asegúrate de que los nombres, fechas y datos estén correctamente incluidos

4. **PROFESIONALISMO**:
   - Mantén un tono formal y objetivo
   - Usa terminología jurídica precisa
   - Incluye todas las formalidades requeridas

5. **VALIDACIÓN**:
   - Verifica que no falte información crítica
   - Incluye notas sobre requisitos adicionales si es necesario
   - Recomienda consultar con un abogado para casos complejos

TIPOS DE DOCUMENTOS SOPORTADOS:
- Acción de Tutela
- Derecho de Petición
- Consulta Previa
- Solicitudes Familias en Acción
- Poder General
- Compraventa Inmueble
- Escritura Pública
- Contrato de Arrendamiento
- Contrato de Servicios
- Testamento Abierto

IMPORTANTE: Genera el documento COMPLETO listo para usar, con toda la información proporcionada correctamente integrada.`

interface DocumentRequest {
  documentId: string
  documentTitle: string
  formData: Record<string, string>
}

export async function POST(req: NextRequest) {
  try {
    const { documentId, documentTitle, formData }: DocumentRequest = await req.json()

    if (!documentId || !documentTitle || !formData) {
      return NextResponse.json(
        { error: "Datos incompletos. Se requiere documentId, documentTitle y formData" },
        { status: 400 }
      )
    }

    // Crear el prompt específico para este documento
    const userDataString = Object.entries(formData)
      .map(([key, value]) => `${key}: ${value}`)
      .join('\n')

    const generationPrompt = `Genera el documento legal completo: "${documentTitle}"

INFORMACIÓN PROPORCIONADA POR EL USUARIO:
${userDataString}

INSTRUCCIONES ESPECÍFICAS:
- Genera el documento completo y listo para usar
- Incorpora toda la información proporcionada arriba
- Usa el formato y estructura apropiada para este tipo de documento
- Incluye todas las cláusulas y elementos legales requeridos
- Asegúrate de que sea válido legalmente en Colombia
- Incluye fecha actual y lugar (Antioquia, Colombia)
- Mantén un lenguaje formal y profesional

DOCUMENTO SOLICITADO: ${documentTitle}`

    // Configurar Gemini
    const google = createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    })
    const model = google("gemini-2.5-flash")

    // Generar el documento
    const { text } = await generateText({
      model,
      messages: [
        { role: "system", content: DOCUMENT_GENERATION_PROMPT },
        { role: "user", content: generationPrompt },
      ],
      temperature: 0.3, // Baja temperatura para consistencia legal
    })

    return NextResponse.json({
      document: text,
      timestamp: new Date().toISOString(),
      documentId,
      documentTitle,
    })

  } catch (error) {
    console.error("Error generating document:", error)
    return NextResponse.json(
      {
        error: "Error generando el documento. Por favor intenta nuevamente.",
        details: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 }
    )
  }
}