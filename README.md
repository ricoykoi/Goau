# Blush

Blush is a dating-app sign-in page built with React and Vite. Google Identity Services renders the Google sign-in button and returns an ID token to the client callback. The demo reads the user's full name, email, and profile photo from the token claims to show a dashboard; logging out clears that in-memory dashboard state.

## Local setup

The local Google OAuth client ID is configured in `.env.local` (a public template is in `.env.example`). For another environment, provide:

```text
VITE_GOOGLE_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
```

In Google Cloud Console, configure the OAuth client as a web application and add each app origin to its authorized JavaScript origins. For local development, add `http://localhost:5173`; if using the Vite preview on port 4173, add `http://localhost:4173` or `http://127.0.0.1:4173`, matching the exact address in the browser. Add your deployed site origin before production use. Restart Vite after changing environment variables.

The client ID is public configuration, not a secret. The dashboard is currently a frontend-only demonstration: it decodes the ID token claims in the browser, but does not verify the token signature or establish a trusted Blush app session. Before using this as production authentication or protecting private data, send the ID token to a trusted server, verify it there (including its signature, issuer, audience, and expiry), and issue a secure app session. The dashboard state is intentionally not persisted across reloads.

## Commands

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run lint` — run ESLint
