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
