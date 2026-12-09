import { useState, useEffect, useRef } from 'react';
import { X, Save, Ruler, Weight, AlertCircle, FileText, User, Target, Loader2, Trash2, CheckCircle2 } from 'lucide-react';
import { foodAPI } from '../../services/api';

const EMPTY_PROFILE = {
    height: '',
    heightUnit: 'cm',
    weight: '',
    weightUnit: 'kg',
    allergies: '',
    notes: '',
    gender: '',
    healthReportName: '',
    healthReportText: '',
};

const GOALS = ['Weight Loss', 'Weight Gain', 'Health Maintenance'];
const GENDERS = ['Male', 'Female', 'Other'];

const inputClass = 'flex-1 min-w-0 p-2 bg-white text-gray-900 placeholder:text-gray-400 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all';
const selectClass = 'p-2 bg-gray-50 text-gray-900 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500';

function chipClass(selected, color) {
    return `px-3 py-2 text-sm font-medium rounded-lg border transition-all ${selected
        ? `${color} text-white shadow-md`
        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300'}`;
}

// Mounted only while open (see MainLayout), so the form always starts from the saved profile
export default function UserProfileModal({ onClose, onSave, initialData }) {
    const [formData, setFormData] = useState(() => ({ ...EMPTY_PROFILE, ...initialData }));
    const [upload, setUpload] = useState({ status: 'idle', message: '' });
    const fileInput = useRef(null);

    // Close on Escape
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const toggle = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: prev[field] === value ? '' : value }));
    };

    const handleReport = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = ''; // let the same file be picked again
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) {
            setUpload({ status: 'error', message: 'File is too big (max 5 MB).' });
            return;
        }
        setUpload({ status: 'loading', message: `Reading ${file.name}...` });
        try {
            const result = await foodAPI.uploadReport(file);
            setFormData(prev => ({ ...prev, healthReportName: file.name, healthReportText: result.text }));
            setUpload({
                status: 'done',
                message: `Read ${result.pages} page${result.pages === 1 ? '' : 's'}${result.truncated ? ' (long report, the first part is used)' : ''}. Save to use it in chat.`,
            });
        } catch (err) {
            setUpload({ status: 'error', message: `Couldn't read the report: ${err.message}` });
        }
    };

    const removeReport = () => {
        setFormData(prev => ({ ...prev, healthReportName: '', healthReportText: '' }));
        setUpload({ status: 'idle', message: '' });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
        onClose();
    };

    const handleClear = () => {
        setFormData({ ...EMPTY_PROFILE });
        setUpload({ status: 'idle', message: '' });
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
            onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="profile-title"
                className="bg-white text-gray-900 rounded-2xl shadow-xl w-full max-w-md my-auto flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2rem)]"
            >
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
                    <div>
                        <h2 id="profile-title" className="text-xl font-bold text-gray-800">Your Profile</h2>
                        <p className="text-xs text-gray-500 mt-0.5">Used for every scan verdict and chat answer. Saved in this browser only.</p>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Close profile" className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                <form id="profile-form" onSubmit={handleSubmit} className="px-5 py-4 space-y-4 overflow-y-auto">
                    {/* Goal */}
                    <div className="space-y-2">
                        <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Target className="w-4 h-4 text-blue-600" /> Primary goal
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                            {GOALS.map((goal) => (
                                <button
                                    key={goal}
                                    type="button"
                                    aria-pressed={formData.notes === goal}
                                    onClick={() => toggle('notes', goal)}
                                    className={`${chipClass(formData.notes === goal, 'bg-blue-600 border-blue-600')} ${goal === 'Health Maintenance' ? 'col-span-2' : ''}`}
                                >
                                    {goal}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Allergies */}
                    <div className="space-y-2">
                        <label htmlFor="profile-allergies" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <AlertCircle className="w-4 h-4 text-red-500" />
                            Allergies & dietary needs
                        </label>
                        <textarea
                            id="profile-allergies"
                            name="allergies"
                            value={formData.allergies}
                            onChange={handleChange}
                            placeholder="Comma separated, e.g. Peanuts, Dairy, Vegan, Gluten-free"
                            rows={2}
                            className={`${inputClass} w-full resize-none`}
                        />
                    </div>

                    {/* Height + weight */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label htmlFor="profile-height" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                <Ruler className="w-4 h-4 text-blue-600" /> Height
                            </label>
                            <div className="flex gap-2">
                                <input
                                    id="profile-height"
                                    type="number"
                                    inputMode="decimal"
                                    min="0"
                                    step="any"
                                    name="height"
                                    value={formData.height}
                                    onChange={handleChange}
                                    placeholder={formData.heightUnit === 'ft' ? '5.8' : '170'}
                                    className={inputClass}
                                />
                                <select name="heightUnit" aria-label="Height unit" value={formData.heightUnit} onChange={handleChange} className={selectClass}>
                                    <option value="cm">cm</option>
                                    <option value="ft">ft</option>
                                </select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="profile-weight" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                                <Weight className="w-4 h-4 text-blue-600" /> Weight
                            </label>
                            <div className="flex gap-2">
                                <input
                                    id="profile-weight"
                                    type="number"
                                    inputMode="decimal"
                                    min="0"
                                    step="any"
                                    name="weight"
                                    value={formData.weight}
                                    onChange={handleChange}
                                    placeholder={formData.weightUnit === 'lbs' ? '150' : '65'}
                                    className={inputClass}
                                />
                                <select name="weightUnit" aria-label="Weight unit" value={formData.weightUnit} onChange={handleChange} className={selectClass}>
                                    <option value="kg">kg</option>
                                    <option value="lbs">lbs</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Gender */}
                    <div className="space-y-2">
                        <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <User className="w-4 h-4 text-purple-500" /> Gender
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                            {GENDERS.map((gender) => (
                                <button
                                    key={gender}
                                    type="button"
                                    aria-pressed={formData.gender === gender}
                                    onClick={() => toggle('gender', gender)}
                                    className={chipClass(formData.gender === gender, 'bg-purple-600 border-purple-600')}
                                >
                                    {gender}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Health report */}
                    <div className="space-y-2">
                        <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <FileText className="w-4 h-4 text-purple-500" /> Health report (PDF)
                        </span>
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => fileInput.current?.click()}
                                disabled={upload.status === 'loading'}
                                className="shrink-0 flex items-center gap-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
                            >
                                {upload.status === 'loading' && <Loader2 className="w-4 h-4 animate-spin" />}
                                {formData.healthReportName ? 'Replace' : 'Upload report'}
                            </button>
                            <input ref={fileInput} type="file" accept=".pdf,.txt,application/pdf,text/plain" className="hidden" onChange={handleReport} />
                            {formData.healthReportName ? (
                                <span className="flex items-center gap-1 min-w-0 text-sm text-gray-700">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                    <span className="truncate">{formData.healthReportName}</span>
                                    <button type="button" onClick={removeReport} aria-label="Remove report" className="p-1 rounded hover:bg-gray-100 shrink-0">
                                        <Trash2 className="w-4 h-4 text-gray-400" />
                                    </button>
                                </span>
                            ) : (
                                <span className="text-sm text-gray-500">None. Chat uses a sample report.</span>
                            )}
                        </div>
                        {upload.message && (
                            <p className={`text-xs ${upload.status === 'error' ? 'text-red-600' : 'text-gray-500'}`}>{upload.message}</p>
                        )}
                    </div>
                </form>

                <div className="flex gap-2 px-5 py-4 border-t border-gray-100 shrink-0">
                    <button
                        type="button"
                        onClick={handleClear}
                        className="px-4 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
                    >
                        Clear
                    </button>
                    <button
                        type="submit"
                        form="profile-form"
                        disabled={upload.status === 'loading'}
                        className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition-all shadow-lg shadow-blue-200 disabled:opacity-60"
                    >
                        <Save className="w-4 h-4" /> Save profile
                    </button>
                </div>
            </div>
        </div>
    );
}
