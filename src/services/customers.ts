import pb from '@/lib/pocketbase/client'
import { RecordModel } from 'pocketbase'

export const getCustomers = () => pb.collection('customers').getFullList({ sort: '-created' })

export const getCustomer = (id: string) => pb.collection('customers').getOne(id)

export const getCustomerByCode = async (code: string) => {
  return await pb.collection('customers').getFirstListItem(`referral_code="${code}"`)
}

export const createCustomer = (data: Partial<RecordModel>) => {
  const slug =
    data.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-') +
    '-' +
    Math.random().toString(36).substring(2, 6)
  return pb.collection('customers').create({
    ...data,
    referral_code: slug,
    total_rewards: 0,
    email_sent: false,
    invite_status: 'pending',
    status: 'pending',
  })
}

export const updateCustomer = (id: string, data: Partial<RecordModel>) =>
  pb.collection('customers').update(id, data)
export const deleteCustomer = (id: string) => pb.collection('customers').delete(id)

export const sendInvite = (id: string) =>
  pb.send(`/backend/v1/customers/${id}/send-invite`, { method: 'POST' })
