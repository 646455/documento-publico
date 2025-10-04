"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Download, Search, Scale, Users, Home, Building, Shield, ArrowLeft, Receipt, FileCheck, FileSignature, Handshake, FilePen } from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"
import DocumentGenerator from "@/components/document-generator"

interface LegalDocument {
  id: string
  title: string
  description: string
  category: "tutela" | "peticion" | "consulta" | "social" | "civil" | "compraventa" | "escritura" | "arrendamiento" | "contrato"
  downloadUrl: string
  requirements: string[]
  instructions: string[]
}

const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    id: "1",
    title: "Formato de Acción de Tutela",
    description: "Plantilla para presentar acción de tutela por vulneración de derechos fundamentales",
    category: "tutela",
    downloadUrl: "/documents/tutela-format.pdf",
    requirements: [
      "Identificación del solicitante",
      "Descripción del derecho vulnerado",
      "Autoridad responsable",
      "Pruebas documentales",
    ],
    instructions: [
      "Complete todos los campos obligatorios",
      "Adjunte las pruebas correspondientes",
      "Presente ante el juez competente",
      "Conserve copia para sus archivos",
    ],
  },
  {
    id: "2",
    title: "Derecho de Petición",
    description: "Formato para solicitar información o actuación de entidades públicas",
    category: "peticion",
    downloadUrl: "/documents/derecho-peticion.pdf",
    requirements: ["Datos del peticionario", "Entidad destinataria", "Objeto de la petición", "Fundamentos de derecho"],
    instructions: [
      "Redacte claramente su solicitud",
      "Indique la normatividad aplicable",
      "Radique en la entidad correspondiente",
      "Haga seguimiento en 15 días hábiles",
    ],
  },
  {
    id: "3",
    title: "Solicitud de Consulta Previa",
    description: "Formato para comunidades indígenas que requieren proceso de consulta previa",
    category: "consulta",
    downloadUrl: "/documents/consulta-previa.pdf",
    requirements: [
      "Identificación de la comunidad",
      "Descripción del proyecto",
      "Territorio afectado",
      "Representante legal",
    ],
    instructions: [
      "Debe ser presentada por autoridad tradicional",
      "Incluir mapas del territorio",
      "Adjuntar censo poblacional",
      "Presentar ante Ministerio del Interior",
    ],
  },
  {
    id: "4",
    title: "Solicitud Familias en Acción",
    description: "Formato para inscripción en el programa Familias en Acción",
    category: "social",
    downloadUrl: "/documents/familias-accion.pdf",
    requirements: [
      "Documento de identidad",
      "Registro civil de menores",
      "Certificado de ingresos",
      "Comprobante de residencia",
    ],
    instructions: [
      "Verifique que cumple los requisitos",
      "Complete el formulario sin enmendaduras",
      "Presente en punto de atención",
      "Haga seguimiento del proceso",
    ],
  },
  {
    id: "5",
    title: "Poder General",
    description: "Formato de poder para representación legal",
    category: "civil",
    downloadUrl: "/documents/poder-general.pdf",
    requirements: ["Datos del poderdante", "Datos del apoderado", "Facultades otorgadas", "Firma ante notario"],
    instructions: [
      "Defina claramente las facultades",
      "Firme ante notario público",
      "Entregue copia al apoderado",
      "Conserve el original",
    ],
  },
  {
    id: "6",
    title: "Compraventa de Bien Inmueble",
    description: "Contrato de compraventa para propiedades inmuebles",
    category: "compraventa",
    downloadUrl: "/documents/compraventa-inmueble.pdf",
    requirements: [
      "Identificación de las partes",
      "Descripción del inmueble",
      "Precio y forma de pago",
      "Certificado de libertad",
      "Registro de propiedad",
    ],
    instructions: [
      "Verifique la titularidad del vendedor",
      "Realice promesa de compraventa",
      "Pague impuestos de transferencia",
      "Inscriba en registro de instrumentos públicos",
      "Conserve copia autenticada",
    ],
  },
  {
    id: "7",
    title: "Escritura Pública de Compraventa",
    description: "Escritura pública para formalizar compraventa de bienes",
    category: "escritura",
    downloadUrl: "/documents/escritura-compraventa.pdf",
    requirements: [
      "Contrato de promesa de compraventa",
      "Certificado de libertad y tradición",
      "Pago de impuestos",
      "Identificación de las partes",
      "Presencia de testigos",
    ],
    instructions: [
      "Acuda a notaría pública",
      "Presente todos los documentos",
      "Pague derechos notariales",
      "Firme ante notario",
      "Inscriba en registro correspondiente",
    ],
  },
  {
    id: "8",
    title: "Contrato de Arrendamiento",
    description: "Contrato para alquiler de bienes inmuebles",
    category: "arrendamiento",
    downloadUrl: "/documents/contrato-arrendamiento.pdf",
    requirements: [
      "Identificación de arrendador y arrendatario",
      "Descripción del inmueble",
      "Canon de arrendamiento",
      "Plazo del contrato",
      "Garantías",
    ],
    instructions: [
      "Defina claramente las obligaciones",
      "Establezca cláusulas de terminación",
      "Registre si es mayor a 3 años",
      "Conserve copia firmada",
      "Renueve antes del vencimiento",
    ],
  },
  {
    id: "9",
    title: "Contrato de Servicios",
    description: "Contrato para prestación de servicios profesionales",
    category: "contrato",
    downloadUrl: "/documents/contrato-servicios.pdf",
    requirements: [
      "Identificación de las partes",
      "Descripción del servicio",
      "Precio y forma de pago",
      "Plazo de ejecución",
      "Obligaciones y responsabilidades",
    ],
    instructions: [
      "Defina alcance del servicio",
      "Establezca plazos y penalidades",
      "Incluya cláusulas de confidencialidad",
      "Firme ante testigos o notario",
      "Conserve copia del contrato",
    ],
  },
  {
    id: "10",
    title: "Testamento Abierto",
    description: "Testamento otorgado ante notario público",
    category: "escritura",
    downloadUrl: "/documents/testamento-abierto.pdf",
    requirements: [
      "Capacidad testamentaria",
      "Identificación del testador",
      "Presencia de testigos",
      "Declaración de últimas voluntades",
      "Firma ante notario",
    ],
    instructions: [
      "Consulte con abogado especializado",
      "Defina claramente herederos y legados",
      "Otorgue ante notario público",
      "Conserve copia autenticada",
      "Puede revocarse en cualquier momento",
    ],
  },
]

const CATEGORIES = {
  tutela: { name: "Tutelas", icon: Shield, color: "bg-red-500" },
  peticion: { name: "Peticiones", icon: FileText, color: "bg-blue-500" },
  consulta: { name: "Consulta Previa", icon: Users, color: "bg-green-500" },
  social: { name: "Programas Sociales", icon: Home, color: "bg-purple-500" },
  civil: { name: "Derecho Civil", icon: Building, color: "bg-orange-500" },
  compraventa: { name: "Compraventas", icon: Receipt, color: "bg-teal-500" },
  escritura: { name: "Escrituras", icon: FileCheck, color: "bg-cyan-500" },
  arrendamiento: { name: "Arrendamientos", icon: FileSignature, color: "bg-lime-500" },
  contrato: { name: "Contratos", icon: Handshake, color: "bg-amber-500" },
}

export default function DocumentosPage() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedDocument, setSelectedDocument] = useState<LegalDocument | null>(null)
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false)

  const filteredDocuments = LEGAL_DOCUMENTS.filter((doc) => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || doc.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const handleCreateDocument = (document: LegalDocument) => {
    setSelectedDocument(document)
    setIsGeneratorOpen(true)
  }

  const handleCloseGenerator = () => {
    setIsGeneratorOpen(false)
    setSelectedDocument(null)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Volver
                </Button>
              </Link>
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 bg-primary rounded-lg">
                  <FileText className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-foreground">Documentos Legales</h1>
                  <p className="text-sm text-muted-foreground">Formatos y plantillas para trámites legales</p>
                </div>
              </div>
            </div>
            <Badge variant="secondary" className="flex items-center gap-1">
              <Scale className="w-3 h-3" />
              {filteredDocuments.length} documentos
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        <div className="grid gap-6">
          {/* Search and Filters */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar documentos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full md:w-auto">
                  <TabsList className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-10 w-full">
                    <TabsTrigger value="all" className="text-xs">
                      Todos
                    </TabsTrigger>
                    <TabsTrigger value="tutela" className="text-xs">
                      Tutelas
                    </TabsTrigger>
                    <TabsTrigger value="peticion" className="text-xs">
                      Peticiones
                    </TabsTrigger>
                    <TabsTrigger value="consulta" className="text-xs">
                      Consulta
                    </TabsTrigger>
                    <TabsTrigger value="social" className="text-xs">
                      Social
                    </TabsTrigger>
                    <TabsTrigger value="civil" className="text-xs">
                      Civil
                    </TabsTrigger>
                    <TabsTrigger value="compraventa" className="text-xs">
                      Compraventas
                    </TabsTrigger>
                    <TabsTrigger value="escritura" className="text-xs">
                      Escrituras
                    </TabsTrigger>
                    <TabsTrigger value="arrendamiento" className="text-xs">
                      Arrendamientos
                    </TabsTrigger>
                    <TabsTrigger value="contrato" className="text-xs">
                      Contratos
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </CardContent>
          </Card>

          {/* Documents Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDocuments.map((document) => {
              const category = CATEGORIES[document.category]
              const Icon = category.icon

              return (
                <Card key={document.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", category.color)}>
                          <Icon className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <CardTitle className="text-base leading-tight">{document.title}</CardTitle>
                          <Badge variant="secondary" className="mt-1 text-xs">
                            {category.name}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground text-pretty">{document.description}</p>

                    <div className="space-y-3">
                      <div>
                        <h4 className="text-sm font-medium mb-2">Requisitos:</h4>
                        <ul className="text-xs text-muted-foreground space-y-1">
                          {document.requirements.slice(0, 3).map((req, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <span className="w-1 h-1 bg-current rounded-full mt-2 flex-shrink-0" />
                              {req}
                            </li>
                          ))}
                          {document.requirements.length > 3 && (
                            <li className="text-xs text-muted-foreground/70">
                              +{document.requirements.length - 3} más...
                            </li>
                          )}
                        </ul>
                      </div>

                      <Button onClick={() => handleCreateDocument(document)} className="w-full" size="sm">
                        <FilePen className="w-4 h-4 mr-2" />
                        Crear Documento
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {filteredDocuments.length === 0 && (
            <Card>
              <CardContent className="p-12 text-center">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No se encontraron documentos</h3>
                <p className="text-muted-foreground">Intenta con otros términos de búsqueda o cambia la categoría</p>
              </CardContent>
            </Card>
          )}

          {/* Legal Disclaimer */}
          <Card className="bg-muted/50">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div className="space-y-2">
                  <h3 className="font-medium text-sm">Aviso Legal</h3>
                  <p className="text-xs text-muted-foreground text-pretty">
                    Los documentos proporcionados son formatos de referencia. Se recomienda consultar con un abogado
                    especializado antes de presentar cualquier documento legal. La información puede variar según el
                    caso específico y la normatividad vigente.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <DocumentGenerator
        document={selectedDocument}
        isOpen={isGeneratorOpen}
        onClose={handleCloseGenerator}
      />
    </div>
  )
}
