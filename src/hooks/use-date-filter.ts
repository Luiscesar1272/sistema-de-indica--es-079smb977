import { useState, useCallback } from 'react'
import { startOfMonth, subMonths, parseISO, startOfDay, endOfDay } from 'date-fns'

export function useDateFilter() {
  const [dateFilter, setDateFilter] = useState('all')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')

  const isDateInRange = useCallback(
    (dateStr: string) => {
      if (dateFilter === 'all') return true
      if (!dateStr) return false

      const d = new Date(dateStr)
      const now = new Date()

      if (dateFilter === 'current_month') {
        return d >= startOfMonth(now)
      }
      if (dateFilter === 'last_3_months') {
        return d >= subMonths(now, 3)
      }
      if (dateFilter === 'custom') {
        if (customStartDate && d < startOfDay(parseISO(customStartDate))) return false
        if (customEndDate && d > endOfDay(parseISO(customEndDate))) return false
        return true
      }
      return true
    },
    [dateFilter, customStartDate, customEndDate],
  )

  return {
    dateFilter,
    setDateFilter,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    isDateInRange,
  }
}
