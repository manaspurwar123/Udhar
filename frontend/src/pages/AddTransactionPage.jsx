import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createTransaction, getCustomer, getProducts } from '../api/udhar'
import { formatCurrency } from '../utils/format'

const emptyItem = () => ({ productName: '', quantity: '1', unitPrice: '', lineTotal: 0 })

const fallbackCatalog = [
  { name: 'Milk', unitPrice: 30 },
  { name: 'Bread', unitPrice: 40 },
  { name: 'Tea Powder', unitPrice: 120 },
]

function calculateItems(items) {
  return items.map((item) => {
    const quantity = Number(item.quantity)
    const unitPrice = Number(item.unitPrice)
    const lineTotal = Number.isFinite(quantity) && Number.isFinite(unitPrice) ? quantity * unitPrice : 0
    return { ...item, lineTotal }
  })
}

export default function AddTransactionPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState(null)
  const [form, setForm] = useState({ amount: '', type: 'credit', note: '', paymentMethod: 'cash' })
  const [items, setItems] = useState([emptyItem()])
  const [catalogProducts, setCatalogProducts] = useState([])
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const calculatedItems = calculateItems(items)
  const itemsTotal = calculatedItems.reduce((sum, item) => sum + item.lineTotal, 0)
  const manualAmount = Number(form.amount)
  const effectiveAmount = Number.isFinite(manualAmount) && manualAmount > 0 ? manualAmount : itemsTotal

  function updateItem(index, field, value) {
    setItems((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)))
  }

  function addItemRow() {
    setItems((current) => [...current, emptyItem()])
  }

  function addCatalogItem(product) {
    setItems((current) => [
      ...current,
      {
        productName: product.name,
        quantity: '1',
        unitPrice: String(product.unitPrice),
        lineTotal: product.unitPrice,
      },
    ])
  }

  function removeItemRow(index) {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))
  }

  function fillFullDueAmount() {
    if (!customer?.balance || customer.balance <= 0) {
      return
    }

    setForm((current) => ({
      ...current,
      type: 'debit',
      amount: String(Number(customer.balance.toFixed(2))),
    }))
  }

  useEffect(() => {
    let active = true

    async function loadCustomer() {
      try {
        const [response, products] = await Promise.all([
          getCustomer(id),
          getProducts({ isActive: true }),
        ])
        if (active) {
          setCustomer(response.customer)
          setCatalogProducts(products)
        }
      } catch (requestError) {
        if (active) {
          setError(requestError?.response?.data?.message || 'Unable to load customer')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadCustomer()

    return () => {
      active = false
    }
  }, [id])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const validItems = calculatedItems
      .filter((item) => item.productName.trim())
      .map((item) => ({
        productName: item.productName.trim(),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
      }))

    if (!Number.isFinite(effectiveAmount) || effectiveAmount <= 0) {
      setError('Please enter amount or add at least one valid product item')
      return
    }

    setSaving(true)

    try {
      await createTransaction(id, {
        ...form,
        amount: effectiveAmount,
        items: validItems,
      })
      navigate(`/customers/${id}`)
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Unable to save transaction')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="rounded-3xl bg-white p-6 text-slate-900 shadow-soft">Loading...</div>
  }

  if (!customer) {
    return <div className="rounded-3xl bg-white p-6 text-slate-900 shadow-soft">Customer not found.</div>
  }

  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-soft sm:p-8">
      <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Ledger entry</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight">Add transaction</h1>
      <p className="mt-2 text-sm text-slate-500">
        Recording for <span className="font-semibold text-slate-900">{customer.name}</span>
      </p>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Transaction type</span>
            <select
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
              value={form.type}
              onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
            >
              <option value="credit">Credit - Udhar given</option>
              <option value="debit">Debit - Payment received</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Payment method</span>
            <select
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
              value={form.paymentMethod}
              onChange={(event) => setForm((current) => ({ ...current, paymentMethod: event.target.value }))}
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank">Bank transfer</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </select>
          </label>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Amount</span>
          <input
            type="number"
            min="0"
            step="0.01"
            className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
            value={form.amount}
            onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
            placeholder="500"
          />
          <p className="mt-2 text-xs text-slate-500">
            Leave amount blank if you want auto-total from product rows below.
          </p>
          {customer.balance > 0 ? (
            <button
              type="button"
              onClick={fillFullDueAmount}
              className="mt-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
            >
              Use Full Due Amount ({formatCurrency(customer.balance)})
            </button>
          ) : null}
        </label>

        <section className="rounded-3xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Billing items</h3>
              <p className="text-sm text-slate-500">Add products and the app will calculate the bill total.</p>
            </div>
            <button
              type="button"
              onClick={addItemRow}
              className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
            >
              Add item
            </button>
          </div>

          <div className="mt-4 rounded-2xl border border-cyan-100 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">Quick add products</p>
                <p className="text-xs text-slate-500">Tap to add products from Product Master list.</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(catalogProducts.length ? catalogProducts : fallbackCatalog).map((product) => (
                <button
                  key={product.name}
                  type="button"
                  onClick={() => addCatalogItem(product)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-900"
                >
                  {product.name} · {formatCurrency(product.unitPrice)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {items.map((item, index) => (
              <div key={index} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="grid gap-3 sm:grid-cols-12">
                  <input
                    className="sm:col-span-5 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-cyan-500"
                    placeholder="Product name"
                    value={item.productName}
                    onChange={(event) => updateItem(index, 'productName', event.target.value)}
                  />
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-cyan-500"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(event) => updateItem(index, 'quantity', event.target.value)}
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="sm:col-span-3 rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-cyan-500"
                    placeholder="Price"
                    value={item.unitPrice}
                    onChange={(event) => updateItem(index, 'unitPrice', event.target.value)}
                  />
                  <div className="flex items-center justify-between gap-3 sm:col-span-2">
                    <div className="text-sm font-semibold text-slate-900">{formatCurrency(item.lineTotal || 0)}</div>
                    {items.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeItemRow(index)}
                        className="rounded-full border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col items-end gap-1 rounded-2xl bg-slate-900 px-4 py-3 text-white">
            <span className="text-xs uppercase tracking-[0.3em] text-slate-300">Auto calculated total</span>
            <span className="text-2xl font-black">{formatCurrency(itemsTotal)}</span>
          </div>
        </section>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">Note</span>
          <textarea
            rows="4"
            className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100"
            value={form.note}
            onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
            placeholder="Milk delivery, monthly groceries, partial payment..."
          />
        </label>

        {error ? <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

        <div className="rounded-2xl border border-cyan-100 bg-cyan-50 px-4 py-3 text-sm text-cyan-900">
          Final billing amount: <span className="font-bold">{formatCurrency(effectiveAmount)}</span>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {saving ? 'Saving...' : 'Save transaction'}
        </button>
      </form>
    </section>
  )
}
