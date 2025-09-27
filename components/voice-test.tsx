"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Mic, MicOff, Volume2, VolumeX, CheckCircle, XCircle, AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

interface VoiceTestResult {
  feature: string
  status: "success" | "error" | "warning" | "pending"
  message: string
}

export function VoiceTest() {
  const [isTestingRecognition, setIsTestingRecognition] = useState(false)
  const [isTestingSynthesis, setIsTestingSynthesis] = useState(false)
  const [testResults, setTestResults] = useState<VoiceTestResult[]>([])
  const [recognizedText, setRecognizedText] = useState("")
  const [isListening, setIsListening] = useState(false)

  const recognitionRef = useRef<any>(null)
  const synthesisRef = useRef<SpeechSynthesis | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      synthesisRef.current = window.speechSynthesis

      // Initialize speech recognition
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition()
        recognitionRef.current.continuous = false
        recognitionRef.current.interimResults = false
        recognitionRef.current.lang = "es-CO"
      }
    }
  }, [])

  const runInitialTests = () => {
    const results: VoiceTestResult[] = []

    // Test browser support
    if (typeof window !== "undefined") {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

      if (SpeechRecognition) {
        results.push({
          feature: "Reconocimiento de Voz",
          status: "success",
          message: "API de reconocimiento de voz disponible",
        })
      } else {
        results.push({
          feature: "Reconocimiento de Voz",
          status: "error",
          message: "API de reconocimiento de voz no disponible en este navegador",
        })
      }

      if (window.speechSynthesis) {
        results.push({
          feature: "Síntesis de Voz",
          status: "success",
          message: "API de síntesis de voz disponible",
        })
      } else {
        results.push({
          feature: "Síntesis de Voz",
          status: "error",
          message: "API de síntesis de voz no disponible en este navegador",
        })
      }

      // Test microphone permissions
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        results.push({
          feature: "Permisos de Micrófono",
          status: "warning",
          message: "Permisos de micrófono requeridos - se solicitarán al usar la función",
        })
      } else {
        results.push({
          feature: "Permisos de Micrófono",
          status: "error",
          message: "Acceso al micrófono no disponible",
        })
      }

      // Test HTTPS requirement
      if (location.protocol === "https:" || location.hostname === "localhost") {
        results.push({
          feature: "Conexión Segura",
          status: "success",
          message: "Conexión HTTPS/localhost detectada - requerida para funciones de voz",
        })
      } else {
        results.push({
          feature: "Conexión Segura",
          status: "error",
          message: "Se requiere HTTPS para funciones de voz",
        })
      }
    }

    setTestResults(results)
  }

  const testSpeechRecognition = async () => {
    if (!recognitionRef.current) {
      setTestResults((prev) => [
        ...prev,
        {
          feature: "Test de Reconocimiento",
          status: "error",
          message: "Reconocimiento de voz no disponible",
        },
      ])
      return
    }

    setIsTestingRecognition(true)
    setIsListening(true)
    setRecognizedText("")

    try {
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript
        setRecognizedText(transcript)
        setTestResults((prev) => [
          ...prev,
          {
            feature: "Test de Reconocimiento",
            status: "success",
            message: `Texto reconocido: "${transcript}"`,
          },
        ])
        setIsListening(false)
        setIsTestingRecognition(false)
      }

      recognitionRef.current.onerror = (event: any) => {
        setTestResults((prev) => [
          ...prev,
          {
            feature: "Test de Reconocimiento",
            status: "error",
            message: `Error: ${event.error}`,
          },
        ])
        setIsListening(false)
        setIsTestingRecognition(false)
      }

      recognitionRef.current.onend = () => {
        setIsListening(false)
        setIsTestingRecognition(false)
      }

      recognitionRef.current.start()

      // Auto-stop after 10 seconds
      setTimeout(() => {
        if (isListening) {
          recognitionRef.current?.stop()
          setTestResults((prev) => [
            ...prev,
            {
              feature: "Test de Reconocimiento",
              status: "warning",
              message: "Test finalizado - tiempo límite alcanzado",
            },
          ])
        }
      }, 10000)
    } catch (error) {
      setTestResults((prev) => [
        ...prev,
        {
          feature: "Test de Reconocimiento",
          status: "error",
          message: `Error iniciando reconocimiento: ${error}`,
        },
      ])
      setIsTestingRecognition(false)
      setIsListening(false)
    }
  }

  const testSpeechSynthesis = () => {
    if (!synthesisRef.current) {
      setTestResults((prev) => [
        ...prev,
        {
          feature: "Test de Síntesis",
          status: "error",
          message: "Síntesis de voz no disponible",
        },
      ])
      return
    }

    setIsTestingSynthesis(true)

    const testText =
      "Hola, soy tu asistente legal de Antioquia. Este es un test de síntesis de voz en español colombiano."
    const utterance = new SpeechSynthesisUtterance(testText)
    utterance.lang = "es-CO"
    utterance.rate = 0.9
    utterance.pitch = 1

    utterance.onstart = () => {
      setTestResults((prev) => [
        ...prev,
        {
          feature: "Test de Síntesis",
          status: "success",
          message: "Síntesis de voz iniciada correctamente",
        },
      ])
    }

    utterance.onend = () => {
      setTestResults((prev) => [
        ...prev,
        {
          feature: "Test de Síntesis",
          status: "success",
          message: "Síntesis de voz completada",
        },
      ])
      setIsTestingSynthesis(false)
    }

    utterance.onerror = (event) => {
      setTestResults((prev) => [
        ...prev,
        {
          feature: "Test de Síntesis",
          status: "error",
          message: `Error en síntesis: ${event.error}`,
        },
      ])
      setIsTestingSynthesis(false)
    }

    synthesisRef.current.speak(utterance)
  }

  const stopTests = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop()
    }
    if (synthesisRef.current) {
      synthesisRef.current.cancel()
    }
    setIsTestingRecognition(false)
    setIsTestingSynthesis(false)
    setIsListening(false)
  }

  const clearResults = () => {
    setTestResults([])
    setRecognizedText("")
  }

  const getStatusIcon = (status: VoiceTestResult["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "error":
        return <XCircle className="w-4 h-4 text-red-500" />
      case "warning":
        return <AlertCircle className="w-4 h-4 text-yellow-500" />
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: VoiceTestResult["status"]) => {
    switch (status) {
      case "success":
        return "border-green-200 bg-green-50"
      case "error":
        return "border-red-200 bg-red-50"
      case "warning":
        return "border-yellow-200 bg-yellow-50"
      default:
        return "border-gray-200 bg-gray-50"
    }
  }

  useEffect(() => {
    runInitialTests()
  }, [])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="w-5 h-5" />
            Test de Funcionalidades de Voz
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button onClick={runInitialTests} variant="outline" size="sm">
              Verificar Compatibilidad
            </Button>
            <Button
              onClick={testSpeechRecognition}
              disabled={isTestingRecognition || isListening}
              variant="outline"
              size="sm"
              className={cn(isListening && "animate-pulse")}
            >
              {isListening ? <MicOff className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />}
              {isListening ? "Escuchando..." : "Test Reconocimiento"}
            </Button>
            <Button onClick={testSpeechSynthesis} disabled={isTestingSynthesis} variant="outline" size="sm">
              {isTestingSynthesis ? <VolumeX className="w-4 h-4 mr-2" /> : <Volume2 className="w-4 h-4 mr-2" />}
              {isTestingSynthesis ? "Reproduciendo..." : "Test Síntesis"}
            </Button>
            <Button onClick={stopTests} variant="destructive" size="sm">
              Detener Tests
            </Button>
            <Button onClick={clearResults} variant="ghost" size="sm">
              Limpiar Resultados
            </Button>
          </div>

          {isListening && (
            <Alert>
              <Mic className="h-4 w-4" />
              <AlertDescription>
                Habla ahora para probar el reconocimiento de voz. Di algo como "Hola, necesito ayuda legal".
              </AlertDescription>
            </Alert>
          )}

          {recognizedText && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Texto reconocido:</strong> "{recognizedText}"
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {testResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Resultados de Tests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {testResults.map((result, index) => (
                <div key={index} className={cn("p-3 rounded-lg border", getStatusColor(result.status))}>
                  <div className="flex items-start gap-3">
                    {getStatusIcon(result.status)}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{result.feature}</span>
                        <Badge
                          variant={
                            result.status === "success"
                              ? "default"
                              : result.status === "error"
                                ? "destructive"
                                : "secondary"
                          }
                          className="text-xs"
                        >
                          {result.status === "success" ? "OK" : result.status === "error" ? "Error" : "Advertencia"}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{result.message}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-muted/50">
        <CardContent className="p-6">
          <div className="space-y-3">
            <h3 className="font-medium text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              Requisitos para Funciones de Voz
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Navegador compatible (Chrome, Edge, Safari moderno)</li>
              <li>• Conexión HTTPS o localhost</li>
              <li>• Permisos de micrófono otorgados</li>
              <li>• Altavoces o auriculares para síntesis de voz</li>
              <li>• Idioma del navegador configurado en español</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
