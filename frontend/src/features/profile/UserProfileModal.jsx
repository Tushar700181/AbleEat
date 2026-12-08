import { useState, useEffect } from 'react';
import { X, Save, Ruler, Weight, AlertCircle, FileText, User } from 'lucide-react';

export default function UserProfileModal({ isOpen, onClose, onSave, initialData }) {
    const [formData, setFormData] = useState({
        height: '',
        heightUnit: 'cm',
        weight: '',
        weightUnit: 'kg',
        allergies: '',
        notes: '',
        gender: ''
    });

    useEffect(() => {
        if (initialData) {
            setFormData(initialData);
        }
    }, [initialData]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-800">Your Profile</h2>
                    <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Height */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Ruler className="w-4 h-4 text-primary" /> Height
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="number"
                                name="height"
                                value={formData.height}
                                onChange={handleChange}
                                placeholder="0"
                                className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                            />
                            <select
                                name="heightUnit"
                                value={formData.heightUnit}
                                onChange={handleChange}
                                className="p-2 bg-gray-50 border border-gray-300 rounded-lg outline-none"
                            >
                                <option value="cm">cm</option>
                                <option value="ft">ft</option>
                            </select>
                        </div>
                    </div>

                    {/* Weight */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Weight className="w-4 h-4 text-primary" /> Weight
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="number"
                                name="weight"
                                value={formData.weight}
                                onChange={handleChange}
                                placeholder="0"
                                className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                            />
                            <select
                                name="weightUnit"
                                value={formData.weightUnit}
                                onChange={handleChange}
                                className="p-2 bg-gray-50 border border-gray-300 rounded-lg outline-none"
                            >
                                <option value="kg">kg</option>
                                <option value="lbs">lbs</option>
                            </select>
                        </div>
                    </div>

                    {/* Allergies */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <AlertCircle className="w-4 h-4 text-red-500" />
                            Allergies & Dietary Specs
                        </label>
                        <textarea
                            name="allergies"
                            value={formData.allergies}
                            onChange={handleChange}
                            placeholder="e.g. Peanuts, Dairy, Vegan, Gluten-free..."
                            rows={2}
                            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
                        />
                    </div>

                    {/* Gender */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <User className="w-4 h-4 text-purple-500" />
                            Gender
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {['Male', 'Female', 'Other'].map((gender) => (
                                <button
                                    key={gender}
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, gender: gender }))}
                                    className={`px-3 py-2 text-sm font-medium rounded-lg border transition-all ${formData.gender === gender
                                            ? 'bg-purple-600 text-white border-purple-600 shadow-md transform scale-105'
                                            : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300'
                                        }`}
                                >
                                    {gender}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Goals (Buttons) */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <FileText className="w-4 h-4 text-gray-500" />
                            Primary Goal
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {['Weight Loss', 'Weight Gain', 'Health Maintenance'].map((goal) => (
                                <button
                                    key={goal}
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, notes: goal }))}
                                    className={`px-3 py-2 text-sm font-medium rounded-lg border transition-all ${goal === 'Health Maintenance' ? 'col-span-2' : ''
                                        } ${formData.notes === goal
                                            ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-105'
                                            : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-gray-300'
                                        }`}
                                >
                                    {goal}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Health Report Upload */}
                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            {/* Re-using FileText or adding a new icon like FileUp if available, or fallback to generic */}
                            <FileText className="w-4 h-4 text-purple-500" />
                            Health Report (PDF)
                        </label>
                        <div className="flex items-center gap-3">
                            <label className="flex-shrink-0 cursor-pointer bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                                Upload Report
                                <input
                                    type="file"
                                    accept=".pdf"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files[0];
                                        if (file) {
                                            setFormData(prev => ({ ...prev, healthReportName: file.name }));
                                            // In a real app, we'd handle the file upload here
                                        }
                                    }}
                                />
                            </label>
                            <span className="text-sm text-gray-500 truncate max-w-[200px]">
                                {formData.healthReportName || "No file chosen"}
                            </span>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition-all shadow-lg shadow-blue-200 mt-2"
                    >
                        <Save className="w-4 h-4" /> Save Profile
                    </button>
                </form>
            </div>
        </div>
    );
}
