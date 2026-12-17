import { defineConfig } from 'vite';

export default defineConfig({
    base: '/',
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        sourcemap: false,
        chunkSizeWarningLimit: 1600,
        rollupOptions: {
            output: {
                manualChunks: {
                    three: ['three'],
                    rapier: ['@dimforge/rapier3d-compat']
                }
            }
        }
    },
    optimizeDeps: {
        exclude: ['@dimforge/rapier3d-compat']
    },
    server: {
        port: 5173,
        open: false
    }
});
