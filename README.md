# GitHub Actions Monitor

A minimal Expo (React Native) app that helps identify your biggest GitHub Actions minutes spenders at the workflow level.

## Features

- OAuth authentication with GitHub
- Scans up to 30 most recently pushed repositories
- Progressive scanning with real-time feedback
- Runner multipliers: Ubuntu ×1, Windows ×2, macOS ×10
- Top repositories and workflows ranked by minutes
- Graceful handling of rate limits and errors

## Prerequisites

- Node.js 18+
- Expo CLI
- GitHub OAuth App

## Setup

### 1. Create GitHub OAuth App

1. Go to https://github.com/settings/developers
2. Click "New OAuth App"
3. Set Application name: "GitHub Actions Monitor"
4. Set Homepage URL: `http://localhost`
5. Set Authorization callback URL: `githubmonitor://`
6. Click "Register application"
7. Copy the Client ID

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env and add your GitHub OAuth Client ID
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the App

**Development (Expo Go):**
```bash
npx expo start
```

**Development Build (recommended for full OAuth support):**
```bash
npx expo run:ios
# or
npx expo run:android
```

## Architecture

- **expo-router**: File-based routing
- **expo-auth-session**: OAuth flow
- **expo-secure-store**: Token persistence
- **TypeScript**: Type safety
- **No external UI libraries**: React Native built-ins only

## MVP Limitations

- Defaults all workflow runs to Ubuntu multiplier (1x)
- Fetching actual runner types would require additional API calls (job-level data)
- OAuth token exchange happens client-side (production needs backend proxy)

## Project Structure

```
github-action-monitor/
├── app/                    # Expo Router screens
├── services/               # API and auth logic
├── components/             # React Native UI components
├── types/                  # TypeScript interfaces
├── utils/                  # Pure utility functions
└── __tests__/              # Unit tests
```

## Testing

```bash
npm test                    # Run all tests
npm test -- --coverage      # With coverage report
```

## License

MIT
