import { useEffect, useRef } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { X, ScanLine } from 'lucide-react'

interface Props {
  onClose: () => void
  onDetected: (code: string) => void
}

export default function BarcodeScannerModal({ onClose, onDetected }: Props) {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const isScannedRef = useRef(false)

  useEffect(() => {
    const html5QrCode = new Html5Qrcode('barcode-reader-box')
    scannerRef.current = html5QrCode

    html5QrCode
      .start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 150 }
        },
        (decodedText) => {
          if (isScannedRef.current) return
          isScannedRef.current = true
          if (navigator.vibrate) navigator.vibrate(80)

          html5QrCode
            .stop()
            .then(() => {
              html5QrCode.clear()
              onDetected(decodedText)
            })
            .catch(() => {
              onDetected(decodedText)
            })
        },
        () => {}
      )
      .catch((err) => {
        console.error('Ошибка запуска камеры:', err)
      })

    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current
          .stop()
          .then(() => scannerRef.current?.clear())
          .catch(() => {})
      }
    }
  }, [onDetected])

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 400, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px' }} onClick={onClose}>
      <div style={{ background: 'white', width: '100%', maxWidth: '400px', borderRadius: '20px', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', fontSize: '16px' }}>
            <ScanLine size={20} color="#2563eb" /> Сканер штрих-кода
          </div>
          <button onClick={onClose} style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '16px', background: '#0f172a' }}>
          <div id="barcode-reader-box" style={{ width: '100%', borderRadius: '12px', overflow: 'hidden' }} />
        </div>

        <div style={{ padding: '14px 20px', textAlign: 'center', fontSize: '13px', color: '#64748b' }}>
          Наведите камеру на штрих-код товара или упаковки
        </div>
      </div>
    </div>
  )
}
