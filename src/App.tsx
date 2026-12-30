import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AddPage } from './pages/AddPage'
import { CardDetailPage } from './pages/CardDetailPage'
import { EditPage } from './pages/EditPage'
import { HomePage } from './pages/HomePage'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="agregar" element={<AddPage />} />
          <Route path="tarjeta/:id" element={<CardDetailPage />} />
          <Route path="tarjeta/:id/editar" element={<EditPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}