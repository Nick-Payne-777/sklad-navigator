import { createClient } from '@supabase/supabase-js'

const projectId = 'qidhjkzwjppzanqncmcj'
const supabaseUrl = `https://${projectId}.supabase.co`
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFpZGhqa3p3anBwemFucW5jbWNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzOTc3NzQsImV4cCI6MjExMzk3Mzc3NH0.0GbEA6ZedPjcq2BjqxVt3SV-oj5FwmQ8W36We1Rf46U'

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
