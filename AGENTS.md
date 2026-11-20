# Reglas del Proyecto (FoodCore Frontend)

Este documento define las directrices y estándares obligatorios para la IA y desarrolladores en este proyecto local.

## 1. Gestor de Paquetes
- **Uso exclusivo de PNPM**: Utilizar siempre `pnpm` (no `npm` ni `yarn`) para la instalación de dependencias, ejecución de scripts (`pnpm run dev`, `pnpm build`, etc.) y cualquier tarea de gestión de paquetes.

## 2. Gestión y Creación de Componentes
- **Verificación previa**: Antes de crear un nuevo componente, revisar siempre la carpeta de componentes (`src/components/`) para comprobar si ya existe uno reutilizable o similar.
- **Reutilización y extensión**: Si el componente existe, reutilizarlo y extender sus propiedades (por ejemplo, añadir labels, variantes, props de configuración) según sea necesario, manteniendo compatibilidad con los usos existentes.
- **Creación de componentes base**: Si el componente requerido no existe, crear un componente básico, modular y desacoplado dentro de la estructura correspondiente en `src/components/`.

## 3. Principios de UX / UI y Diseño
- **Estándares visuales**: Cumplir con buenas prácticas de UX/UI, priorizando usabilidad, accesibilidad, consistencia visual y excelente experiencia de usuario.
- **Consistencia estética**: Mantener la coherencia de estilos, tipografía, paleta de colores y componentes interactivos en toda la aplicación.

## 4. Arquitectura y Estructura del Código
- **Respeto a la estructura existente**: Mantener la organización de directorios existente (`src/components`, `src/hooks`, `src/types`, `src/lib`, etc.).
- **Descomposición limpia**: Modularizar componentes extensos como `App.tsx` en piezas funcionales, limpias y fáciles de mantener.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
