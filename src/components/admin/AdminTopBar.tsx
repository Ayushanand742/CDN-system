import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  Bell,
  Settings,
  LogOut,
  User,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import GlobalSearch from './GlobalSearch';

export default function AdminTopBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  // Keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearch(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      <GlobalSearch isOpen={showSearch} onClose={() => setShowSearch(false)} />
      
      <header className="h-16 bg-[#0d0d12] border-b border-[#FF2D92]/20 flex items-center justify-between px-6">
        {/* System Status */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 border border-green-500/30 rounded">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs font-medium text-green-500">Operational</span>
          </div>
        </div>

        {/* Search & Actions */}
        <div className="flex items-center gap-4">
          {/* Global Search */}
          <button
            onClick={() => setShowSearch(true)}
            className="hidden md:flex items-center gap-2 w-80 px-3 py-2 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-sm text-[#8b8b9e] hover:border-[#FF2D92]/40 transition-default"
          >
            <Search className="w-4 h-4" />
            <span className="flex-1 text-left">Search files, users, chats...</span>
            <kbd className="px-2 py-0.5 text-xs bg-[#0d0d12] border border-[#FF2D92]/20 rounded">
              ⌘K
            </kbd>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 text-[#8b8b9e] hover:text-[#f0f0f5] hover:bg-[#1a1a24] rounded transition-default"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-[#FF2D92] rounded-full" />
            </button>

            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute right-0 top-full mt-2 w-80 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-lg overflow-hidden"
              >
                <div className="p-4 border-b border-[#FF2D92]/10">
                  <h3 className="font-medium text-[#f0f0f5]">Notifications</h3>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {[
                    { title: 'New file uploaded', desc: 'project-demo.mp4 by Alex Chen', time: '2m ago' },
                    { title: 'Storage limit warning', desc: 'User Mike Wilson at 90% capacity', time: '15m ago' },
                    { title: 'New support ticket', desc: 'From john@customer.com', time: '1h ago' },
                  ].map((notif, i) => (
                    <div key={i} className="p-4 hover:bg-[#1a1a24] transition-default cursor-pointer border-b border-[#FF2D92]/5 last:border-0">
                      <p className="text-sm font-medium text-[#f0f0f5]">{notif.title}</p>
                      <p className="text-xs text-[#8b8b9e] mt-1">{notif.desc}</p>
                      <p className="text-xs text-[#FF2D92] mt-2">{notif.time}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Profile Menu */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 p-1.5 hover:bg-[#1a1a24] rounded transition-default"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover border border-[#FF2D92]/30"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#FF2D92]/20 flex items-center justify-center">
                  <span className="text-xs font-medium text-[#FF2D92]">
                    {user?.name?.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <ChevronDown className={`w-4 h-4 text-[#8b8b9e] transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
            </button>

            {showProfileMenu && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute right-0 top-full mt-2 w-56 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-lg overflow-hidden"
              >
                <div className="p-4 border-b border-[#FF2D92]/10">
                  <p className="font-medium text-[#f0f0f5]">{user?.name}</p>
                  <p className="text-xs text-[#8b8b9e]">{user?.email}</p>
                </div>
                <div className="py-2">
                  <button 
                    onClick={() => {
                      navigate('/admin/profile');
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-[#8b8b9e] hover:text-[#f0f0f5] hover:bg-[#1a1a24] transition-default"
                  >
                    <User className="w-4 h-4" />
                    Profile
                  </button>
                  <button 
                    onClick={() => {
                      navigate('/admin/security');
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-[#8b8b9e] hover:text-[#f0f0f5] hover:bg-[#1a1a24] transition-default"
                  >
                    <Settings className="w-4 h-4" />
                    Settings
                  </button>
                </div>
                <div className="py-2 border-t border-[#FF2D92]/10">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 transition-default"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
