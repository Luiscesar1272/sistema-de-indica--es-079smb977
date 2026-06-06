import pb from '@/lib/pocketbase/client'
import { RecordModel } from 'pocketbase'

export const getReferrals = () =>
  pb.collection('referrals').getFullList({ expand: 'referrer_id', sort: '-created' })

export const getReferralsByCustomer = (customerId: string) =>
  pb
    .collection('referrals')
    .getFullList({ filter: `referrer_id="${customerId}"`, sort: '-created' })

export const createReferral = (data: Partial<RecordModel>) =>
  pb.collection('referrals').create(data)

export const updateReferralStatus = (id: string, status: string, conversion_value?: number) => {
  const data: any = { status }
  if (conversion_value !== undefined) data.conversion_value = conversion_value
  return pb.collection('referrals').update(id, data)
}

export const updateReferralCommissionStatus = (id: string, commission_status: string) => {
  return pb.collection('referrals').update(id, { commission_status })
}

export const deleteReferral = (id: string) => pb.collection('referrals').delete(id)
