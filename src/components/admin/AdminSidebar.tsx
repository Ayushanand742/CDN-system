import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  FolderOpen,
  Users,
  Settings,
  Shield,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Cloud,
  UserCircle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/types';

interface NavItem {
  name: string;
  path: string;
  icon: typeof LayoutDashboard;
  permission?: string;
}

const navItems: NavItem[] = [
  { name: 'Dashboard', path: '/admin', icon: LayoutDashboard, permission: 'viewDashboard' },
  { name: 'My Profile', path: '/admin/profile', icon: UserCircle },
  { name: 'Files', path: '/admin/files', icon: FolderOpen, permission: 'manageFiles' },
  { name: 'Users', path: '/admin/users', icon: Users, permission: 'manageUsers' },
  { name: 'Chat', path: '/admin/chat', icon: MessageSquare, permission: 'viewChat' },
  { name: 'System', path: '/admin/system', icon: Settings, permission: 'systemControls' },
  { name: 'Security', path: '/admin/security', icon: Shield, permission: 'securitySettings' },
];

const roleColors: Record<UserRole, string> = {
  owner: 'bg-[#FF2D92] text-white',
  admin: 'bg-blue-500 text-white',
  moderator: 'bg-purple-500 text-white',
  support: 'bg-gray-500 text-white',
};

interface AdminSidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

export default function AdminSidebar({ isCollapsed, onToggle }: AdminSidebarProps) {
  const { user, role, hasPermission } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const filteredNavItems = navItems.filter(
    (item) => !item.permission || hasPermission(item.permission as keyof import('@/types').Permission)
  );

  return (
    <motion.aside
      animate={{ width: isCollapsed ? 80 : 256 }}
      className="fixed left-0 top-0 bottom-0 z-40 bg-[#0d0d12] border-r border-[#FF2D92]/20 flex flex-col"
    >
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#FF2D92]/10">
        <AnimatePresence mode="wait">
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
            >
              <Cloud className="h-8 w-8 text-[#FF2D92]" />
              <span className="font-bold text-[#f0f0f5]">CloudVault</span>
            </motion.div>
          )}
        </AnimatePresence>
        {isCollapsed && <Cloud className="h-8 w-8 text-[#FF2D92] mx-auto" />}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1 px-3">
          {filteredNavItems.map((item) => {
            const isActive = location.pathname === item.path || 
              (item.path !== '/admin' && location.pathname.startsWith(item.path));
            
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded transition-default group relative ${
                    isActive
                      ? 'bg-[#FF2D92]/10 text-[#FF2D92]'
                      : 'text-[#8b8b9e] hover:text-[#f0f0f5] hover:bg-[#1a1a24]'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="absolute left-0 top-0 bottom-0 w-0.5 bg-[#FF2D92] rounded-full"
                    />
                  )}
                  <item.icon className="w-5 h-5 shrink-0" />
                  <AnimatePresence mode="wait">
                    {!isCollapsed && (
                      <motion.span
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="text-sm font-medium"
                      >
                        {item.name}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-[#FF2D92]/10">
        <button 
          onClick={() => navigate('/admin/profile')}
          className={`w-full flex items-center gap-3 p-2 rounded-lg transition-all hover:bg-[#FF2D92]/10 ${isCollapsed ? 'justify-center' : ''} ${
            location.pathname === '/admin/profile' ? 'bg-[#FF2D92]/10' : ''
          }`}
        >
          <div className="relative flex-shrink-0">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-10 h-10 rounded-full object-cover border-2 border-[#FF2D92]/30"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#FF2D92]/20 flex items-center justify-center">
                <span className="text-sm font-medium text-[#FF2D92]">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#0d0d12]" />
          </div>
          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex-1 min-w-0 text-left"
              >
                <p className="text-sm font-medium text-[#f0f0f5] truncate">{user?.name}</p>
                <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded capitalize ${role ? roleColors[role] : 'bg-gray-500 text-white'}`}>
                  {role || 'loading'}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </button>
      </div>

      {/* Toggle Button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-[#0d0d12] border border-[#FF2D92]/30 rounded-full text-[#8b8b9e] hover:text-[#FF2D92] hover:border-[#FF2D92] transition-default"
      >
        {isCollapsed ? (
          <ChevronRight className="w-4 h-4" />
        ) : (
          <ChevronLeft className="w-4 h-4" />
        )}
      </button>
    </motion.aside>
  );
}
