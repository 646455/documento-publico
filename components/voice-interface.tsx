"use client"

import { useRef, useEffect, useState, forwardRef, useImperativeHandle } from "react"
import { Button } from "@/components/ui/button"
import { Mic, MicOff, Volume2, VolumeX } from "lucide-react"
import { cn } from "@/lib/utils"

// Agregando la interfaz para el evento de reconocimiento de voz
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList
  resultIndex: number
}


interface VoiceInterfaceProps {
  onTranscript: (text: string, isFinal: boolean) => void
  onSpeakText: (text: string) => void
  isSpeaking: boolean
  voiceEnabled: boolean
  liveChatMode: boolean
  messageJustSent: boolean
  currentTurn: 'user' | 'agent'
  onToggleVoice: () => void
  onToggleLiveChat: () => void
  onStopSpeaking: () => void
  onSendMessage: (message: string) => void
  setInputMessage: (text: string) => void
  setSilenceCountdown: React.Dispatch<React.SetStateAction<number | null>>
}

export const VoiceInterface = forwardRef<{
  startRecognition: () => void
  stopRecognition: () => void
}, VoiceInterfaceProps>(function VoiceInterface({
  onTranscript,
  onSpeakText,
  isSpeaking,
  voiceEnabled,
  liveChatMode,
  messageJustSent,
  currentTurn,
  onToggleVoice,
  onToggleLiveChat,
  onStopSpeaking,
  onSendMessage,
  setInputMessage,
  setSilenceCountdown,
}, ref) {
  const [isListening, setIsListening] = useState(false)
  const recognitionRef = useRef<any>(null)
  const synthesisRef = useRef<SpeechSynthesis | null>(null)


  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition()
        recognitionRef.current.lang = "es-CO"

        recognitionRef.current.onstart = () => setIsListening(true)
        recognitionRef.current.onend = () => setIsListening(false)
        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error)
          setIsListening(false)
        }

        recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
          const result = event.results[event.results.length - 1]
          const transcript = result[0].transcript
          const isFinal = result.isFinal

          if (liveChatMode) {
            if (isFinal && transcript.trim()) {
              onTranscript(transcript, true)
              stopRecognition()
            } else if (!isFinal) {
              setInputMessage(transcript)
            }
          } else {
            onTranscript(transcript, isFinal)
          }
        }
      }
      synthesisRef.current = window.speechSynthesis
    }
  }, [liveChatMode, onSendMessage, onTranscript, setInputMessage, setSilenceCountdown])

  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.continuous = liveChatMode
      recognitionRef.current.interimResults = liveChatMode
    }

    if (isSpeaking) {
      stopRecognition()
    } else if (liveChatMode && !isListening && !isSpeaking && !messageJustSent && currentTurn === 'user') {
      startRecognition()
    } else if (!liveChatMode && isListening) {
      stopRecognition()
    }
  }, [liveChatMode, isSpeaking, isListening, messageJustSent, currentTurn])

  useImperativeHandle(ref, () => ({
    startRecognition,
    stopRecognition,
  }))

  const startRecognition = () => {
    if (recognitionRef.current && !isListening) {
      try {
        recognitionRef.current.start()
        setIsListening(true)
      } catch (error) {
        console.error("Error starting speech recognition:", error)
      }
    }
  }

  const stopRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.abort()
      setIsListening(false)
    }
  }

  const handleMicButtonClick = () => {
    if (isListening) {
      stopRecognition()
    } else {
      startRecognition()
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Button
        variant="ghost"
        size="sm"
        onClick={onToggleVoice}
        className={cn(
          "flex items-center justify-center w-12 h-12 rounded-2xl transition-all duration-300 hover:scale-110 shadow-lg",
          voiceEnabled
            ? "bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:from-green-600 hover:to-emerald-600 shadow-green-500/25"
            : "bg-gray-100 text-gray-400 hover:bg-gray-200"
        )}
        title={voiceEnabled ? "Desactivar voz" : "Activar voz"}
      >
        {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
      </Button>

      <Button
        variant={isListening && !isSpeaking ? "destructive" : "outline"}
        size="sm"
        onClick={handleMicButtonClick}
        disabled={isSpeaking}
        className={cn(
          "flex items-center justify-center w-12 h-12 rounded-2xl transition-all duration-300 hover:scale-110 shadow-lg border-2",
          isListening && !isSpeaking
            ? "bg-gradient-to-r from-red-500 to-pink-500 text-white border-red-400 hover:from-red-600 hover:to-pink-600 shadow-red-500/25 animate-pulse"
            : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-indigo-400 hover:text-indigo-600",
          isSpeaking && "opacity-50 cursor-not-allowed bg-gray-100"
        )}
        title={isListening ? "Detener grabación" : "Iniciar grabación"}
      >
        {isListening && !isSpeaking ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
      </Button>

      <Button
        variant={liveChatMode ? "secondary" : "outline"}
        size="sm"
        onClick={() => {
          console.log("Live chat button clicked. Current mode:", liveChatMode)
          onToggleLiveChat()
        }}
        className={cn(
          "flex items-center justify-center px-4 h-12 rounded-2xl transition-all duration-300 hover:scale-105 shadow-lg border-2 font-semibold",
          liveChatMode
            ? "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white border-indigo-400 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 shadow-indigo-500/25"
            : "bg-white border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-purple-400 hover:text-purple-600"
        )}
        title={liveChatMode ? "Desactivar chat en vivo" : "Activar chat en vivo"}
      >
        <div className="flex items-center gap-2">
          {liveChatMode && <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>}
          <span className="text-sm">{liveChatMode ? "🎤 En Vivo" : "💬 Chat"}</span>
        </div>
      </Button>
    </div>
  )
})
