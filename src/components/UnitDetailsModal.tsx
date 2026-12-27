import { useState, useEffect } from 'react'
import { X, Plus, Trash2, ArrowRightLeft, Package } from 'lucide-react'
import { supabase, UserProfile } from '../supabase'
import type { StorageUnit, UnitItem } from './DepartmentMapView'
import { logAction } from '../utils/history'

interface CatalogItem {
  id: string
  name: string
  barcode: string | null
  size: string | null
  unit: string
  total_stock: number
}

interface Props {
  profile: UserProfile
  unit: StorageUnit
  onClose: () => void
  onUpdated: () => void
}

export default function UnitDetailsModal({ profile, unit, onClose, onUpdated }: Props) {
  const [items, setItems] = useState<UnitItem[]>([])
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [allUnits, setAllUnits] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const [isAdding, setIsAdding] = useState(false)
  const [selectedCatalogId, setSelectedCatalogId] = useState('')
  const [name, setName] = useState('')
  const [barcode, setBarcode] = useState('')
  const [size, setSize] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [itemUnit, setItemUnit] = useState('шт.')
  const [isSample, setIsSample] = useState(false)

  const [movingItem, setMovingItem] = useState<UnitItem | null>(null)
  const [targetUnitId, setTargetUnitId] = useState('')

  const isDirector = profile.role === 'director'

  useEffect(() => {
    loadData()
  }, [unit.id])

  const loadData = async () => {
    setLoading(true)
    const { data: uItems } = await supabase.from('unit_items').select('*').eq('storage_unit_id', unit.id)
    const { data: catData } = await supabase.from('catalog_items').select('*').eq('company_id', profile.company_id).order('name')
    const { data: unitsData } = await supabase.from('storage_units').select('id, label, type, departments(name)').eq('company_id', profile.company_id)

    if (uItems) setItems(uItems as UnitItem[])
    if (catData) setCatalog(catData as CatalogItem[])
    if (unitsData) setAllUnits(unitsData)
    setLoading(false)
  }

  const handleSelectFromCatalog = (catId: string) => {
    setSelectedCatalogId(catId)
    const found = catalog.find(c => c.id === catId)
    if (found) {
      setName(found.name)
      setBarcode(found.barcode || '')
      setSize(found.size || '')
      setItemUnit(found.unit || 'шт.')
    }
  }

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    const qtyNum = parseFloat(quantity) || 0
    const { error } = await supabase.from('unit_items').insert({
      company_id: profile.company_id,
      storage_unit_id: unit.id,
      catalog_item_id: selectedCatalogId || null,
      name: name.trim(),
      barcode: barcode.trim() || null,
      size: size.trim() || null,
      quantity: qtyNum,
      unit: itemUnit.trim() || 'шт.',
      is_sample: isSample
    })

    if (!error) {
      await logAction(
        profile.company_id,
        profile.email,
        'add',
        `Добавлено "${name.trim()}" (${qtyNum} ${itemUnit}) на "${unit.label}"`
      )
      setIsAdding(false)
      setName('')
      setBarcode('')
      setSize('')
      setQuantity('1')
      setIsSample(false)
      setSelectedCatalogId('')
      loadData()
      onUpdated()
    }
  }

  const handleDeleteItem = async (item: UnitItem) => {
    if (!window.confirm(`Убрать "${item.name}" с этого места?`)) return
    await supabase.from('unit_items').delete().eq('id', item.id)
    await logAction(profile.company_id, profile.email, 'delete', `Удалено "${item.name}" с "${unit.label}"`)
    loadData()
    onUpdated()
  }

  const handleMoveItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!movingItem || !targetUnitId || targetUnitId === unit.id) return

    const targetObj = allUnits.find(u => u.id === targetUnitId)
    const { error } = await supabase
      .from('unit_items')
      .update({ storage_unit_id: targetUnitId })
      .eq('id', movingItem.id)

    if (!error) {
      await logAction(
        profile.company_id,
        profile.email,
        'move',
        `Перенесено "${movingItem.name}" (${movingItem.quantity} ${movingItem.unit}) с "${unit.label}" на "${targetObj?.label || 'другое место'}"`
      )
      setMovingItem(null)
      setTargetUnitId('')
      loadData()
      onUpdated()
    }
  }
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={onClose}>
      <div style={{ background: 'white', width: '100%', maxWidth: '600px', borderTopLeftRadius: '22px', borderTopRightRadius: '22px', padding: '20px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid #e2e8f0' }}>
          <div>
            <div style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Карточка места хранения</div>
            <h3 style={{ margin: '2px 0 0', fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>{unit.label}</h3>
          </div>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '36px', height: '36px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ overflowY: 'auto', flex: 1, padding: '16px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', color: '#64748b', padding: '20px' }}>Загрузка содержимого...</div>
          ) : items.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#64748b', padding: '30px 10px' }}>
              <Package size={40} color="#cbd5e1" style={{ marginBottom: '8px' }} />
              <div>Здесь пока пусто</div>
            </div>
          ) : (
            items.map(item => (
              <div key={item.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '16px', color: '#0f172a' }}>
                      {item.name}
                      {item.is_sample && (
                        <span style={{ background: '#fef08a', color: '#854d0e', fontSize: '11px', fontWeight: '800', padding: '2px 6px', borderRadius: '6px', marginLeft: '8px' }}>
                          ОБРАЗЕЦ
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                      Размер: {item.size || '—'} • ШК: {item.barcode || '—'}
                    </div>
                  </div>
                  <div style={{ background: '#eff6ff', color: '#1d4ed8', padding: '4px 10px', borderRadius: '8px', fontWeight: '800', fontSize: '14px', whiteSpace: 'nowrap' }}>
                    {item.quantity} {item.unit}
                  </div>
                </div>

                {isDirector && (
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' }}>
                    <button
                      onClick={() => { setMovingItem(item); setTargetUnitId('') }}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white', fontSize: '13px', fontWeight: '600', cursor: 'pointer', color: '#334155' }}
                    >
                      <ArrowRightLeft size={14} /> Перенести
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item)}
                      style={{ padding: '8px 12px', borderRadius: '8px', border: 'none', background: '#fef2f2', color: '#dc2626', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}

          {movingItem && (
            <form onSubmit={handleMoveItem} style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '14px', padding: '14px' }}>
              <div style={{ fontSize: '14px', fontWeight: '700', marginBottom: '8px', color: '#92400e' }}>
                Перенести «{movingItem.name}» на:
              </div>
              <select
                required
                value={targetUnitId}
                onChange={e => setTargetUnitId(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #fcd34d', marginBottom: '10px', background: 'white' }}
              >
                <option value="">-- Выберите место назначения --</option>
                {allUnits.filter(u => u.id !== unit.id).map(u => (
                  <option key={u.id} value={u.id}>
                    {u.departments?.name ? `[${u.departments.name}] ` : ''}{u.label}
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={() => setMovingItem(null)} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', background: '#e2e8f0', fontWeight: '600' }}>Отмена</button>
                <button type="submit" style={{ flex: 1, padding: '8px', borderRadius: '8px', border: 'none', background: '#d97706', color: 'white', fontWeight: '700' }}>Подтвердить перенос</button>
              </div>
            </form>
          )}

          {isAdding && (
            <form onSubmit={handleAddItem} style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '14px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontSize: '15px', fontWeight: '700', color: '#0369a1' }}>Добавить позицию</div>
              {catalog.length > 0 && (
                <select value={selectedCatalogId} onChange={e => handleSelectFromCatalog(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #7dd3fc', background: 'white' }}>
                  <option value="">-- Выбрать из базы данных (или вбить ниже) --</option>
                  {catalog.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.total_stock} {c.unit})</option>
                  ))}
                </select>
              )}
              <input type="text" required placeholder="Название товара" value={name} onChange={e => setName(e.target.value)} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <div style={{ display: 'flex', gap: '8px' }}>
                <input type="text" placeholder="Размер (напр. 60x60)" value={size} onChange={e => setSize(e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <input type="text" placeholder="Штрих-код" value={barcode} onChange={e => setBarcode(e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input type="number" step="any" required placeholder="Кол-во" value={quantity} onChange={e => setQuantity(e.target.value)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <input type="text" required placeholder="Ед. (м², шт, уп)" value={itemUnit} onChange={e => setItemUnit(e.target.value)} style={{ width: '110px', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                <input type="checkbox" checked={isSample} onChange={e => setIsSample(e.target.checked)} style={{ width: '18px', height: '18px' }} />
                Это выставочный образец
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={() => setIsAdding(false)} style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#e2e8f0', fontWeight: '600' }}>Отмена</button>
                <button type="submit" style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: '#0284c7', color: 'white', fontWeight: '700' }}>Сохранить</button>
              </div>
            </form>
          )}
        </div>

        {isDirector && !isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            style={{ marginTop: '10px', width: '100%', padding: '14px', borderRadius: '12px', border: 'none', background: '#2563eb', color: 'white', fontSize: '15px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
          >
            <Plus size={18} /> Добавить товар на это место
          </button>
        )}
      </div>
    </div>
  )
}
