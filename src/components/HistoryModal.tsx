import { useState, useEffect } from 'react'
import { X, History } from 'lucide-react'
import { supabase, UserProfile } from '../supabase'

interface Props {
  profile: UserProfile
  onClose: () => void
}

export default function HistoryModal({ profile, onClose }: Props) {
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('history_logs')
      .select('*')
      .eq('company_id', profile.company_id)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(({ data }) => {
        if (data) setLogs(data)
        setLoading(false)
      })
  }, [profile.company_id])

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }} onClick={onClose}>
      <div style={{ background: 'white', width: '100%', maxWidth: '580px', maxHeight: '85vh', borderRadius: '20px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px', fontWeight: '800' }}>
            <History size={20} color="#2563eb" /> История изменений
          </div>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '34px', height: '34px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', color: '#64748b', padding: '30px' }}>Загрузка истории...</div>
          ) : logs.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#64748b', padding: '30px' }}>Записей пока нет</div>
          ) : (
            logs.map(log => (
              <div key={log.id} style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a', marginBottom: '4px' }}>{log.description}</div>
                <div style={{ fontSize: '12px', color: '#64748b', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{log.user_email}</span>
                  <span>{new Date(log.created_at).toLocaleString('ru-RU')}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
