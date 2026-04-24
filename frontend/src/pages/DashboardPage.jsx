import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCustomers, getDashboard, getDueReminders } from '../api/udhar'
import { formatCurrency } from '../utils/format'

function StatCard({ label, value, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-900 text-white',
    teal: 'bg-teal-600 text-white',
    amber: 'bg-amber-500 text-slate-950',
  }

  return (
    <div className={`rounded-3xl p-5 shadow-soft ${tones[tone]}`}>
      <div className="text-sm/6 opacity-80">{label}</div>
      <div className="mt-2 text-3xl font-black tracking-tight">{value}</div>
    </div>
  )
}

export default function DashboardPage() {
  const [customers, setCustomers] = useState([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [sortBy, setSortBy] = useState('due-desc')
  const [dashboard, setDashboard] = useState({
    totalOutstanding: 0,
    customersCount: 0,
    totalCreditGiven: 0,
    totalPaymentsReceived: 0,
    totalBillingVolume: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dueReminders, setDueReminders] = useState([])
  const [dueTotal, setDueTotal] = useState(0)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const [customersData, dashboardData, remindersData] = await Promise.all([
          getCustomers(),
          getDashboard(),
          getDueReminders({ limit: 5, channel: 'whatsapp' }),
        ])
        if (!active) {
          return
        }
        setCustomers(customersData)
        setDashboard(dashboardData)
        setDueReminders(remindersData.reminders || [])
        setDueTotal(remindersData.totalDue || 0)
      } catch (requestError) {
        if (active) {
          setError(requestError?.response?.data?.message || 'Unable to load dashboard data')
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
  }, [])

  const filteredCustomers = customers.filter((customer) => {
    const search = query.trim().toLowerCase()
    const matchSearch =
      !search ||
      customer.name.toLowerCase().includes(search) ||
      String(customer.phoneNumber || '').toLowerCase().includes(search)

    const matchStatus =
      status === 'all' ||
      (status === 'due' && customer.balance > 0) ||
      (status === 'clear' && customer.balance <= 0)

    return matchSearch && matchStatus
  })

  const sortedCustomers = [...filteredCustomers].sort((first, second) => {
    if (sortBy === 'due-desc') {
      return Number(second.balance || 0) - Number(first.balance || 0)
    }

    if (sortBy === 'due-asc') {
      return Number(first.balance || 0) - Number(second.balance || 0)
    }

    if (sortBy === 'name-az') {
      return String(first.name || '').localeCompare(String(second.name || ''))
    }

    if (sortBy === 'name-za') {
      return String(second.name || '').localeCompare(String(first.name || ''))
    }

    const firstDate = new Date(first.createdAt || 0).getTime()
    const secondDate = new Date(second.createdAt || 0).getTime()
    return secondDate - firstDate
  })

  const dueCustomersCount = sortedCustomers.filter((customer) => Number(customer.balance || 0) > 0).length
  const clearCustomersCount = sortedCustomers.length - dueCustomersCount
  const filteredDueTotal = sortedCustomers.reduce((total, customer) => {
    const balance = Number(customer.balance || 0)
    return balance > 0 ? total + balance : total
  }, 0)

  function normalizePhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '')
    if (!digits) {
      return ''
    }
    if (digits.length === 10) {
      return `91${digits}`
    }
    return digits
  }

  function buildWhatsappUrl(customer) {
    const phone = normalizePhone(customer.phoneNumber)
    const message = encodeURIComponent(
      `Namaste ${customer.name}, aapka baki amount ${formatCurrency(Math.abs(Number(customer.balance || 0)))} hai. Kripya payment karein.`
    )
    return phone ? `https://wa.me/${phone}?text=${message}` : '#'
  }

  function handleResetFilters() {
    setQuery('')
    setStatus('all')
    setSortBy('due-desc')
  }

  function handleExportCustomers() {
    if (sortedCustomers.length === 0) {
      return
    }

    const rows = sortedCustomers.map((customer) => [
      customer.name || '',
      customer.phoneNumber || '',
      Number(customer.balance || 0).toFixed(2),
      Number(customer.balance || 0) > 0 ? 'Due' : 'Clear',
    ])

    const header = ['Name', 'Phone', 'Balance', 'Status']
    const csvBody = [header, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n')

    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-slate-700/40 bg-slate-900/70 p-6 text-white shadow-soft md:col-span-2">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-200">Home</p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
            Simple digital ledger for shop credit and payments.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
            Track customer balances, record product-wise bills, accept different payment methods, and send reminders with one tap.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/customers/new"
              className="inline-flex items-center justify-center rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Add Customer
            </Link>
            <Link
              to="/customers/new"
              className="inline-flex items-center justify-center rounded-full border border-white/20 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Open Customer Ledger
            </Link>
          </div>
        </div>

        <div className="grid gap-4">
          <StatCard label="Total Outstanding" value={formatCurrency(dashboard.totalOutstanding)} tone="teal" />
          <StatCard label="Customers" value={dashboard.customersCount} tone="amber" />
          <StatCard label="Billing Volume" value={formatCurrency(dashboard.totalBillingVolume)} tone="slate" />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-slate-700/40 bg-slate-900/60 p-5 shadow-soft">
          <div className="text-sm uppercase tracking-[0.3em] text-slate-400">Credit total</div>
          <div className="mt-2 text-2xl font-black">{formatCurrency(dashboard.totalCreditGiven)}</div>
          <p className="mt-1 text-sm text-slate-300">All udhar items and bills recorded as credit.</p>
        </div>
        <div className="rounded-3xl border border-slate-700/40 bg-slate-900/60 p-5 shadow-soft">
          <div className="text-sm uppercase tracking-[0.3em] text-slate-400">Payments total</div>
          <div className="mt-2 text-2xl font-black">{formatCurrency(dashboard.totalPaymentsReceived)}</div>
          <p className="mt-1 text-sm text-slate-300">Money collected through cash, UPI, bank, or card.</p>
        </div>
        <div className="rounded-3xl border border-slate-700/40 bg-slate-900/60 p-5 shadow-soft">
          <div className="text-sm uppercase tracking-[0.3em] text-slate-400">Daily use</div>
          <div className="mt-2 text-2xl font-black">Fast billing</div>
          <p className="mt-1 text-sm text-slate-300">Open any customer and add product rows like a mini billing system.</p>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-700/40 bg-slate-900/60 p-4 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black tracking-tight">Top Due Reminders</h2>
            <p className="text-sm text-slate-300">One tap WhatsApp reminder for high due customers.</p>
          </div>
          <div className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-100">
            Total Due: {formatCurrency(dueTotal)}
          </div>
        </div>

        {dueReminders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-600 p-6 text-sm text-slate-300">
            No due reminders right now.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {dueReminders.map((reminder) => (
              <article key={reminder.customerId} className="rounded-2xl border border-slate-700 bg-slate-950/60 p-4">
                <p className="text-sm font-bold text-white">{reminder.name}</p>
                <p className="mt-1 text-xs text-slate-400">{reminder.phoneNumber}</p>
                <p className="mt-2 text-lg font-black text-cyan-100">{formatCurrency(reminder.balance)}</p>
                <div className="mt-3 flex gap-2">
                  <Link
                    to={`/customers/${reminder.customerId}`}
                    className="rounded-full border border-slate-600 px-3 py-1 text-xs font-semibold text-slate-200"
                  >
                    Open
                  </Link>
                  <a
                    href={reminder.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-cyan-400 px-3 py-1 text-xs font-semibold text-slate-950"
                  >
                    Remind
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-slate-700/40 bg-slate-900/60 p-4 shadow-soft sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black tracking-tight">Customers</h2>
            <p className="text-sm text-slate-300">Tap a customer to see balance and history.</p>
          </div>
          <Link
            to="/customers/new"
            className="rounded-full bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950"
          >
            New
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Filtered</div>
            <div className="mt-1 text-xl font-black">{sortedCustomers.length}</div>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Due</div>
            <div className="mt-1 text-xl font-black text-cyan-100">{dueCustomersCount}</div>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Clear</div>
            <div className="mt-1 text-xl font-black text-emerald-100">{clearCustomersCount}</div>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-950/60 px-4 py-3">
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Due Amount</div>
            <div className="mt-1 text-xl font-black text-amber-100">{formatCurrency(filteredDueTotal)}</div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <input
            className="sm:col-span-2 rounded-2xl border border-slate-600 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
            placeholder="Search by customer name or phone"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            className="rounded-2xl border border-slate-600 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">All customers</option>
            <option value="due">Only due</option>
            <option value="clear">Only clear</option>
          </select>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <select
            className="rounded-2xl border border-slate-600 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="due-desc">Sort: Highest due first</option>
            <option value="due-asc">Sort: Lowest due first</option>
            <option value="name-az">Sort: Name A-Z</option>
            <option value="name-za">Sort: Name Z-A</option>
            <option value="recent">Sort: Recently added</option>
          </select>
          <button
            type="button"
            onClick={handleExportCustomers}
            disabled={sortedCustomers.length === 0}
            className="rounded-2xl border border-cyan-300/40 bg-cyan-400/10 px-4 py-3 text-sm font-semibold text-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Export Filtered CSV
          </button>
          <button
            type="button"
            onClick={handleResetFilters}
            className="rounded-2xl border border-slate-600 bg-slate-950/70 px-4 py-3 text-sm font-semibold text-slate-200"
          >
            Reset Filters
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        ) : null}

        {loading ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-28 animate-pulse rounded-2xl bg-slate-800/70" />
            ))}
          </div>
        ) : sortedCustomers.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-600 p-8 text-center text-slate-300">
            No customers yet. Add the first customer to start tracking udhar.
          </div>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sortedCustomers.map((customer) => (
              <article key={customer._id} className="rounded-2xl border border-slate-700 bg-slate-950/60 p-4">
                <Link
                  to={`/customers/${customer._id}`}
                  className="block transition hover:-translate-y-0.5 hover:text-cyan-100"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-white">{customer.name}</h3>
                      <p className="mt-1 text-sm text-slate-400">{customer.phoneNumber}</p>
                    </div>
                    <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-cyan-100">
                      {customer.balance > 0 ? 'Due' : 'Clear'}
                    </span>
                  </div>
                  <div className="mt-4 text-2xl font-black tracking-tight text-white">
                    {formatCurrency(Math.abs(customer.balance))}
                  </div>
                  <p className="mt-1 text-sm text-slate-400">
                    {customer.balance > 0 ? 'Outstanding amount' : 'No amount pending'}
                  </p>
                </Link>
                <div className="mt-3 flex gap-2">
                  <a
                    href={`tel:${customer.phoneNumber || ''}`}
                    className="rounded-full border border-slate-600 px-3 py-1 text-xs font-semibold text-slate-200"
                  >
                    Call
                  </a>
                  <a
                    href={buildWhatsappUrl(customer)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-cyan-400 px-3 py-1 text-xs font-semibold text-slate-950"
                  >
                    WhatsApp
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
