import { createClient } from '@supabase/supabase-js'

const projectId = 'qidhjkzwjppzanqncmcj'
const supabaseUrl = `https://${projectId}.supabase.co`
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_DFBXBb-pcAU9148MCSqqVg_SIrh5117'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export interface UserProfile {
  id: string
  company_id: string
  email: string
  full_name: string | null
  role: 'director' | 'seller'
  companies?: {
    name: string
  }
}

export const UserProfile = {} as any
