import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
    // React Native global, used in src/types/constants.ts
    define: {__DEV__: true},
    test: {
        environment: 'node',
        globals: true,
    },
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src'),
        },
    },
});
