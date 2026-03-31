---
name: boligents-i18n
description: Internationalization guide for Boligents - how to add Spanish translations and support multiple languages
---

# Boligents i18n Guide

## Current State
Paperclip (base) is English-only. Boligents needs Spanish as primary language.

## Recommended i18n Approach

### Library: react-i18next
```bash
pnpm --filter @boligents/ui add react-i18next i18next
```

### Setup
Location: `ui/src/i18n/`

```typescript
// ui/src/i18n/index.ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import es from "./locales/es.json";
import en from "./locales/en.json";

i18n.use(initReactI18next).init({
  resources: { es: { translation: es }, en: { translation: en } },
  lng: "es",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
```

### Translation Files
Location: `ui/src/i18n/locales/`

```json
// es.json
{
  "nav": {
    "dashboard": "Panel",
    "issues": "Tareas",
    "agents": "Agentes",
    "inbox": "Bandeja",
    "goals": "Objetivos",
    "projects": "Proyectos",
    "routines": "Rutinas",
    "settings": "Configuracion",
    "skills": "Habilidades",
    "costs": "Costos",
    "activity": "Actividad",
    "org": "Organigrama"
  },
  "actions": {
    "create": "Crear",
    "save": "Guardar",
    "cancel": "Cancelar",
    "delete": "Eliminar",
    "edit": "Editar",
    "search": "Buscar",
    "filter": "Filtrar",
    "sort": "Ordenar",
    "export": "Exportar",
    "import": "Importar"
  },
  "status": {
    "todo": "Pendiente",
    "in_progress": "En progreso",
    "done": "Completado",
    "cancelled": "Cancelado",
    "blocked": "Bloqueado"
  },
  "agents": {
    "running": "Ejecutando",
    "idle": "Inactivo",
    "paused": "Pausado",
    "error": "Error",
    "hire": "Contratar agente",
    "assign_task": "Asignar tarea",
    "run_heartbeat": "Ejecutar heartbeat"
  }
}
```

### Usage in Components
```typescript
import { useTranslation } from "react-i18next";

function MyComponent() {
  const { t } = useTranslation();
  return <button>{t("actions.create")}</button>;
}
```

## Priority Areas for Translation
1. Sidebar navigation labels
2. Page titles and headers
3. Button labels and actions
4. Status labels and badges
5. Error messages
6. Form labels and placeholders
7. Toast notifications
8. Empty states
