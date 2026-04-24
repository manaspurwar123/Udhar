import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import AddCustomerPage from './pages/AddCustomerPage'
import AddTransactionPage from './pages/AddTransactionPage'
import CustomerDetailPage from './pages/CustomerDetailPage'
import DashboardPage from './pages/DashboardPage'
import InvoicePage from './pages/InvoicePage'
import NotFoundPage from './pages/NotFoundPage'
import ProductMasterPage from './pages/ProductMasterPage'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/customers/new" element={<AddCustomerPage />} />
          <Route path="/products" element={<ProductMasterPage />} />
          <Route path="/customers/:id" element={<CustomerDetailPage />} />
          <Route path="/customers/:id/invoice" element={<InvoicePage />} />
          <Route path="/customers/:id/transactions/new" element={<AddTransactionPage />} />
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
