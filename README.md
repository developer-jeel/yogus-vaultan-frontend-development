# Yogu's Vault

> *Your memories, safely yours.*

A private-vault **frontend** where one person stores, views and organizes their own photos and videos.
Premium 3D-glassmorphism UI · 4 themes × light/dark · 17 pages · pure HTML, CSS and vanilla JavaScript.

**This is a UI demo.** Nothing is uploaded to a server and nothing is encrypted. Dropped files are read in the
browser to create small previews, which are saved in `localStorage`. The "Private Vault" only *hides* items
behind a demo PIN.

## Run it

Double-click **`login.html`**. No server, build step or install is needed (internet is needed for the CDN
libraries and the sample photos).

| | |
|---|---|
| Demo email | `yogu@vaultan.app` |
| Demo password | `vault123` |
| Vault PIN | `1234` |

## Stack

HTML5 · CSS3 · vanilla JS · Bootstrap 5.3.3 (CSS only) · Font Awesome 6.5.2 · Poppins · AOS 2.3.4.
No React/Vue/Angular, Tailwind, TypeScript, jQuery, Bootstrap JS, npm or ES modules.

## Structure

```
YogusVaultan/
  login.html  forgot-password.html  index.html (dashboard)  photos.html  videos.html
  albums.html  album.html?id=…  favorites.html  recent.html  memories.html  vault.html
  uploads.html  search.html  trash.html  storage.html  settings.html  404.html
  assets/
    css/  themes.css  style.css  gallery.css  auth.css  responsive.css
    js/   theme.js  data.js  components.js  interactions.js  gallery.js  main.js
    images/ logo.svg
```

| File | Responsibility |
|---|---|
| `theme.js` | Applies `data-theme` / `data-mode` on `<html>` *before first paint* (loaded in `<head>`), saved in `localStorage`. |
| `data.js` | All demo data + the data layer `V` (items, albums, trash, vault, stats, formatting, session). **Replace these methods with `fetch()` calls to connect a FastAPI backend.** |
| `components.js` | Sidebar, top bar, bottom nav, dropdowns, modals (confirm / prompt / album picker), toasts, tooltips, avatar, notifications — built once. |
| `interactions.js` | Selection action bar, lightbox viewer (keyboard + swipe + slideshow + info panel), video player, story viewer, drag-and-drop uploader. |
| `gallery.js` | Masonry/list rendering and the gallery pages (photos, videos, albums, album, favorites, recent, memories, vault, search, trash). |
| `main.js` | Boot + auth guard, SVG charts, dashboard, storage, settings, login, forgot password. |

## Themes

Royal Violet · Burgundy Wine · Sapphire Ocean · Blossom Pink (default) — each in light and dark.
All colours are CSS variables in `themes.css`; components never hard-code colours, so the logo, charts, 3D
shapes, rings and gradients all follow the theme.

## Features checklist

- Responsive: large screens → phones (off-canvas sidebar, bottom nav with upload button, 44 px touch targets)
- Lightbox with ←/→/Esc/I/F/Space, swipe, zoom, slideshow, info panel; video player modal with full controls
- Multi-select action bar (favorite, add to album, move to vault, trash)
- Undo toasts for trash / vault moves, confirmation dialogs for destructive actions
- Duplicate detection on upload and in Storage
- Vault auto-lock after inactivity (configurable in Settings)
- Everything persists in `localStorage`; **Settings → Reset demo data** restores the originals
- Accessibility: focus rings, ARIA labels, alt text, `prefers-reduced-motion` support

## Notes

- Sample photos come from picsum.photos; if an image fails, a themed gradient placeholder is shown.
- Video playback uses short public sample clips for every video (the demo doesn't store video files).
- Browser storage is limited (~5 MB). Uploaded photos are saved as small previews; if storage fills up, you'll see a friendly error.
