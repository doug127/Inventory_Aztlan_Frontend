import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRightLeft, History } from 'lucide-react'
import { cn } from '@/lib/utils'
import { REASONS_BY_TYPE } from '@/lib/constants'
import { Pager } from '@/components/common/Pager'
import { ReportActions } from '@/components/common/ReportActions'
import { TABLE_PAGE_SIZE } from '@/lib/pagination'
import { EASE_OUT } from '@/features/auth/components/AuthUI'
import { useProduct } from '@/features/products/productsApi'
import { useCategoryOptions } from '@/features/product-categories/productCategoriesApi'
import { useWarehouses } from '@/features/warehouses/warehousesApi'
import { MOVEMENT_TYPE_LABELS, REASON_LABELS } from '@/features/movements/movementsApi'
import { ProductPicker } from '@/features/movements/movementForm'
import { MOVEMENT_INTERVALS, PERIOD_PRESETS, TYPE_ORDER, TYPE_PLURALS, periodLabel, periodPointLabel, qty, readMovementsFilters, useMovementsReport } from './reportsApi'

// Reporte de movimientos por período (HU-502, user_flow.md §14): resume la operación del período.
// Arriba, los documentos por tipo y por motivo (con las correcciones REV-) y la serie por día, semana
// o mes; debajo, por producto, lo que entró, salió, se trasladó y se ajustó, y el neto (la variación
// de su existencia en el alcance). Sin almacén, un traslado entra y sale: su neto es 0.
// Los filtros viven en la URL, que también usa la hoja imprimible.

const fieldClass = 'h-11 w-full rounded-md border border-line bg-white px-2 text-sm outline-none focus:border-forest-700'
const labelClass = 'mb-1.5 block text-xs font-medium text-ink-500'
const cardClass = 'rounded-xl border border-line/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]'

const indent = (nodes, depth = 0) => nodes.flatMap((n) => [{ id: n.id, label: `${'  '.repeat(depth)}${depth ? '└ ' : ''}${n.name}` }, ...indent(n.children ?? [], depth + 1)])

/** Cantidad con su signo, o un guion si es 0. */
const Cell = ({ value, sign = '', muted = false }) =>
  Number(value) ? (
    <span className={cn('tabular-nums', muted && 'text-ink-500')}>
      {sign}
      {qty(value)}
    </span>
  ) : (
    <span className='text-ink-500/60'>—</span>
  )

const Net = ({ value, unit, className }) => (
  <span className={cn('whitespace-nowrap font-semibold tabular-nums', Number(value) < 0 && 'text-aviso', className)}>
    {Number(value) > 0 ? '+' : ''}
    {qty(value)} <span className='font-normal text-ink-500'>{unit}</span>
  </span>
)

export function MovementsReportPage() {
  const [params, setParams] = useSearchParams()
  const filters = readMovementsFilters(params)
  const { from, to, movementType, reason, warehouseId, productId, productCategoryId, interval } = filters
  const page = Math.max(1, Number(params.get('page')) || 1)

  const update = (changes) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          if (value === '' || value === undefined || value === null) next.delete(key)
          else next.set(key, String(value))
        }
        if (!('page' in changes)) next.delete('page')
        return next
      },
      { replace: true }
    )

  const { data: product } = useProduct(productId)
  const { data: warehousesData } = useWarehouses({ limit: 100, sort: 'code' })
  const warehouses = warehousesData?.data ?? []
  const { data: productTree = [] } = useCategoryOptions()
  const productCategories = useMemo(() => indent(productTree), [productTree])
  const reasons = movementType ? REASONS_BY_TYPE[movementType] : Object.keys(REASON_LABELS)

  const { data, isLoading, isError, error, isPlaceholderData } = useMovementsReport({ ...filters, page, limit: TABLE_PAGE_SIZE })
  const rows = data?.data ?? []
  const summary = data?.meta?.summary
  const shownInterval = summary?.interval ?? interval
  const activePreset = PERIOD_PRESETS.find((p) => {
    const range = p.range(new Date())
    return (range.from ?? undefined) === from && (range.to ?? undefined) === to
  })?.key
  const maxPeriod = Math.max(1, ...(summary?.byPeriod ?? []).map((p) => p.documents))

  const printQuery = new URLSearchParams([...params].filter(([k]) => k !== 'page')).toString()
  // El historial (HU-408) usa los mismos filtros con el prefijo h_ (no tiene categoría de producto).
  const historyQuery = new URLSearchParams(
    Object.entries({ h_type: movementType, h_reason: reason, h_warehouse: warehouseId, h_from: from, h_to: to, h_product: productId }).filter(([, v]) => v)
  ).toString()

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: EASE_OUT }} className='mx-auto max-w-6xl font-plex text-ink-900'>
      <Link to='/reports' className='inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900'>
        <ArrowLeft className='size-4' aria-hidden />
        Reportes
      </Link>
      <div className='mt-2 flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h1 className='text-[1.75rem] font-semibold tracking-tight'>Movimientos por período</h1>
          <p className='mt-0.5 text-sm text-ink-500'>Resumen de entradas, salidas, traslados y ajustes. {periodLabel({ from, to })}.</p>
        </div>
        <div className='flex shrink-0 gap-2'>
          <Link
            to={`/movements${historyQuery ? `?${historyQuery}` : ''}`}
            className='inline-flex h-10 items-center gap-2 rounded-md border border-line bg-white px-4 text-sm font-semibold hover:border-ink-500/40'
          >
            <History className='size-4' aria-hidden />
            Ver documentos
          </Link>
          <ReportActions exportPath='/reports/movements/export' exportParams={filters} printTo={`/reports/movements/print?${printQuery}`} />
        </div>
      </div>

      <section className={cn(cardClass, 'mt-5 p-4 sm:p-5')}>
        <div className='flex flex-wrap items-center gap-3'>
          <div className='flex flex-wrap gap-1' role='group' aria-label='Período rápido'>
            {PERIOD_PRESETS.map((p) => (
              <button
                key={p.key}
                type='button'
                aria-pressed={activePreset === p.key}
                onClick={() => update(p.range(new Date()))}
                className={cn(
                  'h-8 rounded-md border px-2.5 text-xs font-medium transition-colors',
                  activePreset === p.key ? 'border-forest-700 bg-forest-50 text-forest-800' : 'border-line bg-white text-ink-500 hover:text-ink-900'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className='flex gap-1 rounded-lg bg-sand-50 p-1 ring-1 ring-line sm:ml-auto' role='radiogroup' aria-label='Agrupar la serie por'>
            {MOVEMENT_INTERVALS.map((v) => (
              <button
                key={v.id}
                type='button'
                role='radio'
                aria-checked={interval === v.id}
                onClick={() => update({ interval: v.id === 'month' ? '' : v.id, page: params.get('page') ?? '' })}
                className={cn('h-8 rounded-md px-3 text-xs font-medium transition-colors', interval === v.id ? 'bg-white text-ink-900 shadow-sm ring-1 ring-line' : 'text-ink-500 hover:text-ink-900')}
              >
                Por {v.label.toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        <div className='mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
          <div className='sm:col-span-2 lg:col-span-1'>
            <span className={labelClass}>Período</span>
            <div className='flex items-center gap-2'>
              <input type='date' value={from ?? ''} max={to || undefined} onChange={(e) => update({ from: e.target.value })} aria-label='Desde' className={cn(fieldClass, 'min-w-0 flex-1')} />
              <span className='text-xs text-ink-500'>a</span>
              <input type='date' value={to ?? ''} min={from || undefined} onChange={(e) => update({ to: e.target.value })} aria-label='Hasta' className={cn(fieldClass, 'min-w-0 flex-1')} />
            </div>
          </div>
          <label>
            <span className={labelClass}>Tipo</span>
            <select
              value={movementType ?? ''}
              onChange={(e) => update({ type: e.target.value, reason: e.target.value && reason && !REASONS_BY_TYPE[e.target.value].includes(reason) ? '' : reason })}
              className={fieldClass}
            >
              <option value=''>Todos</option>
              {TYPE_ORDER.map((t) => (
                <option key={t} value={t}>
                  {MOVEMENT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>Motivo</span>
            <select value={reason ?? ''} onChange={(e) => update({ reason: e.target.value })} className={fieldClass}>
              <option value=''>Todos</option>
              {reasons.map((r) => (
                <option key={r} value={r}>
                  {REASON_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>Almacén</span>
            <select value={warehouseId ?? ''} onChange={(e) => update({ warehouse: e.target.value })} className={fieldClass}>
              <option value=''>Todos</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} · {w.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>Categoría de producto</span>
            <select value={productCategoryId ?? ''} onChange={(e) => update({ productCategory: e.target.value })} className={fieldClass}>
              <option value=''>Todas</option>
              {productCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <div className='sm:col-span-2 lg:col-span-3'>
            <span className={labelClass}>Producto</span>
            <ProductPicker value={productId ? (product ?? null) : null} onChange={(p) => update({ product: p?.id })} />
          </div>
        </div>
      </section>

      {/* Documentos por tipo: no dependen de la página. */}
      <ul className={cn('mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5', isPlaceholderData && 'opacity-60')} aria-label='Documentos por tipo'>
        {TYPE_ORDER.map((t) => (
          <li key={t} className={cn(cardClass, 'px-4 py-3')}>
            <span className='block text-xs font-medium text-ink-500'>{TYPE_PLURALS[t]}</span>
            <span className='mt-1 block text-2xl font-semibold tabular-nums'>{summary ? summary.byType[t] : '—'}</span>
          </li>
        ))}
        <li className={cn(cardClass, 'col-span-2 bg-forest-50/60 px-4 py-3 lg:col-span-1')}>
          <span className='block text-xs font-medium text-forest-800'>Documentos</span>
          <span className='mt-1 block text-2xl font-semibold tabular-nums'>{summary ? summary.documents : '—'}</span>
          {summary && (
            <span className='block text-xs text-ink-500'>
              {summary.lines} {summary.lines === 1 ? 'línea' : 'líneas'} · {summary.products} {summary.products === 1 ? 'producto' : 'productos'}
            </span>
          )}
        </li>
      </ul>

      <div className={cn('mt-5 grid gap-5 lg:grid-cols-2', isPlaceholderData && 'opacity-60')}>
        <section className={cardClass} aria-label='Por motivo'>
          <h2 className='border-b border-line/60 px-4 py-3 text-sm font-semibold sm:px-5'>Por tipo y motivo</h2>
          {summary?.byReason.length ? (
            <table className='w-full text-sm'>
              <thead className='text-left text-xs font-medium uppercase tracking-wide text-ink-500'>
                <tr>
                  <th className='px-4 py-2 font-medium sm:px-5'>Tipo · motivo</th>
                  <th className='px-3 py-2 text-right font-medium'>Docs.</th>
                  <th className='px-4 py-2 text-right font-medium sm:px-5'>Líneas</th>
                </tr>
              </thead>
              <tbody>
                {summary.byReason.map((r) => (
                  <tr key={`${r.movementType}|${r.reason}`} className='border-t border-line/50'>
                    <td className='px-4 py-2 sm:px-5'>
                      {MOVEMENT_TYPE_LABELS[r.movementType]} · {REASON_LABELS[r.reason]}
                      {r.corrections > 0 && (
                        <span className='block text-xs text-ink-500'>
                          {r.corrections} {r.corrections === 1 ? 'es corrección' : 'son correcciones'} (REV-)
                        </span>
                      )}
                    </td>
                    <td className='px-3 py-2 text-right font-semibold tabular-nums'>{r.documents}</td>
                    <td className='px-4 py-2 text-right tabular-nums text-ink-500 sm:px-5'>{r.lines}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            !isLoading && <p className='px-5 py-4 text-sm text-ink-500'>Sin movimientos con estos filtros.</p>
          )}
        </section>

        <section className={cardClass} aria-label='Por período'>
          <h2 className='border-b border-line/60 px-4 py-3 text-sm font-semibold sm:px-5'>
            Por {MOVEMENT_INTERVALS.find((i) => i.id === shownInterval)?.label.toLowerCase()}
          </h2>
          {summary?.byPeriod.length ? (
            <ul className='max-h-96 divide-y divide-line/50 overflow-y-auto'>
              {summary.byPeriod.map((p) => (
                <li key={p.period} className='px-4 py-2.5 sm:px-5'>
                  <div className='flex items-baseline justify-between gap-3 text-sm'>
                    <span className='truncate'>{periodPointLabel(p.period, shownInterval)}</span>
                    <span className='font-semibold tabular-nums'>{p.documents}</span>
                  </div>
                  <div className='mt-1.5 h-1.5 rounded-full bg-sand-50' aria-hidden>
                    <div className='h-full rounded-full bg-forest-700/70' style={{ width: `${(p.documents / maxPeriod) * 100}%` }} />
                  </div>
                  <p className='mt-1 text-xs text-ink-500'>
                    {TYPE_ORDER.filter((t) => p[t])
                      .map((t) => `${p[t]} ${TYPE_PLURALS[t].toLowerCase()}`)
                      .join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            !isLoading && <p className='px-5 py-4 text-sm text-ink-500'>Sin movimientos con estos filtros.</p>
          )}
        </section>
      </div>

      <section className={cn(cardClass, 'mt-5')} aria-label='Por producto'>
        <div className='flex flex-wrap items-baseline justify-between gap-2 border-b border-line/60 px-4 py-3 sm:px-5'>
          <h2 className='text-sm font-semibold'>Por producto</h2>
          <p className='text-xs text-ink-500'>
            {summary?.warehouse ? `Solo lo que entró o salió de ${summary.warehouse.name}` : 'Todos los almacenes: un traslado entra y sale, su neto es 0'}
          </p>
        </div>
        <table className={cn('hidden w-full text-sm transition-opacity md:table', isPlaceholderData && 'opacity-60')}>
          <thead className='border-b border-line/60 bg-sand-50/60 text-left text-xs font-medium uppercase tracking-wide text-ink-500'>
            <tr>
              <th className='px-5 py-2.5 font-medium'>Producto</th>
              <th className='px-3 py-2.5 text-right font-medium'>Entradas</th>
              <th className='px-3 py-2.5 text-right font-medium'>Salidas</th>
              <th className='px-3 py-2.5 text-right font-medium'>Traslados</th>
              <th className='px-3 py-2.5 text-right font-medium'>Ajustes</th>
              <th className='px-3 py-2.5 text-right font-medium'>Neto</th>
              <th className='px-5 py-2.5 text-right font-medium'>Docs.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.product.id} className='border-t border-line/50 align-top first:border-t-0'>
                <td className='px-5 py-2.5'>
                  {r.product.name}
                  <span className='block font-mono text-xs text-ink-500'>{r.product.code}</span>
                </td>
                <td className='whitespace-nowrap px-3 py-2.5 text-right'>
                  <Cell value={r.entries} sign='+' />
                </td>
                <td className='whitespace-nowrap px-3 py-2.5 text-right'>
                  <Cell value={r.exits} sign='−' />
                </td>
                <td className='whitespace-nowrap px-3 py-2.5 text-right'>
                  <span className='block'>
                    <Cell value={r.transfersIn} sign='+' />
                  </span>
                  {Number(r.transfersOut) > 0 && <Cell value={r.transfersOut} sign='−' muted />}
                </td>
                <td className='whitespace-nowrap px-3 py-2.5 text-right'>
                  <span className='block'>
                    <Cell value={r.adjustmentsIn} sign='+' />
                  </span>
                  {Number(r.adjustmentsOut) > 0 && <Cell value={r.adjustmentsOut} sign='−' muted />}
                </td>
                <td className='px-3 py-2.5 text-right'>
                  <Net value={r.net} unit={r.product.unitCode} />
                </td>
                <td className='px-5 py-2.5 text-right tabular-nums text-ink-500'>{r.documents}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Móvil: tarjetas */}
        <ul className={cn('divide-y divide-line/60 md:hidden', isPlaceholderData && 'opacity-60')}>
          {rows.map((r) => (
            <li key={r.product.id} className='px-4 py-3'>
              <div className='flex items-start gap-3'>
                <div className='min-w-0 flex-1'>
                  <p className='truncate text-sm font-medium'>{r.product.name}</p>
                  <p className='font-mono text-xs text-ink-500'>{r.product.code}</p>
                </div>
                <Net value={r.net} unit={r.product.unitCode} className='shrink-0 text-sm' />
              </div>
              <p className='mt-1 text-xs tabular-nums text-ink-500'>
                {[
                  Number(r.entries) && `+${qty(r.entries)} entradas`,
                  Number(r.exits) && `−${qty(r.exits)} salidas`,
                  (Number(r.transfersIn) || Number(r.transfersOut)) && `traslados +${qty(r.transfersIn)} / −${qty(r.transfersOut)}`,
                  (Number(r.adjustmentsIn) || Number(r.adjustmentsOut)) && `ajustes +${qty(r.adjustmentsIn)} / −${qty(r.adjustmentsOut)}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </li>
          ))}
        </ul>

        {isLoading && <div className='m-4 h-24 animate-pulse rounded-lg bg-sand-50' />}
        {!isLoading && !isError && rows.length === 0 && (
          <div className='flex flex-col items-center px-6 py-12 text-center'>
            <span className='grid size-11 place-items-center rounded-full bg-sand-50 text-ink-500'>
              <ArrowRightLeft className='size-5' aria-hidden />
            </span>
            <p className='mt-3 text-sm font-medium'>Sin movimientos con estos filtros</p>
            <p className='mt-1 max-w-md text-sm text-ink-500'>Prueba con otro período o quita algún filtro.</p>
          </div>
        )}
        {isError && <p className='px-6 py-12 text-center text-sm text-red-600'>{error?.message ?? 'No se pudo generar el reporte'}</p>}
        <div className='border-t border-line/60 px-4 py-2 empty:hidden sm:px-5'>
          <Pager pagination={data?.meta?.pagination} onPage={(p) => update({ page: p })} label='Páginas del reporte' />
        </div>
      </section>
    </motion.div>
  )
}
