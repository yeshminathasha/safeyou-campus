# Services Guide

Reference for everything exported from `src/services/`. If you're building a
screen and need to know what to call, this is the file.

## Conventions (apply to every function below unless noted)

- Every function returns `{ data, error }`. `error` is `null` on success;
  when set, it's `{ message: string }` (the `ServiceError` type, defined in
  `authService.ts` and re-used by every other service). Functions never
  `throw` for expected failures (wrong password, a missing row, a Postgrest
  error, etc.) — only genuine bugs would throw.
- Always check `error` before trusting `data`. On failure `data` is `null`
  (or, for `void`-ish actions like `signOut`, always `null`).
- Services return the camelCase domain types from `src/types/` (`User`,
  `Contact`, `Journey`, `JourneyLocation`, `Incident`, `SosEvent`,
  `SosEventContact`), never raw snake_case DB rows. Don't import
  `src/types/database.ts` from a screen/component — that's an internal
  detail of the services.
- `locationService` and `notificationService` are not Supabase-table
  services (device sensors / local notifications), but follow the same
  `{ data, error }` shape for consistency.

---

## `authService.ts`

### `signUp(email: string, password: string, profileFields?: SignUpProfileFields): Promise<{ data: User | null; error: ServiceError | null }>`

Creates an auth user and its matching `profiles` row.
`SignUpProfileFields` (all optional): `fullName`, `phone`, `avatarUrl`,
`dateOfBirth`, `emergencyMessage`, `homeLat`, `homeLng`.

```ts
const { data: user, error } = await authService.signUp('a@b.com', 'hunter2', {
  fullName: 'Jane Doe',
});
if (error) return showError(error.message);
console.log(user.id);
```

⚠️ Known edge case: if the auth account is created but the `profiles` insert
fails, this returns an error even though an auth user now exists with no
profile — see the comment in the source before building retry UI around it.

### `signIn(email: string, password: string): Promise<{ data: User | null; error: ServiceError | null }>`

Signs in and returns the signed-in user's profile.

```ts
const { data: user, error } = await authService.signIn('a@b.com', 'hunter2');
```

### `signOut(): Promise<{ data: null; error: ServiceError | null }>`

Signs out of the current device/session.

```ts
await authService.signOut();
```

### `getCurrentSession(): Promise<{ data: Session | null; error: ServiceError | null }>`

Returns the raw Supabase auth session (`Session` from `@supabase/supabase-js`), or `null` if signed out.

```ts
const { data: session } = await authService.getCurrentSession();
```

### `getCurrentUser(): Promise<{ data: User | null; error: ServiceError | null }>`

Returns the current signed-in user's profile. `data` is `null` (with no
error) if nobody is signed in.

```ts
const { data: user } = await authService.getCurrentUser();
```

### `onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void): () => void`

Subscribes to auth state changes; returns an unsubscribe function. This is
what `useAuthStore` wraps — you generally won't call it directly from a
screen.

```ts
const unsubscribe = authService.onAuthStateChange((event, session) => {
  console.log(event, session?.user.id);
});
// later: unsubscribe();
```

### `resetPassword(email: string): Promise<{ data: null; error: ServiceError | null }>`

Sends a password-reset email.

```ts
await authService.resetPassword('a@b.com');
```

---

## `contactService.ts`

### `list(userId: string): Promise<{ data: Contact[] | null; error: ServiceError | null }>`

A user's contacts, ordered by `priority` ascending.

```ts
const { data: contacts } = await contactService.list(user.id);
```

### `getById(id: string): Promise<{ data: Contact | null; error: ServiceError | null }>`

```ts
const { data: contact } = await contactService.getById(contactId);
```

### `create(contactData: CreateContactInput): Promise<{ data: Contact | null; error: ServiceError | null }>`

`CreateContactInput`: `userId`, `name`, `phone` (required); `contactUserId`,
`relationship`, `priority`, `isAppUser`, `inviteStatus` (optional).

```ts
const { data: contact, error } = await contactService.create({
  userId: user.id,
  name: 'Mom',
  phone: '+15551234567',
  relationship: 'parent',
});
```

### `update(id: string, changes: UpdateContactInput): Promise<{ data: Contact | null; error: ServiceError | null }>`

`UpdateContactInput` is the same fields as `CreateContactInput` minus
`userId` (the owner can't be changed here), all optional.

```ts
await contactService.update(contactId, { priority: 0 });
```

### `remove(id: string): Promise<{ data: null; error: ServiceError | null }>`

```ts
await contactService.remove(contactId);
```

### `reorderPriority(userId: string, orderedIds: string[]): Promise<{ data: Contact[] | null; error: ServiceError | null }>`

Sets `priority` to each id's position in `orderedIds` (0-based).

```ts
// User drags "Mom" to the top of the list:
await contactService.reorderPriority(user.id, [momId, dadId, friendId]);
```

⚠️ Known edge case: this is one `UPDATE` per contact, not one atomic
statement — a failure partway through can leave priorities partially
reordered. See the source comment.

---

## `journeyService.ts`

### `create(journeyData: CreateJourneyInput): Promise<{ data: Journey | null; error: ServiceError | null }>`

`CreateJourneyInput`: `userId`, `startLat`, `startLng` (required);
`startAddress`, `destinationLat`, `destinationLng`, `destinationAddress`,
`plannedRoute` (`RouteWaypoint[]`), `notifyContactIds`, `status`, `eta`
(optional — `status` defaults to `'active'` at the DB level).

```ts
const { data: journey } = await journeyService.create({
  userId: user.id,
  startLat: 40.7128,
  startLng: -74.006,
  destinationAddress: '123 Main St',
});
```

### `getById(id: string): Promise<{ data: Journey | null; error: ServiceError | null }>`

```ts
const { data: journey } = await journeyService.getById(journeyId);
```

### `listByUser(userId: string): Promise<{ data: Journey[] | null; error: ServiceError | null }>`

Most recently started first.

```ts
const { data: journeys } = await journeyService.listByUser(user.id);
```

### `updateStatus(id: string, status: JourneyStatus): Promise<{ data: Journey | null; error: ServiceError | null }>`

`JourneyStatus = 'active' | 'completed' | 'cancelled'`. Use this to cancel a
journey; use `end()` (below) to complete one.

```ts
await journeyService.updateStatus(journeyId, 'cancelled');
```

### `addLocationPing(journeyId: string, lat: number, lng: number, timestamp: string): Promise<{ data: JourneyLocation | null; error: ServiceError | null }>`

`timestamp` is an ISO-8601 string — pairs directly with
`locationService.getCurrentPosition()`'s `DeviceLocation.timestamp`.

```ts
const { data: position } = await locationService.getCurrentPosition();
if (position) {
  await journeyService.addLocationPing(journeyId, position.lat, position.lng, position.timestamp);
}
```

### `getLocationHistory(journeyId: string): Promise<{ data: JourneyLocation[] | null; error: ServiceError | null }>`

Chronological order (oldest first).

```ts
const { data: pings } = await journeyService.getLocationHistory(journeyId);
```

### `end(id: string): Promise<{ data: Journey | null; error: ServiceError | null }>`

Marks a journey `'completed'` and stamps `endedAt`.

```ts
await journeyService.end(journeyId);
```

---

## `incidentService.ts`

### `create(incidentData: CreateIncidentInput): Promise<{ data: Incident | null; error: ServiceError | null }>`

`CreateIncidentInput`: `type`, `lat`, `lng` (required); `reporterId`,
`description`, `address`, `severity`, `occurredAt` (optional).
`moderationStatus` always starts `'pending'` — not settable here.

```ts
const { data: incident } = await incidentService.create({
  reporterId: user.id,
  type: 'suspicious_activity',
  lat: 40.7128,
  lng: -74.006,
  severity: 'medium',
});
```

### `getById(id: string): Promise<{ data: Incident | null; error: ServiceError | null }>`

```ts
const { data: incident } = await incidentService.getById(incidentId);
```

### `listNearby(lat: number, lng: number, radiusMeters: number): Promise<{ data: Incident[] | null; error: ServiceError | null }>`

Only returns `moderation_status: 'approved'` incidents (public map/feed use
case). Bounding-box query + exact Haversine filter — see the source comment
on why (no PostGIS in this schema).

```ts
const { data: nearby } = await incidentService.listNearby(40.7128, -74.006, 2000);
```

### `listByUser(userId: string): Promise<{ data: Incident[] | null; error: ServiceError | null }>`

A user's own reports, **any** moderation status (pending/approved/rejected)
— for a "my reports" screen, unlike `listNearby`.

```ts
const { data: myReports } = await incidentService.listByUser(user.id);
```

### `updateModerationStatus(id: string, status: IncidentModerationStatus): Promise<{ data: Incident | null; error: ServiceError | null }>`

`IncidentModerationStatus = 'pending' | 'approved' | 'rejected'`. Stamps
`moderatedAt`; does not set `moderatedBy` (no moderator id is passed in).

```ts
await incidentService.updateModerationStatus(incidentId, 'approved');
```

---

## `sosService.ts`

### `trigger(userId: string, lat: number, lng: number, journeyId?: string | null): Promise<{ data: SosEvent | null; error: ServiceError | null }>`

Creates an SOS event and links all of the user's current contacts as
pending notifications. `journeyId` is optional (pass it if the SOS was
raised during a tracked journey).

```ts
const { data: sosEvent, error } = await sosService.trigger(user.id, lat, lng, activeJourney?.id);
if (!error) await notificationService.notifySosTriggered();
```

⚠️ This is the most safety-critical function in the app — read the
source's `KNOWN EDGE CASE` comment before wiring up retry behavior around
it. An error here can mean "event created but contacts not linked," not
"nothing happened."

### `resolve(sosEventId: string): Promise<{ data: SosEvent | null; error: ServiceError | null }>`

Marks an SOS event resolved and stamps `resolvedAt`.

```ts
await sosService.resolve(sosEventId);
```

### `getActiveByUser(userId: string): Promise<{ data: SosEvent[] | null; error: ServiceError | null }>`

All currently-active SOS events for a user (there's no DB constraint
capping it at one), most recent first.

```ts
const { data: activeEvents } = await sosService.getActiveByUser(user.id);
```

### `listNotifiedContacts(sosEventId: string): Promise<{ data: SosEventContact[] | null; error: ServiceError | null }>`

Per-contact notification records for an SOS event.

```ts
const { data: notified } = await sosService.listNotifiedContacts(sosEventId);
```

### `updateContactDeliveryStatus(sosEventContactId: string, status: SosDeliveryStatus): Promise<{ data: SosEventContact | null; error: ServiceError | null }>`

`SosDeliveryStatus = 'pending' | 'sent' | 'failed' | 'acknowledged'`. Stamps
`notifiedAt` when status becomes `'sent'` or `'acknowledged'`.

```ts
await sosService.updateContactDeliveryStatus(sosEventContactId, 'sent');
```

---

## `locationService.ts`

Not a Supabase-table service — wraps `expo-location` for device sensor
access. Requires `expo-location` to be installed.

### `requestForegroundPermissions(): Promise<{ data: boolean | null; error: ServiceError | null }>`

```ts
const { data: granted } = await locationService.requestForegroundPermissions();
```

### `getCurrentPosition(options?: Location.LocationOptions): Promise<{ data: DeviceLocation | null; error: ServiceError | null }>`

One-shot read. `DeviceLocation`: `{ lat, lng, accuracy, heading, speed, timestamp }` — shaped to plug directly into `journeyService.addLocationPing`.

```ts
const { data: position } = await locationService.getCurrentPosition();
```

### `watchPosition(onUpdate: (location: DeviceLocation) => void, options?: Location.LocationOptions): () => void`

Subscribes to position updates; returns an unsubscribe function.

```ts
const unsubscribe = locationService.watchPosition((location) => {
  journeyService.addLocationPing(journeyId, location.lat, location.lng, location.timestamp);
});
// later: unsubscribe();
```

---

## `notificationService.ts`

Not a Supabase-table service — wraps `expo-notifications` for local,
client-side notifications. Requires `expo-notifications` to be installed.

### `requestPermissions(): Promise<{ data: boolean | null; error: ServiceError | null }>`

```ts
const { data: granted } = await notificationService.requestPermissions();
```

### `notifySosTriggered(): Promise<{ data: string | null; error: ServiceError | null }>`

`data` is the scheduled notification's identifier.

```ts
await notificationService.notifySosTriggered();
```

### `notifySosResolved(): Promise<{ data: string | null; error: ServiceError | null }>`

```ts
await notificationService.notifySosResolved();
```

### `notifyJourneyStatusChange(status: JourneyStatus): Promise<{ data: string | null; error: ServiceError | null }>`

```ts
await notificationService.notifyJourneyStatusChange('completed');
```

⚠️ These only *schedule* the notification (`trigger: null` = immediate);
whether it visibly displays while the app is foregrounded depends on
`expo-notifications`' default handler — see the source comment if
foreground alerts don't appear on a real device.

---

## Do / don't

- **Don't** call `supabase.from(...)` or `supabase.auth...` directly from a
  screen or component — always go through a service function.
- **Don't** import `src/types/database.ts` in a screen/component — use the
  camelCase domain types (`User`, `Contact`, `Journey`, etc.) that services
  already return.
- **Do** check `error` before using `data` — every function can fail, and
  none of them throw for expected failures.
- **Do** read the `KNOWN EDGE CASE` comments in `authService.signUp`,
  `contactService.reorderPriority`, and `sosService.trigger` before writing
  UI/retry logic around them — each documents a real partial-failure mode.
