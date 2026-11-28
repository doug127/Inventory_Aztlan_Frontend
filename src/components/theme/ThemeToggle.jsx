import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/uiStore'

/** Botón de modo claro / oscuro. El tema se recuerda en este navegador (uiStore). */
export function ThemeToggle({ className }) {
  const dark = useUiStore((s) => s.theme) === 'dark'
  const toggleTheme = useUiStore((s) => s.toggleTheme)
  return (
    <button
      type='button'
      onClick={toggleTheme}
      aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      aria-pressed={dark}
      title={dark ? 'Modo claro' : 'Modo oscuro'}
      className={cn(
        'grid size-9 place-items-center rounded-md text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground',
        className
      )}
    >
      {dark ? <Sun className='h-[18px] w-[18px]' aria-hidden /> : <Moon className='h-[18px] w-[18px]' aria-hidden />}
    </button>
  )
}
