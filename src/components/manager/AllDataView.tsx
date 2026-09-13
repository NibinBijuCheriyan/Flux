import { useState, useMemo } from 'react'
import { format } from 'date-fns'
import { Database, Search, FileSpreadsheet, Trash2, Calendar, X } from 'lucide-react'
import * as XLSX from 'xlsx'
import { useFormEntries } from '../../hooks/useFormEntries'
import { useUsers } from '../../hooks/useUsers'
import { LoadingSpinner } from '../shared/LoadingSpinner'

type DateFilterType = 'all' | 'today' | 'yesterday' | 'week' | 'month' | 'this_month' | 'specific' | 'custom'

export function AllDataView() {
    const { entries, loading, deleteEntry } = useFormEntries()
    const { users } = useUsers()
    const [searchTerm, setSearchTerm] = useState('')
    const [employeeFilter, setEmployeeFilter] = useState('all')
    const [dateFilter, setDateFilter] = useState<DateFilterType>('all')
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')

    const handleDateFilterChange = (val: DateFilterType) => {
        setDateFilter(val)
        if (val === 'specific') {
            if (!startDate) setStartDate(format(new Date(), 'yyyy-MM-dd'))
        } else if (val === 'custom') {
            if (!startDate && !endDate) {
                const todayStr = format(new Date(), 'yyyy-MM-dd')
                const weekAgo = new Date()
                weekAgo.setDate(weekAgo.getDate() - 7)
                setStartDate(format(weekAgo, 'yyyy-MM-dd'))
                setEndDate(todayStr)
            }
        }
    }

    const resetFilters = () => {
        setSearchTerm('')
        setEmployeeFilter('all')
        setDateFilter('all')
        setStartDate('')
        setEndDate('')
    }

    const filteredEntries = useMemo(() => {
        return entries.filter((entry) => {
            const matchesSearch =
                entry.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                entry.service_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
                entry.token_used?.toLowerCase().includes(searchTerm.toLowerCase())

            const matchesEmployee =
                employeeFilter === 'all' || entry.employee_id === employeeFilter

            const matchesDate = (() => {
                if (dateFilter === 'all') return true
                if (!entry.submitted_at) return false

                const entryDate = new Date(entry.submitted_at)

                if (dateFilter === 'today') {
                    return format(entryDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')
                }

                if (dateFilter === 'yesterday') {
                    const yesterday = new Date()
                    yesterday.setDate(yesterday.getDate() - 1)
                    return format(entryDate, 'yyyy-MM-dd') === format(yesterday, 'yyyy-MM-dd')
                }

                if (dateFilter === 'week') {
                    const sevenDaysAgo = new Date()
                    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
                    sevenDaysAgo.setHours(0, 0, 0, 0)
                    return entryDate >= sevenDaysAgo
                }

                if (dateFilter === 'month') {
                    const thirtyDaysAgo = new Date()
                    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
                    thirtyDaysAgo.setHours(0, 0, 0, 0)
                    return entryDate >= thirtyDaysAgo
                }

                if (dateFilter === 'this_month') {
                    const now = new Date()
                    return (
                        entryDate.getMonth() === now.getMonth() &&
                        entryDate.getFullYear() === now.getFullYear()
                    )
                }

                if (dateFilter === 'specific') {
                    if (!startDate) return true
                    return format(entryDate, 'yyyy-MM-dd') === startDate
                }

                if (dateFilter === 'custom') {
                    let ok = true
                    if (startDate) {
                        const start = new Date(`${startDate}T00:00:00`)
                        ok = ok && entryDate >= start
                    }
                    if (endDate) {
                        const end = new Date(`${endDate}T23:59:59.999`)
                        ok = ok && entryDate <= end
                    }
                    return ok
                }

                return true
            })()

            return matchesSearch && matchesEmployee && matchesDate
        })
    }, [entries, searchTerm, employeeFilter, dateFilter, startDate, endDate])

    const totalServiceCharge = useMemo(
        () => filteredEntries.reduce((sum, e) => sum + Number(e.service_charge || 0), 0),
        [filteredEntries]
    )
    const totalBankCharge = useMemo(
        () => filteredEntries.reduce((sum, e) => sum + Number(e.bank_charge || 0), 0),
        [filteredEntries]
    )
    const totalRevenue = totalServiceCharge + totalBankCharge

    const handleDelete = async (id: string) => {
        if (window.confirm('Are you sure you want to delete this entry? This action cannot be undone.')) {
            const { error } = await deleteEntry(id)
            if (error) {
                alert('Error deleting entry')
                console.error(error)
            }
        }
    }

    const exportToExcel = () => {
        const dataToExport = filteredEntries.map((entry) => ({
            'Date/Time': format(new Date(entry.submitted_at), 'yyyy-MM-dd HH:mm'),
            'Employee': users.find((u) => u.id === entry.employee_id)?.email || 'Unknown',
            'Customer Name': entry.customer_name,
            'Service Type': entry.service_type,
            'Status': entry.status,
            'Payment Method': entry.payment_method || '-',
            'Service Charge': entry.service_charge || 0,
            'Bank Charge': entry.bank_charge || 0,
            'Total Amount': (entry.service_charge || 0) + (entry.bank_charge || 0)
        }))

        const ws = XLSX.utils.json_to_sheet(dataToExport)
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, "All Entries")

        // Generate filename
        let dateSuffix = format(new Date(), 'yyyy-MM-dd')
        if (dateFilter === 'specific' && startDate) {
            dateSuffix = startDate
        } else if (dateFilter === 'custom') {
            if (startDate && endDate) {
                dateSuffix = `${startDate}_to_${endDate}`
            } else if (startDate) {
                dateSuffix = `from_${startDate}`
            } else if (endDate) {
                dateSuffix = `to_${endDate}`
            }
        } else if (dateFilter !== 'all') {
            dateSuffix = `${dateFilter}_${format(new Date(), 'yyyy-MM-dd')}`
        }

        const fileName = `All_Data_${dateSuffix}.xlsx`
        XLSX.writeFile(wb, fileName)
    }

    if (loading) return <LoadingSpinner />

    const hasActiveFilters = searchTerm !== '' || employeeFilter !== 'all' || dateFilter !== 'all'

    return (
        <div className="card">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
                        <Database className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">All Form Entries</h2>
                        <p className="text-sm text-gray-500">View and manage all customer submissions</p>
                    </div>
                </div>
                <button onClick={exportToExcel} className="btn-secondary flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-green-600" />
                    Export Excel
                </button>
            </div>

            {/* Filters */}
            <div className="space-y-3 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search customer, service, token..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="input pl-10"
                        />
                    </div>

                    <select
                        value={employeeFilter}
                        onChange={(e) => setEmployeeFilter(e.target.value)}
                        className="input"
                    >
                        <option value="all">All Employees</option>
                        {users
                            .filter((u) => u.role === 'employee')
                            .map((user) => (
                                <option key={user.id} value={user.id}>
                                    {user.email}
                                </option>
                            ))}
                    </select>

                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                        <select
                            value={dateFilter}
                            onChange={(e) => handleDateFilterChange(e.target.value as DateFilterType)}
                            className="input pl-10"
                        >
                            <option value="all">All Time</option>
                            <option value="specific">Specific Date (Single Day)</option>
                            <option value="custom">Date Range (From — To)</option>
                            <option value="today">Today</option>
                            <option value="yesterday">Yesterday</option>
                            <option value="week">Last 7 Days</option>
                            <option value="month">Last 30 Days</option>
                            <option value="this_month">This Month</option>
                        </select>
                    </div>
                </div>

                {/* Sub-bar for Specific Date Picker */}
                {dateFilter === 'specific' && (
                    <div className="flex flex-wrap items-center gap-3 p-3 bg-indigo-50/80 border border-indigo-100 rounded-xl text-sm">
                        <div className="flex items-center gap-1.5 font-semibold text-indigo-900">
                            <Calendar className="w-4 h-4 text-indigo-600" />
                            <span>Select Specific Date:</span>
                        </div>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="input py-1.5 px-3 bg-white text-sm max-w-[200px]"
                        />
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setStartDate(format(new Date(), 'yyyy-MM-dd'))}
                                className="px-2.5 py-1 text-xs font-medium rounded-md bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100/60 transition-colors"
                            >
                                Today
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const y = new Date()
                                    y.setDate(y.getDate() - 1)
                                    setStartDate(format(y, 'yyyy-MM-dd'))
                                }}
                                className="px-2.5 py-1 text-xs font-medium rounded-md bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100/60 transition-colors"
                            >
                                Yesterday
                            </button>
                        </div>
                        {startDate && (
                            <button
                                type="button"
                                onClick={() => setStartDate('')}
                                className="text-xs text-gray-500 hover:text-red-600 ml-auto flex items-center gap-1"
                            >
                                <X className="w-3.5 h-3.5" /> Clear Date
                            </button>
                        )}
                    </div>
                )}

                {/* Sub-bar for Date Range (From - To) Picker */}
                {dateFilter === 'custom' && (
                    <div className="flex flex-wrap items-center gap-3 p-3 bg-indigo-50/80 border border-indigo-100 rounded-xl text-sm">
                        <div className="flex items-center gap-1.5 font-semibold text-indigo-900">
                            <Calendar className="w-4 h-4 text-indigo-600" />
                            <span>Select Date Range:</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-gray-600">From</span>
                            <input
                                type="date"
                                value={startDate}
                                max={endDate || undefined}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="input py-1.5 px-3 bg-white text-sm"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-gray-600">To</span>
                            <input
                                type="date"
                                value={endDate}
                                min={startDate || undefined}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="input py-1.5 px-3 bg-white text-sm"
                            />
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => {
                                    const todayStr = format(new Date(), 'yyyy-MM-dd')
                                    setStartDate(todayStr)
                                    setEndDate(todayStr)
                                }}
                                className="px-2.5 py-1 text-xs font-medium rounded-md bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100/60 transition-colors"
                            >
                                Today
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const todayStr = format(new Date(), 'yyyy-MM-dd')
                                    const d = new Date()
                                    d.setDate(d.getDate() - 7)
                                    setStartDate(format(d, 'yyyy-MM-dd'))
                                    setEndDate(todayStr)
                                }}
                                className="px-2.5 py-1 text-xs font-medium rounded-md bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100/60 transition-colors"
                            >
                                Last 7 Days
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const now = new Date()
                                    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
                                    setStartDate(format(firstDay, 'yyyy-MM-dd'))
                                    setEndDate(format(now, 'yyyy-MM-dd'))
                                }}
                                className="px-2.5 py-1 text-xs font-medium rounded-md bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100/60 transition-colors"
                            >
                                This Month
                            </button>
                        </div>
                        {(startDate || endDate) && (
                            <button
                                type="button"
                                onClick={() => { setStartDate(''); setEndDate(''); }}
                                className="text-xs text-gray-500 hover:text-red-600 ml-auto flex items-center gap-1"
                            >
                                <X className="w-3.5 h-3.5" /> Clear Range
                            </button>
                        )}
                    </div>
                )}

                {/* Active Filter Pill & Reset */}
                {hasActiveFilters && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600">
                        <div className="flex items-center gap-2">
                            <span className="inline-block w-2 h-2 rounded-full bg-indigo-500"></span>
                            <span>
                                Showing <strong>{filteredEntries.length}</strong> matching {filteredEntries.length === 1 ? 'entry' : 'entries'}
                                {dateFilter === 'today' && ' for Today'}
                                {dateFilter === 'yesterday' && ' for Yesterday'}
                                {dateFilter === 'week' && ' in Last 7 Days'}
                                {dateFilter === 'month' && ' in Last 30 Days'}
                                {dateFilter === 'this_month' && ' for This Month'}
                                {dateFilter === 'specific' && startDate && ` on ${startDate}`}
                                {dateFilter === 'custom' && (startDate || endDate) && ` (${startDate || 'any'} to ${endDate || 'present'})`}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="text-indigo-600 hover:text-indigo-800 font-medium hover:underline flex items-center gap-1"
                        >
                            <X className="w-3.5 h-3.5" /> Reset all filters
                        </button>
                    </div>
                )}
            </div>

            {/* Table */}
            <div className="overflow-x-auto overflow-y-auto max-h-[60vh] border border-gray-200 rounded-lg">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b-2 border-gray-200">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Date/Time
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Employee
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Customer
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Service
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                S. Charge
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                B. Charge
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Payment
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {filteredEntries.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="px-4 py-8 text-center text-gray-500">
                                    No entries found
                                </td>
                            </tr>
                        ) : (
                            filteredEntries.map((entry) => (
                                <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                        {format(new Date(entry.submitted_at), 'MMM dd, HH:mm')}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                        {users.find((u) => u.id === entry.employee_id)?.email || 'Unknown'}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                        {entry.customer_name}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                                        {entry.service_type}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 font-medium">
                                        ₹{Number(entry.service_charge || 0).toFixed(2)}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                                        ₹{Number(entry.bank_charge || 0).toFixed(2)}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                            {entry.payment_method || 'N/A'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                                        <button
                                            onClick={() => handleDelete(entry.id)}
                                            className="text-red-600 hover:text-red-900 transition-colors p-1 rounded hover:bg-red-50"
                                            title="Delete Entry"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Summary & Totals */}
            <div className="mt-6 pt-6 border-t border-gray-200 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-gray-600">
                    Showing <strong>{filteredEntries.length}</strong> of{' '}
                    <strong>{entries.length}</strong> total entries
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                    <span className="text-gray-600">
                        Service: <strong className="text-gray-900 font-semibold">₹{totalServiceCharge.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                    </span>
                    <span className="text-gray-600">
                        Bank: <strong className="text-gray-900 font-semibold">₹{totalBankCharge.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                    </span>
                    <span className="text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100 font-bold">
                        Total: ₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                </div>
            </div>
        </div>
    )
}
