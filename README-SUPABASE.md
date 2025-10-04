# Configuración de Supabase para Tu Asistente Legal

## 🚀 Funcionalidades Agregadas con Supabase

Con la integración de Supabase, tu asistente legal ahora incluye:

### ✅ **Historial de Conversaciones Persistente**
- Todas las conversaciones se guardan automáticamente en la base de datos
- Las conversaciones persisten entre sesiones del navegador
- Historial completo de consultas y respuestas

### ✅ **Base de Datos Estructurada**
- **Conversaciones**: Título, fecha de creación y actualización
- **Mensajes**: Contenido, rol (usuario/asistente), timestamp, configuración de búsqueda web
- **Perfiles de Usuario**: Información de usuarios autenticados

### ✅ **Seguridad Integrada**
- Row Level Security (RLS) activado
- Políticas de acceso basadas en autenticación
- Datos encriptados y protegidos

## 📋 Requisitos Previos

1. **Cuenta de Supabase**: Crea una cuenta gratuita en [supabase.com](https://supabase.com)
2. **Proyecto Nuevo**: Crea un nuevo proyecto en Supabase

## ⚙️ Configuración Paso a Paso

### 1. Crear Proyecto en Supabase

1. Ve a [supabase.com](https://supabase.com) y crea una cuenta
2. Haz clic en "New Project"
3. Completa la información del proyecto:
   - **Name**: `tu-asistente-legal`
   - **Database Password**: Elige una contraseña segura
   - **Region**: Selecciona la región más cercana (ej: `West US (North California)`)

### 2. Configurar Variables de Entorno

Actualiza el archivo `.env.local` con tus credenciales de Supabase:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

**¿Dónde encontrar estas credenciales?**
1. En tu dashboard de Supabase, ve a **Settings** → **API**
2. Copia el **Project URL** para `NEXT_PUBLIC_SUPABASE_URL`
3. Copia el **anon public** key para `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 3. Crear las Tablas de Base de Datos

En el dashboard de Supabase, ve a **SQL Editor** y ejecuta el siguiente script:

```sql
-- Crear tabla de conversaciones
CREATE TABLE conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear tabla de mensajes
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  web_search_enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear tabla de perfiles de usuario
CREATE TABLE user_profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices para mejor rendimiento
CREATE INDEX idx_conversations_user_id ON conversations(user_id);
CREATE INDEX idx_conversations_created_at ON conversations(created_at DESC);
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);

-- Habilitar RLS (Row Level Security)
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Políticas de seguridad para conversaciones
CREATE POLICY "Users can view their own conversations" ON conversations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own conversations" ON conversations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own conversations" ON conversations
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own conversations" ON conversations
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas de seguridad para mensajes
CREATE POLICY "Users can view messages from their conversations" ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create messages in their conversations" ON messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND conversations.user_id = auth.uid()
    )
  );

-- Políticas de seguridad para perfiles de usuario
CREATE POLICY "Users can view their own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON user_profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can create their own profile" ON user_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para actualizar updated_at
CREATE TRIGGER update_conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 4. Ejecutar la Aplicación

```bash
pnpm dev
```

## 🎯 Cómo Funciona Ahora

### **Sin Autenticación (Modo Actual)**
- Las conversaciones se guardan con `user_id = null`
- Funciona igual que antes pero con persistencia de datos
- Todas las conversaciones son públicas (sin RLS aplicado)

### **Con Autenticación (Próxima Fase)**
- Los usuarios podrán crear cuentas
- Cada usuario tendrá sus propias conversaciones
- Historial privado y seguro

## 🔧 Funcionalidades Técnicas Implementadas

### **Guardado Automático**
- Cada mensaje enviado se guarda automáticamente en Supabase
- Se crea una nueva conversación en el primer mensaje
- Los mensajes subsiguientes se asocian a la misma conversación

### **Recuperación de Datos**
- El backend puede recuperar conversaciones anteriores
- Historial completo disponible para análisis
- Datos estructurados para futuras funcionalidades

### **Escalabilidad**
- Base de datos PostgreSQL completamente administrada
- Auto-escalado según la demanda
- Backups automáticos incluidos

## 🎙️ **Conversación por Voz en Vivo (Estilo Gemini)**

### **Características Implementadas:**
- ✅ **Flujo Natural**: Como hablar con Gemini o Siri
- ✅ **Micrófono Inteligente**: Se desactiva después de hablar, se reactiva después de respuesta
- ✅ **Interrupción Controlada**: Solo puedes interrumpir mientras el agente habla
- ✅ **Envío Automático**: 1.5 segundos de silencio activan el envío
- ✅ **Respuestas Rápidas**: Delay reducido para respuestas más fluidas
- ✅ **Estados Claros**: Feedback visual preciso de cada etapa

### **Flujo de Conversación:**

#### **1. Inicio de Conversación:**
- Activa "Modo Conversación" → Se muestra saludo del agente
- Después de 1 segundo → Micrófono se activa automáticamente
- **Nota:** El micrófono normal (botón individual) funciona para mensajes únicos

#### **2. Tu Turno de Hablar:**
- 🟠 **"Escuchando..."** → Habla naturalmente
- 🟢 **"Listo para enviar en 1.5s..."** → Pausa para confirmar
- ✅ **Mensaje aparece inmediatamente** en el chat (como Gemini)
- 🔵 **"Pensando..."** → Indicador de 3 puntos animados
- 🔵 **"Procesando consulta..."** → Enviando a IA

#### **3. Agente Respondiendo:**
- 📝 **"El agente está respondiendo..."** → Espera respuesta
- 🔊 Reproducción de voz + 🔴 **"Habla para interrumpir"**
- Después de respuesta → Micrófono se reactiva automáticamente

#### **4. Interrupción:**
- **Por voz completamente eliminada** para evitar bucles de eco
- **Botón "Interrumpir"** aparece cuando el agente habla
- Agente termina → Micrófono se reactiva automáticamente

### **Estados del Sistema:**

| Estado | Indicador | Micrófono | Voz Agente | Acción Usuario |
|--------|-----------|-----------|-------------|----------------|
| **Inicio** | "Modo Conversación" | ❌ Desactivado | Reproduciendo saludo | Esperar |
| **Esperando** | "Esperando respuesta..." | ❌ Desactivado | ❌ Silencio | Esperar |
| **Escuchando** | "Escuchando..." | ✅ Activado | ❌ Silencio | Hablar |
| **Listo** | "Listo para enviar en 1.5s..." | ✅ Activado | ❌ Silencio | Confirmar o continuar |
| **Procesando** | "Procesando consulta..." | ❌ Desactivado | ❌ Silencio | Esperar |
| **Respondiendo** | "Agente hablando..." + Botón "Interrumpir" | ❌ Desactivado | Reproduciendo | Hacer clic en "Interrumpir" |

### **Controles:**
- 🟢 **"Modo Conversación"** → Activar conversación por voz
- 🔴 **"Detener Conversación"** → Desactivar y limpiar estados
- ⚪ **"Nueva Conversación"** → Reinicia todo (detiene voz automáticamente)

## 🚀 Próximos Pasos Opcionales

### **Agregar Autenticación**
1. Configurar Auth en Supabase
2. Agregar login/register en el frontend
3. Implementar middleware para proteger rutas

### **Dashboard de Usuario**
1. Página para ver todas las conversaciones
2. Estadísticas de uso
3. Exportar conversaciones

### **Búsqueda Avanzada**
1. Buscar en el historial de conversaciones
2. Filtros por fecha, tema, etc.

### **Comandos de Voz**
1. "Nueva conversación" → Reinicia el chat
2. "Buscar en web" → Activa búsqueda web
3. "Detener conversación" → Sale del modo voz
4. "Historial" → Abre página de historial

## 🆘 Solución de Problemas

### **Error de Conexión**
- Verifica que las variables de entorno estén correctas
- Asegúrate de que el proyecto de Supabase esté activo

### **Datos No Se Guardan**
- Revisa la consola del navegador para errores
- Verifica que las tablas se crearon correctamente en Supabase
- Confirma que las políticas RLS estén configuradas

### **Aplicación Lenta**
- Supabase tiene límites gratuitos, considera actualizar el plan si es necesario

---

¡Tu asistente legal ahora tiene persistencia completa de datos! Las conversaciones se guardarán automáticamente y estarán disponibles para futuras sesiones.