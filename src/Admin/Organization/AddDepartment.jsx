import React, { useState, useEffect } from 'react';
import { Layout, AlignLeft, Plus, Loader2 } from 'lucide-react';
import { createDepartmentApi, getDepartmentsApi, updateDepartmentApi, deleteDepartmentApi } from '../../Action/api';
import toast from 'react-hot-toast';
import { FormInput, FormTextarea } from '../../Common/Form';
import DataTable from '../../Common/DataTable';
import ConfirmationModal from '../../Common/ConfirmationModal';
import OrgEditModal, { AssignedUsersBadge } from './OrgEditModal';
import { getMappedDeleteTooltip } from './orgUtils';

export default function AddDepartment({ onSuccess }) {
    const [loading, setLoading] = useState(false);
    const [listLoading, setListLoading] = useState(true);
    const [departments, setDepartments] = useState([]);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [formData, setFormData] = useState({
        name: '',
        description: ''
    });

    const [editModal, setEditModal] = useState({
        isOpen: false,
        id: null,
        loading: false,
        data: { name: '', description: '' }
    });

    const [deleteModal, setDeleteModal] = useState({
        isOpen: false,
        item: null,
        loading: false
    });

    const fetchDepartments = async () => {
        try {
            setListLoading(true);
            const res = await getDepartmentsApi();
            setDepartments(res.data);
        } catch (error) {
            console.error('Failed to fetch departments:', error);
            toast.error('Failed to load departments');
        } finally {
            setListLoading(false);
        }
    };

    useEffect(() => {
        fetchDepartments();
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await createDepartmentApi(formData);
            toast.success('Department added successfully!');
            setFormData({
                name: '',
                description: ''
            });
            fetchDepartments();
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add department');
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
                description: row.description || ''
            }
        });
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setEditModal(prev => ({ ...prev, loading: true }));
        try {
            await updateDepartmentApi(editModal.id, editModal.data);
            toast.success('Department updated successfully!');
            setEditModal({ isOpen: false, id: null, loading: false, data: { name: '', description: '' } });
            fetchDepartments();
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update department');
            setEditModal(prev => ({ ...prev, loading: false }));
        }
    };

    const handleDeleteClick = (row) => {
        const count = Number(row?.user_count || 0);
        if (count > 0) {
            toast.error(`Cannot delete department "${row.name}" because it is mapped to ${count} ${count === 1 ? 'user' : 'users'}. Please reassign the users or edit this department instead.`);
            return;
        }
        setDeleteModal({ isOpen: true, item: row, loading: false });
    };

    const confirmDelete = async () => {
        if (!deleteModal.item) return;
        setDeleteModal(prev => ({ ...prev, loading: true }));
        try {
            await deleteDepartmentApi(deleteModal.item.id);
            toast.success('Department deleted successfully');
            setDeleteModal({ isOpen: false, item: null, loading: false });
            fetchDepartments();
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete department');
            setDeleteModal(prev => ({ ...prev, loading: false }));
        }
    };

    const columns = [
        { header: 'Department Name', key: 'name' },
        { header: 'Description', key: 'description', className: 'whitespace-normal max-w-[260px]' },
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
                    <h2 className="text-2xl font-semibold text-gray-800">Add New Department</h2>
                    <p className="text-gray-500 text-[15px] mt-1">Create a new functional department within a company.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 gap-6">
                        <FormInput
                            label="Department Name"
                            name="name"
                            required
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="e.g. Human Resources"
                            icon={Layout}
                        />

                        <FormTextarea
                            label="Description"
                            name="description"
                            rows="4"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Briefly describe the department's function..."
                            icon={AlignLeft}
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
                            {loading ? 'Adding...' : 'Add Department'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="p-6 mx-auto bg-white rounded-[8px] shadow-sm">
                <div className="mb-5">
                    <h2 className="text-xl font-semibold text-gray-800">Department List</h2>
                    <p className="text-gray-500 text-sm mt-1">Manage existing departments.</p>
                </div>
                <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <DataTable
                        columns={columns}
                        data={departments.slice((page - 1) * pageSize, page * pageSize)}
                        isLoading={listLoading}
                        onEdit={handleEditClick}
                        onDelete={handleDeleteClick}
                        getDeleteDisabled={getMappedDeleteTooltip}
                        pagination={{
                            current: page,
                            pageSize: pageSize,
                            total: departments.length,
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
                title="Edit Department"
                subtitle="Changes will update this department across all linked records in the database."
                loading={editModal.loading}
            >
                <FormInput
                    label="Department Name"
                    name="name"
                    required
                    value={editModal.data.name}
                    onChange={(e) => setEditModal(prev => ({ ...prev, data: { ...prev.data, name: e.target.value } }))}
                    placeholder="e.g. Human Resources"
                    icon={Layout}
                />
                <FormTextarea
                    label="Description"
                    name="description"
                    rows="4"
                    value={editModal.data.description}
                    onChange={(e) => setEditModal(prev => ({ ...prev, data: { ...prev.data, description: e.target.value } }))}
                    placeholder="Briefly describe the department's function..."
                    icon={AlignLeft}
                />
            </OrgEditModal>

            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, item: null, loading: false })}
                onConfirm={confirmDelete}
                title="Delete Department"
                message={`Are you sure you want to delete department "${deleteModal.item?.name}"? This action cannot be undone.`}
                confirmText="Delete Department"
                type="danger"
                loading={deleteModal.loading}
            />
        </div>
    );
}
