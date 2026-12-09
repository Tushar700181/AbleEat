import { useState } from 'react';
import { UserCircle, Cookie, Info } from 'lucide-react';
import UserProfileModal from '../features/profile/UserProfileModal';
import MeshBackground from '../components/MeshBackground';
import HowItWorksModal from '../components/HowItWorksModal';

const STATUS = {
    checking: { dot: 'bg-gray-400', text: 'Connecting...' },
    waking: { dot: 'bg-amber-400 animate-pulse', text: 'Waking up server (up to a minute)' },
    online: { dot: 'bg-emerald-400', text: 'Online' },
    offline: { dot: 'bg-rose-500', text: 'Server unreachable' },
};

export default function MainLayout({ children, userProfile, onUpdateProfile, server }) {
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isHowOpen, setIsHowOpen] = useState(false);
    const status = STATUS[server?.status] || STATUS.checking;

    return (
        <div className="min-h-screen md:h-screen flex flex-col text-white font-sans md:overflow-hidden relative">
            <MeshBackground />
            {/* Header */}
            <header className="h-16 md:h-20 bg-black/30 backdrop-blur-xl border-b border-white/10 flex items-center justify-between px-4 md:px-6 sticky top-0 z-40 shadow-sm">
                <div className="flex items-center gap-3 cursor-default">
                    <div className="p-2.5 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/10 rounded-xl">
                        <Cookie className="w-6 h-6 text-indigo-400" />
                    </div>
                    <div>
                        <h1 className="text-xl md:text-2xl font-bold tracking-tight leading-none">AbleEat</h1>
                        <p className="hidden sm:block text-xs text-gray-300 mt-1">Scan food. Get an AI verdict for your goals.</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsHowOpen(true)}
                        aria-label="How it works"
                        className="flex items-center gap-2 px-3 md:px-4 py-2 md:py-2.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all text-sm font-medium text-gray-200"
                    >
                        <Info className="w-5 h-5 text-indigo-400" />
                        <span className="hidden sm:inline">How it works</span>
                    </button>
                    <button
                        onClick={() => setIsProfileOpen(true)}
                        aria-label="Profile"
                        className="flex items-center gap-2 px-3 md:px-5 py-2 md:py-2.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all text-sm font-medium text-gray-200"
                    >
                        <UserCircle className="w-5 h-5 text-indigo-400" />
                        <span className="hidden sm:inline">Profile</span>
                        {userProfile?.notes && (
                            <span className="hidden lg:inline text-xs px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-100">{userProfile.notes}</span>
                        )}
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col md:overflow-hidden relative md:min-h-0">
                <div className="flex-1 w-full flex flex-col md:flex-row md:min-h-0">
                    {children}
                </div>
            </main>

            {/* Footer */}
            <footer className="min-h-8 py-1.5 bg-gray-900 text-gray-400 text-xs flex flex-wrap gap-x-4 gap-y-1 items-center justify-between px-4 md:px-6 z-40">
                <span className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${status.dot}`} />
                    Server: <span className="text-gray-200">{status.text}</span>
                    {server?.mode && (
                        <span className="px-1.5 py-0.5 rounded bg-white/10 text-gray-300 uppercase tracking-wide text-[10px]">{server.mode} mode</span>
                    )}
                </span>
                <span className="hidden sm:inline">Tip: click "Explain Decision" on a result to ask the assistant why.</span>
            </footer>

            {isProfileOpen && (
                <UserProfileModal
                    onClose={() => setIsProfileOpen(false)}
                    onSave={onUpdateProfile}
                    initialData={userProfile}
                />
            )}
            <HowItWorksModal isOpen={isHowOpen} onClose={() => setIsHowOpen(false)} server={server} />
        </div>
    );
}
