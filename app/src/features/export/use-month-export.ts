import { useMutation, useQueryClient } from '@tanstack/react-query'
import { budgetQueryOptions, envelopeGroupsQueryOptions } from '@/features/budget/api'
import type { Space } from '@/features/space/api'
import { installmentsQueryOptions, transactionsQueryOptions } from '@/features/transactions/api'
import { addMonths, todayCl, type Month } from '@/lib/month'
import { buildMonthWorkbook, workbookFileName, type MonthData } from './month-workbook'
import { downloadWorkbook } from './write-xlsx'

/** Descarga el Excel del mes del espacio (Finan-044). Todo se arma en el dispositivo. */
export function useMonthExport(space: Space) {
  const queryClient = useQueryClient()

  const load = async (month: Month): Promise<MonthData> => {
    const [transactions, installments, budget] = await Promise.all([
      queryClient.fetchQuery(transactionsQueryOptions(space.id, { month, limit: 1000 })),
      queryClient.fetchQuery(installmentsQueryOptions(space.id, month)),
      queryClient.fetchQuery(budgetQueryOptions(space.id, month)),
    ])
    return { transactions, installments, budget }
  }

  return useMutation({
    mutationFn: async (month: Month) => {
      const [current, previous, groups] = await Promise.all([
        load(month),
        load(addMonths(month, -1)),
        queryClient.fetchQuery(envelopeGroupsQueryOptions(space.id)),
      ])
      const sheets = buildMonthWorkbook({
        spaceName: space.name,
        shared: space.kind === 'shared',
        month,
        current,
        previous,
        groups,
        today: todayCl(),
      })
      await downloadWorkbook(sheets, workbookFileName(space.name, month))
    },
  })
}
