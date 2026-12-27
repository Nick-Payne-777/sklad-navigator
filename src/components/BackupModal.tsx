import { useState } from 'react'
import { X, Save, Download } from 'lucide-react'
import { supabase, UserProfile } from '../supabase'
import { logAction } from '../utils/history'

interface Props {
  profile: UserProfile
  onClose: () => void
}

export default function BackupModal({ profile, onClose }: Props) {
  const [downloading, setDownloading] = useState(false)

  const handleDownloadBackup = async () => {
    setDownloading(true)
    const cid = profile.company_id

    const [depts, units, items, catalog] = await Promise.all([
      supabase.from('departments').select('*').eq('company_id', cid),
      supabase.from('storage_units').select('*').eq('company_id', cid),
      supabase.from('unit_items').select('*').eq('company_id', cid),
      supabase.from('catalog_items').select('*').eq('company_id', cid)
    ])

    const backupPayload = {
      exported_at: new Date().toISOString(),
      company_id: cid,
      departments: depts.data || [],
      storage_units: units.data || [],
      unit_items: items.data || [],
      catalog_items: catalog.data || []
    }

    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `sklad-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)

    await logAction(cid, profile.email, 'backup', 'Создана и скачана резервная копия склада')
    setDownloading(false)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }} onClick={onClose}>
      <div style={{ background: 'white', width: '100%', maxWidth: '400px', borderRadius: '20px', padding: '24px' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px', fontWeight: '800' }}>
            <Save size={20} color="#2563eb" /> Резервная копия
          </div>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>

        <p style={{ fontSize: '14px', color: '#475569', lineHeight: '1.5', marginBottom: '20px' }}>
          Вы можете в любой момент сохранить полную копию всех отделов, карт, поддонов и остатков товаров в файл на ваше устройство.
        </p>

        <button
          onClick={handleDownloadBackup}
          disabled={downloading}
          style={{ width: '100%', padding: '14px', borderRadius: '12px', border: 'none', background: '#2563eb', color: 'white', fontSize: '15px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
        >
          <Download size={18} /> {downloading ? 'Формирование файла...' : 'Скачать бэкап (.json)'}
        </button>
      </div>
    </div>
  )
}
