import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './lib/auth'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Layout } from './components/Layout'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { Schedule } from './pages/Schedule'
import { Students } from './pages/Students'
import { StudentProfile } from './pages/StudentProfile'
import { Batches } from './pages/Batches'
import { Attendance } from './pages/Attendance'
import { Fees } from './pages/Fees'
import { Materials } from './pages/Materials'
import { Share } from './pages/Share'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/students" element={<Students />} />
            <Route path="/students/:id" element={<StudentProfile />} />
            <Route path="/batches" element={<Batches />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/fees" element={<Fees />} />
            <Route path="/materials" element={<Materials />} />
            <Route path="/share" element={<Share />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
