import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { fetchAllPages } from '@/lib/fetchAllPages'

// Endpoints de /api/reports (Sprint 7). HU-501: consumo por activo y por categoría de activo.

const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null))

export const reportsService = {
  /**
   * Consumo neto (HU-501). Sobre completo: { data: Row[], meta: { pagination, filters, summary } }.
   * Row: { asset | assetCategory, product, consumed, corrected, net, lines, assets, lastConsumedAt }.
   * summary: { groups, lines, products: [{ product, consumed, corrected, net, lines, assets }], assetCategory }.
   * params: { groupBy (asset | assetCategory), from, to, productId, productCategoryId, assetId, assetCategoryId, page, limit }.
   */
  consumption: (params) => api.get('/reports/consumption', { params: clean(params) }),
  /**
   * Movimientos por período (HU-502). Sobre completo: { data: Row[], meta: { pagination, filters, summary } }.
   * Row: { product, entries, exits, transfersIn, transfersOut, adjustmentsIn, adjustmentsOut, net, documents, lines, lastMovementAt }.
   * summary: { documents, lines, products, byType, byReason: [{ movementType, reason, documents, lines, corrections }],
   * interval, byPeriod: [{ period, IN, OUT, TRANSFER, ADJUST, documents }], warehouse }.
   * params: { from, to, movementType, reason, warehouseId, productId, productCategoryId, interval, page, limit }.
   */
  movements: (params) => api.get('/reports/movements', { params: clean(params) }),
}

export const useConsumptionReport = (params) =>
  useQuery({ queryKey: ['reports', 'consumption', params], queryFn: () => reportsService.consumption(params), placeholderData: keepPreviousData })

/** Todas las filas del reporte de consumo, para la hoja imprimible. */
export const useAllConsumption = (params) =>
  useQuery({ queryKey: ['reports', 'consumption', 'print', params], queryFn: () => fetchAllPages(reportsService.consumption, params) })

export const useMovementsReport = (params) =>
  useQuery({ queryKey: ['reports', 'movements', params], queryFn: () => reportsService.movements(params), placeholderData: keepPreviousData })

/** Todas las filas del reporte de movimientos, para la hoja imprimible. */
export const useAllMovementsReport = (params) =>
  useQuery({ queryKey: ['reports', 'movements', 'print', params], queryFn: () => fetchAllPages(reportsService.movements, params) })

// --- Filtros del reporte de movimientos (viven en la URL) -------------------------------------------

export const TYPE_ORDER = ['IN', 'OUT', 'TRANSFER', 'ADJUST']
/** Nombre en plural de cada tipo para el resumen. */
export const TYPE_PLURALS = { IN: 'Entradas', OUT: 'Órdenes de retiro', TRANSFER: 'Traslados', ADJUST: 'Ajustes' }

export const MOVEMENT_INTERVALS = [
  { id: 'day', label: 'Día' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
]

/** Lee los filtros de la URL: la pantalla y la hoja imprimible usan los mismos. */
export const readMovementsFilters = (params) => {
  const movementType = TYPE_ORDER.includes(params.get('type')) ? params.get('type') : undefined
  return {
    from: params.get('from') || undefined,
    to: params.get('to') || undefined,
    movementType,
    reason: params.get('reason') || undefined,
    warehouseId: Number(params.get('warehouse')) || undefined,
    productId: Number(params.get('product')) || undefined,
    productCategoryId: Number(params.get('productCategory')) || undefined,
    interval: MOVEMENT_INTERVALS.some((i) => i.id === params.get('interval')) ? params.get('interval') : 'month',
  }
}

const monthFormat = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const shortDay = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })

/** Etiqueta de un punto de la serie: "noviembre de 2026", "sáb, 28 nov 2026" o "Semana del 23 nov". */
export const periodPointLabel = (period, interval) => {
  const date = new Date(`${period}T12:00:00`)
  if (interval === 'month') {
    const label = monthFormat.format(date)
    return label.charAt(0).toUpperCase() + label.slice(1)
  }
  if (interval === 'week') return `Semana del ${shortDay.format(date)} ${date.getFullYear()}`
  return dayFormat.format(date)
}

// --- Filtros del reporte de consumo (viven en la URL) ----------------------------------------------

/** Lee los filtros de la URL: la pantalla y la hoja imprimible usan los mismos. */
export const readConsumptionFilters = (params) => ({
  groupBy: params.get('groupBy') === 'assetCategory' ? 'assetCategory' : 'asset',
  from: params.get('from') || undefined,
  to: params.get('to') || undefined,
  productId: Number(params.get('product')) || undefined,
  productCategoryId: Number(params.get('productCategory')) || undefined,
  assetId: Number(params.get('asset')) || undefined,
  assetCategoryId: Number(params.get('assetCategory')) || undefined,
})

/** Los filtros que van al backend (el activo no aplica en la vista por categoría). */
export const consumptionQuery = (filters) => ({
  ...filters,
  assetId: filters.groupBy === 'asset' ? filters.assetId : undefined,
})

const pad = (n) => String(n).padStart(2, '0')
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Atajos de período: el mes en curso, el anterior, el año en curso y toda la historia. */
export const PERIOD_PRESETS = [
  {
    key: 'month',
    label: 'Este mes',
    range: (now) => ({ from: isoDay(new Date(now.getFullYear(), now.getMonth(), 1)), to: isoDay(now) }),
  },
  {
    key: 'lastMonth',
    label: 'Mes anterior',
    range: (now) => ({ from: isoDay(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: isoDay(new Date(now.getFullYear(), now.getMonth(), 0)) }),
  },
  { key: 'year', label: 'Este año', range: (now) => ({ from: isoDay(new Date(now.getFullYear(), 0, 1)), to: isoDay(now) }) },
  { key: 'all', label: 'Todo', range: () => ({ from: undefined, to: undefined }) },
]

const dayLabel = (value) => new Date(`${value}T12:00:00`).toLocaleDateString('es', { dateStyle: 'long' })

/** "Del 1 de noviembre de 2026 al 27 de noviembre de 2026", "Desde…", "Hasta…" o "Toda la historia". */
export const periodLabel = ({ from, to }) =>
  from && to ? `Del ${dayLabel(from)} al ${dayLabel(to)}` : from ? `Desde el ${dayLabel(from)}` : to ? `Hasta el ${dayLabel(to)}` : 'Toda la historia'

const numberFormat = new Intl.NumberFormat('es', { minimumFractionDigits: 0, maximumFractionDigits: 3 })
/** Cantidad con signo menos tipográfico: el neto es negativo si se corrigió un consumo de antes del período. */
export const qty = (value) => {
  const n = Number(value)
  return n < 0 ? `−${numberFormat.format(-n)}` : numberFormat.format(n)
}
