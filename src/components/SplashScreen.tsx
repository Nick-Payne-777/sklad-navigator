import { Layers } from 'lucide-react'

interface SplashScreenProps {
  brandName?: string
}

export default function SplashScreen({ brandName = 'SKLAD NAVIGATOR' }: SplashScreenProps) {
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      zIndex: 9999
    }}>
      <div style={{
        width: '84px',
        height: '84px',
        borderRadius: '22px',
        background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 15px 35px rgba(59, 130, 246, 0.4)',
        marginBottom: '20px',
        animation: 'pulse 1.5s infinite'
      }}>
        <Layers size={44} color="white" />
      </div>
      
      <h1 style={{
        fontSize: '24px',
        fontWeight: '800',
        letterSpacing: '2px',
        margin: 0,
        textTransform: 'uppercase'
      }}>
        {brandName}
      </h1>
      
      <p style={{
        fontSize: '13px',
        color: '#94a3b8',
        marginTop: '8px',
        letterSpacing: '0.5px'
      }}>
        Умная карта склада и магазина
      </p>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.06); }
        }
      `}</style>
    </div>
  )
}
