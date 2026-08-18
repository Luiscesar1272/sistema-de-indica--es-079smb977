import pb from '@/lib/pocketbase/client'
import { RecordModel } from 'pocketbase'

export interface SettingsModel extends RecordModel {
  reward_type: 'fixed' | 'percentage'
  reward_amount: number
  reward_amount_bronze: number
  reward_amount_silver: number
  reward_amount_gold: number
  email_subject: string
  email_body: string
  welcome_email_subject: string
  welcome_email_body: string
  tier_upgrade_email_subject: string
  tier_upgrade_email_body: string
  churn_followup_subject: string
  churn_followup_body: string
}

export type SettingsInput = Partial<
  Pick<
    SettingsModel,
    | 'reward_type'
    | 'reward_amount'
    | 'reward_amount_bronze'
    | 'reward_amount_silver'
    | 'reward_amount_gold'
    | 'email_subject'
    | 'email_body'
    | 'welcome_email_subject'
    | 'welcome_email_body'
    | 'tier_upgrade_email_subject'
    | 'tier_upgrade_email_body'
    | 'churn_followup_subject'
    | 'churn_followup_body'
  >
>

export const getSettings = async (): Promise<SettingsModel | null> => {
  try {
    const list = await pb.collection('settings').getFullList<SettingsModel>()
    if (list.length > 0) return list[0]
    return null
  } catch (e) {
    return null
  }
}

export const updateSettings = async (id: string, data: SettingsInput) => {
  return pb.collection('settings').update(id, data)
}
