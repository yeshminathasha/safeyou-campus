/**
 * Notification service — local (client-side) notifications for SOS
 * confirmations and journey status changes, via expo-notifications.
 *
 * Note: this only schedules notifications (trigger: null = show
 * immediately); it does not call Notifications.setNotificationHandler, so
 * whether an immediate notification actually displays while the app is in
 * the foreground depends on expo-notifications' default handler behavior.
 * Verify this manually on a real device/simulator — if foreground alerts
 * don't appear, add a setNotificationHandler call (app entry point, not
 * here) returning shouldShowAlert/shouldPlaySound/shouldSetBadge: true.
 * Android channel setup (setNotificationChannelAsync) is also out of scope
 * here; the default channel is used as-is.
 */

import * as Notifications from 'expo-notifications';

import type { ServiceError } from '@/services/authService';
import type { JourneyStatus } from '@/types/journey';

function toErrorMessage(caught: unknown, fallback: string): string {
  return caught instanceof Error ? caught.message : fallback;
}

async function scheduleImmediate(
  title: string,
  body: string
): Promise<{ data: string | null; error: ServiceError | null }> {
  try {
    const identifier = await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: null,
    });
    return { data: identifier, error: null };
  } catch (caught) {
    return {
      data: null,
      error: { message: toErrorMessage(caught, 'Failed to schedule notification.') },
    };
  }
}

/** Requests permission to show local notifications and reports whether it was granted. */
export async function requestPermissions(): Promise<{
  data: boolean | null;
  error: ServiceError | null;
}> {
  try {
    const { granted } = await Notifications.requestPermissionsAsync();
    return { data: granted, error: null };
  } catch (caught) {
    return {
      data: null,
      error: { message: toErrorMessage(caught, 'Failed to request notification permissions.') },
    };
  }
}

/** Shows a local notification confirming an SOS event was triggered; returns the notification's identifier. */
export async function notifySosTriggered(): Promise<{
  data: string | null;
  error: ServiceError | null;
}> {
  return scheduleImmediate('SOS Alert Sent', 'Your emergency contacts are being notified.');
}

/** Shows a local notification confirming an SOS event was resolved; returns the notification's identifier. */
export async function notifySosResolved(): Promise<{
  data: string | null;
  error: ServiceError | null;
}> {
  return scheduleImmediate('SOS Resolved', 'Your SOS alert has been marked resolved.');
}

/** Shows a local notification for a journey status change; returns the notification's identifier. */
export async function notifyJourneyStatusChange(
  status: JourneyStatus
): Promise<{ data: string | null; error: ServiceError | null }> {
  return scheduleImmediate('Journey update', `Your journey is now ${status}.`);
}
