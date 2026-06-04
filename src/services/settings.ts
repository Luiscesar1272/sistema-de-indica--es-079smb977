import pb from '@/lib/pocketbase/client'
import { RecordModel } from 'pocketbase'

export const getSettings = async () => {
  try {
    const list = await pb.collection('settings').getFullList()
    if (list.length > 0) return list[0]
    return null
  } catch (e) {
    return null
  }
}

export const updateSettings = async (id: string, data: Partial<RecordModel>) => {
  return pb.collection('settings').update(id, data)
}
