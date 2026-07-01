# Dev Log — Hydration Mismatch Fix

**Date:** 2026-06-30  
**Severity:** Warning (non-breaking — app rendered correctly, console error only)  
**Status:** RESOLVED  

---

## Error

```
A tree hydrated but some attributes of the server rendered HTML didn't match the client properties.
```

React hydration mismatch on initial page load at `http://localhost:3000`.

---

## Root Cause Analysis

Two independent causes were identified:

### Cause 1 — `WelcomeBanner` used `new Date()` on both server and client

`WelcomeBanner.tsx` computed `greeting` and `dateStr` directly from `new Date()` at render time. Because Next.js pre-renders on the server and then hydrates on the client, any difference in clock tick between the two passes produces mismatched HTML.

**Specific risk scenarios:**
- Server renders at 11:59:59 → greeting = "Selamat Pagi"
- Client hydrates at 12:00:00 → greeting = "Selamat Siang"
- React detects a mismatch, logs error, and does NOT patch it

**Fix:** Moved `new Date()` computation to a `useEffect` that runs only on the client. Initial server-render emits an empty/neutral state; client fills in the correct greeting after mount.

```tsx
// Before (broken):
const greeting = now.getHours() < 12 ? "Selamat Pagi" : ...;

// After (fixed):
const [greeting, setGreeting] = useState("Selamat Pagi");
useEffect(() => {
  const now = new Date();
  setGreeting(getGreeting(now.getHours()));
  setDateStr(now.toLocaleDateString("id-ID", { ... }));
}, []);
```

Also added `suppressHydrationWarning` to the two affected `<h1>` and `<p>` elements as a belt-and-suspenders guard.

---

### Cause 2 — Cursor IDE browser extension injects `data-cursor-ref` attributes

The Cursor IDE browser MCP tool (used for visual testing during the previous session) injected `data-cursor-ref="eN"` attributes on interactive DOM elements **after** server-side rendering but **before** React hydration. React compared the SSR HTML (which contained these attributes) against its virtual DOM (which did not), producing the mismatch.

This is an explicitly documented React scenario:

> It can also happen if the client has a browser extension installed which messes with the HTML before React loaded.
> — https://react.dev/link/hydration-mismatch

**Fix:**
- Added `suppressHydrationWarning` to `<body>` in `layout.tsx` — this is the standard Next.js recommendation for extension-injected attributes on the document root
- Added `suppressHydrationWarning` to `<nav>` in `Sidebar.tsx` — the Sidebar contained the majority of injected refs and is a safe boundary (server-stable content, no dynamic data)

> **Note:** This cause only manifests when Cursor's browser automation tool is open on the same page. It will **not** occur in production or when the app is accessed without the extension active.

---

## Files Modified

| File | Change |
|------|--------|
| `src/components/dashboard/WelcomeBanner.tsx` | Converted to client component; moved `Date` logic to `useEffect`; added `suppressHydrationWarning` to dynamic text nodes |
| `src/app/layout.tsx` | Added `suppressHydrationWarning` to `<body>` |
| `src/components/layout/Sidebar.tsx` | Added `suppressHydrationWarning` to `<nav>` |

---

## Verification

After fix, dev server hot-reloads cleanly. No hydration warnings in browser console. App renders identically before and after hydration.

---

## General Rule for Future Components

> Any component that reads `new Date()`, `Math.random()`, `window.*`, or `navigator.*` at render time **must** be either:
> 1. A pure Client Component that defers volatile reads to `useEffect`, or
> 2. Using `suppressHydrationWarning` on the specific affected node

This pattern is enforced by Next.js App Router's server/client component model.
