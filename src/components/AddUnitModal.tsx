import { useState } from 'react'
import { X } from 'lucide-react'
import { supabase, UserProfile } from '../supabase'
import { logAction } from '../utils/history'

interface Props {
  profile: UserProfile
  departmentId: string
  departmentName: string
  onClose: () => void
  onSaved: () => void
}

const PRESET_COLORS = [
  { name: 'Дерево (Поддон)', hex: '#f5ebe0' },
  { name: 'Голубой (Стеллаж)', hex: '#e0f2fe' },
  { name: 'Зелёный (Витрина)', hex: '#dcfce7' },
  { name: 'Жёлтый (Акция)', hex: '#fef9c3' },
  { name: 'Серый (Склад)', hex: '#e2e8f0' }
]

const PRESET_SIZES = [
  { label: 'Малый (75x75)', w: 75, h: 75 },
  { label: 'Стандарт (100x75)', w: 100, h: 75 },
  { label: 'Длинный стеллаж (150x75)', w: 150, h: 75 },
  { label: 'Большой стол (150x125)', w: 150, h: 125 }
]

export default function AddUnitModal({ profile, departmentId, departmentName, onClose, onSaved }: Props) {
  const [type, setType] = useState<'pallet' | 'rack' | 'table' | 'cell'>('pallet')
  const [label, setLabel] = useState('')
  const [color, setColor] = useState(PRESET_COLORS[0].hex)
  const [sizeIdx, setSizeIdx] = useState(1)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!label.trim()) return
    setLoading(true)

    const chosenSize = PRESET_SIZES[sizeIdx]

    const { error } = await supabase.from('storage_units').insert({
      company_id: profile.company_id,
      department_id: departmentId,
      type,
      label: label.trim(),
      x: 100,
      y: 100,
      w: chosenSize.w,
      h: chosenSize.h,
      color
    })

    if (!error) {
      await logAction(
        profile.company_id,
        profile.email,
        'add',
        `Добавлено место хранения "${label.trim()}" в отдел "${departmentName}"`
      )
      onSaved()
    }
    setLoading(false)
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }} onClick={onClose}>
      <div style={{ background: 'white', width: '100%', maxWidth: '400px', borderRadius: '18px', padding: '20px' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700' }}>Новое место хранения</h3>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>Тип конструкции</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {[
                { id: 'pallet', title: 'Поддон' },
                { id: 'rack', title: 'Стеллаж' },
                { id: 'table', title: 'Стол / Витрина' },
                { id: 'cell', title: 'Ячейка' }
              ].map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id as any)}
                  style={{
                    padding: '10px',
                    borderRadius: '10px',
                    border: type === item.id ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    background: type === item.id ? '#eff6ff' : 'white',
                    fontWeight: '600',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>Номер или название</label>
            <input
              type="text"
              required
              autoFocus
              placeholder="Например: №14, Ряд А-2, Стенд Плитка..."
              value={label}
              onChange={e => setLabel(e.target.value)}
              style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '15px', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>Размер на карте</label>
            <select
              value={sizeIdx}
              onChange={e => setSizeIdx(Number(e.target.value))}
              style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', background: 'white' }}
            >
              {PRESET_SIZES.map((s, idx) => (
                <option key={idx} value={idx}>{s.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>Цвет на карте</label>
            <div style={{ display: 'flex', gap: '10px' }}>
              {PRESET_COLORS.map(c => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: c.hex,
                    border: color === c.hex ? '3px solid #2563eb' : '1px solid #94a3b8',
                    cursor: 'pointer'
                  }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{ marginTop: '6px', padding: '14px', borderRadius: '12px', border: 'none', background: '#2563eb', color: 'white', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}
          >
            {loading ? 'Добавление...' : 'Добавить на карту'}
          </button>
        </form>
      </div>
    </div>
  )
}
