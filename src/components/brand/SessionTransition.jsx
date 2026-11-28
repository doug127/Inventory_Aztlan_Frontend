import { AnimatePresence, motion } from 'framer-motion'
import { useUiStore } from '@/stores/uiStore'
import { COVER_MS, useSessionTransition } from '@/stores/sessionTransitionStore'
import GrupoAztlanLogo from './GrupoAztlanLogo'

// Pantalla de carga entre el login y la app (iniciar y cerrar sesión). Va fuera del router, encima de
// todo, con el fondo del tema elegido en la app: Niebla en claro y Grafito en oscuro. El logotipo
// conserva sus colores originales; en oscuro va sobre una placa blanca, como en el menú lateral.
// La animación del logo está en index.css (.ga-anim) y respeta prefers-reduced-motion.

const COPY = {
  login: { title: (name) => (name ? `Bienvenido, ${name}` : 'Bienvenido'), text: 'Preparando tu espacio de trabajo…' },
  logout: { title: () => 'Hasta pronto', text: 'Cerrando la sesión de forma segura…' },
}

export function SessionTransition() {
  const kind = useSessionTransition((s) => s.kind)
  const name = useSessionTransition((s) => s.name)
  const dark = useUiStore((s) => s.theme) === 'dark'
  const copy = kind ? COPY[kind] : null

  return (
    <AnimatePresence>
      {kind && (
        <motion.div
          key='session-transition'
          role='status'
          aria-live='polite'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: COVER_MS / 1000, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center px-6 font-plex ${dark ? 'bg-grafito' : 'bg-niebla'}`}
        >
          <div className={dark ? 'rounded-3xl bg-blanco p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:p-8' : ''}>
            {/* key: al pasar de login a logout (o viceversa) la animación vuelve a empezar. */}
            <GrupoAztlanLogo key={kind} className='ga-anim h-40 w-auto sm:h-48' />
          </div>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.4 }} className='mt-8 text-center'>
            <p className={`text-lg font-semibold tracking-tight ${dark ? 'text-niebla' : 'text-grafito'}`}>{copy.title(name)}</p>
            <p className={`mt-1 text-sm ${dark ? 'text-salvia' : 'text-gris-vegetal'}`}>{copy.text}</p>
          </motion.div>
          <div className={`ga-progress mt-6 h-1 w-40 overflow-hidden rounded-full ${dark ? 'bg-pizarra' : 'bg-menta'}`} aria-hidden>
            <span className={`block h-full w-1/3 rounded-full ${dark ? 'bg-cana' : 'bg-bosque'}`} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
