"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Camera, Upload, X, Eye, FileImage, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface ImageAnalyzerProps {
  onAnalysisComplete: (result: string, analysisType: string) => void
}

type AnalysisType = 'document' | 'evidence' | 'signature' | 'property' | 'alteration'

const analysisTypes = {
  document: {
    label: 'Documentos Legales',
    description: 'Extrae información de contratos, escrituras y documentos legales',
    icon: '📄'
  },
  evidence: {
    label: 'Evidencia Visual',
    description: 'Describe escenas de accidentes, daños o incidentes',
    icon: '📸'
  },
  signature: {
    label: 'Análisis de Firmas',
    description: 'Verifica autenticidad y consistencia de firmas',
    icon: '✍️'
  },
  property: {
    label: 'Análisis de Propiedad',
    description: 'Extrae información de planos, mapas y propiedades',
    icon: '🏠'
  },
  alteration: {
    label: 'Detección de Alteraciones',
    description: 'Identifica modificaciones o fraudes en documentos',
    icon: '🔍'
  }
}

export function ImageAnalyzer({ onAnalysisComplete }: ImageAnalyzerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [selectedType, setSelectedType] = useState<AnalysisType | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      setSelectedImage(file)
      setError(null)

      const reader = new FileReader()
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    } else {
      setError('Por favor selecciona un archivo de imagen válido')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleAnalyze = async () => {
    if (!selectedImage || !selectedType) return

    setIsAnalyzing(true)
    setError(null)

    try {
      // Convert image to base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(selectedImage)
      })

      // Remove data URL prefix
      const base64Data = base64.split(',')[1]

      const response = await fetch('/api/analyze-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: base64Data,
          analysisType: selectedType,
        }),
      })

      if (!response.ok) {
        throw new Error('Error al analizar la imagen')
      }

      const data = await response.json()
      onAnalysisComplete(data.result, selectedType)

      // Reset form
      setSelectedImage(null)
      setImagePreview(null)
      setSelectedType(null)
      setIsOpen(false)
    } catch (error) {
      console.error('Error analyzing image:', error)
      setError(error instanceof Error ? error.message : 'Error desconocido')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const clearSelection = () => {
    setSelectedImage(null)
    setImagePreview(null)
    setError(null)
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200 hover:border-purple-400 hover:bg-purple-100 transition-all duration-300"
      >
        <Camera className="w-4 h-4" />
        Analizar Imagen
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="relative">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <FileImage className="w-6 h-6 text-purple-600" />
              Analizador de Imágenes con IA
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="absolute right-0 top-0 text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </Button>
          </DialogHeader>

          <div className="space-y-6">
            {/* Tipo de Análisis */}
            <div className="space-y-3">
              <label className="text-sm font-semibold text-gray-700">
                Tipo de Análisis
              </label>
              <div className="grid grid-cols-1 gap-2">
                {Object.entries(analysisTypes).map(([key, type]) => (
                  <Button
                    key={key}
                    variant={selectedType === key ? "default" : "outline"}
                    onClick={() => setSelectedType(key as AnalysisType)}
                    className="justify-start h-auto p-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{type.icon}</span>
                      <div className="text-left">
                        <div className="font-medium">{type.label}</div>
                        <div className="text-xs opacity-80">{type.description}</div>
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>

          {/* Área de Subida */}
          <div className="space-y-3">
            <label className="text-sm font-semibold text-gray-700">
              Imagen a Analizar
            </label>

            {!selectedImage ? (
              <div
                className={cn(
                  "border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer",
                  "border-gray-300 hover:border-purple-400 hover:bg-purple-50"
                )}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-700 mb-2">
                  Arrastra una imagen aquí
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  o haz clic para seleccionar un archivo
                </p>
                <Button variant="outline" size="sm">
                  Seleccionar Archivo
                </Button>
              </div>
            ) : (
              <Card className="relative">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <FileImage className="w-5 h-5 text-purple-600" />
                      <div>
                        <p className="font-medium text-sm">{selectedImage.name}</p>
                        <p className="text-xs text-gray-500">
                          {(selectedImage.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearSelection}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  {imagePreview && (
                    <div className="relative">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full max-h-64 object-contain rounded-lg border"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={() => window.open(imagePreview!, '_blank')}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFileSelect(file)
              }}
              className="hidden"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          {/* Botones */}
          <div className="flex gap-3 pt-4">
            <Button
              onClick={() => setIsOpen(false)}
              variant="outline"
              className="flex-1"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleAnalyze}
              disabled={!selectedImage || !selectedType || isAnalyzing}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analizando...
                </>
              ) : (
                <>
                  <FileImage className="w-4 h-4 mr-2" />
                  Analizar Imagen
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  )
}