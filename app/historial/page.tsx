"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, MessageSquare, Calendar, Trash2, AlertCircle } from "lucide-react"
import { supabase, Conversation, Message } from "@/lib/supabase"

interface ConversationWithMessages extends Conversation {
  messages: Message[]
  messageCount: number
}

export default function HistorialPage() {
  const [conversations, setConversations] = useState<ConversationWithMessages[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadConversations()
  }, [])

  const loadConversations = async () => {
    try {
      setLoading(true)
      setError(null)

      // Cargar conversaciones con sus mensajes
      const { data: conversationsData, error: convError } = await supabase
        .from('conversations')
        .select('*')
        .order('updated_at', { ascending: false })

      if (convError) {
        console.error('Error loading conversations:', convError)
        setError('Error al cargar las conversaciones')
        return
      }

      // Para cada conversación, cargar sus mensajes
      const conversationsWithMessages = await Promise.all(
        (conversationsData || []).map(async (conv) => {
          const { data: messages, error: msgError } = await supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', conv.id)
            .order('created_at', { ascending: true })

          return {
            ...conv,
            messages: messages || [],
            messageCount: messages?.length || 0
          }
        })
      )

      setConversations(conversationsWithMessages)
    } catch (err) {
      console.error('Error loading data:', err)
      setError('Error al cargar los datos')
    } finally {
      setLoading(false)
    }
  }

  const deleteConversation = async (conversationId: string) => {
    try {
      const { error } = await supabase
        .from('conversations')
        .delete()
        .eq('id', conversationId)

      if (error) {
        console.error('Error deleting conversation:', error)
        setError('Error al eliminar la conversación')
        return
      }

      // Recargar conversaciones
      await loadConversations()
    } catch (err) {
      console.error('Error deleting conversation:', err)
      setError('Error al eliminar la conversación')
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-200 via-gray-300 to-slate-400 dark:from-slate-900 dark:via-blue-900 dark:to-indigo-900 text-foreground">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-muted-foreground">Cargando historial...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-200 via-gray-300 to-slate-400 dark:from-slate-900 dark:via-blue-900 dark:to-indigo-900 text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-black backdrop-blur-sm">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="sm" className="text-white hover:bg-gray-800">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Volver
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-white">
                  Historial de Consultas
                </h1>
                <p className="text-sm md:text-base text-gray-300 font-medium">
                  Revisa tus conversaciones anteriores
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge className="flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-800 border-emerald-200">
                <MessageSquare className="w-3 h-3" />
                {conversations.length} Conversaciones
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {conversations.length === 0 ? (
          <div className="text-center py-12">
            <MessageSquare className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No hay conversaciones aún</h3>
            <p className="text-muted-foreground mb-6">
              Tus consultas legales aparecerán aquí una vez que empieces a chatear con el asistente.
            </p>
            <Link href="/">
              <Button className="bg-black text-white hover:bg-gray-800">
                <MessageSquare className="w-4 h-4 mr-2" />
                Iniciar Primera Consulta
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Tus Conversaciones</h2>
              <Button
                onClick={loadConversations}
                variant="outline"
                size="sm"
                className="border-gray-300"
              >
                Actualizar
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {conversations.map((conversation) => (
                <Card key={conversation.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg truncate" title={conversation.title}>
                          {conversation.title}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          {formatDate(conversation.updated_at)}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteConversation(conversation.id)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 ml-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          {conversation.messageCount} mensajes
                        </span>
                        <Badge variant="secondary" className="text-xs">
                          {conversation.messageCount % 2 === 0 ? 'Completa' : 'En progreso'}
                        </Badge>
                      </div>

                      {conversation.messages.length > 0 && (
                        <div className="bg-muted/50 rounded-lg p-3">
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {conversation.messages[0]?.content.substring(0, 100)}
                            {conversation.messages[0]?.content.length > 100 ? '...' : ''}
                          </p>
                        </div>
                      )}

                      <Button
                        asChild
                        className="w-full bg-black text-white hover:bg-gray-800"
                        size="sm"
                      >
                        <Link href={`/?conversationId=${conversation.id}`}>
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Continuar Conversación
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}