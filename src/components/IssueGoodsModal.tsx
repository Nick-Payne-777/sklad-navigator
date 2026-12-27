import { useState, useEffect } from 'react'
import { X, PackageMinus, Search, CheckCircle2 } from 'lucide-react'
import { supabase, UserProfile } from '../supabase'
import { logAction } from '../utils/history'

interface Props {
  profile: UserProfile
  onClose: () => void
  onIssued: () => void
}

export default function IssueGoodsModal({ profile, onClose, onIssued }: Props) {
  const [catalog, setCatalog] = useState<any[]>([])
  const [unitItems, setUnitItems] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null)
  const [deductions, setDeductions] = useState<Record<string, string>>({})
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    loadAllData()
  }, [])

  const loadAllData = async () => {
    const { data: catData } = await supabase
      .from('catalog_items')
      .select('*')
      .eq('company_id', profile.company_id)
      .order('name')

    const { data: uItemsData } = await supabase
      .from('unit_items')
      .select('*, storage_units(id, label, type, departments(name))')
      .eq('company_id', profile.company_id)

    if (catData) setCatalog(catData)
    if (uItemsData) setUnitItems(uItemsData)
  }

  const matchingLocations = selectedProduct
    ? unitItems.filter(
        ui =>
          !ui.is_sample &&
          (ui.catalog_item_id === selectedProduct.id ||
            ui.name.toLowerCase() === selectedProduct.name.toLowerCase())
      )
    : []

  const handleQtyChange = (unitItemId: string, maxQty: number, val: string) => {
    const num = parseFloat(val)
    if (val === '') {
      setDeductions(prev => ({ ...prev, [unitItemId]: '' }))
      return
    }
    if (isNaN(num) || num < 0) return
    const safeVal = num > maxQty ? String(maxQty) : val
    setDeductions(prev => ({ ...prev, [unitItemId]: safeVal }))
  }

  const totalToIssue = Object.values(deductions).reduce((acc, v) => acc + (parseFloat(v) || 0), 0)

  const handleConfirmIssue = async () => {
    if (!selectedProduct || totalToIssue <= 0) return
    setProcessing(true)

    const logDetails: string[] = []

    for (const loc of matchingLocations) {
      const take = parseFloat(deductions[loc.id] || '0')
      if (take > 0) {
        const newQty = Math.max(0, Number(loc.quantity) - take)
        if (newQty === 0) {
          await supabase.from('unit_items').delete().eq('id', loc.id)
        } else {
          await supabase.from('unit_items').update({ quantity: newQty }).eq('id', loc.id)
        }
        logDetails.push(`${loc.storage_units?.label || 'Место'}: -${take} ${loc.unit}`)
      }
    }

    const nextCatalogStock = Math.max(0, Number(selectedProduct.total_stock) - totalToIssue)
    await supabase
      .from('catalog_items')
      .update({ total_stock: nextCatalogStock })
      .eq('id', selectedProduct.id)

    await logAction(
      profile.company_id,
      profile.email,
      'issue',
      `Выдано "${selectedProduct.name}" (${totalToIssue} ${selectedProduct.unit}). Списано с: ${logDetails.join(', ')}`
    )

    setProcessing(false)
    onIssued()
    onClose()
  }
  const filteredCatalog = catalog.filter(
    c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.barcode && c.barcode.includes(search)) ||
      (c.article && c.article.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }} onClick={onClose}>
      <div style={{ background: 'white', width: '100%', maxWidth: '520px', maxHeight: '88vh', borderRadius: '20px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>
            <PackageMinus size={20} color="#2563eb" /> Выдача товара
          </div>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '34px', height: '34px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
          {!selectedProduct ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '10px 14px', gap: '8px', marginBottom: '14px' }}>
                <Search size={18} color="#64748b" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Выберите товар из базы (название или ШК)..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '15px' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filteredCatalog.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#64748b', padding: '30px' }}>Товары не найдены</div>
                ) : (
                  filteredCatalog.map(prod => (
                    <div
                      key={prod.id}
                      onClick={() => { setSelectedProduct(prod); setDeductions({}) }}
                      style={{ padding: '12px 14px', border: '1px solid #e2e8f0', borderRadius: '12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ffffff' }}
                    >
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '15px', color: '#0f172a' }}>{prod.name}</div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>Размер: {prod.size || '—'} • ШК: {prod.barcode || '—'}</div>
                      </div>
                      <div style={{ background: '#eff6ff', color: '#1d4ed8', padding: '4px 10px', borderRadius: '8px', fontWeight: '700', fontSize: '13px' }}>
                        Всего: {prod.total_stock} {prod.unit}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div>
              <button
                onClick={() => setSelectedProduct(null)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '6px 12px', fontSize: '13px', fontWeight: '600', cursor: 'pointer', marginBottom: '12px' }}
              >
                ← Выбрать другой товар
              </button>

              <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                <div style={{ fontSize: '17px', fontWeight: '800', color: '#0f172a' }}>{selectedProduct.name}</div>
                <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                  Остаток в базе: <strong>{selectedProduct.total_stock} {selectedProduct.unit}</strong>
                </div>
              </div>

              <div style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', marginBottom: '10px' }}>
                Укажите, с каких мест хранения списать товар:
              </div>

              {matchingLocations.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', background: '#fef2f2', color: '#b91c1c', borderRadius: '12px', fontSize: '14px' }}>
                  Этот товар пока не разложен ни на одном поддоне или стеллаже на карте.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {matchingLocations.map(loc => (
                    <div key={loc.id} style={{ border: '1px solid #cbd5e1', borderRadius: '12px', padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '15px', color: '#0f172a' }}>
                          {loc.storage_units?.label || 'Без названия'}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          Отдел: {loc.storage_units?.departments?.name || '—'} • Доступно: <strong>{loc.quantity} {loc.unit}</strong>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          max={loc.quantity}
                          placeholder="0"
                          value={deductions[loc.id] || ''}
                          onChange={e => handleQtyChange(loc.id, Number(loc.quantity), e.target.value)}
                          style={{ width: '80px', padding: '8px', borderRadius: '8px', border: '2px solid #2563eb', fontSize: '15px', fontWeight: '700', textAlign: 'center' }}
                        />
                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>{loc.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {totalToIssue > 0 && (
                <button
                  onClick={handleConfirmIssue}
                  disabled={processing}
                  style={{ marginTop: '18px', width: '100%', padding: '14px', borderRadius: '12px', border: 'none', background: '#10b981', color: 'white', fontSize: '16px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
                >
                  <CheckCircle2 size={20} /> {processing ? 'Списание...' : `Выдать ${totalToIssue} ${selectedProduct.unit}`}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
