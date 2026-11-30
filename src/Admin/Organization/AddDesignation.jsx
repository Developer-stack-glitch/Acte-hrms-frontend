import React, { useState, useEffect } from 'react';
import { Briefcase, AlignLeft, Plus, Loader2, Building2, Layout } from 'lucide-react';
import { createDesignationApi, getDepartmentsApi, getDesignationsApi, updateDesignationApi, deleteDesignationApi } from '../../Action/api';
import toast from 'react-hot-toast';
import { FormInput, FormSelect, FormTextarea } from '../../Common/Form';
import FormSkeleton from '../../Common/CommonSkeletonLoader/FormSkeleton';
import DataTable from '../../Common/DataTable';
import ConfirmationModal from '../../Common/ConfirmationModal';
import OrgEditModal, { AssignedUsersBadge } from './OrgEditModal';
import { getMappedDeleteTooltip } from './orgUtils';

export default function AddDesignation({ onSuccess }) {
    const [loading, setLoading] = useState(false);
    const [dataLoading, setDataLoading] = useState(true);
    const [listLoading, setListLoading] = useState(true);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    
    // Pagination states
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [formData, setFormData] = useState({
        department_id: '',
        name: '',
        description: ''
    });

    const [editModal, setEditModal] = useState({
        isOpen: false,
        id: null,
        loading: false,
        data: { department_id: '', name: '', description: '' }
    });

    const [deleteModal, setDeleteModal] = useState({
        isOpen: false,
        item: null,
        loading: false
    });

    useEffect(() => {
        fetchInitialData();
    }, []);

    const fetchInitialData = async () => {
        try {
            setDataLoading(true);
            const [depRes, desigRes] = await Promise.all([
                getDepartmentsApi(),
                getDesignationsApi()
            ]);
            setDepartments(depRes.data);
            setDesignations(desigRes.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
            toast.error('Failed to load data');
        } finally {
            setDataLoading(false);
            setListLoading(false);
        }
    };

    const fetchDesignations = async () => {
        try {
            setListLoading(true);
            const res = await getDesignationsApi();
            setDesignations(res.data);
        } catch (error) {
            console.error('Failed to fetch designations:', error);
        } finally {
            setListLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.department_id) {
            toast.error('Please select a department');
            return;
        }

        setLoading(true);
        try {
            await createDesignationApi(formData);
            toast.success('Designation added successfully!');
            setFormData({
                department_id: '',
                name: '',
                description: ''
            });
            fetchDesignations();
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add designation');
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
                department_id: row.department_id || '',
                name: row.name || '',
                description: row.description || ''
            }
        });
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (!editModal.data.department_id) {
            toast.error('Please select a department');
            return;
        }
        setEditModal(prev => ({ ...prev, loading: true }));
        try {
            await updateDesignationApi(editModal.id, editModal.data);
            toast.success('Designation updated successfully!');
            setEditModal({ isOpen: false, id: null, loading: false, data: { department_id: '', name: '', description: '' } });
            fetchDesignations();
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update designation');
            setEditModal(prev => ({ ...prev, loading: false }));
        }
    };

    const handleDeleteClick = (row) => {
        const count = Number(row?.user_count || 0);
        if (count > 0) {
            toast.error(`Cannot delete designation "${row.name}" because it is mapped to ${count} ${count === 1 ? 'user' : 'users'}. Please reassign the users or edit this designation instead.`);
            return;
        }
        setDeleteModal({ isOpen: true, item: row, loading: false });
    };

    const confirmDelete = async () => {
        if (!deleteModal.item) return;
        setDeleteModal(prev => ({ ...prev, loading: true }));
        try {
            await deleteDesignationApi(deleteModal.item.id);
            toast.success('Designation deleted successfully');
            setDeleteModal({ isOpen: false, item: null, loading: false });
            fetchDesignations();
            if (onSuccess) onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to delete designation');
            setDeleteModal(prev => ({ ...prev, loading: false }));
        }
    };

    const columns = [
        { header: 'Designation Name', key: 'name', className: 'whitespace-normal max-w-[240px]' },
        {
            header: 'Department',
            key: 'department_name',
            className: 'whitespace-normal max-w-[220px]',
            render: (val, row) => <span>{row.department_name || departments.find(d => d.id === row.department_id)?.name || 'N/A'}</span>
        },
        { header: 'Description', key: 'description', className: 'whitespace-normal max-w-[240px]' },
        {
            header: 'Assigned Users',
            key: 'user_count',
            render: (val) => <AssignedUsersBadge count={Number(val || 0)} />
        },
    ];

    if (dataLoading) {
        return <FormSkeleton />;
    }

    return (
        <div className="space-y-6">
            <div className="p-6 mx-auto bg-white rounded-[8px] shadow-sm">
                <div className="mb-4">
                    <h2 className="text-2xl font-semibold text-gray-800">Add New Designation</h2>
                    <p className="text-gray-500 text-[15px] mt-1">Define new job roles and titles for your organization.</p>
                </div>

                <div className="mb-6 p-4 bg-orange-50 border border-orange-100 rounded-xl flex items-start gap-4">
                    <div className="mt-0.5">
                        <Layout size={20} className="text-orange-600" />
                    </div>
                    <div>
                        <h4 className="text-sm font-bold text-orange-900">Department Association</h4>
                        <p className="text-[13px] text-orange-700 mt-0.5 leading-relaxed">
                            Designations must be linked to a specific department. If you don't see the desired department, please create it first in the <span className="font-bold underline cursor-pointer">Add Department</span> tab.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormSelect
                            label="Select Department"
                            name="department_id"
                            required
                            value={formData.department_id}
                            onChange={handleChange}
                            options={departments.map(dep => ({
                                value: dep.id,
                                label: `${dep.name} ${dep.company_name ? `(${dep.company_name})` : ''}`
                            }))}
                            placeholder="Select a department"
                            icon={Layout}
                            className="md:col-span-2"
                        />

                        <FormInput
                            label="Designation Name"
                            name="name"
                            required
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="e.g. Senior Software Engineer"
                            icon={Briefcase}
                            className="md:col-span-2"
                        />

                        <FormTextarea
                            label="Description"
                            name="description"
                            rows="4"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Briefly describe the responsibilities of this role..."
                            icon={AlignLeft}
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
                            {loading ? 'Adding...' : 'Add Designation'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="p-6 mx-auto bg-white rounded-[8px] shadow-sm">
                <div className="mb-4">
                    <h2 className="text-xl font-semibold text-gray-800">Designation List</h2>
                    <p className="text-gray-500 text-sm mt-1">Manage existing job roles.</p>
                </div>
                <div className="border border-gray-100 rounded-xl overflow-hidden">
                    <DataTable
                        columns={columns}
                        data={designations.slice((page - 1) * pageSize, page * pageSize)}
                        isLoading={listLoading}
                        onEdit={handleEditClick}
                        onDelete={handleDeleteClick}
                        getDeleteDisabled={getMappedDeleteTooltip}
                        pagination={{
                            current: page,
                            pageSize: pageSize,
                            total: designations.length,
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
                title="Edit Designation"
                subtitle="Changes will update this designation across all linked records in the database."
                loading={editModal.loading}
            >
                <FormSelect
                    label="Select Department"
                    name="department_id"
                    required
                    value={editModal.data.department_id}
                    onChange={(e) => setEditModal(prev => ({ ...prev, data: { ...prev.data, department_id: e.target.value } }))}
                    options={departments.map(dep => ({
                        value: dep.id,
                        label: `${dep.name} ${dep.company_name ? `(${dep.company_name})` : ''}`
                    }))}
                    placeholder="Select a department"
                    icon={Layout}
                />
                <FormInput
                    label="Designation Name"
                    name="name"
                    required
                    value={editModal.data.name}
                    onChange={(e) => setEditModal(prev => ({ ...prev, data: { ...prev.data, name: e.target.value } }))}
                    placeholder="e.g. Senior Software Engineer"
                    icon={Briefcase}
                />
                <FormTextarea
                    label="Description"
                    name="description"
                    rows="4"
                    value={editModal.data.description}
                    onChange={(e) => setEditModal(prev => ({ ...prev, data: { ...prev.data, description: e.target.value } }))}
                    placeholder="Briefly describe the responsibilities of this role..."
                    icon={AlignLeft}
                />
            </OrgEditModal>

            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ isOpen: false, item: null, loading: false })}
                onConfirm={confirmDelete}
                title="Delete Designation"
                message={`Are you sure you want to delete designation "${deleteModal.item?.name}"? This action cannot be undone.`}
                confirmText="Delete Designation"
                type="danger"
                loading={deleteModal.loading}
            />
        </div>
    );
}
