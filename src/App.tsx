import { useState, useEffect } from 'react'
import { supabase, UserProfile } from './supabase'
import SplashScreen from './components/SplashScreen'
import Login from './components/Login'
import DepartmentsScreen, { Department } from './components/DepartmentsScreen'
import DepartmentMapView, { type StorageUnit } from './components/DepartmentMapView'
import AddUnitModal from './components/AddUnitModal'
import UnitDetailsModal from './components/UnitDetailsModal'
import BarcodeScannerModal from './components/BarcodeScannerModal'
import IssueGoodsModal from './components/IssueGoodsModal'
import DatabaseModal from './components/DatabaseModal'
import HistoryModal from './components/HistoryModal'
import BackupModal from './components/BackupModal'
import ChangePasswordModal from './components/ChangePasswordModal'

export default function App() {
  const [showSplash, setShowSplash] = useState(true)
  const [session, setSession] = useState<any>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loadingAuth, setLoadingAuth] = useState(true)

  const [departments, setDepartments] = useState<Department[]>([])
  const [activeDepartment, setActiveDepartment] = useState<Department | null>(null)

  const [activeModal, setActiveModal] = useState<'issue' | 'database' | 'history' | 'backup' | 'password' | null>(null)
  const [isAddUnitOpen, setIsAddUnitOpen] = useState(false)
  const [selectedUnit, setSelectedUnit] = useState<StorageUnit | null>(null)
  const [scannerCallback, setScannerCallback] = useState<((code: string) => void) | null>(null)
  const [mapRefreshKey, setMapRefreshKey] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1600)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session?.user) {
        loadUserProfile(session.user.id)
      } else {
        setLoadingAuth(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session?.user) {
        loadUserProfile(session.user.id)
      } else {
        setProfile(null)
        setLoadingAuth(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const loadUserProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*, companies(name)')
      .eq('id', userId)
      .single()

    if (!error && data) {
      setProfile(data as UserProfile)
      loadDepartments(data.company_id)
    }
    setLoadingAuth(false)
  }

  const loadDepartments = async (companyId: string) => {
    const { data } = await supabase
      .from('departments')
      .select('*')
      .eq('company_id', companyId)
      .order('sort_order', { ascending: true })

    if (data) setDepartments(data)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setActiveDepartment(null)
  }

  if (showSplash) {
    return <SplashScreen brandName="SKLAD NAVIGATOR" />
  }

  if (loadingAuth) {
    return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>Загрузка профиля...</div>
  }

  if (!session || !profile) {
    return <Login />
  }

  return (
    <>
      {activeDepartment ? (
        <DepartmentMapView
          profile={profile}
          department={activeDepartment}
          onBack={() => setActiveDepartment(null)}
          onOpenScanner={(cb) => setScannerCallback(() => cb)}
          onSelectUnit={(unit) => setSelectedUnit(unit)}
          onOpenAddUnitModal={() => setIsAddUnitOpen(true)}
          refreshTrigger={mapRefreshKey}
        />
      ) : (
        <DepartmentsScreen
          profile={profile}
          departments={departments}
          onSelectDepartment={(dept) => setActiveDepartment(dept)}
          onRefresh={() => loadDepartments(profile.company_id)}
          onOpenModal={(modal) => setActiveModal(modal)}
          onLogout={handleLogout}
        />
      )}

      {isAddUnitOpen && activeDepartment && (
        <AddUnitModal
          profile={profile}
          departmentId={activeDepartment.id}
          departmentName={activeDepartment.name}
          onClose={() => setIsAddUnitOpen(false)}
          onSaved={() => {
            setIsAddUnitOpen(false)
            setMapRefreshKey(prev => prev + 1)
          }}
        />
      )}

      {selectedUnit && (
        <UnitDetailsModal
          profile={profile}
          unit={selectedUnit}
          onClose={() => setSelectedUnit(null)}
          onUpdated={() => setMapRefreshKey(prev => prev + 1)}
        />
      )}

      {scannerCallback && (
        <BarcodeScannerModal
          onClose={() => setScannerCallback(null)}
          onDetected={(code) => {
            scannerCallback(code)
            setScannerCallback(null)
          }}
        />
      )}

      {activeModal === 'issue' && (
        <IssueGoodsModal
          profile={profile}
          onClose={() => setActiveModal(null)}
          onIssued={() => setMapRefreshKey(prev => prev + 1)}
        />
      )}

      {activeModal === 'database' && (
        <DatabaseModal profile={profile} onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'history' && (
        <HistoryModal profile={profile} onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'backup' && (
        <BackupModal profile={profile} onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'password' && (
        <ChangePasswordModal onClose={() => setActiveModal(null)} />
      )}
    </>
  )
}
