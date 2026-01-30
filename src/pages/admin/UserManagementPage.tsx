import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useUsers, useUpdateUser } from '@/hooks/useUsers';
import type { User as SupabaseUser } from '@/types/database';
import { toast } from 'sonner';

type UserRole = 'admin' | 'user';

const roleColors: Record<UserRole, { bg: string; text: string }> = {
  admin: { bg: 'bg-blue-500/10', text: 'text-blue-500' },
  user: { bg: 'bg-gray-500/10', text: 'text-gray-400' },
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 50;

  // Fetch users from Supabase
  const { data: users = [], isLoading, error } = useUsers(currentPage, itemsPerPage);
  const updateUserMutation = useUpdateUser();

  // Check if current user is admin
  const isAdmin = currentUser?.role === 'admin';

  // Filter users based on search and role
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.email.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'all' || user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, searchQuery, roleFilter]);

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const displayedUsers = filteredUsers;

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    if (!isAdmin) {
      toast.error('You do not have permission to update user roles');
      return;
    }

    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    try {
      await updateUserMutation.mutateAsync({
        id: userId,
        updates: { role: newRole }
      });
      
      setShowRoleMenu(null);
      toast.success(`Role updated to ${newRole}`, {
        description: `${targetUser.full_name}'s role has been changed successfully.`,
      });
    } catch (error) {
      console.error('Error updating user role:', error);
      toast.error('Failed to update user role', {
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
      });
    }
  };

  const getAssignableRoles = (): UserRole[] => {
    // Only admins can assign roles
    if (!isAdmin) return [];
    return ['admin', 'user'];
  };

  const canChangeUserRole = (targetUser: SupabaseUser): boolean => {
    if (!isAdmin) return false;
    // Admins can change any user's role
    return true;
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#f0f0f5]">User Management</h1>
          <p className="text-sm text-[#8b8b9e]">Manage users, roles, and permissions</p>
        </div>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-[#FF2D92] animate-spin" />
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#f0f0f5]">User Management</h1>
          <p className="text-sm text-[#8b8b9e]">Manage users, roles, and permissions</p>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="text-center space-y-3">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
            <p className="text-[#f0f0f5] font-medium">Failed to load users</p>
            <p className="text-sm text-[#8b8b9e]">{error.message}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#f0f0f5]">User Management</h1>
        <p className="text-sm text-[#8b8b9e]">Manage users, roles, and permissions</p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8b8b9e]" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-[#0d0d12] border border-[#FF2D92]/20 rounded text-sm text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] transition-default"
          />
        </div>

        <div className="relative">
          <button
            onClick={() => setShowFilterMenu(!showFilterMenu)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#0d0d12] border border-[#FF2D92]/20 rounded text-sm text-[#f0f0f5] hover:border-[#FF2D92]/40 transition-default"
          >
            Role: <span className="capitalize">{roleFilter}</span>
            <ChevronDown className="w-4 h-4" />
          </button>

          {showFilterMenu && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute right-0 top-full mt-2 w-48 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-lg overflow-hidden z-10"
            >
              {['all', 'admin', 'user'].map((role) => (
                <button
                  key={role}
                  onClick={() => {
                    setRoleFilter(role as UserRole | 'all');
                    setShowFilterMenu(false);
                  }}
                  className={`w-full px-4 py-2 text-sm text-left transition-default ${
                    roleFilter === role
                      ? 'bg-[#FF2D92]/10 text-[#FF2D92]'
                      : 'text-[#8b8b9e] hover:bg-[#1a1a24] hover:text-[#f0f0f5]'
                  }`}
                >
                  <span className="capitalize">{role}</span>
                </button>
              ))}
            </motion.div>
          )}
        </div>
      </div>

      {/* Users Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#FF2D92]/10">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  User
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  Role
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  Joined
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  Last Updated
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D92]/5">
              {displayedUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[#8b8b9e]">
                    No users found
                  </td>
                </tr>
              ) : (
                displayedUsers.map((user) => {
                  const roleStyle = roleColors[user.role];

                  return (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-[#1a1a24] transition-default group"
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#FF2D92]/20 flex items-center justify-center">
                            <span className="text-sm font-medium text-[#FF2D92]">
                              {user.full_name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#f0f0f5]">{user.full_name}</p>
                            <p className="text-xs text-[#8b8b9e] truncate">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="relative">
                          <button
                            onClick={() => canChangeUserRole(user) && setShowRoleMenu(showRoleMenu === user.id ? null : user.id)}
                            disabled={!canChangeUserRole(user) || updateUserMutation.isPending}
                            className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-default ${roleStyle.bg} ${roleStyle.text} ${
                              canChangeUserRole(user) && !updateUserMutation.isPending ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
                            }`}
                          >
                            <span className="capitalize">{user.role}</span>
                            {canChangeUserRole(user) && !updateUserMutation.isPending && (
                              <ChevronDown className="w-3 h-3" />
                            )}
                            {updateUserMutation.isPending && (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            )}
                          </button>

                          {showRoleMenu === user.id && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="absolute left-0 top-full mt-1 w-36 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-lg overflow-hidden z-10"
                            >
                              {getAssignableRoles().map((role) => (
                                <button
                                  key={role}
                                  onClick={() => handleRoleChange(user.id, role)}
                                  className={`w-full px-3 py-2 text-sm text-left transition-default capitalize ${
                                    user.role === role 
                                      ? 'bg-[#FF2D92]/10 text-[#FF2D92]' 
                                      : 'text-[#8b8b9e] hover:bg-[#1a1a24] hover:text-[#f0f0f5]'
                                  }`}
                                >
                                  {role}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm text-[#8b8b9e]">{formatDate(user.created_at)}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm text-[#8b8b9e]">{formatDate(user.updated_at)}</span>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-[#FF2D92]/10">
          <p className="text-sm text-[#8b8b9e]">
            Showing {displayedUsers.length} of {filteredUsers.length} users
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
              disabled={currentPage === 0}
              className="p-2 text-[#8b8b9e] hover:text-[#f0f0f5] hover:bg-[#1a1a24] rounded disabled:opacity-50 disabled:cursor-not-allowed transition-default"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm text-[#8b8b9e]">
              Page {currentPage + 1} of {totalPages || 1}
            </span>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={currentPage >= totalPages - 1 || displayedUsers.length < itemsPerPage}
              className="p-2 text-[#8b8b9e] hover:text-[#f0f0f5] hover:bg-[#1a1a24] rounded disabled:opacity-50 disabled:cursor-not-allowed transition-default"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
