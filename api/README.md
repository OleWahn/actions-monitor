# GitHub Device Flow Proxy Server

This proxy server enables GitHub Device Flow authentication to work on web by adding CORS headers.

## Why?

GitHub's Device Flow API doesn't support CORS, so direct calls from a web browser are blocked. This proxy:
- Forwards requests to GitHub's Device Flow endpoints
- Adds CORS headers to responses
- Enables web development without CORS errors

## Running

```bash
npm run proxy
```

The proxy runs on `http://localhost:3001` by default.

## Usage

When running on **web**, the app automatically uses the proxy endpoints:
- `http://localhost:3001/api/device/code`
- `http://localhost:3001/api/oauth/access_token`

When running on **native** (iOS/Android), the app calls GitHub directly (no proxy needed).

## Development Workflow

1. Start the proxy server:
   ```bash
   npm run proxy
   ```

2. In another terminal, start Expo:
   ```bash
   npm start
   # Press 'w' for web
   ```

3. The web app will use the proxy for Device Flow authentication

## Environment Variables

- `PROXY_PORT` - Port for the proxy server (default: 3001)

## Security Note

This proxy is for **local development only**. For production web deployment, you should:
- Use a proper backend service with authentication
- Consider alternative OAuth flows for web
- Or keep web disabled and use native apps only
