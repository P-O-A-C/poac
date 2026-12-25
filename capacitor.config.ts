import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dinascorner.app',
  appName: "Dina's Corner",
  webDir: 'dist',
  bundledWebRuntime: false,
  android: { allowMixedContent: false },
  ios: { contentInset: 'automatic' }
};

export default config;
