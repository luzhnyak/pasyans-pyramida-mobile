import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const androidPackage = process.env.ANDROID_PACKAGE;
  if (androidPackage && !/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(androidPackage)) {
    throw new Error('ANDROID_PACKAGE must be a valid Android application ID. See README.md.');
  }
  return {
    ...config,
    name: 'Піраміда',
    slug: 'pasyans-pyramida-mobile',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'dark',
    platforms: ['android'],
    plugins: ['./plugins/with-short-cmake-paths.cjs'],
    backgroundColor: '#092f25',
    updates: { enabled: false },
    ...(process.env.EXPO_OWNER ? { owner: process.env.EXPO_OWNER } : {}),
    ...(process.env.EAS_PROJECT_ID ? { extra: { eas: { projectId: process.env.EAS_PROJECT_ID } } } : {}),
    android: {
      ...(androidPackage ? { package: androidPackage } : {}),
      versionCode: 1,
      allowBackup: false,
      blockedPermissions: ['android.permission.RECORD_AUDIO', 'android.permission.READ_EXTERNAL_STORAGE', 'android.permission.WRITE_EXTERNAL_STORAGE', 'android.permission.SYSTEM_ALERT_WINDOW'],
    },
  };
};
