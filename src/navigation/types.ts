/**
 * React Navigation type definitions for SafeYou-Campus.
 *
 * Replaces all `{ navigation }: any` prop types in screens.
 * Import the specific type for the navigator a screen belongs to.
 */

// ─── Auth Stack ──────────────────────────────────────────────────────────────
export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

// ─── Main Tab ─────────────────────────────────────────────────────────────────
export type MainTabParamList = {
  Dashboard: undefined;
  Tracking: undefined;
  Reporting: undefined;
  Map: undefined;
  Settings: undefined;
};

// ─── Tracking Stack ───────────────────────────────────────────────────────────
export type TrackingStackParamList = {
  WalkWithMe: undefined;
  SharedWithMe: undefined;
  JourneyViewer: { journeyId: string; ownerName: string };
};

// ─── Settings Stack ───────────────────────────────────────────────────────────
export type SettingsStackParamList = {
  SettingsHome: undefined;
  MyAccount: undefined;
  TrustedContacts: undefined;
  PrivacySecurity: undefined;
  NotificationSettings: undefined;
  LocationSettings: undefined;
  DeleteAccount: undefined;
  MyReports: undefined;
};
