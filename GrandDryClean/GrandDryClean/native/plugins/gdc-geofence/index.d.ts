export interface GdcBranch {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters?: number;
}

export interface GdcGeofenceStatus {
  hasForegroundLocation: boolean;
  hasBackgroundLocation: boolean;
  hasNotifications: boolean;
}

export interface GdcGeofencePlugin {
  requestPermissions(): Promise<GdcGeofenceStatus>;
  getStatus(): Promise<GdcGeofenceStatus>;
  openAppSettings(): Promise<void>;
  startMonitoring(options: { branches: GdcBranch[]; cooldownHours?: number }): Promise<{ monitored: number }>;
  stopMonitoring(): Promise<void>;
}

export const GdcGeofence: GdcGeofencePlugin;
