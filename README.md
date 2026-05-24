# Salud+ — App Móvil de Monitoreo de Salud para Adultos Mayores

Aplicación móvil de gestión de atención a pacientes de la tercera edad con telemedicina, Emotion AI y asistente de voz.

## Módulos

| Módulo | Descripción |
|--------|-------------|
| **Citas** | Registro, consulta y cancelación de citas médicas (presencial y telemedicina) |
| **Historial Médico** | Registro de diagnósticos, tratamientos y archivos adjuntos |
| **Recordatorios** | Medicación con alertas push programadas (node-cron + FCM) |
| **Telemedicina** | Videollamadas en tiempo real con Agora.io |
| **Asistente de Voz** | Conversación por voz con Google Speech-to-Text + Gemini AI |
| **Emotion AI** | Detección de emociones faciales mediante cámara + Gemini Vision |

## Stack Tecnológico

### Backend (`/backend`)
- **Runtime:** Node.js + Express + TypeScript
- **Base de datos:** PostgreSQL + Prisma ORM
- **IA / Voz:** Google Gemini 1.5 Flash + Google Speech-to-Text (`es-PE`)
- **Video:** Agora.io (tokens RTC)
- **Push notifications:** Firebase Cloud Messaging (FCM v1)
- **Auth:** JWT + bcrypt
- **Real-time:** Socket.io (señalización WebRTC)

### Mobile (`/mobile`)
- **Framework:** React Native + Expo SDK 52
- **Routing:** Expo Router v4 (file-based)
- **UI:** React Native Paper (diseño accesible para adultos mayores)
- **Estado:** Zustand
- **Video:** react-native-agora
- **Voz:** expo-av (grabación) + API Google STT

## Inicio Rápido

### 1. Backend

```bash
cd backend
cp .env.example .env       # Completar credenciales
npm install
npm run db:generate        # Generar cliente Prisma
npm run db:migrate         # Crear tablas en PostgreSQL
npm run dev                # Servidor en http://localhost:3001
```

Variables de entorno requeridas:
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — Clave secreta para JWT
- `GEMINI_API_KEY` — API Key de Google AI Studio
- `GOOGLE_APPLICATION_CREDENTIALS` — Ruta al JSON de credenciales de Google Cloud
- `AGORA_APP_ID` + `AGORA_APP_CERTIFICATE` — Credenciales de Agora.io
- `FIREBASE_SERVER_KEY` — Clave de Firebase para push notifications

### 2. Mobile

```bash
cd mobile
cp .env.example .env       # Completar EXPO_PUBLIC_API_URL
npm install
npx expo start             # Escáner QR para Expo Go
```

Variables requeridas:
- `EXPO_PUBLIC_API_URL` — URL del backend (ej: `http://192.168.x.x:3001/api/v1`)
- `EXPO_PUBLIC_AGORA_APP_ID` — App ID de Agora

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | Registro de usuario |
| POST | `/api/v1/auth/login` | Login, retorna JWT |
| GET | `/api/v1/appointments` | Listar citas |
| POST | `/api/v1/appointments` | Crear cita |
| DELETE | `/api/v1/appointments/:id` | Cancelar cita |
| GET | `/api/v1/medications/today-reminders` | Recordatorios del día |
| POST | `/api/v1/telemedicine/token` | Generar token Agora |
| POST | `/api/v1/assistant/chat` | Chat con asistente IA |
| POST | `/api/v1/assistant/transcribe` | Audio → texto |
| POST | `/api/v1/assistant/analyze-emotion` | Análisis emocional facial |

## Estructura del Proyecto

```
/
├── backend/
│   ├── prisma/schema.prisma      # Esquema DB (9 modelos)
│   └── src/
│       ├── controllers/          # Lógica de negocio (7 controllers)
│       ├── routes/               # Endpoints REST (8 routers)
│       ├── services/             # Gemini, Agora, FCM, STT
│       ├── middleware/           # Auth JWT, validación, errores
│       ├── types/                # Interfaces TypeScript
│       └── lib/prisma.ts         # Singleton Prisma
└── mobile/
    ├── app/                      # Expo Router screens
    │   ├── (auth)/               # Login, Registro
    │   ├── (tabs)/               # 5 tabs principales
    │   ├── assistant.tsx         # Asistente de voz
    │   └── telemedicine/         # Videollamada activa
    └── src/
        ├── components/           # AppointmentCard, MedicationCard, VoiceAssistant, EmotionDetector
        ├── services/             # API client, Voice recording
        ├── store/                # Zustand stores
        └── types/                # Tipos compartidos
```

## Credenciales Externas Necesarias

| Servicio | Obtención |
|----------|-----------|
| Google AI Studio (Gemini) | https://aistudio.google.com/apikey |
| Google Cloud Speech-to-Text | Habilitar API en Google Cloud Console + crear service account JSON |
| Agora.io | Crear proyecto en Agora Console |
| Firebase Cloud Messaging | Crear proyecto en Firebase Console |

## Notas de Diseño

- Fuente mínima 16px, headings 22-28px — accesibilidad para adultos mayores
- Touch targets mínimos 44×44px
- Alto contraste: texto `#1A1A2E` sobre blanco
- Navegación simple con 5 tabs y botones grandes
- Idioma: Español (Perú por defecto en Speech-to-Text `es-PE`)
