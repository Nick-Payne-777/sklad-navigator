import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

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