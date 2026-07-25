import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/layout/Layout'
import SimulatorPage from './pages/SimulatorPage'
import ChatbotPage from './pages/ChatbotPage'
import LeaderboardPage from './pages/LeaderboardPage'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/simulator" replace />} />
        <Route path="/simulator" element={<SimulatorPage />} />
        <Route path="/chatbot" element={<ChatbotPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="*" element={<Navigate to="/simulator" replace />} />
      </Route>
    </Routes>
  )
}
