import { supabase } from '../supabase'

export async function logAction(
  companyId: string,
  userEmail: string,
  actionType: 'move' | 'issue' | 'add' | 'edit' | 'delete' | 'import' | 'backup',
  description: string
) {
  await supabase.from('history_logs').insert({
    company_id: companyId,
    user_email: userEmail,
    action_type: actionType,
    description
  })
}
