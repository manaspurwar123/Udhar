import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createCustomer } from '../api/udhar'

export default function AddCustomerPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', phoneNumber: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function validateForm() {
    const name = form.name.trim()
    const phone = form.phoneNumber.replace(/\s+/g, '')
    const digits = phone.replace(/\D/g, '')

    if (!name || name.length < 2) {
      return 'Customer name should be at least 2 characters'
    }

    if (!(digits.length === 10 || (digits.length === 12 && digits.startsWith('91')))) {
      return 'Enter valid phone number (10 digits, e.g. 9876543210)'
    }

    return ''
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    setSaving(true)

    try {
      const customer = await createCustomer(form)
      navigate(`/customers/${customer._id}`)
    } catch (requestError) {
      const serverMessage = requestError?.response?.data?.message
      const fallback = 'Unable to save customer. Check backend server and MongoDB connection.'
      setError(serverMessage || fallback)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-soft sm:p-8">
      <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Customer management</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight">Add customer</h1>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Name</span>
          <input
            className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            placeholder="Ramesh Kirana"
            required
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Phone number</span>
          <input
            type="tel"
            className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
            value={form.phoneNumber}
            onChange={(event) => setForm((current) => ({ ...current, phoneNumber: event.target.value }))}
            placeholder="9876543210"
            required
          />
        </label>

        {error ? <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {saving ? 'Saving...' : 'Save customer'}
        </button>
      </form>
    </section>
  )
}
