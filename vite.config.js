import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// A normal build keeps scripts and styles in separate files, which lets the strict security headers in
// vercel.json work. SINGLE_FILE=1 is only used to make a one-file preview.
const single = process.env.SINGLE_FILE === '1'

export default defineConfig({ plugins: [react(), tailwindcss(), ...(single ? [viteSingleFile()] : [])] })
