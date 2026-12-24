import React, { useState } from 'react';
import {
    Bell, Check, Clock, Info, AlertTriangle, Monitor,
    LifeBuoy, FileText, Briefcase, Wallet, CalendarClock, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotifications } from '../utils/NotificationContext';
import { parseTimestamp } from '../utils/dateUtils';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const ADMIN_ROLES = ['admin', 'superadmin', 'hr executive'];

const NotificationBell = () => {
    const [isOpen, setIsOpen] = useState(false);
    const { notifications, unreadCount, markAsRead, markAllRead, isConnected } = useNotifications();
    const [filter, setFilter] = useState('all'); // 'all' or 'unread'
    const [markingAllRead, setMarkingAllRead] = useState(false);
    const navigate = useNavigate();

    const handleMarkAllRead = async () => {
        if (markingAllRead || unreadCount === 0) return;
        setMarkingAllRead(true);
        try {
            await markAllRead();
        } finally {
            setMarkingAllRead(false);
        }
    };

    const filteredNotifications = filter === 'unread'
        ? notifications.filter(n => !n.is_read)
        : notifications;

    const getIcon = (type) => {
        const t = String(type || '').toLowerCase();
        if (t === 'attendance' || t === 'regularisation') return <Clock className="text-blue-500" size={16} />;
        if (t === 'shift_assigned') return <CalendarClock className="text-cyan-500" size={16} />;
        if (t === 'leave' || t === 'request') return <AlertTriangle className="text-orange-500" size={16} />;
        if (t === 'reimbursement' || t.startsWith('payroll_')) return <Wallet className="text-emerald-500" size={16} />;
        if (t === 'asset') return <Monitor className="text-indigo-500" size={16} />;
        if (t.startsWith('helpdesk_')) return <LifeBuoy className="text-rose-500" size={16} />;
        if (t.startsWith('policy_')) return <FileText className="text-violet-500" size={16} />;
        if (t.startsWith('job_') || t.includes('applicant') || t === 'interview_scheduled' || t === 'offer_sent') {
            return <Briefcase className="text-amber-500" size={16} />;
        }
        if (t === 'info') return <Info className="text-gray-500" size={16} />;
        return <Bell className="text-gray-500" size={16} />;
    };

    const handleNotificationClick = (notification) => {
        if (!notification.is_read) markAsRead(notification.id);
        setIsOpen(false);

        let data = {};
        try {
            data = typeof notification.data === 'string'
                ? JSON.parse(notification.data)
                : (notification.data || {});
        } catch (e) {
            console.error('Error parsing notification data:', e);
            data = {};
        }

        const userInfo = JSON.parse((localStorage.getItem('userInfo') || sessionStorage.getItem('userInfo')) || '{}');
        const userRole = String(userInfo.role || '').toLowerCase().trim();
        const isAdmin = ADMIN_ROLES.includes(userRole);
        const nType = String(notification.type || '').toLowerCase();
        const dType = String(data.type || '').toLowerCase();

        if (nType === 'regularisation' || dType.startsWith('regularisation_')) {
            navigate('/regularisations');
        } else if (nType === 'leave' || dType.startsWith('leave_') || data.leave_id) {
            navigate(isAdmin ? '/leaves/manage-leaves' : '/leaves/leave-list');
        } else if (nType === 'reimbursement' || dType.startsWith('reimbursement_') || data.claim_id) {
            navigate('/reimbursements');
        } else if (nType.startsWith('payroll_') || data.payroll_run_id) {
            navigate(isAdmin ? '/payroll' : '/payroll/my-payslips');
        } else if (nType === 'asset' || dType.startsWith('asset_') || data.request_id || data.asset_id) {
            navigate(isAdmin && dType === 'asset_request' ? '/asset-management' : isAdmin ? '/asset-management' : '/my-assets');
        } else if (nType.startsWith('helpdesk_') || data.ticket_id) {
            navigate('/dashboard/helpdesk');
        } else if (nType.startsWith('policy_') || data.policy_id) {
            navigate('/policies');
        } else if (
            nType.startsWith('job_') ||
            nType.includes('applicant') ||
            nType === 'interview_scheduled' ||
            nType === 'offer_sent'
        ) {
            navigate(isAdmin ? '/job-recruitment' : '/career');
        } else if (nType === 'shift_assigned') {
            navigate(isAdmin ? '/shift-roster' : '/attendance');
        } else if (nType === 'attendance') {
            navigate('/attendance');
        }
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`p-2 lg:p-3 rounded-[10px] transition-all relative group overflow-hidden ${isOpen ? 'bg-primary/10 text-primary shadow-sm' : 'text-gray-500 hover:bg-primary/10 hover:text-primary'}`}
                aria-label="Notifications"
            >
                <Bell
                    size={18}
                    className={`transition-transform lg:w-5 lg:h-5 ${isOpen ? 'scale-110' : 'group-hover:scale-110'}`}
                />
                {unreadCount > 0 && (
                    <span className={`absolute top-2 right-2 lg:top-2.5 lg:right-2.5 min-w-[16px] h-[16px] px-1 bg-emerald-500 text-white text-[9px] font-bold rounded-full border-2 border-white flex items-center justify-center ${isOpen ? 'animate-none' : 'animate-pulse'}`}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: 15, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 15, scale: 0.95 }}
                            className="absolute right-0 mt-3 w-[calc(100vw-2rem)] sm:w-[380px] bg-white rounded-xl shadow-xs border border-gray-200 z-50 overflow-hidden flex flex-col max-h-[600px]"
                        >
                            {/* Header */}
                            <div className="px-6 py-5 border-b border-gray-50 flex items-center justify-between bg-white sticky top-0 z-10">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-lg font-semibold text-gray-800">Notifications</h3>
                                        <span
                                            title={isConnected ? 'Live updates connected' : 'Reconnecting...'}
                                            className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-amber-400 animate-pulse'}`}
                                        />
                                    </div>
                                    <p className="text-xs text-gray-400 font-medium">You have {unreadCount} unread messages</p>
                                </div>
                                <div className="flex gap-1 p-1 bg-gray-50 rounded-full border border-gray-200">
                                    <button
                                        onClick={() => setFilter('all')}
                                        className={`px-3 py-1.5 text-[11px] font-semibold rounded-full transition-all ${filter === 'all' ? 'bg-primary shadow-sm text-white' : 'text-gray-400 hover:text-gray-600'}`}
                                    >
                                        All
                                    </button>
                                    <button
                                        onClick={() => setFilter('unread')}
                                        className={`px-3 py-1.5 text-[11px] font-semibold rounded-full transition-all ${filter === 'unread' ? 'bg-primary shadow-sm text-white' : 'text-gray-400 hover:text-gray-600'}`}
                                    >
                                        Unread
                                    </button>
                                </div>
                            </div>

                            {/* Notifications List */}
                            <div className="relative flex-1 min-h-0 flex flex-col bg-white">
                                {markingAllRead && (
                                    <div className="absolute inset-0 z-20 bg-white/75 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2">
                                        <Loader2 size={24} className="text-emerald-600 animate-spin" />
                                        <span className="text-xs font-semibold text-gray-600">Marking all as read...</span>
                                    </div>
                                )}
                                <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                                {filteredNotifications.length === 0 ? (
                                    <div className="py-20 flex flex-col items-center justify-center text-center px-10">
                                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                                            <Bell size={24} className="text-gray-300" />
                                        </div>
                                        <h4 className="text-md font-semibold text-gray-800 mb-1">No notifications yet</h4>
                                        <p className="text-xs text-gray-400">Everything is up to date. Check back later for updates.</p>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-1">
                                        {filteredNotifications.map((notification) => (
                                            <div
                                                key={notification.id}
                                                onClick={() => handleNotificationClick(notification)}
                                                className={`group flex gap-4 p-4 rounded-2xl transition-all cursor-pointer border border-transparent ${!notification.is_read ? 'bg-primary/[0.02] hover:bg-primary/[0.04] border-primary/5' : 'hover:bg-gray-50'}`}
                                            >
                                                <div className="relative shrink-0">
                                                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center border border-gray-200 ${!notification.is_read ? 'bg-white ring-1 ring-primary/10' : 'bg-gray-50'}`}>
                                                        {getIcon(notification.type)}
                                                    </div>
                                                    {!notification.is_read && (
                                                        <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full shadow-sm" />
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <h4 className={`text-[13px] font-semibold truncate ${!notification.is_read ? 'text-gray-900 font-extrabold' : 'text-gray-700'}`}>
                                                            {notification.title}
                                                        </h4>
                                                        <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap ml-2">
                                                            {(() => {
                                                                const createdDate = parseTimestamp(notification.created_at);
                                                                return createdDate ? formatDistanceToNow(createdDate, { addSuffix: true }) : '';
                                                            })()}
                                                        </span>
                                                    </div>
                                                    <p className={`text-[12px] leading-relaxed line-clamp-2 ${!notification.is_read ? 'text-gray-600 font-medium' : 'text-gray-400'}`}>
                                                        {notification.message}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                </div>
                            </div>

                            {/* Footer */}
                            {notifications.length > 0 && (unreadCount > 0 || markingAllRead) && (
                                <div className="px-4 py-3 border-t border-gray-50 bg-gray-50/50 flex items-center justify-center">
                                    <button
                                        onClick={handleMarkAllRead}
                                        disabled={markingAllRead}
                                        className="text-[14px] font-semibold text-emerald-600 hover:text-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                                    >
                                        {markingAllRead ? (
                                            <>
                                                <Loader2 size={14} className="animate-spin" />
                                                Marking all as read...
                                            </>
                                        ) : (
                                            <>
                                                <Check size={14} />
                                                Mark all as read
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
};

export default NotificationBell;
