import base from '@trading/eslint-config/base';
import reactHooks from '@trading/eslint-config/react-hooks';

export default [
    ...base,
    ...reactHooks.map((config) => ({ ...config, files: ['src/react/**/*.{ts,tsx}'] })),
    {
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            group: [
                                'next',
                                'next/*',
                                'react-native',
                                'react-native/*',
                                'react-dom',
                                'react-dom/*'
                            ],
                            message: 'core is platform-agnostic. Platform code belongs in the apps.'
                        }
                    ]
                }
            ],
            'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator']
        }
    }
];
