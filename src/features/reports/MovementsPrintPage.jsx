import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PrintSheet, printTable as t } from '@/components/print/PrintSheet'
import { useProduct } from '@/features/products/productsApi'
import { flattenTree, useCategoryOptions } from '@/features/product-categories/productCategoriesApi'
import { MOVEMENT_TYPE_LABELS, REASON_LABELS } from '@/features/movements/movementsApi'
import { MOVEMENT_INTERVALS, TYPE_ORDER, TYPE_PLURALS, periodLabel, periodPointLabel, qty, readMovementsFilters, useAllMovementsReport } from './reportsApi'

// Hoja imprimible del reporte de movimientos por período (HU-502 / HU-503): los mismos filtros de
// /reports/movements (los toma de la URL), con todas las filas por producto y el mismo resumen por
// tipo, motivo y período de la pantalla. Carta apaisada; "Guardar como PDF" sirve de exportación.

const signed = (value, sign) => (Number(value) ? `${sign}${qty(value)}` : '—')
const net = (value) => `${Number(value) > 0 ? '+' : ''}${qty(value)}`
const sectionTitle = 'mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#58695E]'

export function MovementsPrintPage() {
  const [params] = useSearchParams()
  const filters = readMovementsFilters(params)

  const { data, isLoading, isError, error } = useAllMovementsReport(filters)
  const { data: product } = useProduct(filters.productId)
  const { data: tree = [] } = useCategoryOptions()
  const productCategory = useMemo(() => flattenTree(tree).find((c) => c.id === filters.productCategoryId), [tree, filters.productCategoryId])

  const rows = data?.rows ?? []
  const summary = data?.meta?.summary
  const intervalLabel = MOVEMENT_INTERVALS.find((i) => i.id === filters.interval)?.label.toLowerCase()
  const sheetFilters = [
    { label: 'Período', value: periodLabel(filters) },
    { label: 'Tipo', value: filters.movementType ? MOVEMENT_TYPE_LABELS[filters.movementType] : 'Todos' },
    { label: 'Motivo', value: filters.reason ? REASON_LABELS[filters.reason] : 'Todos' },
    { label: 'Almacén', value: summary?.warehouse ? `${summary.warehouse.code} · ${summary.warehouse.name}` : 'Todos' },
    { label: 'Categoría de producto', value: productCategory ? productCategory.name : 'Todas' },
    { label: 'Producto', value: product ? `${product.code} · ${product.name}` : 'Todos' },
  ]

  return (
    <PrintSheet
      backTo={`/reports/movements?${new URLSearchParams([...params].filter(([k]) => k !== 'auto')).toString()}`}
      backLabel='Volver al reporte'
      title='Movimientos por período'
      subtitle='Resumen de entradas, salidas, traslados y ajustes'
      filters={sheetFilters}
      orientation='landscape'
      ready={Boolean(data)}
      autoPrint={params.get('auto') === '1'}
    >
      {isError && <p className='text-sm text-red-600'>{error?.message ?? 'No se pudo generar el reporte'}</p>}
      {isLoading && <p className='text-sm text-[#58695E]'>Cargando todas las filas…</p>}
      {data && summary && (
        <>
          <p className={sectionTitle}>Documentos por tipo</p>
          <table className={`${t.table} mb-5`}>
            <thead>
              <tr className={t.headRow}>
                {TYPE_ORDER.map((type) => (
                  <th key={type} className={`${t.th} text-right`}>
                    {TYPE_PLURALS[type]}
                  </th>
                ))}
                <th className={`${t.th} text-right`}>Documentos</th>
                <th className={`${t.th} text-right`}>Líneas</th>
                <th className={`${t.th} text-right`}>Productos</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                {TYPE_ORDER.map((type) => (
                  <td key={type} className={`${t.td} text-right tabular-nums`}>
                    {summary.byType[type]}
                  </td>
                ))}
                <td className={`${t.td} text-right font-semibold tabular-nums`}>{summary.documents}</td>
                <td className={`${t.td} text-right tabular-nums`}>{summary.lines}</td>
                <td className={`${t.td} text-right tabular-nums`}>{summary.products}</td>
              </tr>
            </tbody>
          </table>

          <div className='mb-5 grid grid-cols-2 gap-5'>
            <div>
              <p className={sectionTitle}>Por tipo y motivo</p>
              <table className={t.table}>
                <thead>
                  <tr className={t.headRow}>
                    <th className={t.th}>Tipo · motivo</th>
                    <th className={`${t.th} text-right`}>Docs.</th>
                    <th className={`${t.th} text-right`}>Líneas</th>
                    <th className={`${t.th} text-right`}>Correcciones</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.byReason.map((r) => (
                    <tr key={`${r.movementType}|${r.reason}`}>
                      <td className={t.td}>
                        {MOVEMENT_TYPE_LABELS[r.movementType]} · {REASON_LABELS[r.reason]}
                      </td>
                      <td className={`${t.td} text-right tabular-nums`}>{r.documents}</td>
                      <td className={`${t.td} text-right tabular-nums`}>{r.lines}</td>
                      <td className={`${t.td} text-right tabular-nums`}>{r.corrections || '—'}</td>
                    </tr>
                  ))}
                  {summary.byReason.length === 0 && (
                    <tr>
                      <td colSpan={4} className={`${t.td} py-4 text-center text-[#58695E]`}>
                        Sin movimientos con estos filtros.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div>
              <p className={sectionTitle}>Por {intervalLabel}</p>
              <table className={t.table}>
                <thead>
                  <tr className={t.headRow}>
                    <th className={t.th}>Período</th>
                    {TYPE_ORDER.map((type) => (
                      <th key={type} className={`${t.th} text-right`}>
                        {TYPE_PLURALS[type]}
                      </th>
                    ))}
                    <th className={`${t.th} text-right`}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.byPeriod.map((p) => (
                    <tr key={p.period}>
                      <td className={`${t.td} whitespace-nowrap`}>{periodPointLabel(p.period, summary.interval)}</td>
                      {TYPE_ORDER.map((type) => (
                        <td key={type} className={`${t.td} text-right tabular-nums`}>
                          {p[type] || '—'}
                        </td>
                      ))}
                      <td className={`${t.td} text-right font-semibold tabular-nums`}>{p.documents}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {rows.length > 0 && (
            <>
              <p className={sectionTitle}>
                Por producto · {summary.warehouse ? `solo ${summary.warehouse.name}` : 'todos los almacenes (un traslado entra y sale)'}
              </p>
              {data.truncated && <p className='mb-2 text-[11px] font-semibold text-[#8A6836]'>La hoja muestra las primeras 10 000 filas: acota el período para ver el resto.</p>}
              <table className={t.table}>
                <thead>
                  <tr className={t.headRow}>
                    <th className={t.th}>Código</th>
                    <th className={t.th}>Producto</th>
                    <th className={`${t.th} text-right`}>Entradas</th>
                    <th className={`${t.th} text-right`}>Salidas</th>
                    <th className={`${t.th} text-right`}>Traslado entra</th>
                    <th className={`${t.th} text-right`}>Traslado sale</th>
                    <th className={`${t.th} text-right`}>Sobrante</th>
                    <th className={`${t.th} text-right`}>Faltante</th>
                    <th className={`${t.th} text-right`}>Neto</th>
                    <th className={t.th}>Und.</th>
                    <th className={`${t.th} text-right`}>Docs.</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.product.id}>
                      <td className={`${t.td} font-mono`}>{r.product.code}</td>
                      <td className={t.td}>{r.product.name}</td>
                      <td className={`${t.td} text-right tabular-nums`}>{signed(r.entries, '+')}</td>
                      <td className={`${t.td} text-right tabular-nums`}>{signed(r.exits, '−')}</td>
                      <td className={`${t.td} text-right tabular-nums`}>{signed(r.transfersIn, '+')}</td>
                      <td className={`${t.td} text-right tabular-nums`}>{signed(r.transfersOut, '−')}</td>
                      <td className={`${t.td} text-right tabular-nums`}>{signed(r.adjustmentsIn, '+')}</td>
                      <td className={`${t.td} text-right tabular-nums`}>{signed(r.adjustmentsOut, '−')}</td>
                      <td className={`${t.td} whitespace-nowrap text-right font-semibold tabular-nums`}>{net(r.net)}</td>
                      <td className={t.td}>{r.product.unitCode}</td>
                      <td className={`${t.td} text-right tabular-nums`}>{r.documents}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className='mt-2 text-right text-[10px] text-[#58695E]'>{rows.length} productos</p>
            </>
          )}
        </>
      )}
    </PrintSheet>
  )
}
