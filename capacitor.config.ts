import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ccie.cinema',
  appName: 'CCIE 因果电影实验室',
  webDir: '02_Build',
  android: {
    allowMixedContent: false,
  },
};

export default config;
