import { api } from '@/lib/api'

const clean = (params) => Object.fromEntries(Object.entries(params ?? {}).filter(([, v]) => v !== undefined && v !== '' && v !== null))

/** Nombre del archivo del header Content-Disposition (filename* en UTF-8 si viene). */
const fileNameOf = (header, fallback) => {
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header ?? '')
  if (utf8) return decodeURIComponent(utf8[1])
  return /filename="([^"]+)"/i.exec(header ?? '')?.[1] ?? fallback
}

/**
 * Descarga un archivo del backend con la sesión actual (HU-503: exportación a Excel). El archivo se
 * pide con el token, así que no basta un <a href>: se baja como Blob y se guarda con un enlace temporal.
 * Si falla, lanza el error normalizado de api.js.
 */
export const downloadFile = async (path, params, fallbackName = 'reporte.xlsx') => {
  const res = await api.get(path, { params: clean(params), responseType: 'blob', fullResponse: true })
  const url = URL.createObjectURL(res.data)
  const link = document.createElement('a')
  link.href = url
  link.download = fileNameOf(res.headers['content-disposition'], fallbackName)
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
