import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Loader2 } from 'lucide-react';

const MotionDiv = motion.div;

export const AssignedUsersBadge = ({ count = 0 }) => (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${count > 0 ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
        {count} {count === 1 ? 'User' : 'Users'}
    </span>
);

/**
 * Reusable modal wrapper for editing Organization entities (Branches, Departments, Designations, Shifts, Roles).
 */
export default function OrgEditModal({
    isOpen,
    onClose,
    onSubmit,
    title,
    subtitle,
    loading = false,
    children
}) {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 m-0">
                    <MotionDiv
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        onClick={() => !loading && onClose()}
                        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                    />

                    <MotionDiv
                        initial={{ scale: 0.96, opacity: 0, y: 8 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.96, opacity: 0, y: 8 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="relative w-full max-w-lg bg-white rounded-[15px] shadow-2xl overflow-hidden border border-gray-100"
                    >
                        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-gray-100">
                            <div>
                                <h3 className="text-xl font-semibold text-gray-900 tracking-tight">{title}</h3>
                                {subtitle && (
                                    <p className="text-gray-500 text-sm mt-1">{subtitle}</p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={loading}
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all disabled:opacity-50"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={onSubmit}>
                            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
                                {children}
                            </div>

                            <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50/60 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={loading}
                                    className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-full transition-all disabled:opacity-50 text-[14px]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white font-medium rounded-full transition-all shadow-lg shadow-primary/10 disabled:opacity-60 text-[14px]"
                                >
                                    {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                    {loading ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </MotionDiv>
                </div>
            )}
        </AnimatePresence>
    );
}
