import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteCustomer, getCustomer, getReminderLink } from '../api/udhar'
import { formatCurrency, formatDate } from '../utils/format'

export default function CustomerDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [customer, setCustomer] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reminderLoading, setReminderLoading] = useState(false)
  const [reminderMessage, setReminderMessage] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const response = await getCustomer(id)
        if (active) {
          setCustomer(response.customer)
          setTransactions(response.transactions)
          setReminderMessage(
            `Namaste ${response.customer.name}, aapka udhar Rs ${Math.abs(response.customer.balance).toFixed(2)} baki hai. Kripya jaldi payment karein. Dhanyavaad.`
          )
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

    load()

    return () => {
      active = false
    }
  }, [id])

  async function handleDelete() {
    if (!window.confirm('Delete this customer and all transactions?')) {
      return
    }

    try {
      await deleteCustomer(id)
      navigate('/')
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Unable to delete customer')
    }
  }

  async function handleReminder(channel = 'whatsapp') {
    setReminderLoading(true)
    try {
      const reminder = await getReminderLink(id, channel, reminderMessage)
      window.open(reminder.url, '_blank', 'noopener,noreferrer')
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Unable to create reminder link')
    } finally {
      setReminderLoading(false)
    }
  }

  async function handleCopyMessage() {
    try {
      await navigator.clipboard.writeText(reminderMessage)
    } catch {
      setError('Unable to copy message. Please copy manually.')
    }
  }

  const totalProductBilling = transactions.reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0)
  const totalCredit = transactions.filter((transaction) => transaction.type === 'credit').reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0)
  const totalDebit = transactions.filter((transaction) => transaction.type === 'debit').reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0)
  const filteredTransactions = transactions.filter((transaction) => {
    const matchesType = typeFilter === 'all' || transaction.type === typeFilter
    const normalizedPayment = String(transaction.paymentMethod || 'cash').toLowerCase()
    const matchesPayment = paymentFilter === 'all' || normalizedPayment === paymentFilter
    const haystack = `${transaction.note || ''} ${(transaction.items || []).map((item) => item.productName).join(' ')}`.toLowerCase()
    const matchesSearch = !search.trim() || haystack.includes(search.trim().toLowerCase())

    const transactionDate = new Date(transaction.createdAt)
    const startDate = fromDate ? new Date(`${fromDate}T00:00:00`) : null
    const endDate = toDate ? new Date(`${toDate}T23:59:59`) : null
    const matchesStartDate = !startDate || transactionDate >= startDate
    const matchesEndDate = !endDate || transactionDate <= endDate

    return matchesType && matchesPayment && matchesSearch && matchesStartDate && matchesEndDate
  })

  const filteredTotal = filteredTransactions.reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0)

  function handleResetFilters() {
    setTypeFilter('all')
    setPaymentFilter('all')
    setSearch('')
    setFromDate('')
    setToDate('')
  }

  function handleExportTransactions() {
    if (filteredTransactions.length === 0) {
      return
    }

    const rows = filteredTransactions.map((transaction) => [
      formatDate(transaction.createdAt),
      transaction.type || '',
      transaction.paymentMethod || 'cash',
      Number(transaction.amount || 0).toFixed(2),
      transaction.note || '',
      (transaction.items || [])
        .map((item) => `${item.productName} x${item.quantity} (${Number(item.lineTotal || 0).toFixed(2)})`)
        .join('; '),
    ])

    const header = ['Date', 'Type', 'Payment', 'Amount', 'Note', 'Items']
    const csvBody = [header, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n')

    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${customer.name.replace(/\s+/g, '-').toLowerCase()}-transactions-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return <div className="rounded-3xl bg-white p-6 text-slate-900 shadow-soft">Loading customer...</div>
  }

  if (!customer) {
    return <div className="rounded-3xl bg-white p-6 text-slate-900 shadow-soft">Customer not found.</div>
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-slate-950 p-6 text-white shadow-soft sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-200">Customer ledger</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight">{customer.name}</h1>
            <p className="mt-2 text-sm text-slate-300">{customer.phoneNumber}</p>
          </div>
          <div className="rounded-3xl bg-white/10 px-5 py-4 text-right">
            <div className="text-sm text-slate-300">Current balance</div>
            <div className="mt-1 text-3xl font-black tracking-tight">{formatCurrency(customer.balance)}</div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to={`/customers/${customer._id}/transactions/new`}
            className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950"
          >
            Add Transaction
          </Link>
          <button
            type="button"
            onClick={() => handleReminder('whatsapp')}
            disabled={reminderLoading}
            className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white disabled:opacity-70"
          >
            {reminderLoading ? 'Preparing...' : 'Send WhatsApp'}
          </button>
          <button
            type="button"
            onClick={() => handleReminder('sms')}
            disabled={reminderLoading}
            className="rounded-full border border-cyan-300/50 bg-cyan-400/10 px-5 py-3 text-sm font-semibold text-cyan-100 disabled:opacity-70"
          >
            Send SMS
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="rounded-full border border-rose-400/30 px-5 py-3 text-sm font-semibold text-rose-200"
          >
            Delete
          </button>
          <Link
            to={`/customers/${customer._id}/invoice`}
            className="rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white"
          >
            Invoice Page
          </Link>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="text-xs uppercase tracking-[0.3em] text-slate-300">Billing total</div>
            <div className="mt-2 text-2xl font-black">{formatCurrency(totalProductBilling)}</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="text-xs uppercase tracking-[0.3em] text-slate-300">Total udhar</div>
            <div className="mt-2 text-2xl font-black">{formatCurrency(totalCredit)}</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <div className="text-xs uppercase tracking-[0.3em] text-slate-300">Payments received</div>
            <div className="mt-2 text-2xl font-black">{formatCurrency(totalDebit)}</div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-cyan-300/20 bg-cyan-400/10 p-4 text-sm text-cyan-50">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-cyan-200">Current payment position</div>
              <div className="mt-1 text-lg font-bold text-white">
                {customer.balance > 0 ? 'Amount due from customer' : 'Customer has credit balance'}
              </div>
            </div>
            <div className="text-2xl font-black text-white">{formatCurrency(Math.abs(customer.balance))}</div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-white/20 bg-white/5 p-4">
          <label className="block text-sm font-medium text-cyan-100">Reminder message</label>
          <textarea
            rows="3"
            value={reminderMessage}
            onChange={(event) => setReminderMessage(event.target.value)}
            className="mt-2 w-full rounded-xl border border-white/20 bg-slate-900/40 px-3 py-2 text-sm text-white outline-none focus:border-cyan-300"
            placeholder="Custom reminder text"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={handleCopyMessage}
              className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-slate-100"
            >
              Copy message
            </button>
          </div>
        </div>
      </section>

      {error ? <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}

      <section className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-soft sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black tracking-tight">Transaction history</h2>
            <p className="text-sm text-slate-500">Latest entries appear first.</p>
          </div>
          <Link
            to={`/customers/${customer._id}/transactions/new`}
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Add
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <select
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="all">All types</option>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
          </select>
          <select
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            value={paymentFilter}
            onChange={(event) => setPaymentFilter(event.target.value)}
          >
            <option value="all">All payments</option>
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="bank">Bank</option>
            <option value="card">Card</option>
            <option value="other">Other</option>
          </select>
          <input
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            placeholder="Search note or product"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-5">
          <input
            type="date"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            value={fromDate}
            onChange={(event) => setFromDate(event.target.value)}
          />
          <input
            type="date"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-500"
            value={toDate}
            onChange={(event) => setToDate(event.target.value)}
          />
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {filteredTransactions.length} records
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
            Total: {formatCurrency(filteredTotal)}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleExportTransactions}
              disabled={filteredTransactions.length === 0}
              className="w-full rounded-xl border border-cyan-300 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
            >
              Reset
            </button>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
            No transactions match current filter.
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {filteredTransactions.map((transaction) => (
              <article
                key={transaction._id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${transaction.type === 'credit'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                        }`}
                    >
                      {transaction.type}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                      {transaction.paymentMethod || 'cash'}
                    </span>
                    <p className="text-sm text-slate-500">{formatDate(transaction.createdAt)}</p>
                  </div>
                  {transaction.items?.length ? (
                    <div className="mt-2 space-y-1 rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">
                      {transaction.items.map((item, index) => (
                        <div key={`${transaction._id}-${index}`} className="flex items-center justify-between gap-3">
                          <span>
                            {item.productName} x {item.quantity}
                          </span>
                          <span className="font-semibold">{formatCurrency(item.lineTotal)}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  {transaction.note ? (
                    <p className="mt-2 text-sm text-slate-600">{transaction.note}</p>
                  ) : null}
                </div>
                <div className="text-right">
                  <div className="text-lg font-black">{formatCurrency(transaction.amount)}</div>
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-400">bill total</div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
