"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileText, Download, Copy, Loader2, CheckCircle, Edit3, Save, X } from "lucide-react"
import { cn } from "@/lib/utils"
import jsPDF from 'jspdf'

interface LegalDocument {
  id: string
  title: string
  description: string
  category: string
  requirements: string[]
  instructions: string[]
}

interface DocumentGeneratorProps {
  document: LegalDocument | null
  isOpen: boolean
  onClose: () => void
}

interface FormField {
  id: string
  label: string
  type: "text" | "textarea" | "date" | "number"
  required: boolean
  placeholder?: string
}

const DOCUMENT_FIELDS: Record<string, FormField[]> = {
  "1": [ // Acción de Tutela
    { id: "demandante_nombre", label: "Nombre del demandante", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "demandante_cedula", label: "Cédula del demandante", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "demandante_direccion", label: "Dirección del demandante", type: "text", required: true, placeholder: "Dirección completa" },
    { id: "demandante_telefono", label: "Teléfono del demandante", type: "text", required: true, placeholder: "Número de teléfono" },
    { id: "derecho_vulnerado", label: "Derecho vulnerado", type: "textarea", required: true, placeholder: "Describa el derecho fundamental que considera vulnerado" },
    { id: "autoridad_demandada", label: "Autoridad demandada", type: "text", required: true, placeholder: "Nombre de la entidad o autoridad" },
    { id: "hechos", label: "Hechos", type: "textarea", required: true, placeholder: "Describa detalladamente los hechos que motivan la tutela" },
    { id: "pretensiones", label: "Pretensiones", type: "textarea", required: true, placeholder: "Qué solicita como medida de protección" },
  ],
  "2": [ // Derecho de Petición
    { id: "peticionario_nombre", label: "Nombre del peticionario", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "peticionario_cedula", label: "Cédula del peticionario", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "entidad_destinataria", label: "Entidad destinataria", type: "text", required: true, placeholder: "Nombre de la entidad pública" },
    { id: "objeto_peticion", label: "Objeto de la petición", type: "textarea", required: true, placeholder: "Qué solicita específicamente" },
    { id: "fundamentos_derecho", label: "Fundamentos de derecho", type: "textarea", required: true, placeholder: "Normas legales que soportan la petición" },
  ],
  "3": [ // Consulta Previa
    { id: "comunidad_nombre", label: "Nombre de la comunidad", type: "text", required: true, placeholder: "Nombre de la comunidad indígena" },
    { id: "representante_nombre", label: "Nombre del representante", type: "text", required: true, placeholder: "Nombre del representante legal" },
    { id: "representante_cedula", label: "Cédula del representante", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "territorio_afectado", label: "Territorio afectado", type: "textarea", required: true, placeholder: "Descripción del territorio que se vería afectado" },
    { id: "proyecto_descripcion", label: "Descripción del proyecto", type: "textarea", required: true, placeholder: "Descripción detallada del proyecto o actividad" },
  ],
  "4": [ // Familias en Acción
    { id: "beneficiario_nombre", label: "Nombre del beneficiario", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "beneficiario_cedula", label: "Cédula del beneficiario", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "numero_hijos", label: "Número de hijos", type: "number", required: true, placeholder: "Cantidad de hijos menores de edad" },
    { id: "ingresos_mensuales", label: "Ingresos mensuales", type: "number", required: true, placeholder: "Ingresos mensuales en pesos" },
    { id: "direccion_residencia", label: "Dirección de residencia", type: "text", required: true, placeholder: "Dirección completa" },
  ],
  "5": [ // Poder General
    { id: "poderdante_nombre", label: "Nombre del poderdante", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "poderdante_cedula", label: "Cédula del poderdante", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "apoderado_nombre", label: "Nombre del apoderado", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "apoderado_cedula", label: "Cédula del apoderado", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "facultades_otorgadas", label: "Facultades otorgadas", type: "textarea", required: true, placeholder: "Especifique las facultades que se otorgan" },
  ],
  "6": [ // Compraventa Inmueble
    { id: "vendedor_nombre", label: "Nombre del vendedor", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "vendedor_cedula", label: "Cédula del vendedor", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "comprador_nombre", label: "Nombre del comprador", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "comprador_cedula", label: "Cédula del comprador", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "inmueble_descripcion", label: "Descripción del inmueble", type: "textarea", required: true, placeholder: "Descripción detallada del inmueble" },
    { id: "precio_venta", label: "Precio de venta", type: "number", required: true, placeholder: "Precio en pesos colombianos" },
    { id: "forma_pago", label: "Forma de pago", type: "textarea", required: true, placeholder: "Cómo se realizará el pago" },
  ],
  "7": [ // Escritura Compraventa
    { id: "vendedor_nombre", label: "Nombre del vendedor", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "vendedor_cedula", label: "Cédula del vendedor", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "comprador_nombre", label: "Nombre del comprador", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "comprador_cedula", label: "Cédula del comprador", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "inmueble_matricula", label: "Matrícula inmobiliaria", type: "text", required: true, placeholder: "Número de matrícula" },
    { id: "precio_venta", label: "Precio de venta", type: "number", required: true, placeholder: "Precio en pesos colombianos" },
    { id: "impuestos_pagados", label: "Impuestos pagados", type: "textarea", required: true, placeholder: "Detalle de impuestos y derechos pagados" },
  ],
  "8": [ // Contrato Arrendamiento
    { id: "arrendador_nombre", label: "Nombre del arrendador", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "arrendador_cedula", label: "Cédula del arrendador", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "arrendatario_nombre", label: "Nombre del arrendatario", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "arrendatario_cedula", label: "Cédula del arrendatario", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "inmueble_direccion", label: "Dirección del inmueble", type: "text", required: true, placeholder: "Dirección completa" },
    { id: "canon_arrendamiento", label: "Canon de arrendamiento", type: "number", required: true, placeholder: "Valor mensual en pesos" },
    { id: "plazo_contrato", label: "Plazo del contrato", type: "text", required: true, placeholder: "Duración del contrato" },
    { id: "garantias", label: "Garantías", type: "textarea", required: true, placeholder: "Tipo y valor de las garantías" },
  ],
  "9": [ // Contrato Servicios
    { id: "contratante_nombre", label: "Nombre del contratante", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "contratante_cedula", label: "Cédula del contratante", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "contratista_nombre", label: "Nombre del contratista", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "contratista_cedula", label: "Cédula del contratista", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "servicio_descripcion", label: "Descripción del servicio", type: "textarea", required: true, placeholder: "Descripción detallada del servicio" },
    { id: "precio_servicio", label: "Precio del servicio", type: "number", required: true, placeholder: "Valor total en pesos" },
    { id: "plazo_ejecucion", label: "Plazo de ejecución", type: "text", required: true, placeholder: "Tiempo para ejecutar el servicio" },
  ],
  "10": [ // Testamento Abierto
    { id: "testador_nombre", label: "Nombre del testador", type: "text", required: true, placeholder: "Nombre completo" },
    { id: "testador_cedula", label: "Cédula del testador", type: "text", required: true, placeholder: "Número de cédula" },
    { id: "testador_fecha_nacimiento", label: "Fecha de nacimiento", type: "date", required: true },
    { id: "testador_estado_civil", label: "Estado civil", type: "text", required: true, placeholder: "Soltero, casado, viudo, divorciado" },
    { id: "herederos", label: "Herederos", type: "textarea", required: true, placeholder: "Nombre y relación de cada heredero" },
    { id: "bienes", label: "Bienes y legados", type: "textarea", required: true, placeholder: "Descripción de bienes y legados específicos" },
  ],
}

export default function DocumentGenerator({ document, isOpen, onClose }: DocumentGeneratorProps) {
  const [currentStep, setCurrentStep] = useState<"form" | "generating" | "result">("form")
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [generatedDocument, setGeneratedDocument] = useState<string>("")
  const [isCopied, setIsCopied] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editedDocument, setEditedDocument] = useState<string>("")

  const fields = document ? DOCUMENT_FIELDS[document.id] || [] : []

  const handleInputChange = (fieldId: string, value: string) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }))
  }

  const validateForm = () => {
    return fields.every(field => {
      if (field.required) {
        return formData[field.id]?.trim() !== ""
      }
      return true
    })
  }

  const handleGenerate = async () => {
    if (!validateForm() || !document) return

    setCurrentStep("generating")

    try {
      const response = await fetch("/api/generate-document", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          documentId: document.id,
          documentTitle: document.title,
          formData,
        }),
      })

      if (!response.ok) {
        throw new Error("Error al generar el documento")
      }

      const data = await response.json()
      setGeneratedDocument(data.document)
      setEditedDocument(data.document)
      setCurrentStep("result")
    } catch (error) {
      console.error("Error generating document:", error)
      alert("Error al generar el documento. Por favor, inténtelo de nuevo.")
      setCurrentStep("form")
    }
  }

  const handleDownloadPDF = () => {
    try {
      const documentText = isEditing ? editedDocument : generatedDocument
      const doc = new jsPDF()

      // Configurar fuente y tamaño
      doc.setFont("helvetica", "normal")
      doc.setFontSize(12)

      // Dividir el texto en líneas que quepan en la página
      const pageWidth = doc.internal.pageSize.getWidth()
      const pageHeight = doc.internal.pageSize.getHeight()
      const margin = 20
      const maxWidth = pageWidth - 2 * margin

      // Título del documento
      doc.setFontSize(16)
      doc.setFont("helvetica", "bold")
      const titleLines = doc.splitTextToSize(document?.title || "Documento Legal", maxWidth)
      doc.text(titleLines, margin, margin + 10)

      // Contenido del documento
      doc.setFontSize(11)
      doc.setFont("helvetica", "normal")
      const contentLines = doc.splitTextToSize(documentText, maxWidth)

      let yPosition = margin + 30
      const lineHeight = 6

      for (const line of contentLines) {
        if (yPosition > pageHeight - margin) {
          doc.addPage()
          yPosition = margin
        }
        doc.text(line, margin, yPosition)
        yPosition += lineHeight
      }

      // Pie de página
      const pageCount = doc.getNumberOfPages()
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i)
        doc.setFontSize(8)
        doc.setFont("helvetica", "italic")
        doc.text(
          `Documento generado por Asistente Legal Antioquia - Página ${i} de ${pageCount}`,
          margin,
          pageHeight - 10
        )
      }

      // Descargar el PDF
      const fileName = `${document?.title?.replace(/[^a-zA-Z0-9]/g, '_') || 'documento_legal'}.pdf`
      doc.save(fileName)
    } catch (error) {
      console.error("Error generating PDF:", error)
      alert("Error al generar el PDF. Por favor, inténtelo de nuevo.")
    }
  }

  const handleCopyToClipboard = async () => {
    try {
      const textToCopy = isEditing ? editedDocument : generatedDocument
      await navigator.clipboard.writeText(textToCopy)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch (error) {
      console.error("Error copying to clipboard:", error)
      alert("Error al copiar al portapapeles")
    }
  }

  const handleEdit = () => {
    setIsEditing(true)
  }

  const handleSaveEdit = () => {
    setGeneratedDocument(editedDocument)
    setIsEditing(false)
  }

  const handleCancelEdit = () => {
    setEditedDocument(generatedDocument)
    setIsEditing(false)
  }

  const handleClose = () => {
    setCurrentStep("form")
    setFormData({})
    setGeneratedDocument("")
    setEditedDocument("")
    setIsCopied(false)
    setIsEditing(false)
    onClose()
  }

  const renderForm = () => (
    <div className="space-y-6">
      <div className="space-y-4">
        {fields.map((field) => (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.id} className="text-sm font-medium">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            {field.type === "textarea" ? (
              <Textarea
                id={field.id}
                placeholder={field.placeholder}
                value={formData[field.id] || ""}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => handleInputChange(field.id, e.target.value)}
                className="min-h-[80px]"
              />
            ) : (
              <Input
                id={field.id}
                type={field.type}
                placeholder={field.placeholder}
                value={formData[field.id] || ""}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange(field.id, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )

  const renderGenerating = () => (
    <div className="flex flex-col items-center justify-center py-12">
      <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
      <h3 className="text-lg font-medium mb-2">Generando documento...</h3>
      <p className="text-sm text-muted-foreground text-center">
        Estamos creando su documento personalizado con la información proporcionada.
        Esto puede tomar unos momentos.
      </p>
    </div>
  )

  const renderResult = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <h3 className="text-lg font-medium">Documento generado exitosamente</h3>
        </div>
        {!isEditing && (
          <Button onClick={handleEdit} variant="outline" size="sm">
            <Edit3 className="w-4 h-4 mr-2" />
            Editar
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{document?.title}</CardTitle>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <div className="space-y-4">
              <Textarea
                value={editedDocument}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setEditedDocument(e.target.value)}
                className="min-h-[400px] font-mono text-sm"
                placeholder="Edita el documento aquí..."
              />
              <div className="flex gap-2">
                <Button onClick={handleSaveEdit} size="sm">
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Cambios
                </Button>
                <Button onClick={handleCancelEdit} variant="outline" size="sm">
                  <X className="w-4 h-4 mr-2" />
                  Cancelar
                </Button>
              </div>
            </div>
          ) : (
            <div className="bg-muted p-4 rounded-lg max-h-96 overflow-y-auto">
              <pre className="text-sm whitespace-pre-wrap font-mono">{generatedDocument}</pre>
            </div>
          )}
        </CardContent>
      </Card>

      {!isEditing && (
        <div className="flex gap-3">
          <Button onClick={handleDownloadPDF} variant="outline" className="flex-1">
            <Download className="w-4 h-4 mr-2" />
            Descargar PDF
          </Button>
          <Button onClick={handleCopyToClipboard} variant="outline" className="flex-1">
            <Copy className="w-4 h-4 mr-2" />
            {isCopied ? "Copiado!" : "Copiar"}
          </Button>
        </div>
      )}
    </div>
  )

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <FileText className="w-5 h-5" />
            {document?.title}
          </DialogTitle>
          {document && (
            <Badge variant="secondary" className="w-fit">
              {document.category}
            </Badge>
          )}
        </DialogHeader>

        {currentStep === "form" && renderForm()}
        {currentStep === "generating" && renderGenerating()}
        {currentStep === "result" && renderResult()}

        <DialogFooter>
          {currentStep === "form" && (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancelar
              </Button>
              <Button onClick={handleGenerate} disabled={!validateForm()}>
                Generar Documento
              </Button>
            </>
          )}
          {currentStep === "result" && (
            <Button onClick={handleClose}>
              Cerrar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}