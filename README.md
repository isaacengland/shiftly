# Shiftly

Cross-platform session tracking app for gig workers.

## Stack
- React Native + Expo (managed workflow)
- TypeScript
- React Navigation
- Zustand
- expo-location (GPS mileage tracking)
- NocoDB REST API (backend)

## Project Structure
```
src/
  api/          # NocoDB API calls — swap this layer when migrating backend
  components/   # Shared UI components
  screens/      # App screens
  hooks/        # Custom hooks (useLocation, useTimer, etc.)
  store/        # Zustand state
  types/        # TypeScript types
```

## Getting Started

```bash
npm install
npx expo start
```

## Remote Development

To access the dev server from a device that isn't on the same network as your dev machine (e.g. a phone on mobile data), use a Cloudflare tunnel.

### Prerequisites
- `cloudflared` installed on your dev machine and authenticated (`cloudflared tunnel login`)
- A named tunnel created and routed to a hostname you control (`cloudflared tunnel create shiftly-dev`)

### Setup

Add the following to your `.env`:

```
EXPO_PACKAGER_PROXY_URL=https://shiftly-dev.yourdomain.com
```

### Running

Start the tunnel in one terminal:

```bash
cloudflared tunnel run shiftly-dev
```

Start Expo in another:

```bash
npx expo start
```

Then open Expo Go on your device, tap **Enter URL manually**, and enter:

```
exp://shiftly-dev.yourdomain.com
```

### Notes
- If you're on the same network as your dev machine, the tunnel isn't needed — Expo's default LAN mode will be faster.
- The named tunnel URL is permanent, so you only need to enter it in Expo Go once.
