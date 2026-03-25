# Tractor Control System Frontend

A React, TypeScript, and Vite frontend for monitoring tractor telemetry and location in real time.

## Overview

The UI shows tractor connection state, live telemetry, control actions, debug logs, and map-based location tracking. It connects to the backend through WebSocket first and falls back to HTTP polling when needed.

## Features

- Real-time GPS position tracking
- Live telemetry display for speed, heading, status, and flags
- WebSocket plus HTTP polling fallback
- Auto-reconnect handling
- Debug log panel
- Responsive operator dashboard

## Run

```bash
cd "c:\Software Development\vite-project"
npm install
npm run dev
```

Default local URL: `http://localhost:5175`

## Build

```bash
npm run build
```

## Main Files

- `src/App.tsx`
- `src/TractorComponent.tsx`
- `src/TractorComponent.css`
- `src/MapComponent.tsx`
- `src/MapComponent.css`

## Backend Integration

- WebSocket: `ws://localhost:8765/websocket/tractor`
- Telemetry polling: `http://localhost:8765/api/tractor/telemetry`
- Health check: `http://localhost:8765/health`

## Debug Log Labels

- `CONNECT` connection attempt
- `OPEN` successful WebSocket open
- `DATA` telemetry received
- `ERROR` request or socket failure
- `WARNING` disconnects and degraded states

## Notes

- The frontend expects the backend to be running on port `8765`
- Production build output is written to `dist/`
