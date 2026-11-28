import { useEffect } from 'react'
import { Toaster } from 'sonner'
import { useUiStore } from '@/stores/uiStore'

// Tema claro u oscuro en toda la aplicación: la app, el inicio de sesión, recuperar y restablecer la
// contraseña, cambiarla y las páginas de error. Pone `.dark` en <html> (así también lo toman los
// diálogos y menús que se montan en <body>). Las hojas imprimibles piden modo claro con
// useForceLightTheme, porque son papel.

export function ThemeSync() {
  const theme = useUiStore((s) => s.theme)
  const lightOnly = useUiStore((s) => s.lightOnly)
  const dark = theme === 'dark' && lightOnly === 0
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  return null
}

/** Mientras el componente esté montado, la página se ve en modo claro (hojas imprimibles). */
export function useForceLightTheme() {
  useEffect(() => {
    const { pushLightOnly, popLightOnly } = useUiStore.getState()
    pushLightOnly()
    return popLightOnly
  }, [])
}

/** Avisos (sonner) con el tema actual, fuera del layout de la app (login y recuperación). */
export function ThemedToaster(props) {
  const theme = useUiStore((s) => s.theme)
  return <Toaster richColors position='top-right' theme={theme} {...props} />
}
