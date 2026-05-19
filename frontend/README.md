# Frontend - SGM (Sistema de Gestión de Mantenimiento)

Este directorio contiene la aplicación cliente del SGM. Está diseñada con un enfoque **"Mobile First"** para asegurar que los técnicos y solicitantes puedan operar eficientemente desde sus teléfonos móviles, mientras que los administradores cuentan con un Dashboard web completo para la toma de decisiones.

## Stack Tecnológico

| Herramienta | Propósito |
| :--- | :--- |
| **React 18 + Vite** | Librería principal de UI y empaquetador de desarrollo ultrarrápido. |
| **TypeScript** | Tipado estricto para evitar errores en tiempo de ejecución. |
| **Tailwind CSS** | Sistema de diseño y estilizado basado en clases de utilidad. |
| **TanStack Query** | Gestión del "Server State" (peticiones a la API, caché, reintentos automáticos). |
| **Zustand** | Gestión del "Client State" (estado global ligero y sin boilerplate). |
| **pnpm** | Gestor de paquetes optimizado para nuestro entorno de monorepositorio. |

## Estructura de Carpetas

El proyecto sigue una arquitectura modular dentro de la carpeta `src/` para separar responsabilidades y facilitar el trabajo en paralelo de múltiples desarrolladores:

```text
src/
 ├── assets/         # Imágenes, íconos estáticos y tipografías.
 ├── components/     # Componentes UI reutilizables (Botones, Modales, Inputs, Tarjetas).
 ├── hooks/          # Custom hooks de React (ej. useAuth, useTickets).
 ├── pages/          # Vistas principales de la aplicación (Dashboard, Login, Crear Ticket).
 ├── services/       # Funciones puras para interactuar con la API de NestJS (Axios).
 ├── store/          # Configuración del estado global de la aplicación (Zustand).
 ├── utils/          # Funciones de ayuda general (formateo de fechas, validaciones).
 ├── App.tsx         # Componente raíz y configuración principal de Rutas.
 └── main.tsx        # Punto de entrada de la aplicación de React.