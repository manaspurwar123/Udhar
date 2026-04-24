import { useEffect, useMemo, useState } from 'react'
import { createProduct, deleteProduct, getProducts, updateProduct } from '../api/udhar'
import { formatCurrency } from '../utils/format'

const initialForm = { name: '', unitPrice: '', unit: 'pc' }

export default function ProductMasterPage() {
    const [products, setProducts] = useState([])
    const [search, setSearch] = useState('')
    const [form, setForm] = useState(initialForm)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    async function loadProducts(currentSearch = '') {
        try {
            const data = await getProducts(currentSearch ? { search: currentSearch } : {})
            setProducts(data)
        } catch (requestError) {
            setError(requestError?.response?.data?.message || 'Unable to load products')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadProducts()
    }, [])

    async function handleAddProduct(event) {
        event.preventDefault()
        setError('')
        setSaving(true)

        try {
            await createProduct({
                name: form.name.trim(),
                unitPrice: Number(form.unitPrice),
                unit: form.unit.trim() || 'pc',
            })
            setForm(initialForm)
            await loadProducts(search)
        } catch (requestError) {
            setError(requestError?.response?.data?.message || 'Unable to add product')
        } finally {
            setSaving(false)
        }
    }

    async function handleDelete(productId) {
        if (!window.confirm('Delete this product?')) {
            return
        }

        try {
            await deleteProduct(productId)
            await loadProducts(search)
        } catch (requestError) {
            setError(requestError?.response?.data?.message || 'Unable to delete product')
        }
    }

    async function handleToggleActive(product) {
        try {
            await updateProduct(product._id, { isActive: !product.isActive })
            await loadProducts(search)
        } catch (requestError) {
            setError(requestError?.response?.data?.message || 'Unable to update product')
        }
    }

    const activeCount = useMemo(() => products.filter((product) => product.isActive).length, [products])

    return (
        <div className="space-y-6">
            <section className="rounded-3xl border border-slate-700/50 bg-slate-900/70 p-5 text-white shadow-soft sm:p-8">
                <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Product Master</p>
                <h1 className="mt-2 text-3xl font-black tracking-tight">Manage shop product list</h1>
                <p className="mt-2 text-sm text-slate-300">Create reusable products for faster billing during transactions.</p>

                <form className="mt-6 grid gap-3 sm:grid-cols-12" onSubmit={handleAddProduct}>
                    <input
                        className="sm:col-span-5 rounded-2xl border border-slate-600 bg-slate-950/70 px-4 py-3 text-white outline-none focus:border-cyan-400"
                        placeholder="Product name"
                        value={form.name}
                        onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                        required
                    />
                    <input
                        type="number"
                        min="0"
                        step="0.01"
                        className="sm:col-span-3 rounded-2xl border border-slate-600 bg-slate-950/70 px-4 py-3 text-white outline-none focus:border-cyan-400"
                        placeholder="Price"
                        value={form.unitPrice}
                        onChange={(event) => setForm((current) => ({ ...current, unitPrice: event.target.value }))}
                        required
                    />
                    <input
                        className="sm:col-span-2 rounded-2xl border border-slate-600 bg-slate-950/70 px-4 py-3 text-white outline-none focus:border-cyan-400"
                        placeholder="Unit"
                        value={form.unit}
                        onChange={(event) => setForm((current) => ({ ...current, unit: event.target.value }))}
                    />
                    <button
                        type="submit"
                        disabled={saving}
                        className="sm:col-span-2 rounded-2xl bg-cyan-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-70"
                    >
                        {saving ? 'Saving...' : 'Add'}
                    </button>
                </form>

                {error ? <div className="mt-4 rounded-2xl bg-rose-900/30 px-4 py-3 text-sm text-rose-100">{error}</div> : null}
            </section>

            <section className="rounded-3xl border border-slate-700/40 bg-slate-900/50 p-5 text-slate-100 shadow-soft sm:p-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="text-xl font-black tracking-tight">Products</h2>
                        <p className="text-sm text-slate-400">Active: {activeCount} of {products.length}</p>
                    </div>
                    <input
                        className="w-full max-w-xs rounded-2xl border border-slate-600 bg-slate-950/70 px-4 py-2 text-sm text-white outline-none focus:border-cyan-400"
                        placeholder="Search product"
                        value={search}
                        onChange={async (event) => {
                            const next = event.target.value
                            setSearch(next)
                            setLoading(true)
                            await loadProducts(next)
                        }}
                    />
                </div>

                {loading ? (
                    <div className="mt-6 text-sm text-slate-400">Loading products...</div>
                ) : products.length === 0 ? (
                    <div className="mt-6 rounded-2xl border border-dashed border-slate-600 p-8 text-center text-slate-400">
                        No products found.
                    </div>
                ) : (
                    <div className="mt-6 space-y-3">
                        {products.map((product) => (
                            <article
                                key={product._id}
                                className="flex flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-950/50 p-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-lg font-bold text-white">{product.name}</h3>
                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${product.isActive ? 'bg-emerald-900/40 text-emerald-200' : 'bg-slate-700 text-slate-300'}`}>
                                            {product.isActive ? 'active' : 'inactive'}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-sm text-slate-400">{formatCurrency(product.unitPrice)} / {product.unit}</p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => handleToggleActive(product)}
                                        className="rounded-full border border-cyan-400/40 px-4 py-2 text-xs font-semibold text-cyan-200"
                                    >
                                        {product.isActive ? 'Disable' : 'Enable'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(product._id)}
                                        className="rounded-full border border-rose-400/40 px-4 py-2 text-xs font-semibold text-rose-200"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}
