import api from './client'

export async function getDashboard() {
  const { data } = await api.get('/dashboard')
  return data
}

export async function getCustomers() {
  const { data } = await api.get('/customers')
  return data
}

export async function getDueReminders(params = {}) {
  const { data } = await api.get('/customers/due-reminders', { params })
  return data
}

export async function getCustomer(customerId) {
  const { data } = await api.get(`/customers/${customerId}`)
  return data
}

export async function createCustomer(payload) {
  const { data } = await api.post('/customers', payload)
  return data
}

export async function updateCustomer(customerId, payload) {
  const { data } = await api.put(`/customers/${customerId}`, payload)
  return data
}

export async function deleteCustomer(customerId) {
  await api.delete(`/customers/${customerId}`)
}

export async function createTransaction(customerId, payload) {
  const { data } = await api.post(`/customers/${customerId}/transactions`, payload)
  return data
}

export async function getReminderLink(customerId, channel = 'whatsapp', message = '') {
  const { data } = await api.get(`/customers/${customerId}/reminder-link`, {
    params: {
      channel,
      ...(message ? { message } : {}),
    },
  })
  return data
}

export async function getProducts(params = {}) {
  const { data } = await api.get('/products', { params })
  return data
}

export async function createProduct(payload) {
  const { data } = await api.post('/products', payload)
  return data
}

export async function updateProduct(productId, payload) {
  const { data } = await api.put(`/products/${productId}`, payload)
  return data
}

export async function deleteProduct(productId) {
  await api.delete(`/products/${productId}`)
}
