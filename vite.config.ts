import { defineConfig } from 'vite';
import { cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  plugins: [react(), {
    name: 'preserve-birthday-content',
    apply: 'build',
    closeBundle() {
      cpSync(resolve(root, 'data'), resolve(root, 'dist/data'), { recursive: true });
      cpSync(resolve(root, 'assets'), resolve(root, 'dist/assets'), {
        recursive: true,
        filter: source => !source.endsWith('memory-world-backdrop.png'),
      });
    },
  }],
  build: { rollupOptions: { input: ['index.html', 'birthday.html'] } },
});
