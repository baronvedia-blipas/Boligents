---
name: boligents-branding
description: Boligents brand guidelines - name, colors, typography, tone of voice, and visual identity for the platform
---

# Boligents Brand Guide

## Name
**Boligents** = Bolivia + Agents
- Always written as "Boligents" (capital B, no spaces)
- Tagline: "Orquestacion inteligente para empresas autonomas"

## Target Market
- Primary: LATAM (Bolivia, Latin America)
- Language: Spanish-first, English support
- Focus: AI agent orchestration for businesses

## Color Palette (to be customized from Paperclip defaults)

### Recommended Direction
- Professional, tech-forward, trustworthy
- Colors that evoke Bolivia: greens, yellows, earth tones
- Clean, modern UI - not playful

## Typography
- Headings: System font stack (Inter recommended)
- Body: System font stack
- Monospace: JetBrains Mono / system monospace

## Tone of Voice
- Professional but approachable
- Technical but clear
- Spanish-first, avoid overly formal language
- Use "tu" not "usted" for UI copy

## Naming Conventions
- Features keep technical names in English (Dashboard, Issues, Agents)
- UI labels and descriptions in Spanish
- Error messages in Spanish
- Documentation bilingual

## Logo
- To be designed
- Should incorporate: intelligence/AI + Bolivia identity
- Clean, works on dark backgrounds

## Rebranding Checklist (from Paperclip)
1. Replace all "Paperclip" text -> "Boligents"
2. Replace all "paperclip" in code identifiers -> "boligents"
3. Update CSS theme colors in `ui/src/index.css`
4. Update favicon, logos, OG images
5. Update CLI command name: `paperclipai` -> `boligents`
6. Update package names: `@boligents/*` -> `@boligents/*`
7. Update env var prefix: `PAPERCLIP_*` -> `BOLIGENTS_*`
8. Update Docker image name
9. Update GitHub repo references
10. Update onboarding text in `cli/src/commands/onboard.ts`
