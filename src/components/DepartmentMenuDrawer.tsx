import { Settings, PackageMinus, Database, History, Save, KeyRound, LogOut, X } from 'lucide-react'

interface Props {
  isOpen: boolean
  isDirector: boolean
  onClose: () => void
  onOpenModal: (modal: 'issue' | 'database' | 'history' | 'backup' | 'password') => void
  onLogout: () => void
}

export default function DepartmentMenuDrawer({ isOpen, isDirector, onClose, onOpenModal, onLogout }: Props) {
  if (!isOpen) return null

  const btnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px',
    borderRadius: '12px',
    border: 'none',
    background: '#f8fafc',
    color: '#1e293b',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    textAlign: 'left',
    width: '100%'
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 200, display: 'flex', justifyContent: 'flex-end' }} onClick={onClose}>
      <div style={{ background: 'white', width: '280px', height: '100%', padding: '20px', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '16px', borderBottom: '1px solid #e2e8f0' }}>
          <span style={{ fontSize: '18px', fontWeight: '700', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings size={18} color="#2563eb" /> Управление
          </span>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '34px', height: '34px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px', flex: 1 }}>
          <button onClick={() => { onClose(); onOpenModal('issue') }} style={{ ...btnStyle, background: '#eff6ff', color: '#1d4ed8' }}>
            <PackageMinus size={20} /> Выдача товара
          </button>

          <button onClick={() => { onClose(); onOpenModal('database') }} style={btnStyle}>
            <Database size={20} color="#2563eb" /> База данных
          </button>

          <button onClick={() => { onClose(); onOpenModal('history') }} style={btnStyle}>
            <History size={20} color="#2563eb" /> История изменений
          </button>

          {isDirector && (
            <button onClick={() => { onClose(); onOpenModal('backup') }} style={btnStyle}>
              <Save size={20} color="#2563eb" /> Бэкап
            </button>
          )}

          <button onClick={() => { onClose(); onOpenModal('password') }} style={btnStyle}>
            <KeyRound size={20} color="#2563eb" /> Сменить пароль
          </button>

          <button onClick={onLogout} style={{ ...btnStyle, background: '#fef2f2', color: '#dc2626', marginTop: 'auto' }}>
            <LogOut size={20} /> Выйти из аккаунта
          </button>
        </div>
      </div>
    </div>
  )
}
