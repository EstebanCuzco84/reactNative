# Aplicación Móvil React Native - Backend Quarkus Integration

Esta aplicación móvil React Native consume y visualiza datos del backend Quarkus implementando todas las funcionalidades solicitadas.

## 🚀 Características Principales

### 1. **Concatenador de Strings**
- Formulario con 5 inputs de texto
- Validación con Yup (campos vacíos y espacios)
- POST a `/api/v1/test` del backend Quarkus
- Soporte offline-first con AsyncStorage
- Manejo de errores y estados de carga

### 2. **Movimientos Pokémon**
- Consumo de API externa (PokeAPI)
- Tabla interactiva con scroll horizontal y paginación
- Renderizado optimizado con FlatList
- Estados de loading, error y retry
- Cache offline para datos consultados
- Responsive (2 columnas en tablets)

### 3. **Tareas Programadas**
- Calendario configurable con `react-native-calendars`
- Intervalos de ejecución personalizables
- Background tasks con `setInterval`
- Historial de ejecuciones con indicadores visuales
- Persistencia local de configuración

### 4. **Eventos GraphQL**
- Conexión con AWS AppSync (simulado)
- Mutaciones GraphQL para publicar eventos
- Suscripciones en tiempo real
- Modal de confirmación de éxito/error
- Selección interactiva de datos desde tabla

## 🛠️ Tecnologías Utilizadas

- **React Native** con TypeScript y Expo
- **Apollo Client** para GraphQL
- **React Query** para manejo de estado asíncrono
- **Formik + Yup** para validaciones
- **AsyncStorage** para cache offline
- **react-native-calendars** para el scheduler
- **Axios** para peticiones HTTP

## 📱 Estructura del Proyecto

```
app/
├── (tabs)/
│   ├── index.tsx        # Concatenador de Strings
│   ├── movements.tsx    # Movimientos Pokémon
│   ├── scheduler.tsx    # Tareas Programadas
│   └── events.tsx       # Eventos GraphQL
├── _layout.tsx          # Layout principal con proveedores
└── +not-found.tsx

components/
├── Table.tsx            # HOC y componente Table reutilizable
├── ThemedView.tsx       # Componentes con tema
├── ThemedText.tsx
└── ui/                  # Componentes UI base

lib/
├── apollo-client.ts     # Configuración Apollo Client
└── query-client.ts      # Configuración React Query + offline
```

## 🔧 Instalación y Configuración

### Prerrequisitos

- Node.js >= 18
- npm o yarn
- Expo CLI
- Android Studio / Xcode (para emuladores)

### 1. Instalación de Dependencias

```bash
npm install
# o
yarn install
```

### 2. Configuración del Backend

Editar `app/(tabs)/index.tsx` y cambiar la URL del backend:

```typescript
const BACKEND_URL = 'http://localhost:8080'; // Cambiar por tu URL de Quarkus
```

### 3. Configuración de GraphQL/AWS AppSync

Editar `lib/apollo-client.ts` con tus credenciales de AppSync:

```typescript
const httpLink = createHttpLink({
  uri: 'https://your-appsync-endpoint.appsync-api.region.amazonaws.com/graphql',
});

const authLink = setContext((_, { headers }) => {
  return {
    headers: {
      ...headers,
      'x-api-key': 'your-api-key', // Para API Key authentication
      // authorization: `Bearer ${token}`, // Para Cognito User Pools
    }
  }
});
```

## 🚀 Comandos de Desarrollo

### Desarrollo
```bash
npm start          # Iniciar Expo development server
npm run android    # Ejecutar en Android
npm run ios        # Ejecutar en iOS
npm run web        # Ejecutar en navegador web
```

### Utilidades
```bash
npm run lint       # Ejecutar ESLint
npm run reset-project  # Resetear proyecto Expo
```

### Testing y Debugging
```bash
npx expo doctor    # Diagnóstico de problemas
npx expo install   # Instalar dependencias compatibles
```

## 📋 Funcionalidades Implementadas

### ✅ Concatenador de Strings (S.a)
- [x] Formulario con 5 inputs tipo String
- [x] Validación de campos vacíos/espacios
- [x] POST al backend Quarkus `/api/v1/test`
- [x] Soporte offline-first
- [x] Manejo de errores y estados

### ✅ Renderizado de JSON (S.b)
- [x] Consumo de API externa (PokeAPI)
- [x] Tabla interactiva responsiva
- [x] Paginación y scroll horizontal
- [x] Estados de loading/error/retry
- [x] HOC reutilizable para escritorio

### ✅ Tarea Periódica (S.c)
- [x] Calendario/scheduler configurable
- [x] Intervalos personalizables
- [x] Ejecución en background
- [x] Historial de ejecuciones
- [x] Persistencia de configuración

### ✅ GraphQL + AWS (Eventos)
- [x] Mutaciones GraphQL
- [x] Suscripciones en tiempo real
- [x] Conexión con bus de eventos
- [x] Modal de confirmación
- [x] Cache offline

## 🎯 Endpoints del Backend Quarkus

La aplicación espera los siguientes endpoints en el backend:

### POST `/api/v1/test`
```json
{
  "param1": "string",
  "param2": "string", 
  "param3": "string",
  "param4": "string",
  "param5": "string"
}
```

**Respuesta esperada:**
```json
{
  "result": "concatenated_string"
}
```

### GET `/api/v2/move` (Opcional para tareas programadas)
Endpoint para obtener datos que serán guardados localmente por las tareas programadas.

## 🔄 Flujo de Datos Offline-First

1. **Online**: Los datos se obtienen de APIs y se guardan en AsyncStorage
2. **Offline**: Se cargan datos del cache local
3. **Reconexión**: Se sincronizan automáticamente los datos

## 📱 Pantallas y Navegación

### Tab Navigation
- **Concatenador**: Formulario principal con validaciones
- **Movimientos**: Tabla de datos de PokeAPI
- **Programado**: Scheduler con calendario
- **Eventos**: GraphQL mutations y subscriptions

### Estados de la UI
- Loading states con ActivityIndicator
- Estados de error con botones de retry
- Estados vacíos con mensajes informativos
- Modales de confirmación para acciones críticas

## 🎨 Temas y Responsive Design

- Soporte para tema claro/oscuro automático
- Responsive design (móvil/tablet/escritorio)
- Components themed con `useColorScheme`
- HOC Table para versión escritorio

## ⚡ Optimizaciones de Performance

- FlatList para renderizado eficiente de listas
- React Query con cache inteligente
- AsyncStorage para persistencia offline
- Lazy loading de componentes pesados
- Intervalos optimizados para background tasks

## 🐛 Debugging y Desarrollo

### Logs útiles
- Apollo Client errors en consola
- React Query devtools (web)
- AsyncStorage inspection
- Background task execution logs

### Testing en dispositivos
```bash
npx expo start --tunnel  # Para testing en dispositivos físicos
```

## 🚦 Estado del Proyecto

**Version**: 1.0.0  
**Status**: ✅ Funcional  
**Platform**: iOS, Android, Web  
**Backend**: Quarkus compatible  

---

## 📞 Soporte

Para problemas relacionados con:
- **Expo**: Consultar la [documentación oficial](https://docs.expo.dev/)
- **React Query**: [TanStack Query docs](https://tanstack.com/query)
- **Apollo Client**: [Apollo GraphQL docs](https://www.apollographql.com/docs/)
- **AWS AppSync**: [AWS AppSync docs](https://docs.aws.amazon.com/appsync/)

**Desarrollado con ❤️ usando React Native + TypeScript**
