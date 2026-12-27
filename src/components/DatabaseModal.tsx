import { useState, useEffect } from 'react'
import * as XLSX from 'xlsx'
import { X, Upload, Search, Trash2, Database } from 'lucide-react'
import { supabase, UserProfile } from '../supabase'
import { logAction } from '../utils/history'

interface Props {
  profile: UserProfile
  onClose: () => void
}

export default function DatabaseModal({ profile, onClose }: Props) {
  const [items, setItems] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)

  const isDirector = profile.role === 'director'

  useEffect(() => {
    loadCatalog()
  }, [])

  const loadCatalog = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('catalog_items')
      .select('*')
      .eq('company_id', profile.company_id)
      .order('name', { ascending: true })

    if (data) setItems(data)
    setLoading(false)
  }

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)

    try {
      const buffer = await file.arrayBuffer()
      const workbook = XLSX.read(buffer, { type: 'array' })
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const rows: any[] = XLSX.utils.sheet_to_json(sheet)

      if (rows.length === 0) {
        alert('Файл Excel пуст!')
        setImporting(false)
        return
      }

      const parsedItems = rows.map(row => {
        const keys = Object.keys(row)
        const findVal = (keywords: string[]) => {
          const k = keys.find(key => keywords.some(kw => key.toLowerCase().includes(kw)))
          return k ? String(row[k]).trim() : ''
        }

        const name = findVal(['назван', 'наимен', 'товар', 'name']) || String(Object.values(row)[0] || '').trim()
        const barcode = findVal(['штрих', 'barcode', 'ean', 'код'])
        const article = findVal(['артикул', 'art', 'sku'])
        const size = findVal(['размер', 'габарит', 'size'])
        const unit = findVal(['ед', 'изм', 'unit']) || 'шт.'
        const stockRaw = findVal(['остат', 'колич', 'кол-во', 'qty', 'stock']).replace(',', '.')
        const total_stock = parseFloat(stockRaw) || 0

        return {
          company_id: profile.company_id,
          name,
          barcode: barcode || null,
          article: article || null,
          size: size || null,
          unit,
          total_stock
        }
      }).filter(item => item.name && item.name !== 'undefined')

      if (parsedItems.length > 0) {
        await supabase.from('catalog_items').delete().eq('company_id', profile.company_id)
        const { error } = await supabase.from('catalog_items').insert(parsedItems)
        if (!error) {
          await logAction(profile.company_id, profile.email, 'import', `Загружена база из Excel (${parsedItems.length} позиций)`)
          alert(`Успешно загружено ${parsedItems.length} товаров!`)
          loadCatalog()
        }
      }
    } catch (err) {
      alert('Ошибка чтения файла Excel. Проверьте формат (.xlsx, .xls, .csv).')
    }
    setImporting(false)
    e.target.value = ''
  }
  const handleClearCatalog = async () => {
    if (!window.confirm('Очистить всю базу данных товаров?')) return
    await supabase.from('catalog_items').delete().eq('company_id', profile.company_id)
    await logAction(profile.company_id, profile.email, 'delete', 'Очищена база данных товаров')
    loadCatalog()
  }

  const filtered = items.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    (i.barcode && i.barcode.includes(search)) ||
    (i.article && i.article.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }} onClick={onClose}>
      <div style={{ background: 'white', width: '100%', maxWidth: '700px', height: '85vh', borderRadius: '20px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px', fontWeight: '800' }}>
            <Database size={20} color="#2563eb" /> База данных ({items.length})
          </div>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '34px', height: '34px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '14px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: '200px', display: 'flex', alignItems: 'center', background: 'white', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px', gap: '8px' }}>
            <Search size={16} color="#64748b" />
            <input type="text" placeholder="Поиск по базе..." value={search} onChange={e => setSearch(e.target.value)} style={{ border: 'none', outline: 'none', width: '100%', fontSize: '14px' }} />
          </div>

          {isDirector && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#10b981', color: 'white', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
                <Upload size={16} /> {importing ? 'Загрузка...' : 'Загрузить Excel'}
                <input type="file" accept=".xlsx,.xls,.csv" onChange={handleExcelUpload} style={{ display: 'none' }} disabled={importing} />
              </label>

              {items.length > 0 && (
                <button onClick={handleClearCatalog} title="Очистить базу" style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '10px', padding: '10px', cursor: 'pointer' }}>
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          )}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', color: '#64748b', padding: '40px' }}>Загрузка справочника...</div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#64748b', padding: '40px' }}>
              База пуста. Нажмите «Загрузить Excel», чтобы импортировать прайс или остатки.
            </div>
          ) : (
            filtered.map(item => (
              <div key={item.id} style={{ padding: '12px 14px', border: '1px solid #e2e8f0', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '700', fontSize: '15px', color: '#0f172a' }}>{item.name}</div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginTop: '3px' }}>
                    Арт: {item.article || '—'} • Размер: {item.size || '—'} • ШК: {item.barcode || '—'}
                  </div>
                </div>
                <div style={{ background: '#f1f5f9', color: '#0f172a', padding: '4px 10px', borderRadius: '8px', fontWeight: '700', fontSize: '13px', whiteSpace: 'nowrap' }}>
                  {item.total_stock} {item.unit}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
