# Kodu24.Web

React 19 + Vite client for Kodu24. See the [main README](../../README.md) for the full project.

```bash
npm install
npm run dev      # http://localhost:5173 (the API must run on http://localhost:5134)
npm run lint     # Oxlint
npm run build    # production build into dist/
```

The API address is set in `.env.development` (`VITE_API_URL`).

## Structure

| Folder | Contents |
|---|---|
| `src/api/` | API calls; `client.js` adds the JWT and turns ProblemDetails errors into `ApiError` |
| `src/auth/` | Login state (`AuthProvider`, `useAuth`), token storage, role names |
| `src/favorites/` | Favorite listing ids shared across pages |
| `src/realtime/` | WebSocket connection for live inquiries (landlords and admins) |
| `src/map/` | Leaflet map pieces (OpenStreetMap tiles, markers, location picker) |
| `src/components/` | Shared UI components |
| `src/pages/` | One component per route (see `App.jsx`) |
| `src/utils/` | Formatting (Estonian locale) and client-side validation that mirrors the API rules |
