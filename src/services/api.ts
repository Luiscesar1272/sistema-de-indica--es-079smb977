import pb from '@/lib/pocketbase/client'

export const getCustomers = () => pb.collection('customers').getFullList({ sort: '-created' })
export const createCustomer = (data: any) => pb.collection('customers').create(data)

export const getReferrals = () =>
  pb.collection('referrals').getFullList({ sort: '-created', expand: 'referrer_id' })
export const updateReferral = (id: string, data: any) => pb.collection('referrals').update(id, data)
export const createReferral = (data: any) => pb.collection('referrals').create(data)

export const getSettings = async () => {
  const records = await pb.collection('settings').getFullList()
  return records[0]
}
export const updateSettings = (id: string, data: any) => pb.collection('settings').update(id, data)

export const getPublicReferralInfo = (code: string) =>
  pb.send(`/backend/v1/referral-info/${code}`, { method: 'GET' })
export const getCustomerPanelInfo = (code: string) =>
  pb.send(`/backend/v1/customer-panel/${code}`, { method: 'GET' })
