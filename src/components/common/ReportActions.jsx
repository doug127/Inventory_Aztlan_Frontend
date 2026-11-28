import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { FileSpreadsheet, Loader2, Printer } from 'lucide-react'
import { cn } from '@/lib/utils'
import { downloadFile } from '@/lib/download'

// Acciones de exportación de un reporte (HU-503): [Exportar Excel] descarga el .xlsx que arma el backend
// con los mismos filtros (y los mismos totales) que la pantalla; [Imprimir / PDF] abre la hoja
// imprimible, donde "Guardar como PDF" del diálogo de impresión es la exportación a PDF.

const buttonClass = 'inline-flex h-10 shrink-0 items-center gap-2 rounded-md border border-line bg-white px-4 text-sm font-semibold hover:border-ink-500/40 disabled:opacity-60'

export function ExportExcelButton({ path, params, className, label = 'Exportar Excel' }) {
  const [busy, setBusy] = useState(false)
  const onClick = async () => {
    setBusy(true)
    try {
      await downloadFile(path, params)
    } catch (error) {
      toast.error(error?.message ?? 'No se pudo exportar el reporte')
    } finally {
      setBusy(false)
    }
  }
  return (
    <button type='button' onClick={onClick} disabled={busy} className={cn(buttonClass, className)}>
      {busy ? <Loader2 className='size-4 animate-spin' aria-hidden /> : <FileSpreadsheet className='size-4' aria-hidden />}
      {busy ? 'Exportando…' : label}
    </button>
  )
}

/** exportPath: ruta del backend (/reports/…/export); exportParams: sus filtros; printTo: la hoja imprimible. */
export function ReportActions({ exportPath, exportParams, printTo }) {
  return (
    <div className='flex shrink-0 flex-wrap gap-2'>
      <ExportExcelButton path={exportPath} params={exportParams} />
      <Link to={printTo} className={buttonClass}>
        <Printer className='size-4' aria-hidden />
        Imprimir / PDF
      </Link>
    </div>
  )
}
