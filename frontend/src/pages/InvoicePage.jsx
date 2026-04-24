import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCustomer } from '../api/udhar'
import { formatCurrency, formatDate } from '../utils/format'

const SHOP_NAME = import.meta.env.VITE_SHOP_NAME || 'Shree Laxmi Kirana Store'
const SHOP_LOGO = import.meta.env.VITE_SHOP_LOGO || ''
const SHOP_ADDRESS = import.meta.env.VITE_SHOP_ADDRESS || 'Main Road, Your City'

export default function InvoicePage() {
    const { id } = useParams()
    const [customer, setCustomer] = useState(null)
    const [transactions, setTransactions] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let active = true

        async function loadData() {
            try {
                const response = await getCustomer(id)
                if (!active) {
                    return
                }
                setCustomer(response.customer)
                setTransactions(response.transactions)
            } catch (requestError) {
                if (active) {
                    setError(requestError?.response?.data?.message || 'Unable to load invoice')
                }
            } finally {
                if (active) {
                    setLoading(false)
                }
            }
        }

        loadData()

        return () => {
            active = false
        }
    }, [id])

    const totals = useMemo(() => {
        const credit = transactions.filter((tx) => tx.type === 'credit').reduce((sum, tx) => sum + Number(tx.amount || 0), 0)
        const debit = transactions.filter((tx) => tx.type === 'debit').reduce((sum, tx) => sum + Number(tx.amount || 0), 0)
        return {
            credit,
            debit,
            due: credit - debit,
        }
    }, [transactions])

    if (loading) {
        return <div className="rounded-3xl border border-slate-700 bg-slate-900/70 p-6 text-slate-200">Loading invoice...</div>
    }

    if (!customer) {
        return <div className="rounded-3xl border border-slate-700 bg-slate-900/70 p-6 text-slate-200">Customer not found.</div>
    }

    return (
        <div className="space-y-5">
            {error ? <div className="rounded-2xl bg-rose-900/30 px-4 py-3 text-sm text-rose-100">{error}</div> : null}

            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <Link to={`/customers/${customer._id}`} className="rounded-full border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200">
                    Back to Ledger
                </Link>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-full bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950"
                >
                    Print Invoice
                </button>
            </div>

            <section className="rounded-3xl border border-slate-700 bg-white p-6 text-slate-900 shadow-soft print:border-0 print:shadow-none sm:p-8">
                <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                        {SHOP_LOGO ? (
                            <img src={SHOP_LOGO} alt="Shop logo" className="h-14 w-14 rounded-xl border border-slate-200 object-cover" />
                        ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-900 text-xl font-black text-white">{SHOP_NAME.slice(0, 1)}</div>
                        )}
                        <div>
                            <h1 className="text-2xl font-black tracking-tight">{SHOP_NAME}</h1>
                            <p className="text-sm text-slate-500">{SHOP_ADDRESS}</p>
                        </div>
                    </div>

                    <div className="text-right">
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Invoice Summary</p>
                        <p className="mt-2 text-sm text-slate-600">Generated: {formatDate(new Date())}</p>
                    </div>
                </header>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Customer</p>
                        <p className="mt-2 text-lg font-bold">{customer.name}</p>
                        <p className="text-sm text-slate-600">{customer.phoneNumber}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-4 sm:text-right">
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Current Due</p>
                        <p className="mt-2 text-2xl font-black">{formatCurrency(Math.abs(customer.balance))}</p>
                        <p className="text-sm text-slate-600">{customer.balance > 0 ? 'Amount receivable' : 'Customer has advance credit'}</p>
                    </div>
                </div>

                <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-100 text-left text-xs uppercase tracking-[0.2em] text-slate-600">
                            <tr>
                                <th className="px-4 py-3">Date</th>
                                <th className="px-4 py-3">Type</th>
                                <th className="px-4 py-3">Payment</th>
                                <th className="px-4 py-3">Items</th>
                                <th className="px-4 py-3 text-right">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {transactions.length === 0 ? (
                                <tr>
                                    <td className="px-4 py-6 text-slate-500" colSpan={5}>No transactions found.</td>
                                </tr>
                            ) : (
                                transactions.map((transaction) => (
                                    <tr key={transaction._id}>
                                        <td className="px-4 py-3 text-slate-600">{formatDate(transaction.createdAt)}</td>
                                        <td className="px-4 py-3">
                                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${transaction.type === 'credit' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                                                {transaction.type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 uppercase text-slate-600">{transaction.paymentMethod || 'cash'}</td>
                                        <td className="px-4 py-3 text-slate-700">
                                            {transaction.items?.length ? transaction.items.map((item) => `${item.productName} x ${item.quantity}`).join(', ') : '-'}
                                        </td>
                                        <td className="px-4 py-3 text-right font-bold text-slate-900">{formatCurrency(transaction.amount)}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <footer className="mt-6 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl bg-slate-100 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Total credit</p>
                        <p className="mt-2 text-xl font-black">{formatCurrency(totals.credit)}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-100 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Total received</p>
                        <p className="mt-2 text-xl font-black">{formatCurrency(totals.debit)}</p>
                    </div>
                    <div className="rounded-2xl bg-slate-900 p-4 text-white">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Net due</p>
                        <p className="mt-2 text-xl font-black">{formatCurrency(Math.abs(totals.due))}</p>
                    </div>
                </footer>
            </section>
        </div>
    )
}
