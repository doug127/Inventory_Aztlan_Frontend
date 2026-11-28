import { Outlet } from 'react-router-dom'
import { useUiStore } from '@/stores/uiStore'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { Toaster } from '@/components/ui/sonner'

export const AppLayout = () => {
  const theme = useUiStore((s) => s.theme)
  // El modo oscuro lo aplica ThemeSync (main.jsx) en toda la aplicación, también fuera de este layout.

  return (
    <div className='flex h-screen overflow-hidden bg-background'>
      <Sidebar />
      <div className='flex flex-col flex-1 overflow-hidden'>
        <Topbar />
        {/* relative: los elementos absolute de las páginas (inputs sr-only, por ejemplo) se ubican dentro
            del área con scroll; sin esto se ubican respecto a la página y la alargan (doble scroll). */}
        <main className='scroll-stable relative flex-1 overflow-y-auto bg-background p-6'>
          <Outlet />
        </main>
        <Toaster richColors position='top-right' theme={theme} />
      </div>
    </div>
  )
}
