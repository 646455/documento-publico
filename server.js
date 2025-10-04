const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { Server } = require('socket.io')


const dev = process.env.NODE_ENV !== 'production'
const app = next({ dev })
const handle = app.getRequestHandler()

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true)
    handle(req, res, parsedUrl)
  })

  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  })

  // Socket.IO connection handling
  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id)

    socket.on('join-live-chat', (data) => {
      console.log('User joined live chat:', socket.id)
      socket.join('live-chat')
    })

    socket.on('leave-live-chat', (data) => {
      console.log('User left live chat:', socket.id)
      socket.leave('live-chat')
    })

    socket.on('voice-message', async (data) => {
      const { message, conversationHistory, webSearchEnabled, conversationId } = data
      console.log('Received voice message via WebSocket:', message.substring(0, 50) + '...')

      try {
        // Forward the message to the existing HTTP API
        const response = await fetch('http://localhost:3000/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message,
            conversationHistory,
            webSearchEnabled,
            conversationId,
          }),
        })

        if (!response.ok) {
          throw new Error(`HTTP API error: ${response.status}`)
        }

        const result = await response.json()

        // Send the response back via WebSocket
        socket.emit('chat-response', {
          response: result.response,
          timestamp: result.timestamp,
          conversationId: result.conversationId,
        })

      } catch (error) {
        console.error('Error processing voice message via WebSocket:', error)
        socket.emit('chat-error', {
          error: 'Error procesando la consulta legal. Por favor intenta nuevamente.',
          details: error.message,
        })
      }
    })

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id)
    })
  })

  const port = process.env.PORT || 3000
  server.listen(port, (err) => {
    if (err) throw err
    console.log(`> Ready on http://localhost:${port}`)
  })
})