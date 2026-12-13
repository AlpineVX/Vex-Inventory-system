## Summary

Briefly describe what changed and why.

### Related Issue
Closes #(issue number)

---

## Testing & Review Checklist

- [ ] **TypeScript & Guardrails**: Ran `bun run lint` (`tsc --noEmit`) and `bun run test` (`scripts/verify.ts`) with zero errors.
- [ ] **Production PWA Build**: Verified `bun run build` emits clean `dist/` + `sw.js` assets.
- [ ] **React Hooks & Defensive Parsing**: All hooks run unconditionally before early returns, and cached/sheet values sanitize nulls safely.
- [ ] **Part ID Matching & Competition Holds**: Verified shorthand IDs (`VEXSOL-1`, `sol 1`, `VEXS-DIST-4`, `4`), batch queue behavior, and `HOLD` warnings.
- [ ] **Desktop & Mobile Pit UX**: Tested Desktop Command Center, Phone View bottom sheet menu, collapsible mobile filters, `44px+` touch targets, and clean black-and-white print sheets.
- [ ] **Club Theme & Dialog Guardrails**: Preserved crimson/obsidian/white/amber palette (zero green/emerald, zero native `window.alert`/`confirm`/`open`).

## Screenshots (if UI changed)

| Desktop View | Mobile View |
|:---:|:---:|
| *(attach screenshot)* | *(attach screenshot)* |
