import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import IOSInstallPrompt from './components/IOSInstallPrompt'
import Home from './pages/Home'
import PwaHome from './pages/PwaHome'
import Adkar from './pages/Adkar'
import Download from './pages/Download'
import PrivacyPolicy from './pages/PrivacyPolicy'
import DeleteAccount from './pages/DeleteAccount'
import ResetPassword from './pages/ResetPassword'
import { isPWA } from './lib/pwa'
import { useRouteMeta } from './lib/seo'

function App() {
  const pwa = isPWA()
  useRouteMeta()

  return (
    <Layout pwa={pwa}>
      <Routes>
        <Route path="/" element={pwa ? <PwaHome /> : <Home />} />
        <Route path="/morning" element={<Adkar type="morning" />} />
        <Route path="/evening" element={<Adkar type="evening" />} />
        <Route path="/download" element={<Download />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/delete-account" element={<DeleteAccount />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Routes>
      {!pwa && <IOSInstallPrompt />}
    </Layout>
  )
}

export default App
