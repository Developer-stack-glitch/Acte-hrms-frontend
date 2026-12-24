import React, { useState, useEffect, useMemo } from 'react';
import {
    Search, RefreshCcw, Clock, Calendar,
    CheckCircle2, X, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import { getRegularisationsApi, updateRegularisationStatusApi, getRegularisationCountsApi } from '../../Action/api';
import DataTable from '../../Common/DataTable';
import Tooltip from '../../Common/Tooltip';
import { useNotifications } from '../../utils/NotificationContext';
import { formatISTDate, formatISTTime } from '../../utils/dateUtils';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const RejectionModal = ({ isOpen, onClose, onConfirm, loading }) => {
    const [reason, setReason] = useState('');

    useEffect(() => {
        if (!isOpen) setReason('');
    }, [isOpen]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!reason.trim()) return toast.error('Please provide a rejection reason');
        onConfirm(reason);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="bg-white rounded-[15px] w-full max-w-md overflow-hidden shadow-md relative z-10 p-8 space-y-6"
                    >
                        <div className="space-y-2">
                            <h3 className="text-xl font-semibold text-gray-900 leading-tight">Reason for Rejection</h3>
                            <p className="text-sm font-medium text-gray-500">Please provide a valid reason for declining this request.</p>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <textarea
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="Example: Incorrect punch timings, proof missing..."
                                className="w-full py-4 px-5 bg-gray-50 border border-gray-200 rounded-[10px] focus:ring-[6px] focus:ring-primary/2 focus:border-primary outline-none transition-all font-semibold text-gray-800 min-h-[120px] resize-none"
                                required
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="py-3 px-6 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full font-medium transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="py-3 px-6 bg-red-600 hover:bg-red-700 text-white rounded-full font-medium transition-all shadow-sm shadow-red-500/20 disabled:opacity-50"
                                >
                                    {loading ? 'Rejecting...' : 'Confirm Reject'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

const getStatusColor = (status) => {
    switch (status) {
        case 'Approved': return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
        case 'Rejected': return 'bg-rose-50 text-rose-700 border-rose-200/80';
        default: return 'bg-amber-50 text-amber-700 border-amber-200/80';
    }
};

const ReasonModal = ({ isOpen, onClose, request }) => {
    return (
        <AnimatePresence>
            {request && isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ scale: 0.96, opacity: 0, y: 8 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.96, opacity: 0, y: 8 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="relative w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden p-6"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-gray-900">Request Details</h3>
                            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                                <X size={20} />
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-full bg-primary/5 flex items-center justify-center text-primary font-bold text-lg">
                                    {request.employee_name?.charAt(0)}
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-900">{request.employee_name}</h4>
                                    <p className="text-sm text-gray-500">{request.emp_id}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4 bg-gray-50 p-3 rounded-xl">
                                <div>
                                    <span className="text-[11px] font-bold text-gray-400 uppercase">Date</span>
                                    <p className="text-[13px] font-semibold text-gray-700">{format(parseISO(request.date), 'MMM dd, yyyy')}</p>
                                </div>
                                <div>
                                    <span className="text-[11px] font-bold text-gray-400 uppercase">Correction Time</span>
                                    <p className="text-[13px] font-semibold text-gray-700">
                                        {request.check_in && request.check_out
                                            ? `${request.check_in.substring(0, 5)} - ${request.check_out.substring(0, 5)}`
                                            : request.check_in
                                                ? `In: ${request.check_in.substring(0, 5)} (Punch In Only)`
                                                : request.check_out
                                                    ? `Out: ${request.check_out.substring(0, 5)} (Punch Out Only)`
                                                    : '--'}
                                    </p>
                                </div>
                            </div>
                            {request.status && request.status !== 'Pending' && (
                                <div className="grid grid-cols-2 gap-4 bg-gray-50 p-3 rounded-xl border border-gray-100">
                                    <div>
                                        <span className="text-[11px] font-bold text-gray-400 uppercase">Status</span>
                                        <div className="mt-1">
                                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusColor(request.status)}`}>
                                                {request.status}
                                            </span>
                                        </div>
                                    </div>
                                    <div>
                                        <span className="text-[11px] font-bold text-gray-400 uppercase">
                                            {request.status === 'Approved' ? 'Approved By' : 'Processed By'}
                                        </span>
                                        <p className="text-[13px] font-semibold text-gray-700 mt-1">
                                            {request.approved_by_name || (request.approved_by ? `User #${request.approved_by}` : 'Admin')}
                                        </p>
                                    </div>
                                </div>
                            )}
                            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                <span className="text-[11px] font-bold text-gray-400 uppercase mb-1 block">Reason</span>
                                <p className="text-[13px] text-gray-600 font-medium leading-relaxed italic">"{request.reason}"</p>
                            </div>
                            {request.rejection_reason && (
                                <div className="bg-rose-50/70 p-3.5 rounded-xl border border-rose-100">
                                    <span className="text-[11px] font-bold text-rose-500 uppercase mb-1 block">Rejection Note</span>
                                    <p className="text-[13px] text-rose-700 font-medium leading-relaxed italic">
                                        "{request.rejection_reason}"
                                    </p>
                                </div>
                            )}
                        </div>
                        <button
                            onClick={onClose}
                            className="w-full mt-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-full transition-all"
                        >
                            Close
                        </button>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

const Regularisations = () => {
    const [loading, setLoading] = useState(true);
    const [requests, setRequests] = useState([]);
    const [searchTerm, setSearchTerm] = useState(() => localStorage.getItem('regularisations_searchTerm') || '');
    const [statusFilter, setStatusFilter] = useState(() => localStorage.getItem('regularisations_statusFilter') || 'All');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [isRejectionModalOpen, setIsRejectionModalOpen] = useState(false);
    const [requestToReject, setRequestToReject] = useState(null);
    const [counts, setCounts] = useState({ All: 0, Pending: 0, Approved: 0, Rejected: 0 });
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [selectedRequestForReason, setSelectedRequestForReason] = useState(null);
    const [reasonModalOpen, setReasonModalOpen] = useState(false);

    const [totalRequests, setTotalRequests] = useState(0);
    const { regularisationRefreshKey } = useNotifications();

    const userInfo = useMemo(() => JSON.parse((localStorage.getItem('userInfo') || sessionStorage.getItem('userInfo')) || '{}'), []);
    const userRole = (userInfo.role || '').toLowerCase().trim();
    const userId = userInfo._id || userInfo.id;
    const isAdmin = userRole === 'admin' || userRole === 'superadmin' || userRole === 'hr executive' || userRole.includes('admin') || userRole.includes('hr');
    const isReportingManager = useMemo(() => requests.some(r => {
        if (!r.reporting_manager) return false;
        const managers = String(r.reporting_manager).split(',').map(m => m.trim());
        return managers.includes(String(userId)) && String(r.user_id) !== String(userId);
    }), [requests, userId]);

    useEffect(() => {
        localStorage.setItem('regularisations_searchTerm', searchTerm);
    }, [searchTerm]);

    useEffect(() => {
        localStorage.setItem('regularisations_statusFilter', statusFilter);
    }, [statusFilter]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchRequests();
        }, 400); // debounce search & date filters
        return () => clearTimeout(timeoutId);
    }, [refreshKey, statusFilter, page, pageSize, searchTerm, startDate, endDate, regularisationRefreshKey]);

    const fetchRequests = async () => {
        try {
            setLoading(true);
            const params = {
                page: page,
                limit: pageSize,
                search: searchTerm,
                ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
                ...(startDate ? { startDate } : {}),
                ...(endDate ? { endDate } : {}),
                ...(!isAdmin ? { reporting_manager: userId, personal_user_id: userId } : {})
            };
            const countParams = {
                ...(startDate ? { startDate } : {}),
                ...(endDate ? { endDate } : {}),
            };
            const [res, countsRes] = await Promise.all([
                getRegularisationsApi(params),
                getRegularisationCountsApi(countParams)
            ]);
            setRequests(res.data?.data || res.data || []);
            setTotalRequests(res.data?.total || res.data?.length || 0);
            setCounts({
                All: countsRes.data?.Requested || 0,
                Pending: countsRes.data?.Pending || 0,
                Approved: countsRes.data?.Approved || 0,
                Rejected: countsRes.data?.Rejected || 0
            });
        } catch (error) {
            console.error('Error fetching regularisations:', error);
            toast.error('Failed to load requests');
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (id, status, rejectionReason = null) => {
        try {
            await updateRegularisationStatusApi(id, { status, rejection_reason: rejectionReason });
            toast.success(`Request ${status.toLowerCase()} successfully`);
            setIsRejectionModalOpen(false);
            setRequestToReject(null);
            setRefreshKey(prev => prev + 1);
        } catch (error) {
            console.error('Error updating status:', error);
            toast.error('Failed to update status');
        }
    };


    const columns = useMemo(() => {
        const cols = [
            {
                header: 'S. No.',
                key: 'id',
                render: (val, row, idx) => (
                    <span className="text-[13px] font-medium text-gray-600">
                        {((page - 1) * pageSize) + idx + 1}
                    </span>
                )
            },
            {
                header: 'Employee Name',
                key: 'employee_name',
                render: (val, row) => (
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/5 flex items-center justify-center text-primary font-bold text-[12px] border border-primary/10">
                            {(val || 'E').charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                                {String(row.user_id) === String(userId) ? (
                                    <>
                                        <span className="text-[13px] font-semibold text-gray-800">{val}</span>
                                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 text-[9px] font-black uppercase tracking-wider border border-blue-100">Self</span>
                                    </>
                                ) : (
                                    <>
                                        <span className="text-[13px] font-semibold text-gray-800">{val}</span>
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-wider border border-emerald-100">Team</span>
                                    </>
                                )}
                            </div>
                            <span className="text-[11px] text-gray-500">{row.emp_id}</span>
                        </div>
                    </div>
                )
            },
            {
                header: 'Date',
                key: 'date',
                render: (val) => (
                    <div className="flex items-center gap-2 text-[13px] font-medium text-gray-600">
                        <Calendar size={14} className="text-primary/60" />
                        {format(parseISO(val), 'MMM dd, yyyy')}
                    </div>
                )
            },
            {
                header: 'Raised Date',
                key: 'created_at',
                render: (val) => (
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2 text-[13px] font-medium text-gray-600">
                            <Calendar size={14} className="text-orange-400" />
                            {formatISTDate(val)}
                        </div>
                        <span className="text-[11px] text-gray-400 font-medium ml-[22px]">
                            {formatISTTime(val)}
                        </span>
                    </div>
                )
            },
            {
                header: 'Correction',
                key: 'shift_time',
                render: (val, row) => (
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2 text-[13px] font-bold text-gray-700">
                            <Clock size={14} className="text-primary/60" />
                            {row.check_in && row.check_out ? (
                                `${row.check_in.substring(0, 5)} - ${row.check_out.substring(0, 5)}`
                            ) : row.check_in ? (
                                <span className="text-emerald-700 font-semibold">In: {row.check_in.substring(0, 5)}</span>
                            ) : row.check_out ? (
                                <span className="text-orange-700 font-semibold">Out: {row.check_out.substring(0, 5)}</span>
                            ) : (
                                '--'
                            )}
                        </div>
                        <span className="text-[11px] text-gray-400 font-medium">
                            {row.check_in && row.check_out
                                ? 'Punch In & Out'
                                : row.check_in
                                    ? 'Punch In Only'
                                    : 'Punch Out Only'}
                        </span>
                    </div>
                )
            },
            {
                header: 'Reason',
                key: 'reason',
                className: 'min-w-[180px] max-w-[220px]',
                render: (val, row) => {
                    const limit = 32;
                    const isLong = val && val.length > limit;
                    return (
                        <div className="flex flex-col max-w-[210px] whitespace-normal">
                            <span className="text-[12.5px] text-gray-700 font-medium line-clamp-2 leading-relaxed" title={val}>
                                {val || 'N/A'}
                            </span>
                            {isLong && (
                                <button
                                    onClick={() => {
                                        setSelectedRequestForReason(row);
                                        setReasonModalOpen(true);
                                    }}
                                    className="text-[11px] text-primary hover:text-primary/80 font-bold hover:underline w-fit mt-1 inline-flex items-center gap-0.5"
                                >
                                    View More
                                </button>
                            )}
                        </div>
                    );
                }
            },
            {
                header: 'Status',
                key: 'status',
                className: 'min-w-[190px] max-w-[240px]',
                render: (val, row) => (
                    <div className="flex flex-col items-start gap-1 max-w-[220px] whitespace-normal">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-bold border tracking-wide inline-flex items-center gap-1.5 w-fit shadow-2xs ${getStatusColor(val)}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                                val === 'Approved' ? 'bg-emerald-500' : val === 'Rejected' ? 'bg-rose-500' : 'bg-amber-500'
                            }`} />
                            {val}
                        </span>
                        {row.rejection_reason && (
                            <div
                                onClick={() => {
                                    setSelectedRequestForReason(row);
                                    setReasonModalOpen(true);
                                }}
                                className="mt-1 flex flex-col p-1.5 px-2 rounded-lg bg-rose-50/90 hover:bg-rose-100 border border-rose-200/70 cursor-pointer transition-all w-full text-left group shadow-2xs"
                                title="Click to view full rejection note"
                            >
                                <div className="flex items-center gap-1 text-[10px] font-bold text-rose-600 uppercase tracking-wider">
                                    <AlertCircle size={10} className="shrink-0 text-rose-500" />
                                    <span>Rejection Note</span>
                                </div>
                                <p className="text-[11px] text-rose-800 font-medium leading-snug line-clamp-2 mt-0.5 break-words">
                                    "{row.rejection_reason}"
                                </p>
                            </div>
                        )}
                    </div>
                )
            },
            {
                header: 'Reviewed By',
                key: 'approved_by_name',
                className: 'min-w-[140px]',
                render: (val, row) => (
                    <div className="flex flex-col justify-center">
                        {row.status === 'Pending' ? (
                            <span className="text-gray-300 font-medium text-[13px]">—</span>
                        ) : (
                            <>
                                <span className="text-[13px] font-semibold text-gray-800 leading-tight">
                                    {val || (row.approved_by ? `User #${row.approved_by}` : 'Admin')}
                                </span>
                                <span className={`text-[10.5px] font-semibold flex items-center gap-1.5 mt-1 ${
                                    row.status === 'Approved' ? 'text-emerald-600' : 'text-rose-600'
                                }`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${
                                        row.status === 'Approved' ? 'bg-emerald-500' : 'bg-rose-500'
                                    }`} />
                                    {row.status === 'Approved' ? 'Approved' : 'Rejected'}
                                </span>
                            </>
                        )}
                    </div>
                )
            }
        ];

        const isManagerForAny = requests.some(r => {
            const isRowMgr = r.reporting_manager && String(r.reporting_manager).split(',').map(m => m.trim()).includes(String(userId));
            return (isAdmin || isRowMgr) && r.status === 'Pending' && String(r.user_id) !== String(userId);
        });

        if (isAdmin || isManagerForAny) {
            cols.push({
                header: 'Actions',
                key: 'actions',
                align: 'center',
                className: 'min-w-[100px]',
                render: (val, row) => {
                    const isRowManager = row.reporting_manager && String(row.reporting_manager).split(',').map(m => m.trim()).includes(String(userId));
                    const canAct = row.status === 'Pending' && String(row.user_id) !== String(userId) && (isAdmin || isRowManager);

                    if (!canAct) {
                        return <span className="text-gray-300 font-medium text-[13px]">—</span>;
                    }

                    return (
                        <div className="flex items-center justify-center gap-2">
                            <Tooltip text="Approve Request" position="bottom">
                                <button
                                    onClick={() => handleStatusUpdate(row.id, 'Approved')}
                                    className="p-1.5 text-emerald-600 hover:text-emerald-700 bg-emerald-50/80 hover:bg-emerald-100 rounded-lg transition-all border border-emerald-200/60 shadow-2xs hover:scale-105 active:scale-95"
                                >
                                    <CheckCircle2 size={16} />
                                </button>
                            </Tooltip>
                            <Tooltip text="Reject Request" position="bottom">
                                <button
                                    onClick={() => {
                                        setRequestToReject(row);
                                        setIsRejectionModalOpen(true);
                                    }}
                                    className="p-1.5 text-rose-600 hover:text-rose-700 bg-rose-50/80 hover:bg-rose-100 rounded-lg transition-all border border-rose-200/60 shadow-2xs hover:scale-105 active:scale-95"
                                >
                                    <X size={16} />
                                </button>
                            </Tooltip>
                        </div>
                    );
                }
            });
        }

        return cols;
    }, [requests, page, pageSize, isAdmin, userId]);

    return (
        <div className="flex flex-col h-full bg-white space-y-0">
            <div className="p-5 md:p-6 border-b border-gray-100 bg-white">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-xl md:text-2xl font-semibold text-gray-900 tracking-tight flex items-center gap-2.5">
                            {isAdmin || isReportingManager ? 'Team Regularisations' : 'My Regularisations'}
                            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11.5px] font-bold">
                                {totalRequests} Total
                            </span>
                        </h2>
                        <p className="text-[13px] text-gray-500 font-medium mt-0.5">
                            {isAdmin || isReportingManager ? 'Review and manage attendance correction requests for your team' : 'Manage and track your attendance correction requests'}
                        </p>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                        {/* Quick Preset: This Month */}
                        <button
                            type="button"
                            onClick={() => {
                                const now = new Date();
                                const firstDay = format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd');
                                const lastDay = format(new Date(now.getFullYear(), now.getMonth() + 1, 0), 'yyyy-MM-dd');
                                if (startDate === firstDay && endDate === lastDay) {
                                    setStartDate('');
                                    setEndDate('');
                                } else {
                                    setStartDate(firstDay);
                                    setEndDate(lastDay);
                                }
                                setPage(1);
                            }}
                            className={`px-3 py-1.5 text-[12px] font-semibold rounded-xl border transition-all whitespace-nowrap shrink-0 ${startDate && endDate && startDate.startsWith(format(new Date(), 'yyyy-MM'))
                                ? 'bg-primary text-white border-primary shadow-xs'
                                : 'bg-gray-50/80 hover:bg-gray-100 text-gray-600 border-gray-200'
                                }`}
                        >
                            This Month
                        </button>

                        {/* Date Filter Range Capsule */}
                        <div className="flex items-center bg-gray-50/80 hover:bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 transition-all focus-within:border-primary focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/10 shadow-2xs">
                            <Calendar size={14} className="text-primary/70 shrink-0 mr-2" />
                            <DatePicker
                                selected={startDate ? new Date(startDate) : null}
                                onChange={(date) => {
                                    setStartDate(date ? format(date, 'yyyy-MM-dd') : '');
                                    setPage(1);
                                }}
                                dateFormat="dd-MM-yyyy"
                                placeholderText="From date"
                                className="bg-transparent border-none text-[12px] font-medium text-gray-700 outline-none w-[78px] cursor-pointer p-0 placeholder:text-gray-400"
                                popperPlacement="bottom-start"
                                portalId="root"
                            />
                            <span className="text-gray-300 mx-1.5 text-xs font-light">to</span>
                            <DatePicker
                                selected={endDate ? new Date(endDate) : null}
                                onChange={(date) => {
                                    setEndDate(date ? format(date, 'yyyy-MM-dd') : '');
                                    setPage(1);
                                }}
                                dateFormat="dd-MM-yyyy"
                                placeholderText="To date"
                                className="bg-transparent border-none text-[12px] font-medium text-gray-700 outline-none w-[78px] cursor-pointer p-0 placeholder:text-gray-400"
                                popperPlacement="bottom-start"
                                portalId="root"
                            />
                            {(startDate || endDate) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStartDate('');
                                        setEndDate('');
                                        setPage(1);
                                    }}
                                    title="Clear date filter"
                                    className="ml-1.5 p-0.5 text-gray-400 hover:text-rose-500 rounded-full hover:bg-gray-200/60 transition-colors"
                                >
                                    <X size={13} />
                                </button>
                            )}
                        </div>

                        {/* Search and Refresh locked together */}
                        <div className="flex items-center gap-2 shrink-0">
                            <div className="relative group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors" size={15} />
                                <input
                                    type="text"
                                    placeholder="Search requests..."
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setPage(1);
                                    }}
                                    className="pl-8.5 pr-3 py-1.5 bg-gray-50/80 hover:bg-gray-50 border border-gray-200 focus:border-primary focus:bg-white rounded-xl text-[12.5px] font-medium outline-none w-44 md:w-52 focus:ring-2 focus:ring-primary/10 transition-all placeholder:text-gray-400"
                                />
                            </div>

                            <button
                                onClick={() => setRefreshKey(prev => prev + 1)}
                                title="Refresh data"
                                className="p-2 text-gray-500 hover:text-primary transition-all rounded-xl hover:bg-primary/5 border border-gray-200 bg-gray-50/80 hover:bg-white shadow-2xs shrink-0"
                            >
                                <RefreshCcw size={15} className={loading ? 'animate-spin' : ''} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="px-6 py-3.5 bg-gray-50/50 border-b border-gray-100 flex items-center gap-3 overflow-x-auto no-scrollbar">
                {[
                    { label: 'All Status', value: 'All', color: 'text-gray-500', activeClass: 'border-slate-300 bg-white shadow-xs' },
                    { label: 'Approved', value: 'Approved', color: 'text-green-600', activeClass: 'border-green-300 bg-green-50/70 shadow-xs' },
                    { label: 'Rejected', value: 'Rejected', color: 'text-red-500', activeClass: 'border-red-300 bg-red-50/70 shadow-xs' },
                    { label: 'Pending', value: 'Pending', color: 'text-orange-500', activeClass: 'border-orange-300 bg-orange-50/70 shadow-xs' }
                ].map((item) => (
                    <button
                        key={item.value}
                        onClick={() => setStatusFilter(item.value)}
                        className={`flex items-center gap-2.5 px-4 py-2 bg-white rounded-xl border transition-all duration-200 min-w-fit active:scale-[0.98] text-[13px] font-semibold ${statusFilter === item.value
                            ? `${item.activeClass} text-gray-900`
                            : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        <span>{item.label}</span>
                        <span className={`text-[13px] font-bold ${item.color}`}>
                            {counts[item.value]}
                        </span>
                    </button>
                ))}
            </div>

            <div className="flex-1">
                <DataTable
                    columns={columns}
                    data={requests}
                    isLoading={loading}
                    emptyMessage="No regularisation requests found"
                    pagination={{
                        current: page,
                        pageSize: pageSize,
                        total: totalRequests,
                        onChange: (p) => setPage(p),
                        onPageSizeChange: (s) => {
                            setPageSize(s);
                            setPage(1);
                        }
                    }}
                />
            </div>

            <RejectionModal
                isOpen={isRejectionModalOpen}
                onClose={() => setIsRejectionModalOpen(false)}
                onConfirm={(reason) => handleStatusUpdate(requestToReject?.id, 'Rejected', reason)}
                loading={loading}
            />

            <ReasonModal
                isOpen={reasonModalOpen}
                onClose={() => setReasonModalOpen(false)}
                request={selectedRequestForReason}
            />
        </div>
    );
};

export default Regularisations;
