import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiBaseUrl = env.VITE_API_BASE_URL
  const apiServerUrl = env.VITE_API_SERVER_URL

  if (!apiBaseUrl || !apiServerUrl) {
    throw new Error('VITE_API_BASE_URL and VITE_API_SERVER_URL must be defined in Client/.env')
  }

  return {
    plugins: [
      react(),
      tailwindcss()
    ],
    server: {
      proxy: {
        [apiBaseUrl]: {
          target: apiServerUrl,
          changeOrigin: true,
        },
      },
    },
  }
})