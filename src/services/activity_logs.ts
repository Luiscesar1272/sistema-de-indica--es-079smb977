import pb from '@/lib/pocketbase/client'

interface LogFilters {
  search?: string
  category?: string
  startDate?: string
  endDate?: string
}

export const logInvalidRoute = async (path: string, referrer: string) => {
  try {
    await pb.collection('activity_logs').create({
      action: 'invalid_route_access',
      category: 'system',
      details: { path, referrer },
      operator_id: pb.authStore.isValid ? pb.authStore.record?.id : null,
    })
  } catch (error) {
    console.error('Failed to log invalid route', error)
  }
}

export const getActivityLogs = (filters?: LogFilters) => {
  const conditions: string[] = []

  if (filters?.search) {
    const term = filters.search.replace(/"/g, '') // Evitar quebra da string
    conditions.push(`(action ~ "${term}" || operator_id.name ~ "${term}")`)
  }

  if (filters?.category && filters.category !== 'all') {
    conditions.push(`category = "${filters.category}"`)
  }

  if (filters?.startDate) {
    conditions.push(`created >= "${filters.startDate} 00:00:00"`)
  }

  if (filters?.endDate) {
    conditions.push(`created <= "${filters.endDate} 23:59:59"`)
  }

  return pb.collection('activity_logs').getFullList({
    sort: '-created',
    expand: 'operator_id',
    filter: conditions.length > 0 ? conditions.join(' && ') : undefined,
  })
}
