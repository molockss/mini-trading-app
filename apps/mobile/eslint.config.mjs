import base from '@trading/eslint-config/base';
import reactHooks from '@trading/eslint-config/react-hooks';

const config = [{ ignores: ['.expo/**', 'dist/**', 'expo-env.d.ts'] }, ...base, ...reactHooks];

export default config;
