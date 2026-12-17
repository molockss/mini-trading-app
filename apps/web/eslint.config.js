import base from '@trading/eslint-config/base';
import next from 'eslint-config-next/core-web-vitals';

const config = [{ ignores: ['next-env.d.ts'] }, ...next, ...base];

export default config;
