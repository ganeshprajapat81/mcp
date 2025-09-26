import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
	root: __dirname,
	plugins: [react()],
	server: {
		port: 5173,
		strictPort: true,
		proxy: {
			'/openapi.json': 'http://localhost:4000',
			'/proxy': 'http://localhost:4000',
			'/mcp': 'http://localhost:4000',
		},
	},
});


