# Caption Studio

Caption Studio is an AI-powered platform for generating customized, stylized captions from video uploads. It leverages cutting-edge Vision-to-Text and Audio-to-Text models (via Fireworks AI) to transcribe content and dynamically rewrite it into various professional and humorous styles.

## Architecture

The application is built on a modern, decoupled architecture using **Vite + React** for the frontend, and an **Express** server for backend AI orchestration.

```mermaid
graph TD;
    Client[React Frontend] -->|API Requests| Express[Express Server];
    Express -->|Upload Processing| Multer[Multer Temp Storage];
    Express -->|Video/Audio Analytics| AI[Fireworks AI LLaVA & Whisper];
    Express -->|Style Generation| LLM[Fireworks AI Llama-3 120B];
    Client -->|Auth & DB| Firebase[Firebase Services];
```

### Tech Stack
- **Frontend**: React 18, Vite, TailwindCSS, TypeScript
- **Backend**: Node.js, Express, Multer
- **Database & Auth**: Firebase (Firestore, Auth, Storage)
- **AI Engine**: Fireworks AI (Llama-3, Whisper, LLaVA)

## Project Structure

The project has been restructured for production-readiness, strictly separating frontend and backend logic.

```text
Caption-Studio/
├── src/                # Frontend React application
│   ├── components/     # UI Components (Auth, Views, Video)
│   ├── contexts/       # React Contexts (Language, Theme)
│   ├── hooks/          # Custom React Hooks
│   ├── lib/            # Frontend Utilities (Firebase config)
│   └── main.tsx        # React Entry Point
├── server/             # Backend Express Application
│   ├── index.ts        # Express Server Entry Point
│   └── services/       # AI Analysis & Prompt Generation Logic
├── archive/scripts/    # Archived migration and utility scripts
├── dist/               # Production build output
├── package.json        # NPM Dependencies & Scripts
└── .env                # Environment variables
```

## Getting Started

### Prerequisites
- Node.js (v18+)
- Firebase Project (Auth, Firestore, Storage)
- Fireworks AI API Key

### Installation

1. **Clone the repository and install dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   Create a `.env` file in the root directory and add your credentials:
   ```env
   FIREWORKS_API_KEY=your_fireworks_key_here
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

3. **Run the Development Server**
   ```bash
   npm run dev
   ```
   *This command spins up the Express server and Vite middleware simultaneously on port 3000.*

### Building for Production

To create a production build, run:
```bash
npm run build
```
This compiles the React frontend into the `dist/` directory and bundles the backend server into `dist/server.cjs`.

To start the production server:
```bash
npm start
```

## Security & Rules

- **API Keys**: User-provided API keys are validated but not permanently stored unless explicitly requested by the user.
- **Firebase Rules**: Ensure `firestore.rules` is deployed to lock down read/write access so users can only access their own credits, history, and profile data.

## Localization
The platform natively supports 10 languages, driven by a `LanguageContext` provider and dynamic fallback mechanisms. When adding new text to the UI, always implement translation keys via the `t('key')` function rather than hardcoding strings.
