import { beforeUserCreated } from 'firebase-functions/v2/identity';

// Optional safety-net: runs at the Firebase Auth level as a second guarantee
// alongside the client-side setDoc() in authService.ts's signUp(). Useful if
// you ever add sign-up via a route that bypasses the app (e.g. an admin tool).
export const onUserCreate = beforeUserCreated((event) => {
  // No-op by default — the app already creates the users/{uid} Firestore doc.
  // Add validation here (e.g. block disposable email domains) if needed.
  return;
});
