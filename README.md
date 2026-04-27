# Shiftly

Session tracking app for gig workers. Log shifts, track mileage, and analyze earnings.

## Stack

- React Native + Expo (bare workflow)
- TypeScript
- React Navigation
- Zustand
- Supabase (auth + database)
- expo-location (GPS mileage tracking)
- EAS Build + EAS Update (CI/CD)

## Project Structure

```
src/
  lib/          # Supabase client
  screens/      # App screens
  store/        # Zustand state
  types/        # TypeScript types
  theme.ts      # Colors, spacing, typography
```

## Environment Variables

Create a `.env` file in the project root:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Both values are available in your Supabase dashboard under **Project Settings → API**.

## Development Workflow

Shiftly uses EAS Update for over-the-air delivery of JS/TS changes to a development build installed on a physical device. No Mac, no local server, no same-network requirement.

### First-time setup

Install the development build on your iPhone:

```bash
eas build --profile development --platform ios
```

When the build finishes, open the link from expo.dev in Safari on your iPhone and install it (Settings → General → VPN & Device Management → Trust).

### Daily workflow

Push changes to `main` — a GitHub Actions workflow automatically runs `eas update` and delivers the update to your device:

```bash
git add .
git commit -m "your message"
git push
```

Open the dev client on your iPhone, go to the **Updates** tab, and load the latest update.

### Commit Conventions
`<type>: <short description>`

Types:
```
feat:     new feature
fix:      bug fix
refactor: code change with no behavior change
chore:    tooling, config, dependencies
docs:     documentation only
style:    formatting, copy changes
ci:       CI/CD changes
```

### When you need a new build

A new `eas build` is only required when you add a package with native code (e.g. a new Expo SDK module). Pure JS/TS changes are always OTA.

## Releases

```bash
eas build --profile production --platform ios
eas submit --platform ios
```
