import pb from '@/lib/pocketbase/client'
import { RecordModel } from 'pocketbase'

export const getReferrals = () =>
  pb.collection('referrals').getFullList({ expand: 'referrer_id', sort: '-created' })

export const getReferralsByCustomer = (customerId: string) =>
  pb
    .collection('referrals')
    .getFullList({ filter: `referrer_id="${customerId}"`, sort: '-created' })

// Public route for the partner portal (partner has no PocketBase auth).
export const getPartnerReferrals = (code: string) =>
  pb.send(`/backend/v1/partner/${code}/referrals`, { method: 'GET' })

export const createReferral = (data: Partial<RecordModel>) =>
  pb.collection('referrals').create(data)

export const updateReferralStatus = (id: string, status: string, conversion_value?: number) => {
  const data: any = { status }
  if (conversion_value !== undefined) data.conversion_value = conversion_value
  return pb.collection('referrals').update(id, data)
}

export const updateReferralCommissionStatus = async (
  id: string,
  commission_status: string,
  receiptFile?: File,
  receiptUrl?: string,
) => {
  const formData = new FormData()
  formData.append('commission_status', commission_status)
  if (receiptFile) formData.append('receipt_file', receiptFile)
  if (receiptUrl) formData.append('receipt_url', receiptUrl)

  const result = await pb.collection('referrals').update(id, formData)

  try {
    await pb.collection('activity_logs').create({
      action: commission_status === 'paid' ? 'Comissão Paga' : 'Comissão Pendente',
      category: 'system',
      details: {
        referral_id: id,
        new_status: commission_status,
      },
      operator_id: pb.authStore.record?.id,
    })
  } catch (e) {
    console.error('Activity log error:', e)
  }

  return result
}

export const deleteReferral = (id: string) => pb.collection('referrals').delete(id)
