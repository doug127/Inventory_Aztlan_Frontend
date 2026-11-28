import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './features/auth/authProvider'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { queryClient } from './app/queryClient.js'
import { App } from '@/app/App.jsx'
import { SessionTransition } from '@/components/brand/SessionTransition'
import './index.css'
import { ThemeSync, ThemedToaster } from '@/components/theme/ThemeSync'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
        <ThemedToaster />
        <ThemeSync />
        <SessionTransition />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>
)
