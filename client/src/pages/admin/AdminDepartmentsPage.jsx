import { Edit3, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi, publicApi } from '../../api/clinicApi';
import { CardSkeleton } from '../../components/common/LoadingSkeleton';
import Modal from '../../components/common/Modal';
import { getErrorMessage } from '../../utils/formatters';

export default function AdminDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadDepartments = () => {
    setLoading(true);
    publicApi
      .getDepartments()
      .then((res) => setDepartments(res.data.data.departments || []))
      .catch(() => null)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const openNew = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    setName(dept.name);
    setDescription(dept.description || '');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await adminApi.updateDepartment(editing._id, { name, description });
        toast.success('Department updated!');
      } else {
        await adminApi.createDepartment({ name, description });
        toast.success('Department created!');
      }
      setModalOpen(false);
      loadDepartments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save department'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"?`)) return;
    try {
      await adminApi.deleteDepartment(dept._id);
      toast.success('Department deleted');
      loadDepartments();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Cannot delete department'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Departments</h1>
          <p className="text-sm text-slate-600">Create and maintain clinical specialties.</p>
        </div>
        <button type="button" onClick={openNew} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Department
        </button>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((dept) => (
            <div key={dept._id} className="card flex flex-col justify-between p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{dept.name}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {dept.description || 'No description provided.'}
                </p>
              </div>
              <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(dept)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(dept)}
                  className="btn-danger px-3 py-1.5 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Department' : 'Create Department'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Department Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Department'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
