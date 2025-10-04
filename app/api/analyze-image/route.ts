import { generateText } from "ai"
import { createGoogleGenerativeAI } from "@ai-sdk/google"
import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

const ANALYSIS_PROMPTS = {
  document: `Analiza este documento legal y extrae la siguiente información de manera estructurada:

INFORMACIÓN PRINCIPAL:
- Tipo de documento (contrato, escritura, demanda, etc.)
- Partes involucradas (nombres, identificaciones si están visibles)
- Fechas importantes (fecha del documento, vencimientos, etc.)
- Objeto o propósito del documento

CONTENIDO RELEVANTE:
- Cláusulas principales o artículos destacados
- Obligaciones de las partes
- Condiciones especiales o excepciones
- Montos o valores mencionados

ASPECTOS LEGALES:
- Tipo de derecho aplicable (civil, mercantil, laboral, etc.)
- Requisitos formales que parece cumplir
- Posibles implicaciones legales
- Recomendaciones para validar autenticidad

Proporciona un resumen ejecutivo al final con las acciones recomendadas.`,

  evidence: `Analiza esta imagen como evidencia en un contexto legal y describe objetivamente:

DESCRIPCIÓN GENERAL:
- Tipo de escena o situación capturada
- Ubicación aproximada (urbana, rural, interior, exterior)
- Condiciones ambientales (hora del día, clima, iluminación)

ELEMENTOS VISIBLES:
- Personas involucradas (descripción sin identificar)
- Objetos o elementos relevantes
- Daños o alteraciones visibles
- Señales, letreros o indicaciones

DETALLES TÉCNICOS:
- Medidas aproximadas si son relevantes
- Secuencia de eventos sugerida por la imagen
- Elementos que podrían requerir investigación adicional

CONTEXTO LEGAL:
- Tipo de incidente sugerido (accidente, delito, disputa)
- Elementos probatorios potenciales
- Información adicional que sería útil recopilar

Proporciona una descripción neutral y factual para uso legal.`,

  signature: `Analiza la firma(s) en este documento desde una perspectiva legal:

CARACTERÍSTICAS FÍSICAS:
- Número de firmas presentes
- Ubicación de cada firma en el documento
- Legibilidad y claridad de cada firma
- Presión y fluidez aparente

CONSISTENCIA:
- Comparación entre firmas si hay múltiples
- Patrones de trazado consistentes
- Elementos únicos o distintivos
- Posibles signos de temblor o irregularidades

AUTENTICIDAD:
- Elementos que sugieren firma manual vs digital
- Señales de posible falsificación
- Calidad de la tinta o medio utilizado
- Integración con el resto del documento

RECOMENDACIONES:
- Nivel de confianza en la autenticidad
- Pruebas adicionales recomendadas
- Instituciones donde validar
- Consideraciones legales sobre firma electrónica

Evalúa la firma de manera objetiva y profesional.`,

  property: `Analiza esta imagen relacionada con propiedad inmueble:

IDENTIFICACIÓN DE LA PROPIEDAD:
- Tipo de propiedad (casa, apartamento, terreno, local comercial)
- Ubicación aproximada o referencias geográficas
- Características físicas visibles (tamaño, construcción, estado)

ELEMENTOS ESTRUCTURALES:
- Materiales de construcción aparentes
- Estado de conservación general
- Instalaciones visibles (agua, luz, gas)
- Accesos y vías de entrada

MEDIDAS Y DIMENSIONES:
- Medidas aproximadas si son visibles
- Número de habitaciones o espacios
- Área construida vs terreno
- Elementos delimitadores de propiedad

ASPECTOS LEGALES:
- Posibles servidumbres o restricciones visibles
- Elementos de seguridad o normativas
- Compatibilidad con uso del suelo
- Requisitos de registro visibles

DOCUMENTACIÓN RELACIONADA:
- Información que debería estar en escritura
- Certificaciones necesarias
- Impuestos o gravámenes posibles

Proporciona información objetiva para evaluación legal de la propiedad.`,

  alteration: `Analiza este documento en busca de posibles alteraciones o modificaciones:

ALTERACIONES VISIBLES:
- Tachones, borrones o correcciones
- Texto sobreescrito o modificado
- Áreas donde la tinta parece diferente
- Cortes o pegados aparentes

INCONSISTENCIAS:
- Diferencias en el tipo de letra o fuente
- Variaciones en el espaciado o alineación
- Colores de tinta inconsistentes
- Firmas que no coinciden con el documento

ELEMENTOS SOSPECHOSOS:
- Sellos o marcas oficiales duplicados
- Fechas modificadas
- Números de identificación alterados
- Firmas que parecen agregadas posteriormente

EVALUACIÓN DE AUTENTICIDAD:
- Nivel de confianza en la originalidad
- Técnicas de falsificación comunes detectadas
- Elementos que requieren verificación experta
- Recomendaciones para autenticación forense

Proporciona un análisis objetivo sobre la integridad del documento.`,

  default: `Analiza esta imagen y proporciona una descripción detallada y objetiva de su contenido, enfocándote en elementos que puedan ser relevantes para un contexto legal colombiano.`
}

export async function POST(req: NextRequest) {
  try {
    const { image, analysisType, conversationId } = await req.json()

    if (!image) {
      return NextResponse.json({ error: "Imagen requerida" }, { status: 400 })
    }

    if (!analysisType) {
      return NextResponse.json({ error: "Tipo de análisis requerido" }, { status: 400 })
    }

    // Get the appropriate prompt
    const prompt = ANALYSIS_PROMPTS[analysisType as keyof typeof ANALYSIS_PROMPTS] || ANALYSIS_PROMPTS.default

    // Initialize Google AI
    const google = createGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    })
    const model = google("gemini-2.5-flash")

    // Generate analysis using Gemini Vision
    const { text } = await generateText({
      model,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image",
              image: `data:image/jpeg;base64,${image}`
            }
          ]
        }
      ],
      temperature: 0.3, // Lower temperature for more consistent analysis
    })

    // Save analysis to database if conversation ID is provided
    if (conversationId) {
      await supabase
        .from('image_analyses')
        .insert({
          conversation_id: conversationId,
          analysis_type: analysisType,
          results: text,
          image_data: image, // Store base64 for potential future use
        })
    }

    return NextResponse.json({
      result: text,
      analysisType,
      timestamp: new Date().toISOString(),
    })

  } catch (error) {
    console.error("Error in image analysis API:", error)
    return NextResponse.json(
      {
        error: "Error analizando la imagen. Por favor intenta nuevamente.",
        details: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 },
    )
  }
}