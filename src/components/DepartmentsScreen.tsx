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

export interface StorageUnit {
  id: string
  company_id: string
  department_id: string
  type: 'pallet' | 'rack' | 'table' | 'cell'
  label: string
  x: number
  y: number
  w: number
  h: number
  rotation: number
  color: string
}

export interface UnitItem {
  id: string
  company_id: string
  storage_unit_id: string
  catalog_item_id: string | null
  name: string
  barcode: string | null
  size: string | null
  quantity: number
  unit: string
  is_sample: boolean
}

interface Props {
  profile: UserProfile
  department: Department
  onBack: () => void
  onOpenScanner: (onDetected: (code: string) => void) => void
  onSelectUnit: (unit: StorageUnit) => void
  onOpenAddUnitModal: () => void
  refreshTrigger: number
}

export default function DepartmentMapView({
  profile,
  department,
  onBack,
  onOpenScanner,
  onSelectUnit,
  onOpenAddUnitModal,
  refreshTrigger
}: Props) {
  const [units, setUnits] = useState<StorageUnit[]>([])
  const [allItems, setAllItems] = useState<UnitItem[]>([])
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [highlightedUnitId, setHighlightedUnitId] = useState<string | null>(null)
  const [isEditor, setIsEditor] = useState(false)

  // Состояния для перетаскивания без багов
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const dragStartMouse = useRef({ x: 0, y: 0 })
  const dragStartUnit = useRef({ x: 0, y: 0 })
  const hasMoved = useRef(false)

  const isDirector = profile.role === 'director'

  useEffect(() => {
    loadMapData()
  }, [department.id, refreshTrigger])

  const loadMapData = async () => {
    setLoading(true)
    const { data: uData } = await supabase
      .from('storage_units')
      .select('*')
      .eq('department_id', department.id)

    const { data: iData } = await supabase
      .from('unit_items')
      .select('*')
      .eq('company_id', profile.company_id)

    if (uData) setUnits(uData as StorageUnit[])
    if (iData) setAllItems(iData as UnitItem[])
    setLoading(false)
  }

  // Поиск по товарам в этом отделе
  const deptUnitIds = new Set(units.map(u => u.id))
  const foundItems = search.trim() === '' ? [] : allItems.filter(item =>
    deptUnitIds.has(item.storage_unit_id) && (
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.barcode && item.barcode.includes(search)) ||
      (item.size && item.size.toLowerCase().includes(search.toLowerCase()))
    )
  )

  const handleFocusUnit = (unitId: string) => {
    setHighlightedUnitId(unitId)
    setSearch('')
    setTimeout(() => setHighlightedUnitId(null), 10000)
  }

  // Начало перетаскивания объекта в режиме редактора
  const handlePointerDown = (e: React.PointerEvent, unit: StorageUnit) => {
    if (!isEditor || !isDirector) return
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)

    setDraggingId(unit.id)
    dragStartMouse.current = { x: e.clientX, y: e.clientY }
    dragStartUnit.current = { x: unit.x, y: unit.y }
    hasMoved.current = false
  }

  // Движение с привязкой к сетке 25px
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingId) return
    const dx = e.clientX - dragStartMouse.current.x
    const dy = e.clientY - dragStartMouse.current.y

    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      hasMoved.current = true
    }

    const GRID = 25
    const nextX = Math.max(0, Math.round((dragStartUnit.current.x + dx) / GRID) * GRID)
    const nextY = Math.max(0, Math.round((dragStartUnit.current.y + dy) / GRID) * GRID)

    setUnits(prev => prev.map(u => (u.id === draggingId ? { ...u, x: nextX, y: nextY } : u)))
  }
  const handlePointerUp = async (e: React.PointerEvent) => {
    if (!draggingId) return
    try {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    } catch {}

    const movedUnit = units.find(u => u.id === draggingId)
    setDraggingId(null)

    if (movedUnit && hasMoved.current) {
      await supabase
        .from('storage_units')
        .update({ x: movedUnit.x, y: movedUnit.y })
        .eq('id', movedUnit.id)

      await logAction(
        profile.company_id,
        profile.email,
        'move',
        `Перемещено место хранения "${movedUnit.label}" в отделе "${department.name}"`
      )
    }
  }

  const handleDeleteUnit = async (unit: StorageUnit, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!window.confirm(`Удалить "${unit.label}" со всеми товарами внутри?`)) return
    await supabase.from('storage_units').delete().eq('id', unit.id)
    await logAction(profile.company_id, profile.email, 'delete', `Удалено место "${unit.label}" (${department.name})`)
    loadMapData()
  }

  const getTypeBadge = (type: StorageUnit['type']) => {
    switch (type) {
      case 'pallet': return 'Поддон'
      case 'rack': return 'Стеллаж'
      case 'table': return 'Стол'
      case 'cell': return 'Ячейка'
    }
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#f1f5f9', userSelect: 'none' }}>
      <div style={{ background: 'white', padding: '12px 16px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', zIndex: 20, position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f1f5f9', border: 'none', borderRadius: '10px', padding: '8px 12px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', color: '#1e293b' }}>
            <ArrowLeft size={18} /> Отделы
          </button>
          <div style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Layers size={18} color="#2563eb" /> {department.name}
          </div>
          <div style={{ width: '70px' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '10px 14px', gap: '8px' }}>
          <Search size={18} color="#64748b" />
          <input
            type="text"
            placeholder="Поиск по названию, размеру или штрих-коду..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '15px' }}
          />
          {search && (
            <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
              <X size={18} color="#64748b" />
            </button>
          )}
        </div>

        {search.trim() !== '' && (
          <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', boxShadow: '0 10px 25px rgba(0,0,0,0.12)', maxHeight: '50vh', overflowY: 'auto', zIndex: 50, borderTop: '1px solid #e2e8f0' }}>
            {foundItems.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>В этом отделе товар не найден</div>
            ) : (
              foundItems.map(item => {
                const parentUnit = units.find(u => u.id === item.storage_unit_id)
                return (
                  <div
                    key={item.id}
                    onClick={() => parentUnit && handleFocusUnit(parentUnit.id)}
                    style={{ padding: '14px 16px', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <div>
                      <div style={{ fontWeight: '700', fontSize: '15px', color: '#0f172a' }}>
                        {item.name} {item.is_sample && <span style={{ background: '#fef08a', color: '#854d0e', fontSize: '11px', padding: '2px 6px', borderRadius: '4px', marginLeft: '6px' }}>ОБРАЗЕЦ</span>}
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                        📍 {parentUnit ? `${getTypeBadge(parentUnit.type)} «${parentUnit.label}»` : 'Неизвестно'} • ШК: {item.barcode || '—'}
                      </div>
                    </div>
                    <div style={{ background: '#eff6ff', color: '#1d4ed8', padding: '4px 10px', borderRadius: '8px', fontWeight: '700', fontSize: '13px' }}>
                      {item.quantity} {item.unit}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}
      </div>

      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', background: '#e2e8f0' }}>
        <TransformWrapper
          initialScale={1}
          minScale={0.4}
          maxScale={3}
          doubleClick={{ disabled: true }}
          panning={{ disabled: isEditor && draggingId !== null }}
        >
          <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }}>
            <div style={{
              position: 'relative',
              width: '2000px',
              height: '2000px',
              backgroundColor: '#f8fafc',
              backgroundImage: 'linear-gradient(#e2e8f0 1px, transparent 1px), linear-gradient(90deg, #e2e8f0 1px, transparent 1px)',
              backgroundSize: '25px 25px'
            }}>
              {loading ? (
                <div style={{ position: 'absolute', top: '200px', left: '150px', color: '#64748b' }}>Загрузка карты...</div>
              ) : units.length === 0 ? (
                <div style={{ position: 'absolute', top: '200px', left: '80px', color: '#64748b', fontSize: '15px' }}>
                  Карта пуста. {isDirector ? 'Нажмите Редактор карты внизу, чтобы добавить места хранения.' : ''}
                </div>
              ) : (
                units.map(unit => {
                  const unitItemsCount = allItems.filter(i => i.storage_unit_id === unit.id).length
                  const isHighlighted = highlightedUnitId === unit.id
                  const isBeingDragged = draggingId === unit.id

                  return (
                    <div
                      key={unit.id}
                      onPointerDown={(e) => handlePointerDown(e, unit)}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onClick={() => { if (!isEditor && !hasMoved.current) onSelectUnit(unit) }}
                      style={{
                        position: 'absolute',
                        left: unit.x,
                        top: unit.y,
                        width: unit.w,
                        height: unit.h,
                        backgroundColor: isHighlighted ? '#fef08a' : (unit.color || '#ffffff'),
                        borderRadius: unit.type === 'cell' ? '6px' : '12px',
                        border: isHighlighted ? '3px solid #eab308' : (isBeingDragged ? '2px solid #2563eb' : '2px solid #94a3b8'),
                        boxShadow: isHighlighted ? '0 0 25px rgba(234, 179, 8, 0.7)' : '0 4px 10px rgba(0,0,0,0.08)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '4px',
                        boxSizing: 'border-box',
                        cursor: isEditor ? 'grab' : 'pointer',
                        zIndex: isHighlighted ? 50 : (isBeingDragged ? 40 : 1)
                      }}
                    >
                      <div style={{ fontSize: '10px', textTransform: 'uppercase', color: '#475569', fontWeight: '700' }}>
                        {getTypeBadge(unit.type)}
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a', textAlign: 'center', lineHeight: '1.1', wordBreak: 'break-word' }}>
                        {unit.label}
                      </div>
                      {unitItemsCount > 0 && (
                        <div style={{ fontSize: '10px', background: 'rgba(15, 23, 42, 0.1)', padding: '1px 6px', borderRadius: '10px', marginTop: '3px', fontWeight: '700' }}>
                          {unitItemsCount} поз.
                        </div>
                      )}

                      {isEditor && isDirector && (
                        <button
                          onClick={(e) => handleDeleteUnit(unit, e)}
                          style={{ position: 'absolute', top: '-10px', right: '-10px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.2)' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </TransformComponent>
        </TransformWrapper>
      </div>

      {!isEditor ? (
        <div style={{ padding: '14px 16px', background: 'white', display: 'flex', gap: '12px', boxShadow: '0 -2px 10px rgba(0,0,0,0.05)', zIndex: 20 }}>
          <button
            onClick={() => onOpenScanner((code) => setSearch(code))}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', borderRadius: '12px', border: 'none', background: '#f1f5f9', color: '#0f172a', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}
          >
            <ScanLine size={20} color="#2563eb" /> Сканировать
          </button>

          {isDirector && (
            <button
              onClick={() => setIsEditor(true)}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px', borderRadius: '12px', border: 'none', background: '#2563eb', color: 'white', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}
            >
              <Edit2 size={18} /> Редактор карты
            </button>
          )}
        </div>
      ) : (
        <div style={{ padding: '14px 16px', background: '#0f172a', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 20 }}>
          <span style={{ fontSize: '13px', fontWeight: '600', color: '#94a3b8' }}>Тяните объекты по сетке</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={onOpenAddUnitModal}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#10b981', color: 'white', border: 'none', borderRadius: '10px', padding: '10px 14px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}
            >
              <Plus size={18} /> Добавить место
            </button>
            <button
              onClick={() => setIsEditor(false)}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '10px', padding: '10px 14px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}
            >
              <Check size={18} /> Готово
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export const Department = {} as any
export const StorageUnit = {} as any
export const UnitItem = {} as any
