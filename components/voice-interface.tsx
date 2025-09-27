"use client"

import { useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Mic, MicOff, Volume2, VolumeX } from "lucide-react"
import { cn } from "@/lib/utils"
import SpeechRecognition from "speech-recognition"

interface VoiceInterfaceProps {
  onTranscript: (text: string) => void
  onSpeakText: (text: string) => void
  isListening: boolean
  isSpeaking: boolean
  voiceEnabled: boolean
  onToggleVoice: () => void
  onStartListening: () => void
  onStopListening: () => void
  onStopSpeaking: () => void
}

export function VoiceInterface({
  onTranscript,
  onSpeakText,
  isListening,
  isSpeaking,
  voiceEnabled,
  onToggleVoice,
  onStartListening,
  onStopListening,
  onStopSpeaking,
}: VoiceInterfaceProps) {
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const synthesisRef = useRef<SpeechSynthesis | null>(null)

  useEffect(() => {
    if (typeof window !== "undefined") {
      // Initialize Speech Recognition
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition()
        recognitionRef.current.continuous = false
        recognitionRef.current.interimResults = false
        recognitionRef.current.lang = "es-CO"

        recognitionRef.current.onresult = (event) => {
          const transcript = event.results[0][0].transcript
          onTranscript(transcript)
        }

        recognitionRef.current.onerror = (event) => {
          console.error("Speech recognition error:", event.error)
          onStopListening()
        }

        recognitionRef.current.onend = () => {
          onStopListening()
        }
      }

      // Initialize Speech Synthesis
      synthesisRef.current = window.speechSynthesis
    }
  }, [onTranscript, onStopListening])

  const startRecognition = () => {
    if (recognitionRef.current && !isListening) {
      try {
        recognitionRef.current.start()
        onStartListening()
      } catch (error) {
        console.error("Error starting speech recognition:", error)
      }
    }
  }

  const stopRecognition = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop()
    }
  }

  const speakText = (text: string) => {
    if (synthesisRef.current && voiceEnabled) {
      // Cancel any ongoing speech
      synthesisRef.current.cancel()

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = "es-CO"
      utterance.rate = 0.9
      utterance.pitch = 1
      utterance.volume = 0.8

      utterance.onstart = () => {
        // Speech started
      }

      utterance.onend = () => {
        onStopSpeaking()
      }

      utterance.onerror = (event) => {
        console.error("Speech synthesis error:", event.error)
        onStopSpeaking()
      }

      synthesisRef.current.speak(utterance)
      onSpeakText(text)
    }
  }

  const stopSpeech = () => {
    if (synthesisRef.current) {
      synthesisRef.current.cancel()
      onStopSpeaking()
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="ghost"
        size="sm"
        onClick={onToggleVoice}
        className={cn("flex items-center gap-2", voiceEnabled ? "text-primary" : "text-muted-foreground")}
      >
        {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        <span className="hidden sm:inline">Voz</span>
      </Button>

      <Button
        variant={isListening ? "destructive" : "outline"}
        size="sm"
        onClick={isListening ? stopRecognition : startRecognition}
        className={cn("flex items-center gap-2", isListening && "animate-pulse")}
      >
        {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        <span className="hidden sm:inline">{isListening ? "Detener" : "Hablar"}</span>
      </Button>

      {isSpeaking && (
        <Button variant="ghost" size="sm" onClick={stopSpeech} className="text-destructive">
          Detener lectura
        </Button>
      )}
    </div>
  )
}
