# Sistema de Gestión de Mantenimiento Integral

Sistema de Gestión de Mantenimiento e Incidencias (SGM) diseñado para descentralizar, trazar y agilizar el reporte y resolución de problemas de infraestructura.

## El Stack Tecnológico (PRNN)

Este proyecto está construido con una arquitectura moderna orientada a la escalabilidad:

* **Base de Datos:** PostgreSQL 13.7.
* **Frontend:** React + Vite + Tailwind CSS.
* **Backend:** Node.js + NestJS + TypeScript.
* **Infraestructura:** Docker, Github Actions (CI/CD), Ubuntu Jammy.

## Flujo de Trabajo y Ramas (¡Importante!)

Para evitar conflictos en el código y proteger producción, usamos el siguiente modelo de ramas:

1.  `main`: **PRODUCCIÓN.** (Bloqueada, solo recibe PRs desde `staging` al final de un ciclo).
2.  `staging`: **ENTORNO DE PRUEBAS.** (Todo el código nuevo llega aquí primero vía Pull Request para ser probado).
3.  `feature/nombre-de-tarea`: **RAMAS DE TRABAJO EFÍMERAS.** (Creadas a partir de `staging`).

**Reglas de oro del equipo:**
* **NUNCA** hacer un commit directo a `main` o `staging`.
* Toda nueva funcionalidad o corrección debe hacerse en una rama `feature/` o `fix/`.
* Todo Pull Request hacia `staging` requiere la aprobación de al menos **1 compañero de equipo** (Code Review) y pasar las pruebas automáticas.
* "El que rompe `staging`, su prioridad es arreglar `staging`".
