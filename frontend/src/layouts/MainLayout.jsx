import { useState } from 'react';
import { UserCircle, Cookie } from 'lucide-react';
import UserProfileModal from '../features/profile/UserProfileModal';
import MeshBackground from '../components/MeshBackground';

export default function MainLayout({ children, userProfile, onUpdateProfile }) {
    const [isProfileOpen, setIsProfileOpen] = useState(false);

    return (
        <div className="h-screen flex flex-col text-white font-sans overflow-hidden relative">
            <MeshBackground />
            {/* Header */}
            <header className="h-20 bg-black/30 backdrop-blur-xl border-b border-white/10 flex items-center justify-between px-6 sticky top-0 z-40 shadow-sm transition-all duration-300">
                <div className="flex items-center gap-3 group cursor-default">
                    <div className="p-2.5 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/10 rounded-xl group-hover:from-indigo-500/30 group-hover:to-purple-500/30 transition-all duration-300">
                        <Cookie className="w-6 h-6 text-indigo-400" />
                    </div>
                    <h1 className="text-2xl font-bold bg-white bg-clip-text text-transparent tracking-tight">
                        AbleEat
                    </h1>
                </div>

                <button
                    onClick={() => setIsProfileOpen(true)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 border border-white/10 shadow-sm hover:shadow-md hover:bg-white/10 hover:border-white/20 transition-all duration-300 text-sm font-medium text-gray-200 group"
                >
                    <UserCircle className="w-5 h-5 text-indigo-400 group-hover:text-indigo-300 transition-colors" />
                    <span>Profile</span>
                </button>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col overflow-hidden relative">
                {/* Full width container, flex-1 to fill remaining vertical space */}
                <div className="flex-1 w-full flex flex-col md:flex-row min-h-0">
                    {children}
                </div>
            </main>

            {/* Footer */}
            <footer className="h-8 bg-gray-900 text-gray-400 text-xs flex items-center justify-between px-6 z-40">
                <span>System Status: <span className="text-green-400">Online</span></span>
                <span>Tips: Click "Explain" for detailed insights.</span>
            </footer>

            {/* Profile Modal */}
            <UserProfileModal
                isOpen={isProfileOpen}
                onClose={() => setIsProfileOpen(false)}
                onSave={onUpdateProfile}
                initialData={userProfile}
            />
        </div>
    );
}
