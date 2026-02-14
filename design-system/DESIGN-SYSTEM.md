# KodNest Premium Build System

Design system for a serious B2C product. One mind; no visual drift.

---

## Design philosophy

- **Calm, intentional, coherent, confident**
- Not flashy, not loud, not playful, not hackathon-style
- No gradients, no glassmorphism, no neon colors, no animation noise

---

## Color system (max 4 in use)

| Token           | Value     | Use                    |
|-----------------|-----------|------------------------|
| `--color-bg`    | `#F7F6F3` | Background (off-white) |
| `--color-text`  | `#111111` | Primary text           |
| `--color-accent`| `#8B0000` | Deep red (primary UI)  |
| `--color-success` | `#3D6B4F` | Success (muted green) |
| `--color-warning` | `#8B6914` | Warning (muted amber) |

---

## Typography

- **Headings:** Serif (Lora), large, confident, generous spacing
- **Body:** Sans-serif (Source Sans 3), 16–18px, line-height 1.6–1.8
- **Text blocks:** Max width `720px`
- No decorative fonts, no random sizes

---

## Spacing scale (only these)

`8px` · `16px` · `24px` · `40px` · `64px`

Tokens: `--space-1` through `--space-5`. Never use values outside this scale.

---

## Global layout structure

Every page must follow:

1. **Top Bar** — Left: project name · Center: Step X / Y · Right: status badge
2. **Context Header** — Large serif headline, one-line subtext, clear purpose
3. **Primary Workspace (70%)** — Main product interaction; clean cards
4. **Secondary Panel (30%)** — Step explanation, copyable prompt box, actions
5. **Proof Footer** — Checklist: UI Built, Logic Working, Test Passed, Deployed

Classes: `.kds-page`, `.kds-topbar`, `.kds-context-header`, `.kds-main`, `.kds-workspace`, `.kds-panel`, `.kds-proof-footer`.

---

## Component rules

- **Primary button:** Solid deep red (`--color-accent`). Secondary: outlined, same radius.
- **Hover:** 150–200ms ease-in-out; same effect everywhere.
- **Border radius:** `6px` (`--radius`) everywhere.
- **Inputs:** Clean borders, no heavy shadows, clear focus state (ring).
- **Cards:** Subtle border, no drop shadows, balanced padding (`--space-3`).

---

## Interaction

- **Transitions:** 180ms, ease-in-out. No bounce, no parallax.

---

## Error & empty states

- **Errors:** Explain what went wrong and how to fix it. Never blame the user.
- **Empty states:** Provide the next action. Never feel dead.

Use `.kds-error`, `.kds-error__title`, `.kds-error__fix` and `.kds-empty`, `.kds-empty__action`.

---

## File structure

```
design-system/
  index.css      ← Import this
  tokens.css     ← Colors, spacing, typography, radius, transition
  base.css       ← Reset, body, headings, body text, links
  layout.css     ← Top bar, context header, main, workspace, panel, proof footer
  components.css ← Buttons, inputs, cards, badges, prompt box, proof checklist, error/empty
  DESIGN-SYSTEM.md
```

---

*KodNest Premium Build System — one mind designed it.*
