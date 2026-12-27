import { useState } from 'react'
import { Plus, Edit2, Trash2, FolderOpen, Settings } from 'lucide-react'
import { supabase, UserProfile } from '../supabase'
import { logAction } from '../utils/history'
import DepartmentMenuDrawer from './DepartmentMenuDrawer'

export interface Department {
  id: string
  company_id: string
  name: string
  sort_order: number
}

interface Props {
  profile: UserProfile
  departments: Department[]
  onSelectDepartment: (dept: Department) => void
  onRefresh: () => void
  onOpenModal: (modal: 'issue' | 'database' | 'history' | 'backup' | 'password') => void
  onLogout: () => void
}

export default function DepartmentsScreen({
  profile,
  departments,
  onSelectDepartment,
  onRefresh,
  onOpenModal,
  onLogout
}: Props) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)
  const [deptName, setDeptName] = useState('')
  const [targetDept, setTargetDept] = useState<Department | null>(null)
  const [loading, setLoading] = useState(false)

  const isDirector = profile.role === 'director'

  const openCreate = () => {
    setDeptName('')
    setTargetDept(null)
    setModalMode('create')
  }

  const openEdit = (dept: Department, e: React.MouseEvent) => {
    e.stopPropagation()
    setDeptName(dept.name)
    setTargetDept(dept)
    setModalMode('edit')
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!deptName.trim() || !isDirector) return
    setLoading(true)

    if (modalMode === 'create') {
      const { error } = await supabase.from('departments').insert({
        company_id: profile.company_id,
        name: deptName.trim(),
        sort_order: departments.length
      })
      if (!error) {
        await logAction(profile.company_id, profile.email, 'add', `Создан отдел: "${deptName.trim()}"`)
      }
    } else if (modalMode === 'edit' && targetDept) {
      const { error } = await supabase.from('departments').update({ name: deptName.trim() }).eq('id', targetDept.id)
      if (!error) {
        await logAction(profile.company_id, profile.email, 'edit', `Переименован отдел в "${deptName.trim()}"`)
      }
    }

    setModalMode(null)
    setLoading(false)
    onRefresh()
  }
  const handleDelete = async (dept: Department, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!isDirector) return
    if (!window.confirm(`Удалить отдел "${dept.name}" вместе со всеми стеллажами и товарами?`)) return

    const { error } = await supabase.from('departments').delete().eq('id', dept.id)
    if (!error) {
      await logAction(profile.company_id, profile.email, 'delete', `Удалён отдел: "${dept.name}"`)
      onRefresh()
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: 'white', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', position: 'sticky', top: 0, zIndex: 20 }}>
        <div>
          <div style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>{profile.companies?.name || 'Склад Навигатор'}</div>
          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>{isDirector ? '👑 Директор' : '👤 Продавец'} • {profile.email}</div>
        </div>
        <button onClick={() => setIsMenuOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '10px 14px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
          <Settings size={18} color="#2563eb" /> <span>Меню</span>
        </button>
      </div>

      <div style={{ padding: '20px', maxWidth: '800px', width: '100%', margin: '0 auto', boxSizing: 'border-box', flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#1e293b' }}>Выберите отдел или склад</h2>
          {isDirector && (
            <button onClick={openCreate} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '12px', padding: '10px 16px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
              <Plus size={18} /> Создать отдел
            </button>
          )}
        </div>

        {departments.length === 0 ? (
          <div style={{ background: 'white', borderRadius: '16px', padding: '40px 20px', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1' }}>
            <FolderOpen size={48} color="#94a3b8" style={{ marginBottom: '12px' }} />
            <div style={{ fontSize: '16px', fontWeight: '600', color: '#334155' }}>Отделы ещё не созданы</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
            {departments.map((dept) => (
              <div key={dept.id} onClick={() => onSelectDepartment(dept)} style={{ background: 'white', borderRadius: '16px', padding: '20px', boxShadow: '0 4px 12px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FolderOpen size={22} color="#2563eb" />
                  </div>
                  <div>
                    <div style={{ fontSize: '17px', fontWeight: '700', color: '#0f172a' }}>{dept.name}</div>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Открыть карту →</div>
                  </div>
                </div>
                {isDirector && (
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={(e) => openEdit(dept, e)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer' }}><Edit2 size={16} /></button>
                    <button onClick={(e) => handleDelete(dept, e)} style={{ background: '#fef2f2', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer', color: '#dc2626' }}><Trash2 size={16} /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {modalMode && isDirector && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={() => setModalMode(null)}>
          <div style={{ background: 'white', width: '100%', maxWidth: '380px', borderRadius: '16px', padding: '24px' }} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 16px', fontSize: '18px', fontWeight: '700' }}>{modalMode === 'create' ? 'Новый отдел' : 'Переименовать отдел'}</h3>
            <form onSubmit={handleSave}>
              <input type="text" autoFocus required placeholder="Название отдела..." value={deptName} onChange={e => setDeptName(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '15px', boxSizing: 'border-box', marginBottom: '16px' }} />
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setModalMode(null)} style={{ padding: '10px 16px', borderRadius: '10px', border: 'none', background: '#f1f5f9', fontWeight: '600', cursor: 'pointer' }}>Отмена</button>
                <button type="submit" disabled={loading} style={{ padding: '10px 16px', borderRadius: '10px', border: 'none', background: '#2563eb', color: 'white', fontWeight: '600', cursor: 'pointer' }}>Сохранить</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DepartmentMenuDrawer isOpen={isMenuOpen} isDirector={isDirector} onClose={() => setIsMenuOpen(false)} onOpenModal={onOpenModal} onLogout={onLogout} />
    </div>
  )
}

export const Department = {} as any
