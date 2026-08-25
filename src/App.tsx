import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/hooks/use-auth'

import AdminLayout from '@/components/AdminLayout'
import PublicLayout from '@/components/PublicLayout'
import Dashboard from '@/pages/Dashboard'
import Customers from '@/pages/Customers'
import CustomerDetails from '@/pages/CustomerDetails'
import Referrals from '@/pages/Referrals'
import Reports from '@/pages/Reports'
import ActivityLogs from '@/pages/ActivityLogs'
import Settings from '@/pages/Settings'
import Profile from '@/pages/Profile'
import Login from '@/pages/Login'
import ClientPanel from '@/pages/ClientPanel'
import ReferralLanding from '@/pages/ReferralLanding'
import NotFound from '@/pages/NotFound'
import NotificationLogs from '@/pages/NotificationLogs'
import PartnerLogin from '@/pages/PartnerLogin'
import PartnerDashboard from '@/pages/PartnerDashboard'
import PartnerRegistration from '@/pages/PartnerRegistration'
import AboutProgram from '@/pages/AboutProgram'
import SitemapView from '@/pages/SitemapView'
import { PartnerLayout } from '@/components/PartnerLayout'

const App = () => (
  <BrowserRouter>
    {' '}
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Routes>
          {/* Admin Routes */}
          <Route element={<AdminLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/customers/:id" element={<CustomerDetails />} />
            <Route path="/referrals" element={<Referrals />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/activity-logs" element={<ActivityLogs />} />
            <Route path="/notifications" element={<NotificationLogs />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          {/* Public / Client Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/client/:code" element={<ClientPanel />} />
            <Route path="/sobre" element={<AboutProgram />} />
            <Route path="/i/:code" element={<ReferralLanding />} />
            <Route path="/ref/:code" element={<ReferralLanding />} />
          </Route>

          {/* Standalone */}
          <Route path="/login" element={<Login />} />
          <Route path="/partner/login" element={<PartnerLogin />} />
          <Route element={<PartnerLayout />}>
            <Route path="/partner/dashboard" element={<PartnerDashboard />} />
          </Route>
          <Route path="/seja-um-parceiro" element={<PartnerRegistration />} />
          <Route path="/sitemap.xml" element={<SitemapView />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
