import React, { useState, useEffect } from 'react';
import { GitBranch, MapPin, Phone, Hash, Plus, Loader2 } from 'lucide-react';
import { createBranchApi, getBranchesApi, updateBranchApi, deleteBranchApi } from '../../Action/api';
import toast from 'react-hot-toast';
import { FormInput, FormTextarea } from '../../Common/Form';
import DataTable from '../../Common/DataTable';
import ConfirmationModal from '../../Common/ConfirmationModal';
import OrgEditModal, { AssignedUsersBadge } from './OrgEditModal';
import { getMappedDeleteTooltip } from './orgUtils';

export default function AddBranch({ onSuccess }) {
    const [loading, setLoading] = useState(false);
    const [listLoading, setListLoading] = useState(true);
    const [branches, setBranches] = useState([]);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [formData, setFormData] = useState({
        name: '',
        branch_code: '',
        address: '',
        phone: ''
    });

    const [editModal, setEditModal] = useState({
        isOpen: false,
        id: null,
        loading: false,
        data: { name: '', branch_code: '', address: '', phone: '' }
    });

    const [deleteModal, setDeleteModal] = useState({
        isOpen: false,
        item: null,
        loading: false
    });

    const fetchBranches = async () => {
        try {
            setListLoading(true);
            const res = await getBranchesApi();
            setBranches(res.data);
        } catch (error) {
            console.error('Failed to fetch branches:', error);
            toast.error('Failed to load branches');
        } finally {
            setListLoading(false);
        }
    };

    useEffect(() => {
        fetchBranches();
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await createBranchApi(formData);
            toast.success('Branch added successfully!');
            setFormData({
                name: '',
                branch_code: '',
                address: '',
                phone: ''
            });
            fetchBranches();
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add branch');
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (row) => {
        setEditModal({
            isOpen: true,
            id: row.id,
            loading: false,
            data: {
                name: row.name || '',
                branch_code: row.branch_code || '',
                address: row.address || '',
                phone: row.phone || ''
            }
        });
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setEditModal(prev => ({ ...prev, loading: true }));
        try {
            await updateBranchApi(editModal.id, editModal.data);
            toast.success('Branch updated successfully!');
            setEditModal({ isOpen: false, id: null, loading: false, data: { name: '', branch_code: '', address: '', phone: '' } });
            fetchBranches();
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update branch');
            setEditModal(prev => ({ ...prev, loading: false }));
        }
    };

    const handleDeleteClick = (row) => {
        const count = Number(row?.user_count || 0);
        if (count > 0) {
            toast.error(`Cannot delete branch "${row.name}" because it is mapped to ${count} ${count === 1 ? 'user' : 'users'}. Please reassign the users or edit this branch instead.`);
            return;
        }
        setDeleteModal({ isOpen: true, item: row, loading: false });
    };

    const confirmDelete = async () => {
        if (!deleteModal.item) return;
        setDeleteModal(prev => ({ ...prev, loading: true }));
        try {
            await deleteBranchApi(deleteModal.item.id);
            toast.success('Branch deleted successfully');
            setDeleteModal({ isOpen: false, item: null, loading: false });
            fetchBranches();
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete branch');
            setDeleteModal(prev => ({ ...prev, loading: false }));
        }
    };

    const columns = [
        { header: 'Branch Name', key: 'name' },
        { header: 'Branch Code', key: 'branch_code' },
        { header: 'Phone', key: 'phone' },
        { header: 'Address', key: 'address', className: 'whitespace-normal max-w-[260px]' },
        {
            header: 'Assigned Users',
            key: 'user_count',
            render: (val) => <AssignedUsersBadge count={Number(val || 0)} />
        },
    ];

    return (
        <div className="space-y-6">
            <div className="p-6 mx-auto bg-white rounded-[8px] shadow-sm">
                <div className="mb-5">
                    <h2 className="text-2xl font-semibold text-gray-800">Add New Branch</h2>
                    <p className="text-gray-500 text-sm mt-1">Add a new physical location for a company.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormInput
                            label="Branch Name"
                            name="name"
                            required
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="e.g. North Region Office"
                            icon={GitBranch}
                        />

                        <FormInput
                            label="Branch Code"
                            name="branch_code"
                            value={formData.branch_code}
                            onChange={handleChange}
                            placeholder="e.g. BR-001"
                            icon={Hash}
                        />

                        <FormInput
                            label="Branch Phone Number"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            placeholder="+1 (555) 000-0000"
                            icon={Phone}
                            className="md:col-span-2"
                        />

                        <FormTextarea
                            label="Branch Address"
                            name="address"
                            rows="3"
                            value={formData.address}
                            onChange={handleChange}
                            placeholder="Enter full branch address..."
                            icon={MapPin}
                            className="md:col-span-2"
                        />
                    </div>

                    <div className="flex justify-end pt-4">
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-full font-medium hover:bg-primary-hover transition-all active:scale-95 disabled:opacity-70 disabled:active:scale-100 shadow-lg shadow-primary/10 text-[14px]"
                        >
                            {loading ? (
                                <Loader2 size={18} className="animate-spin" />
                            ) : (
                                <Plus size={18} />
                            )}
                            {loading ? 'Adding...' : 'Add Branch'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="p-6 mx-auto bg-white rounded-[8px] shadow-sm">
                <div className="mb-5">
                    <h2 className="text-xl font-semibold text-gray-800">Branch List</h2>
                    <p className="text-gray-500 text-sm mt-1">Manage existing physical locations.</p>
                </div>
                <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <DataTable
                        columns={columns}
                        data={branches.slice((page - 1) * pageSize, page * pageSize)}
                        isLoading={listLoading}
                        onEdit={handleEditClick}
                        onDelete={handleDeleteClick}
                        getDeleteDisabled={getMappedDeleteTooltip}
                        pagination={{
                            current: page,
                            pageSize: pageSize,
                            total: branches.length,
                            onChange: (p) => setPage(p),
                            onPageSizeChange: (s) => {
                                setPageSize(s);
                                setPage(1);
                            }
                        }}
                    />
                </div>
            </div>

            <OrgEditModal
                isOpen={editModal.isOpen}
                onClose={() => setEditModal(prev => ({ ...prev, isOpen: false }))}
                onSubmit={handleEditSubmit}
                title="Edit Branch"
                subtitle="Changes will update this branch across all linked records in the database."
                loading={editModal.loading}
            >
                <FormInput
                    label="Branch Name"
                    name="name"
                    required
                    value={editModal.data.name}
                    onChange={(e) => setEditModal(prev => ({ ...prev, data: { ...prev.data, name: e.target.value } }))}
                    placeholder="e.g. North Region Office"
                    icon={GitBranch}
                />
                <FormInput
                    label="Branch Code"
                    name="branch_code"
                    value={editModal.data.branch_code}
                    onChange={(e) => setEditModal(prev => ({ ...prev, data: { ...prev.data, branch_code: e.target.value } }))}
                    placeholder="e.g. BR-001"
                    icon={Hash}
                />
                <FormInput
                    label="Branch Phone Number"
                    name="phone"
                    value={editModal.data.phone}
                    onChange={(e) => setEditModal(prev => ({ ...prev, data: { ...prev.data, phone: e.target.value } }))}
                    placeholder="+1 (555) 000-0000"
                    icon={Phone}
                />
                <FormTextarea
                    label="Branch Address"
                    name="address"
                    rows="3"
                    value={editModal.data.address}
                    onChange={(e) => setEditModal(prev => ({ ...prev, data: { ...prev.data, address: e.target.value } }))}
                    placeholder="Enter full branch address..."
                    icon={MapPin}
                />
            </OrgEditModal>

            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, item: null, loading: false })}
                onConfirm={confirmDelete}
                title="Delete Branch"
                message={`Are you sure you want to delete branch "${deleteModal.item?.name}"? This action cannot be undone.`}
                confirmText="Delete Branch"
                type="danger"
                loading={deleteModal.loading}
            />
        </div>
    );
}