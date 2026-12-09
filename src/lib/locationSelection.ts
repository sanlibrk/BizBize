export type DeviceSharingMode = 'idle' | 'foreground' | 'background';
export type LocationOption = 'off' | 'foreground' | 'background';

/** An option is selected only when device and shared state agree. */
export function selectedLocationOption(
  cloudSharing: boolean, deviceMode: DeviceSharingMode | undefined,
): LocationOption | undefined {
  if (!deviceMode) return undefined;
  if (!cloudSharing) return deviceMode === 'idle' ? 'off' : undefined;
  return deviceMode === 'idle' ? undefined : deviceMode;
}
