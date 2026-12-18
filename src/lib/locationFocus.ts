import type { Coordinate, LiveLocation, Member } from '../types';

export function sharedLocationFor(locations: readonly LiveLocation[], member: Member | undefined) {
  if (!member) return undefined;
  return locations.find(point => point.user_id === member.user_id &&
    point.couple_id === member.couple_id && point.sharing &&
    Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180);
}

type Side = 'own' | 'partner';
type Targets = Record<Side, LiveLocation | undefined>;
type LocationFocus = { scope: string; side: Side; userId: string; pairId: string; point: Coordinate };

export function requestLocationFocus(targets: Targets, side: Side, scope: string): LocationFocus | undefined {
  const target = targets[side];
  if (!target) return undefined;
  return { scope, side, userId: target.user_id, pairId: target.couple_id,
    point: { latitude: target.latitude, longitude: target.longitude } };
}

export function resolveLocationFocus(request: LocationFocus | undefined, targets: Targets, scope: string) {
  if (!request || request.scope !== scope) return undefined;
  const target = targets[request.side];
  return target?.user_id === request.userId && target.couple_id === request.pairId ? request.point : undefined;
}
