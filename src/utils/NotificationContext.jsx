import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { io } from 'socket.io-client';
import { getMyNotificationsApi, markNotificationReadApi, markAllNotificationsReadApi, getPendingCelebrationsApi } from '../Action/api';
import toast from 'react-hot-toast';
import { fireCelebrationBlast } from './celebrationBlast';
import { subscribeToForegroundMessages } from './firebase';

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

const readStoredUser = () => {
    try {
        const raw = localStorage.getItem('userInfo') || sessionStorage.getItem('userInfo');
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

const showNotificationToast = (title, message) => {
    toast.custom((t) => (
        <div
            onClick={() => toast.dismiss(t.id)}
            className={`${t.visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'} transition-all duration-200 max-w-sm w-full bg-white shadow-xl rounded-xl pointer-events-auto flex items-start gap-3 p-3.5 border border-gray-100 cursor-pointer`}
        >
            <span className="text-lg leading-none mt-0.5 shrink-0">🔔</span>
            <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-gray-900 truncate">{title || 'Notification'}</p>
                {message && <p className="text-[12px] text-gray-500 mt-0.5 line-clamp-2">{message}</p>}
            </div>
        </div>
    ), { duration: 4500 });
};

export const NotificationProvider = ({ children }) => {
    const [authUser, setAuthUser] = useState(() => readStoredUser());
    const [socket, setSocket] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [lastPunchEvent, setLastPunchEvent] = useState(null);

    // Global & module-scoped refresh keys for targeted real-time updates
    const [refreshKey, setRefreshKey] = useState(0);
    const [attendanceRefreshKey, setAttendanceRefreshKey] = useState(0);
    const [leaveRefreshKey, setLeaveRefreshKey] = useState(0);
    const [regularisationRefreshKey, setRegularisationRefreshKey] = useState(0);
    const [payrollRefreshKey, setPayrollRefreshKey] = useState(0);
    const [assetRefreshKey, setAssetRefreshKey] = useState(0);
    const [helpdeskRefreshKey, setHelpdeskRefreshKey] = useState(0);
    const [recruitmentRefreshKey, setRecruitmentRefreshKey] = useState(0);
    const [policyRefreshKey, setPolicyRefreshKey] = useState(0);

    const hasConnectedOnceRef = useRef(false);
    const seenBlastIdsRef = useRef(new Set());

    const showCelebrationBlast = useCallback((payload = {}) => {
        const blastKey = payload.id ? `id:${payload.id}` : payload.timestamp ? `ts:${payload.timestamp}` : null;
        if (blastKey) {
            if (seenBlastIdsRef.current.has(blastKey)) return;
            seenBlastIdsRef.current.add(blastKey);
        }

        fireCelebrationBlast(5000);

        const senderName = payload.senderName || payload.sender_name || 'A colleague';
        toast.custom(
            (t) => (
                <div
                    className={`pointer-events-auto flex items-center gap-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 p-[1.5px] shadow-xl shadow-orange-500/20 transition-all duration-300 ${
                        t.visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-2 scale-95'
                    }`}
                >
                    <div className="flex items-center gap-3 rounded-[14.5px] bg-white px-4 py-3 min-w-[280px] max-w-[380px]">
                        <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-amber-100 to-orange-100 border border-orange-200/70 flex items-center justify-center text-xl shadow-inner">
                            🎉
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="text-[13px] font-bold text-gray-900 leading-tight">
                                Celebration Wishes!
                            </div>
                            <div className="text-[12px] text-gray-600 mt-0.5 leading-snug">
                                <span className="font-semibold text-orange-600">{senderName}</span> is celebrating with you
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => toast.dismiss(t.id)}
                            className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors text-base leading-none cursor-pointer"
                            aria-label="Dismiss"
                        >
                            ×
                        </button>
                    </div>
                </div>
            ),
            { duration: 5000 }
        );
    }, []);

    const unreadCount = useMemo(
        () => notifications.filter(n => !n.is_read).length,
        [notifications]
    );

    const bumpModuleRefresh = useCallback((notification) => {
        let data = {};
        try {
            data = typeof notification?.data === 'string'
                ? JSON.parse(notification.data)
                : (notification?.data || {});
        } catch {
            data = {};
        }

        const nType = String(notification?.type || '').toLowerCase();
        const dType = String(data?.type || '').toLowerCase();

        setRefreshKey(prev => prev + 1);

        if (nType === 'attendance' || nType === 'shift_assigned' || dType === 'punch_in') {
            setAttendanceRefreshKey(prev => prev + 1);
        }
        if (nType === 'leave' || dType.startsWith('leave_')) {
            setLeaveRefreshKey(prev => prev + 1);
            setAttendanceRefreshKey(prev => prev + 1);
        }
        if (nType === 'regularisation' || dType.startsWith('regularisation_')) {
            setRegularisationRefreshKey(prev => prev + 1);
            setAttendanceRefreshKey(prev => prev + 1);
        }
        if (nType === 'reimbursement' || nType.startsWith('payroll_') || dType.startsWith('reimbursement_')) {
            setPayrollRefreshKey(prev => prev + 1);
        }
        if (nType === 'asset' || dType.startsWith('asset_')) {
            setAssetRefreshKey(prev => prev + 1);
        }
        if (nType.startsWith('helpdesk_')) {
            setHelpdeskRefreshKey(prev => prev + 1);
        }
        if (
            nType.startsWith('job_') ||
            nType.includes('applicant') ||
            nType === 'interview_scheduled' ||
            nType === 'offer_sent'
        ) {
            setRecruitmentRefreshKey(prev => prev + 1);
        }
        if (nType.startsWith('policy_')) {
            setPolicyRefreshKey(prev => prev + 1);
        }
    }, []);

    // Track auth changes (login, logout, session expiry, other browser tabs)
    useEffect(() => {
        const syncAuth = () => {
            const nextUser = readStoredUser();
            setAuthUser(prev => {
                if (prev?.id === nextUser?.id && prev?.token === nextUser?.token && prev?.role === nextUser?.role) {
                    return prev;
                }
                return nextUser;
            });
        };

        const handleStorage = (e) => {
            if (!e.key || e.key === 'userInfo') syncAuth();
        };

        window.addEventListener('auth-changed', syncAuth);
        window.addEventListener('storage', handleStorage);
        return () => {
            window.removeEventListener('auth-changed', syncAuth);
            window.removeEventListener('storage', handleStorage);
        };
    }, []);

    const fetchNotifications = useCallback(async () => {
        const user = readStoredUser();
        if (!user?.token) {
            setNotifications([]);
            return;
        }
        try {
            const { data } = await getMyNotificationsApi();
            const list = Array.isArray(data) ? data : [];
            // Deduplicate by id while preserving order
            const seen = new Set();
            const deduped = list.filter(n => {
                if (n.id == null) return true;
                const key = String(n.id);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });
            setNotifications(deduped);
        } catch (error) {
            if (error.response?.status !== 401) {
                console.error('Error fetching notifications:', error);
            }
        }
    }, []);

    // Socket.IO connection tied to authenticated user session
    useEffect(() => {
        if (!authUser?.token || !authUser?.id) {
            setIsConnected(false);
            setSocket(null);
            setNotifications([]);
            hasConnectedOnceRef.current = false;
            return;
        }

        const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || 'http://localhost:5003';
        const roleNorm = String(authUser.role || 'employee').toLowerCase().trim();

        const newSocket = io(socketUrl, {
            auth: { token: authUser.token },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 2000,
            reconnectionDelayMax: 10000
        });

        setSocket(newSocket);

        newSocket.on('connect', () => {
            setIsConnected(true);
            newSocket.emit('join', authUser.id);
            newSocket.emit('join_role', roleNorm);

            // Sync missed notifications after reconnection
            if (hasConnectedOnceRef.current) {
                fetchNotifications();
            } else {
                hasConnectedOnceRef.current = true;
            }
        });

        newSocket.on('disconnect', () => {
            setIsConnected(false);
        });

        newSocket.on('connect_error', (err) => {
            setIsConnected(false);
            console.warn('Socket connection warning:', err.message);
        });

        newSocket.on('notification', (notification) => {
            if (!notification) return;

            setNotifications(prev => {
                if (notification.id != null && prev.some(n => String(n.id) === String(notification.id))) {
                    return prev;
                }
                return [notification, ...prev];
            });

            // Play notification sound safely
            try {
                const audio = new Audio('/notification.mp3');
                audio.play().catch(() => {});
            } catch {
                // Ignore audio errors
            }

            showNotificationToast(notification.title, notification.message);
            bumpModuleRefresh(notification);
        });

        // Live biometric & web attendance updates (silent UI refresh, no bell spam)
        const handlePunchEvent = (payload) => {
            setLastPunchEvent({ ...payload, receivedAt: Date.now() });
            setAttendanceRefreshKey(prev => prev + 1);
            setRefreshKey(prev => prev + 1);
        };

        newSocket.on('biometric_punch', handlePunchEvent);
        newSocket.on('my_punch', handlePunchEvent);
        newSocket.on('attendance_updated', handlePunchEvent);

        // Targeted celebration confetti pop blast for birthday/occasion person(s)
        const handleCelebrationBlast = (payload = {}) => {
            showCelebrationBlast(payload);
        };

        newSocket.on('celebration_blast', handleCelebrationBlast);

        fetchNotifications();

        return () => {
            newSocket.off('connect');
            newSocket.off('disconnect');
            newSocket.off('connect_error');
            newSocket.off('notification');
            newSocket.off('biometric_punch', handlePunchEvent);
            newSocket.off('my_punch', handlePunchEvent);
            newSocket.off('attendance_updated', handlePunchEvent);
            newSocket.off('celebration_blast', handleCelebrationBlast);
            newSocket.disconnect();
            setIsConnected(false);
            setSocket(null);
        };
    }, [authUser?.id, authUser?.token, authUser?.role, fetchNotifications, bumpModuleRefresh, showCelebrationBlast]);

    // DB-backed celebration blast fallback polling (guarantees delivery even across PM2 workers / proxy setups / offline tabs)
    useEffect(() => {
        if (!authUser?.token || !authUser?.id) return;
        let cancelled = false;

        const checkPendingCelebrations = async () => {
            try {
                const res = await getPendingCelebrationsApi();
                const blasts = res?.data?.blasts || [];
                if (cancelled || !blasts.length) return;
                blasts.forEach((b) => showCelebrationBlast(b));
            } catch {
                // silently ignore network polling errors
            }
        };

        checkPendingCelebrations();
        const interval = setInterval(checkPendingCelebrations, 5000);
        const onFocus = () => checkPendingCelebrations();
        window.addEventListener('focus', onFocus);

        return () => {
            cancelled = true;
            clearInterval(interval);
            window.removeEventListener('focus', onFocus);
        };
    }, [authUser?.id, authUser?.token, showCelebrationBlast]);

    // FCM foreground message listener (single clean subscription)
    useEffect(() => {
        if (!authUser?.token) return;

        const unsubscribe = subscribeToForegroundMessages((payload) => {
            if (payload?.notification) {
                showNotificationToast(payload.notification.title, payload.notification.body);
                fetchNotifications();
                bumpModuleRefresh({
                    type: payload.data?.type,
                    data: payload.data
                });
            }
        });

        return () => {
            if (typeof unsubscribe === 'function') unsubscribe();
        };
    }, [authUser?.token, fetchNotifications, bumpModuleRefresh]);

    const markAsRead = async (id) => {
        try {
            await markNotificationReadApi(id);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    };

    const markAllRead = async () => {
        try {
            await markAllNotificationsReadApi();
            setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const value = useMemo(() => ({
        socket,
        isConnected,
        notifications,
        unreadCount,
        markAsRead,
        markAllRead,
        fetchNotifications,
        lastPunchEvent,
        refreshKey,
        attendanceRefreshKey,
        leaveRefreshKey,
        regularisationRefreshKey,
        payrollRefreshKey,
        assetRefreshKey,
        helpdeskRefreshKey,
        recruitmentRefreshKey,
        policyRefreshKey
    }), [
        socket,
        isConnected,
        notifications,
        unreadCount,
        fetchNotifications,
        lastPunchEvent,
        refreshKey,
        attendanceRefreshKey,
        leaveRefreshKey,
        regularisationRefreshKey,
        payrollRefreshKey,
        assetRefreshKey,
        helpdeskRefreshKey,
        recruitmentRefreshKey,
        policyRefreshKey
    ]);

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
};
