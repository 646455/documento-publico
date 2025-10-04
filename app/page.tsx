"use client"

import type React from "react"
import Link from "next/link"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Mic, MicOff, Send, Volume2, VolumeX, Scale, Users, FileText, AlertCircle, TestTube } from "lucide-react"
import { cn } from "@/lib/utils"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { VoiceInterface } from "@/components/voice-interface"
import { ImageAnalyzer } from "@/components/image-analyzer"

interface Message {
  id: string
  content: string
  role: "user" | "assistant"
  timestamp: Date
  isVoice?: boolean
}

export default function LegalAssistantPage() {
  console.log("LegalAssistantPage component rendered")

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content:
        "¡Hola! Soy tu asistente legal especializado en las comunidades de Antioquia. Puedo ayudarte con consultas sobre derecho colombiano, programas sociales, procesos de consulta previa indígena y procedimientos legales. ¿En qué puedo asistirte hoy?",
      role: "assistant",
      timestamp: new Date(),
    },
  ])
  const [inputMessage, setInputMessage] = useState("")
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [continuousConversation, setContinuousConversation] = useState(false)
  const [hotwordListening, setHotwordListening] = useState(false)
  const [isStartingRecognition, setIsStartingRecognition] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [liveChatMode, setLiveChatMode] = useState(false)
  const synthesisRef = useRef<SpeechSynthesis | null>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const voiceInterfaceRef = useRef<{ startRecognition: () => void; stopRecognition: () => void } | null>(null)
  const [silenceCountdown, setSilenceCountdown] = useState<number | null>(null)
  const [messageJustSent, setMessageJustSent] = useState(false)
  const [currentTurn, setCurrentTurn] = useState<'user' | 'agent'>('user')

  // Initialize speech synthesis
  useEffect(() => {
    if (typeof window !== "undefined") {
      synthesisRef.current = window.speechSynthesis
    }
  }, [])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  // Clear error after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [error])

  // Auto-start listening when continuous conversation or live chat is enabled
  useEffect(() => {
    // Esta lógica ahora está dentro de VoiceInterface.tsx
  }, [continuousConversation, liveChatMode, voiceEnabled])

  const handleTranscript = (text: string, isFinal: boolean) => {
    setInputMessage(text)
    if (isFinal && text.trim()) {
      sendMessage(text, true)
      if (voiceInterfaceRef.current) {
        voiceInterfaceRef.current.stopRecognition()
      }
      setMessageJustSent(true)
      setCurrentTurn('agent')
    }
  }

  const speakMessage = (text: string) => {
    if (synthesisRef.current && voiceEnabled) {
      // Cancel any ongoing speech
      synthesisRef.current.cancel()

      // Stop recognition before speaking
      if (voiceInterfaceRef.current) {
        voiceInterfaceRef.current.stopRecognition()
      }

      // Small delay to ensure recognition is stopped before speaking
      setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = "es-CO"
        utterance.rate = 0.9
        utterance.pitch = 1

        utterance.onstart = () => {
          setIsSpeaking(true)
          // Ensure recognition is stopped when speech starts
          if (voiceInterfaceRef.current) {
            voiceInterfaceRef.current.stopRecognition()
          }
        }
        utterance.onend = () => {
          setIsSpeaking(false)
          setMessageJustSent(false)
          setCurrentTurn('user')
          // Delay before starting recognition to avoid capturing agent's last words
          setTimeout(() => {
            if (liveChatMode && voiceInterfaceRef.current) {
              voiceInterfaceRef.current.startRecognition()
            }
          }, 1000)
        }
        utterance.onerror = () => {
          setIsSpeaking(false)
          setError("Error en la síntesis de voz")
        }

        synthesisRef.current.speak(utterance)
      }, 200) // 200ms delay
    }
  }

  const stopSpeaking = () => {
    if (synthesisRef.current) {
      synthesisRef.current.cancel()
      setIsSpeaking(false)
      // Start listening when speech is interrupted (only in continuous conversation mode)
      if (continuousConversation) {
        // Esta lógica ahora está dentro de VoiceInterface.tsx
      }
    }
  }

  const sendMessage = async (message: string, isAutoSend = false) => {
    if (!message.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: message,
      role: "user",
      timestamp: new Date(),
      isVoice: isAutoSend,
    }

    setMessages((prev) => [...prev, userMessage])
    if (!isAutoSend) setInputMessage("")
    setIsLoading(true)
    setError(null)

    // All messages use HTTP API
    try {
      const conversationHistory = messages.slice(0, -1).map((msg) => ({
        role: msg.role,
        content: msg.content,
      }))

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          conversationHistory,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Error en la respuesta del servidor")
      }

      const data = await response.json()

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.response,
        role: "assistant",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, assistantMessage])

      // Speak the response if voice is enabled
      if (voiceEnabled) {
        speakMessage(assistantMessage.content)
      }
    } catch (error) {
      console.error("Error sending message:", error)
      setError(error instanceof Error ? error.message : "Error enviando mensaje")

      // Add error message to chat
      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        content:
          "Lo siento, hubo un error procesando tu consulta. Por favor intenta nuevamente o contacta con un profesional legal.",
        role: "assistant",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
        setIsLoading(false)
        // Auto-restart listening in continuous conversation or live chat mode after auto-send
        if (isAutoSend && (continuousConversation || liveChatMode) && voiceEnabled) {
          // Esta lógica ahora está dentro de VoiceInterface.tsx
        }
      }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage(inputMessage)
    }
  }

  const handleSendClick = () => {
    console.log("Send button clicked, inputMessage:", inputMessage, "isLoading:", isLoading)
    if (!inputMessage.trim()) {
      console.log("Cannot send: inputMessage is empty")
      return
    }
    if (isLoading) {
      console.log("Cannot send: isLoading is true")
      return
    }
    sendMessage(inputMessage)
  }

  const handleToggleLiveChat = () => {
    setLiveChatMode(prev => {
      const newMode = !prev
      if (!newMode) {
        // Turning off live chat
        stopSpeaking()
        if (voiceInterfaceRef.current) {
          voiceInterfaceRef.current.stopRecognition()
        }
        setCurrentTurn('user')
        setMessageJustSent(false)
        // Clear any pending input and countdown
        setInputMessage('')
        setSilenceCountdown(null)
      }
      return newMode
    })
  }

  const handleQuickAction = (action: string) => {
    const quickMessages = {
      "consulta-previa": "¿Cómo funciona el proceso de consulta previa para comunidades indígenas en Antioquia?",
      "programas-sociales": "¿Qué programas sociales están disponibles en Antioquia y cómo puedo aplicar?",
      procedimientos: "¿Cuáles son los procedimientos legales más comunes que debo conocer en Antioquia?",
    }

    const message = quickMessages[action as keyof typeof quickMessages]
    if (message) {
      setInputMessage(message)
    }
  }

  const handleToggleVoice = () => {
    setVoiceEnabled(prev => {
      const newVoiceEnabled = !prev
      if (!newVoiceEnabled) {
        // Turning off voice - stop any ongoing speech
        stopSpeaking()
      }
      return newVoiceEnabled
    })
  }

  const handleImageAnalysis = (result: string, analysisType: string) => {
    // Add the analysis result as a user message to continue the conversation
    const analysisMessage: Message = {
      id: Date.now().toString(),
      content: `Análisis de imagen (${analysisType}): ${result}`,
      role: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, analysisMessage])

    // Send to AI for further processing
    sendMessage(`Análisis de imagen (${analysisType}): ${result}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-2xl">
        <div className="absolute inset-0 bg-black/20 backdrop-blur-sm"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20"></div>
        <div className="relative container mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center justify-center w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl shadow-xl border border-white/30 hover:scale-110 transition-transform duration-300">
                <Scale className="w-8 h-8 text-white drop-shadow-lg" />
              </div>
              <div className="space-y-1">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent drop-shadow-lg">
                  Asistente Legal Antioquia
                </h1>
                <p className="text-blue-100 text-base font-medium opacity-90">Especializado en comunidades y derecho colombiano</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex gap-3">
                <Badge variant="secondary" className="bg-white/20 text-white border-white/40 backdrop-blur-md px-4 py-2 text-sm font-semibold shadow-lg hover:bg-white/30 transition-colors">
                  🏛️ Comunidades
                </Badge>
                <Badge variant="outline" className="bg-white/10 text-white border-white/40 backdrop-blur-md px-4 py-2 text-sm font-semibold shadow-lg hover:bg-white/20 transition-colors">
                  ⚖️ Legal
                </Badge>
              </div>
              {isSpeaking && (
                <div className="flex items-center gap-2 px-4 py-2 bg-green-500/20 backdrop-blur-md rounded-full border border-green-400/30">
                  <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-green-100">Hablando...</span>
                </div>
              )}
            </div>
          </div>
        </div>
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -translate-y-20 translate-x-20 animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full translate-y-16 -translate-x-16 animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-24 h-24 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2 animate-ping" style={{ animationDelay: '2s' }}></div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        <div className="grid gap-12">
          {/* Welcome Section */}
          <div className="text-center space-y-8 relative">
            <div className="absolute inset-0 -z-10">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"></div>
            </div>
            <div className="inline-flex items-center gap-3 bg-gradient-to-r from-emerald-50 to-teal-50 px-6 py-3 rounded-full border-2 border-emerald-200 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse shadow-sm"></div>
              <span className="text-base font-semibold text-emerald-700">Asistente disponible 24/7</span>
            </div>
            <div className="space-y-4">
              <h2 className="text-5xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-purple-800 bg-clip-text text-transparent leading-tight">
                ¿Cómo puedo ayudarte hoy?
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed font-medium">
                Consulta sobre derecho colombiano, procesos legales, programas sociales o cualquier tema relacionado con las comunidades de Antioquia.
              </p>
            </div>
            <div className="flex justify-center gap-4 mt-8">
              <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-full border border-blue-200">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span className="text-sm font-medium text-blue-700">IA Avanzada</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-purple-50 rounded-full border border-purple-200">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span className="text-sm font-medium text-purple-700">Especializado</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-green-50 rounded-full border border-green-200">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm font-medium text-green-700">24/7 Disponible</span>
              </div>
            </div>
          </div>

          {error && (
            <Alert variant="destructive" className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          {/* Chat Interface */}
          <Card className="h-[700px] flex flex-col shadow-2xl border-0 bg-white/90 backdrop-blur-lg rounded-3xl overflow-hidden hover:shadow-3xl transition-shadow duration-500">
            <CardHeader className="pb-6 bg-gradient-to-r from-indigo-50 via-blue-50 to-purple-50 border-b border-gray-200/50 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5"></div>
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg hover:scale-110 transition-transform duration-300">
                    <Scale className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl font-bold text-gray-800 mb-1">Consulta Legal Interactiva</CardTitle>
                    <p className="text-sm text-gray-600 font-medium">Asistente especializado en derecho colombiano</p>
                  </div>
                </div>
                {(continuousConversation || liveChatMode) && (
                  <div className="flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-700 rounded-full text-sm font-semibold shadow-lg border border-emerald-200 hover:shadow-xl transition-shadow">
                    <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse shadow-sm"></div>
                    <span>{liveChatMode ? "🎤 Chat en Vivo Activo" : "🎙️ Modo Voz Activo"}</span>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="flex-1 flex flex-col gap-6 min-h-0 p-6">
              {/* Messages */}
              <ScrollArea className="flex-1 pr-4 min-h-0" ref={scrollAreaRef}>
                <div className="space-y-6">
                  {messages.map((message, index) => (
                    <div
                      key={message.id}
                      className={cn("flex gap-4 animate-in slide-in-from-bottom-4 duration-500", message.role === "user" ? "justify-end" : "justify-start")}
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      {message.role === "assistant" && (
                        <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                          <Scale className="w-5 h-5 text-white" />
                        </div>
                      )}
                      <div
                        className={cn(
                          "max-w-[75%] rounded-3xl px-6 py-4 text-sm shadow-xl backdrop-blur-sm border transition-all duration-300 hover:shadow-2xl",
                          message.role === "user"
                            ? "bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white ml-auto border-blue-400/30 hover:scale-105"
                            : "bg-white/95 text-gray-800 border-gray-200/50 hover:bg-white",
                        )}
                      >
                        <p className="text-pretty leading-relaxed font-medium">{message.content}</p>
                        <div className="flex items-center gap-3 mt-3 text-xs opacity-80">
                          <span className="font-medium">
                            {message.timestamp.toLocaleTimeString("es-CO", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          {message.isVoice && (
                            <div className="flex items-center gap-1 px-2 py-1 bg-white/20 rounded-full">
                              <div className="w-1.5 h-1.5 bg-current rounded-full animate-pulse"></div>
                              <span className="text-xs font-medium">Voz</span>
                            </div>
                          )}
                        </div>
                      </div>
                      {message.role === "user" && (
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                          <div className="w-5 h-5 bg-white rounded-full"></div>
                        </div>
                      )}
                    </div>
                  ))}

                  {isLoading && (
                    <div className="flex justify-start animate-in slide-in-from-left-4 duration-500">
                      <div className="bg-gradient-to-r from-indigo-50 via-blue-50 to-purple-50 rounded-3xl px-8 py-5 text-sm text-gray-700 border-2 border-indigo-200/50 shadow-xl backdrop-blur-sm">
                        <div className="flex items-center gap-4">
                          <div className="flex gap-2">
                            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-bounce shadow-sm" />
                            <div
                              className="w-3 h-3 bg-blue-500 rounded-full animate-bounce shadow-sm"
                              style={{ animationDelay: "0.1s" }}
                            />
                            <div
                              className="w-3 h-3 bg-purple-500 rounded-full animate-bounce shadow-sm"
                              style={{ animationDelay: "0.2s" }}
                            />
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-base text-indigo-800">Analizando consulta legal...</span>
                            <span className="text-xs text-indigo-600 opacity-80">Procesando con IA avanzada</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Input Area */}
              <div className="bg-gradient-to-r from-gray-50 via-blue-50 to-purple-50 rounded-3xl p-6 border-2 border-gray-200/50 shadow-xl backdrop-blur-sm">
                {silenceCountdown !== null && liveChatMode && (
                  <div className="mb-4 text-center animate-in slide-in-from-top-2 duration-300">
                    <div className="inline-flex items-center gap-3 bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-700 px-6 py-3 rounded-full text-sm font-bold shadow-lg border border-emerald-200">
                      <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse shadow-sm"></div>
                      <span>🎤 Listo para enviar en {silenceCountdown.toFixed(1)}s...</span>
                    </div>
                  </div>
                )}
                <div className="flex gap-4 items-end">
                  <div className="flex-1 relative">
                    <Input
                      value={isSpeaking ? "" : inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder={isSpeaking ? "🎤 El agente está hablando..." : liveChatMode ? "🎤 Habla naturalmente o escribe..." : "✍️ Escribe tu consulta legal..."}
                      className="pr-12 bg-white/90 border-2 border-gray-200 rounded-2xl h-14 text-base shadow-lg focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all duration-300 hover:shadow-xl disabled:opacity-50"
                      disabled={isLoading || isSpeaking}
                    />
                    {inputMessage && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div>
                    )}
                  </div>
                  <VoiceInterface
                    ref={voiceInterfaceRef}
                    onTranscript={handleTranscript}
                    onSpeakText={speakMessage}
                    isSpeaking={isSpeaking}
                    voiceEnabled={voiceEnabled}
                    liveChatMode={liveChatMode}
                    messageJustSent={messageJustSent}
                    currentTurn={currentTurn}
                    onToggleVoice={handleToggleVoice}
                    onToggleLiveChat={handleToggleLiveChat}
                    onStopSpeaking={stopSpeaking}
                    onSendMessage={(message) => sendMessage(message, true)}
                    setInputMessage={setInputMessage}
                    setSilenceCountdown={setSilenceCountdown}
                  />
                  <ImageAnalyzer onAnalysisComplete={handleImageAnalysis} />
                  <Button
                    onClick={handleSendClick}
                    disabled={!inputMessage.trim() || isLoading}
                    className="px-8 py-4 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white rounded-2xl h-14 shadow-xl hover:shadow-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 font-bold text-base"
                  >
                    <Send className="w-5 h-5 mr-2" />
                    Enviar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card
              className="cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-500 bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 border-2 border-blue-200/50 hover:border-blue-400 group rounded-3xl overflow-hidden"
              onClick={() => handleQuickAction("consulta-previa")}
            >
              <CardContent className="p-8 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative flex items-center gap-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 transition-all duration-300">
                    <Users className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-gray-800 group-hover:text-blue-800 transition-colors mb-2">Consulta Previa</h3>
                    <p className="text-sm text-gray-600 group-hover:text-blue-600 transition-colors font-medium">Procesos indígenas especializados</p>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-blue-600 font-semibold">Disponible ahora</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-500 bg-gradient-to-br from-emerald-50 via-green-50 to-emerald-100 border-2 border-emerald-200/50 hover:border-emerald-400 group rounded-3xl overflow-hidden"
              onClick={() => handleQuickAction("programas-sociales")}
            >
              <CardContent className="p-8 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-green-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative flex items-center gap-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 transition-all duration-300">
                    <FileText className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-gray-800 group-hover:text-emerald-800 transition-colors mb-2">Programas Sociales</h3>
                    <p className="text-sm text-gray-600 group-hover:text-emerald-600 transition-colors font-medium">Beneficios y ayudas disponibles</p>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-emerald-600 font-semibold">Actualizado</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-500 bg-gradient-to-br from-purple-50 via-pink-50 to-purple-100 border-2 border-purple-200/50 hover:border-purple-400 group rounded-3xl overflow-hidden"
              onClick={() => handleQuickAction("procedimientos")}
            >
              <CardContent className="p-8 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative flex items-center gap-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 transition-all duration-300">
                    <Scale className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-gray-800 group-hover:text-purple-800 transition-colors mb-2">Procedimientos</h3>
                    <p className="text-sm text-gray-600 group-hover:text-purple-600 transition-colors font-medium">Trámites legales paso a paso</p>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-purple-600 font-semibold">Guía completa</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-500 bg-gradient-to-br from-indigo-50 via-blue-50 to-indigo-100 border-2 border-indigo-200/50 hover:border-indigo-400 group rounded-3xl overflow-hidden"
              onClick={() => window.location.href = '/documentos'}
            >
              <CardContent className="p-8 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative flex items-center gap-6">
                  <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-xl group-hover:shadow-2xl group-hover:scale-110 transition-all duration-300">
                    <FileText className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-gray-800 group-hover:text-indigo-800 transition-colors mb-2">Documentos</h3>
                    <p className="text-sm text-gray-600 group-hover:text-indigo-600 transition-colors font-medium">Formatos y plantillas legales</p>
                    <div className="mt-3 flex items-center gap-2">
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-indigo-600 font-semibold">Descargas disponibles</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
