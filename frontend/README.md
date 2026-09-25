# Vana frontend

Frontend-only Vite/React app for the Vana API. The backend source is not included in this folder.

## Connect to the backend

1. Copy `.env.example` to `.env`.
2. Set `VITE_API_URL` to the backend device's reachable address, such as `http://192.168.1.20:5000`.
3. Start the frontend with `npm install` and `npm run dev`.

The backend must allow browser requests from this device and be reachable over the same network. For a hosted deployment, use the deployed HTTPS API address in the frontend environment. Never put backend secrets in `VITE_*` variables.

## API features

Uses the existing `/api/auth`, `/api/trips`, and `/api/places` endpoints. Trips, places, status, visited state, planned visit date, and optional uploaded images are persisted by the backend. Memories are the visited-place view; bucket list is the not-yet-visited-place view. Planned visit dates are restricted to their trip's date range. While an older backend version is still running, the frontend keeps those dates in this browser's local storage until the backend change is installed.
