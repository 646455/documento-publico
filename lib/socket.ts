import { io, Socket } from 'socket.io-client'
import { useEffect, useRef, useState } from 'react'

let socket: Socket | null = null

export const useSocket = () => {
  const [isConnected, setIsConnected] = useState(false)
  const [isLiveChatActive, setIsLiveChatActive] = useState(false)

  useEffect(() => {
    if (!socket) {
      socket = io(process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000', {
        transports: ['websocket', 'polling']
      })

      socket.on('connect', () => {
        console.log('Connected to WebSocket server')
        setIsConnected(true)
      })

      socket.on('disconnect', () => {
        console.log('Disconnected from WebSocket server')
        setIsConnected(false)
        setIsLiveChatActive(false)
      })
    }

    return () => {
      if (socket) {
        socket.disconnect()
        socket = null
        setIsConnected(false)
        setIsLiveChatActive(false)
      }
    }
  }, [])

  const joinLiveChat = () => {
    if (socket && isConnected) {
      socket.emit('join-live-chat')
      setIsLiveChatActive(true)
      console.log('Joined live chat')
    }
  }

  const leaveLiveChat = () => {
    if (socket && isConnected) {
      socket.emit('leave-live-chat')
      setIsLiveChatActive(false)
      console.log('Left live chat')
    }
  }

  const sendVoiceMessage = (data: {
    message: string
    conversationHistory: any[]
    webSearchEnabled?: boolean
    conversationId?: string
  }) => {
    if (socket && isConnected) {
      socket.emit('voice-message', data)
      console.log('Sent voice message:', data.message.substring(0, 50) + '...')
    }
  }

  const onChatResponse = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('chat-response', callback)
    }
  }

  const onChatChunk = (callback: (data: { chunk: string; conversationId?: string }) => void) => {
    if (socket) {
      socket.on('chat-chunk', callback)
    }
  }

  const onChatComplete = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('chat-complete', callback)
    }
  }

  const onChatError = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('chat-error', callback)
    }
  }

  const offChatResponse = (callback?: (data: any) => void) => {
    if (socket) {
      socket.off('chat-response', callback)
    }
  }

  const offChatChunk = (callback?: (data: { chunk: string; conversationId?: string }) => void) => {
    if (socket) {
      socket.off('chat-chunk', callback)
    }
  }

  const offChatComplete = (callback?: (data: any) => void) => {
    if (socket) {
      socket.off('chat-complete', callback)
    }
  }

  const offChatError = (callback?: (data: any) => void) => {
    if (socket) {
      socket.off('chat-error', callback)
    }
  }

  return {
    isConnected,
    isLiveChatActive,
    joinLiveChat,
    leaveLiveChat,
    sendVoiceMessage,
    onChatResponse,
    onChatChunk,
    onChatComplete,
    onChatError,
    offChatResponse,
    offChatChunk,
    offChatComplete,
    offChatError,
  }
}