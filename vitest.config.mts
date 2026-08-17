import { defineConfig } from 'vitest/config'

export default defineConfig({
    test: {
        setupFiles: ['test/setup.ts']
    },
    oxc: {
        decorator: {
            legacy: true,
            emitDecoratorMetadata: true
        }
    }
})
