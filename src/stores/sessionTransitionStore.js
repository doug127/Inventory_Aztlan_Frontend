import { create } from 'zustand'

// Pantalla de transición entre el login y la app (al iniciar y al cerrar sesión): el logo animado de
// Grupo Aztlan sobre el fondo del tema actual. kind: 'login' | 'logout' | null (oculta).
export const useSessionTransition = create((set) => ({
  kind: null,
  name: null,
  show: (kind, name = null) => set({ kind, name }),
  hide: () => set({ kind: null }),
}))

/** Lo que tarda la pantalla en cubrir la vista: el cambio de ruta ocurre debajo, sin verse. */
export const COVER_MS = 350
/** Tiempo mínimo visible, para que la animación del logo se complete. */
const MIN_VISIBLE_MS = 2300
const REDUCED_VISIBLE_MS = 700

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Muestra la transición, ejecuta `action` (guardar la sesión y navegar, o cerrarla y volver al login)
 * cuando la pantalla ya cubre la vista, y la oculta al cumplirse el tiempo mínimo. Aunque `action`
 * falle, la pantalla se oculta y el error se propaga.
 */
export const runSessionTransition = async (kind, action, { name } = {}) => {
  const { show, hide } = useSessionTransition.getState()
  const started = Date.now()
  show(kind, name)
  await wait(COVER_MS)
  try {
    return await action()
  } finally {
    const minimum = reducedMotion() ? REDUCED_VISIBLE_MS : MIN_VISIBLE_MS
    await wait(Math.max(0, minimum - (Date.now() - started)))
    hide()
  }
}
