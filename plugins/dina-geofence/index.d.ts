export interface DinaBranch { id: string; name: string; latitude: number; longitude: number; radiusMeters?: number; }
export interface DinaGeofenceStatus { hasForegroundLocation: boolean; hasBackgroundLocation: boolean; hasNotifications: boolean; }
export interface DinaGeofencePlugin { requestPermissions(): Promise<DinaGeofenceStatus>; getStatus(): Promise<DinaGeofenceStatus>; openAppSettings(): Promise<void>; startMonitoring(options: { branches: DinaBranch[]; cooldownHours?: number }): Promise<{ monitored: number }>; stopMonitoring(): Promise<void>; }
export const DinaGeofence: DinaGeofencePlugin;
