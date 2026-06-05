import pb from '@/lib/pocketbase/client'

export const getActivityLogs = () =>
  pb.collection('activity_logs').getFullList({ sort: '-created', expand: 'operator_id' })
