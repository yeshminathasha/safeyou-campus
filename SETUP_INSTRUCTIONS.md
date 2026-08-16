# SafeYou-Campus — Setup Instructions

This folder is a real, working scaffold: **frontend** (Expo + TypeScript app) at the root/`src/`,
**backend** (Firebase Cloud Functions, TypeScript) inside `backend/`. Open the whole
`safeyou-campus/` folder as one VS Code workspace.

## Full File Structure

```
safeyou-campus/                     ← open this in VS Code
├── App.tsx                         # frontend entry point
├── app.json                        # Expo config (permissions, icons, splash)
├── eas.json                        # EAS Build profiles (needed for background location)
├── babel.config.js
├── tsconfig.json
├── package.json                    # FRONTEND dependencies
├── .env.example                    # copy to .env and fill with real Firebase config
├── .gitignore
├── firebase.json                   # tells Firebase CLI backend/ = functions source
├── firestore.rules                 # production-grade security rules
├── firestore.indexes.json
├── storage.rules
│
├── assets/                         # put real icon.png, splash.png, logo.png here
│
├── src/                            # FRONTEND source
│   ├── config/firebase.ts          # Firebase SDK init
│   ├── types/                      # user.ts, contact.ts, journey.ts, incident.ts
│   ├── services/                   # authService, locationService, sosService,
│   │                                #   journeyService, contactService,
│   │                                #   incidentService, notificationService
│   ├── store/                      # useAuthStore.ts, useAppStore.ts (Zustand)
│   ├── navigation/                 # RootNavigator, AuthNavigator, MainTabNavigator
│   ├── screens/
│   │   ├── splash/SplashScreen.tsx
│   │   ├── auth/LoginScreen.tsx, RegisterScreen.tsx, OnboardingScreen.tsx
│   │   ├── dashboard/SOSDashboardScreen.tsx
│   │   ├── tracking/WalkWithMeScreen.tsx
│   │   ├── reporting/ReportIncidentScreen.tsx, MyReportsScreen.tsx
│   │   ├── map/CampusHeatmapScreen.tsx
│   │   └── settings/PrivacySecurityScreen.tsx, TrustedContactsScreen.tsx, MyAccountScreen.tsx
│   ├── components/                 # SOSButton, StatusBadge, ContactCard, QuickActionGrid
│   └── utils/                      # distance.ts, validators.ts
│
└── backend/                        # BACKEND source (Cloud Functions)
    ├── package.json                # BACKEND dependencies (separate from frontend)
    ├── tsconfig.json
    ├── .eslintrc.js
    └── src/
        ├── index.ts                # exports every function
        ├── offlineDetection.ts     # scheduled, every 2 min
        ├── sosFanout.ts            # fires on new sos_events doc
        ├── incidentModeration.ts   # rolls incidents into riskZones for the heatmap
        ├── accountDeletion.ts      # onCall, cascade-deletes a user's real data
        └── auth/onUserCreate.ts    # optional Auth-level safety net
```

---

## Step-by-Step Setup

### 1. Firebase Console (real project, not a demo)
1. https://console.firebase.google.com → **Add project** → name it (e.g. `safeyou-campus`).
2. **Build → Authentication → Get started** → enable **Email/Password**.
3. **Build → Firestore Database → Create database** → **Production mode** → pick your region.
4. **Build → Storage → Get started** → **Production mode**.
5. **Project settings → General → Your apps → Web (`</>`)** → register `safeyou-campus-app` → copy the `firebaseConfig` values.
6. **Project settings → Service accounts → Generate new private key** → save the JSON outside this repo (needed for local backend testing/admin scripts, never commit it).

### 2. Frontend setup

> **Requires Node.js ≥ 20.19.4** (Expo SDK 54's minimum) and the current **Expo Go** app — SDK 51 builds of Expo Go will refuse to open this project.

```bash
cd safeyou-campus
npm install
npx expo install --fix   # double-checks every expo-* package matches SDK 54
cp .env.example .env
# paste your real firebaseConfig values into .env
npx expo start
```
Scan the QR code with Expo Go on a real phone (not a simulator — location/push need a real device).

This project targets **Expo SDK 54** (React Native 0.81, React 19.1, New Architecture on by default). If you ever bump `expo` in `package.json`, always run `npx expo install --fix` afterward instead of hand-editing every `expo-*` version — it resolves the exact patch versions that SDK expects.

### 3. Backend setup
```bash
npm install -g firebase-tools
firebase login
firebase use --add          # select your real Firebase project
cd backend
npm install
npm run build
cd ..
firebase deploy --only functions
```

### 4. Deploy security rules (do this before any real user data goes in)
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage:rules
```

### 5. Run both together during development
- Terminal 1: `npx expo start` (frontend, live-reloads on your phone)
- Terminal 2 (only when editing backend code): `cd backend && npm run build && firebase deploy --only functions`
  — Cloud Functions don't hot-reload like Expo; redeploy after each backend change, or use `firebase emulators:start --only functions,firestore` for faster local iteration.

### 6. Verify the full flow end-to-end
1. Register a real account in the app → confirm the Onboarding screen appears once → finish it → land on Dashboard.
2. Force-close and reopen the app → should skip straight to Dashboard (persistent login working).
3. Check Firebase Console → Firestore → `users/{uid}` → confirm `lastActiveAt` updates roughly every 60 seconds while the app is open.
4. Add a second real phone as a trusted contact, trigger SOS on phone A, confirm phone B gets a push (proves `sosFanout` deployed correctly).

---

## Where the Full Code Lives

Every file in `src/` and `backend/src/` above already contains complete, working TypeScript —
this scaffold is not a stub. For the reasoning behind each piece (data model, security rules
explanation, background-location caveats on iOS, etc.), see **SafeYou-Campus-Full-Guide.md**,
the companion document with full explanations for every step.

npm install -g supabase
supabase login
cd safeyou-campus
supabase link --project-ref <your-project-ref>
```
```bash
cd safeyou-campus
npm install
npx expo install --fix   # double-checks every expo-* package matches SDK 54
cp .env.example .env
# paste your real Supabase URL + anon key into .env:
#   SUPABASE_URL=https://<your-project-ref>.supabase.co
#   SUPABASE_ANON_KEY=<your anon/public key>
npx expo start
```