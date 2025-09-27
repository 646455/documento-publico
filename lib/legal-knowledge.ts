// Legal knowledge base for Antioquia communities
export const LEGAL_TOPICS = {
  CONSULTA_PREVIA: {
    title: "Consulta Previa Indígena",
    description: "Procesos de consulta previa para comunidades indígenas en Antioquia",
    keywords: ["consulta previa", "indígena", "territorio", "autonomía"],
    procedures: [
      "Identificación del proyecto o medida",
      "Notificación a la comunidad",
      "Proceso de consulta",
      "Acuerdos y protocolización",
    ],
  },
  PROGRAMAS_SOCIALES: {
    title: "Programas Sociales",
    description: "Programas de asistencia social disponibles en Antioquia",
    keywords: ["familias en acción", "jóvenes en acción", "colombia mayor", "subsidios"],
    programs: [
      "Familias en Acción",
      "Jóvenes en Acción",
      "Colombia Mayor",
      "Subsidio de Vivienda",
      "Programas Departamentales",
    ],
  },
  PROCEDIMIENTOS_LEGALES: {
    title: "Procedimientos Legales",
    description: "Trámites y procedimientos legales comunes en Antioquia",
    keywords: ["tutela", "derecho de petición", "notaría", "registro"],
    procedures: [
      "Acción de Tutela",
      "Derecho de Petición",
      "Trámites Notariales",
      "Registro Civil",
      "Procesos Judiciales",
    ],
  },
} as const

export const ANTIOQUIA_INSTITUTIONS = {
  GOBERNACION: {
    name: "Gobernación de Antioquia",
    contact: "www.antioquia.gov.co",
    services: ["Programas sociales", "Atención ciudadana", "Trámites departamentales"],
  },
  DEFENSORIA: {
    name: "Defensoría del Pueblo",
    contact: "Medellín - Carrera 52 No. 42-73",
    services: ["Derechos humanos", "Asesoría legal gratuita", "Tutelas"],
  },
  PROCURADURIA: {
    name: "Procuraduría General",
    contact: "Medellín - Calle 44 No. 52-165",
    services: ["Control disciplinario", "Derechos ciudadanos"],
  },
} as const

export function getRelevantInstitution(topic: string): string {
  const topicLower = topic.toLowerCase()

  if (topicLower.includes("tutela") || topicLower.includes("derechos")) {
    return "Defensoría del Pueblo - Medellín"
  }

  if (topicLower.includes("programa") || topicLower.includes("social")) {
    return "Gobernación de Antioquia"
  }

  if (topicLower.includes("indígena") || topicLower.includes("consulta")) {
    return "Ministerio del Interior - Dirección de Consulta Previa"
  }

  return "Consulte con un abogado especializado en la materia"
}
