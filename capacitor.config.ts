import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yaobao.game',
  appName: '押宝',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
