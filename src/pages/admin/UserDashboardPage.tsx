import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Shield,
  Upload,
  Download,
  HardDrive,
  Eye,
  Clock,
  Calendar,
  Settings,
  Key,
  Bell,
  Globe,
  Smartphone,
  Trash2,
  Edit3,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Activity,
  FileText,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Lock,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface SessionInfo {
  id: string;
  device: string;
  browser: string;
  location: string;
  ip: string;
  lastActive: string;
  isCurrent: boolean;
}

const activeSessions: SessionInfo[] = [
  { id: 's1', device: 'MacBook Pro', browser: 'Chrome 120', location: 'San Francisco, CA', ip: '192.168.1.45', lastActive: 'Now', isCurrent: true },
  { id: 's2', device: 'iPhone 15', browser: 'Safari Mobile', location: 'San Francisco, CA', ip: '192.168.1.46', lastActive: '2 hours ago', isCurrent: false },
  { id: 's3', device: 'Windows PC', browser: 'Firefox 121', location: 'New York, NY', ip: '10.0.0.55', lastActive: '1 day ago', isCurrent: false },
];

interface ActivityItem {
  id: string;
  action: string;
  detail: string;
  time: string;
  type: 'upload' | 'download' | 'settings' | 'security' | 'delete';
}

const recentActivity: ActivityItem[] = [
  { id: 'a1', action: 'Uploaded file', detail: 'project-demo.mp4', time: '2 hours ago', type: 'upload' },
  { id: 'a2', action: 'Downloaded file', detail: 'presentation-slides.pdf', time: '5 hours ago', type: 'download' },
  { id: 'a3', action: 'Changed password', detail: 'Security settings updated', time: '1 day ago', type: 'security' },
  { id: 'a4', action: 'Enabled 2FA', detail: 'Two-factor authentication activated', time: '2 days ago', type: 'security' },
  { id: 'a5', action: 'Deleted file', detail: 'old-backup.zip', time: '3 days ago', type: 'delete' },
];

const usageData = [
  { day: 'Mon', uploads: 12, downloads: 8 },
  { day: 'Tue', uploads: 18, downloads: 15 },
  { day: 'Wed', uploads: 8, downloads: 22 },
  { day: 'Thu', uploads: 24, downloads: 12 },
  { day: 'Fri', uploads: 15, downloads: 18 },
  { day: 'Sat', uploads: 5, downloads: 8 },
  { day: 'Sun', uploads: 3, downloads: 5 },
];

interface StatCardProps {
  label: string;
  value: string | number;
  change?: number;
  icon: typeof Upload;
  iconColor?: string;
  delay?: number;
}

function StatCard({ label, value, change, icon: Icon, iconColor = '#FF2D92', delay = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="p-5 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg hover:border-[#FF2D92]/40 transition-all duration-300 group"
    >
      <div className="flex items-start justify-between mb-3">
        <div 
          className="w-10 h-10 flex items-center justify-center rounded transition-transform duration-300 group-hover:scale-110"
          style={{ backgroundColor: `${iconColor}15` }}
        >
          <Icon className="w-5 h-5" style={{ color: iconColor }} />
        </div>
        {change !== undefined && (
          <div className={`flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded ${
            change >= 0 ? 'text-green-500 bg-green-500/10' : 'text-red-500 bg-red-500/10'
          }`}>
            {change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(change)}%
          </div>
        )}
      </div>
      <p className="text-xs font-medium uppercase tracking-wider text-[#8b8b9e] mb-1">{label}</p>
      <p className="text-2xl font-bold text-[#f0f0f5]">{value}</p>
    </motion.div>
  );
}

export default function UserDashboardPage() {
  const { user, role, permissions, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'security' | 'activity'>('overview');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });

  const userFiles = mockFiles.filter(f => f.uploadedBy === user?.id);
  const totalUploads = userFiles.length;
  const totalStorage = userFiles.reduce((acc, f) => acc + f.size, 0) / (1024 * 1024 * 1024); // GB
  const totalViews = userFiles.reduce((acc, f) => acc + f.views, 0);
  const totalDownloads = userFiles.reduce((acc, f) => acc + f.downloads, 0);

  const getRoleBadgeColor = (r: string) => {
    switch (r) {
      case 'owner': return 'bg-[#FF2D92] text-white';
      case 'admin': return 'bg-blue-500 text-white';
      case 'moderator': return 'bg-purple-500 text-white';
      case 'support': return 'bg-gray-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getActivityIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'upload': return Upload;
      case 'download': return Download;
      case 'settings': return Settings;
      case 'security': return Shield;
      case 'delete': return Trash2;
    }
  };

  const getActivityColor = (type: ActivityItem['type']) => {
    switch (type) {
      case 'upload': return '#FF2D92';
      case 'download': return '#3b82f6';
      case 'settings': return '#8b5cf6';
      case 'security': return '#22c55e';
      case 'delete': return '#ef4444';
    }
  };

  const handleSaveProfile = () => {
    setIsEditingProfile(false);
    toast.success('Profile updated successfully');
  };

  const handleEndSession = (sessionId: string) => {
    toast.success('Session terminated', {
      description: 'The device has been logged out.',
    });
  };

  const handleEndAllSessions = () => {
    toast.success('All other sessions terminated');
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg relative overflow-hidden"
      >
        {/* Background Glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#FF2D92]/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
        
        <div className="relative flex flex-col md:flex-row md:items-center gap-6">
          {/* Avatar */}
          <div className="relative group">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#FF2D92]/30 shadow-[0_0_30px_rgba(255,45,146,0.2)]">
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[#FF2D92]/20 flex items-center justify-center">
                  <User className="w-12 h-12 text-[#FF2D92]" />
                </div>
              )}
            </div>
            <button className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-6 h-6 text-white" />
            </button>
          </div>

          {/* User Info */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              {isEditingProfile ? (
                <input
                  type="text"
                  value={profileData.name}
                  onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                  className="text-2xl font-bold bg-transparent border-b border-[#FF2D92] text-[#f0f0f5] focus:outline-none"
                />
              ) : (
                <h1 className="text-2xl font-bold text-[#f0f0f5]">{user.name}</h1>
              )}
              <span className={`px-2 py-0.5 text-xs font-medium uppercase rounded ${getRoleBadgeColor(role || '')}`}>
                {role}
              </span>
            </div>
            {isEditingProfile ? (
              <input
                type="email"
                value={profileData.email}
                onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                className="text-sm bg-transparent border-b border-[#FF2D92]/50 text-[#8b8b9e] focus:outline-none"
              />
            ) : (
              <p className="text-[#8b8b9e]">{user.email}</p>
            )}
            <div className="flex items-center gap-4 mt-3 text-xs text-[#8b8b9e]">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Joined {user.createdAt}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Last active {user.lastActive ? new Date(user.lastActive).toLocaleString() : 'N/A'}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {isEditingProfile ? (
              <>
                <button
                  onClick={handleSaveProfile}
                  className="px-4 py-2 bg-[#FF2D92] text-white text-sm font-medium rounded hover:bg-[#FF2D92]/90 transition-colors"
                >
                  Save Changes
                </button>
                <button
                  onClick={() => setIsEditingProfile(false)}
                  className="px-4 py-2 bg-[#1a1a24] text-[#8b8b9e] text-sm font-medium rounded hover:text-[#f0f0f5] transition-colors"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setIsEditingProfile(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-[#1a1a24] border border-[#FF2D92]/20 text-[#f0f0f5] text-sm font-medium rounded hover:border-[#FF2D92]/40 transition-all"
                >
                  <Edit3 className="w-4 h-4" />
                  Edit Profile
                </button>
                <button
                  onClick={logout}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium rounded hover:bg-red-500/20 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg w-fit">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'security', label: 'Security', icon: Shield },
          { id: 'activity', label: 'Activity', icon: Activity },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded transition-all ${
              activeTab === tab.id
                ? 'bg-[#FF2D92] text-white'
                : 'text-[#8b8b9e] hover:text-[#f0f0f5]'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Total Uploads"
                value={totalUploads}
                change={15}
                icon={Upload}
                iconColor="#FF2D92"
                delay={0}
              />
              <StatCard
                label="Storage Used"
                value={`${totalStorage.toFixed(2)} GB`}
                change={8}
                icon={HardDrive}
                iconColor="#3b82f6"
                delay={0.1}
              />
              <StatCard
                label="Total Views"
                value={totalViews.toLocaleString()}
                change={23}
                icon={Eye}
                iconColor="#22c55e"
                delay={0.2}
              />
              <StatCard
                label="Downloads"
                value={totalDownloads.toLocaleString()}
                change={-5}
                icon={Download}
                iconColor="#8b5cf6"
                delay={0.3}
              />
            </div>

            {/* Storage Quota */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#f0f0f5]">Storage Quota</h3>
                <span className="text-sm text-[#8b8b9e]">
                  {user.storageUsed} GB / {user.storageLimit} GB
                </span>
              </div>
              <div className="h-3 bg-[#1a1a24] rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(user.storageUsed / user.storageLimit) * 100}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-[#FF2D92] to-[#FF2D92]/70 rounded-full"
                />
              </div>
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-[#8b8b9e]">
                  {((user.storageUsed / user.storageLimit) * 100).toFixed(1)}% used
                </span>
                <span className="text-xs text-[#FF2D92]">
                  {(user.storageLimit - user.storageUsed).toFixed(1)} GB remaining
                </span>
              </div>
            </motion.div>

            {/* Usage Chart */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
            >
              <h3 className="text-lg font-semibold text-[#f0f0f5] mb-6">Weekly Activity</h3>
              <div className="flex items-end gap-2 h-40">
                {usageData.map((day, index) => (
                  <div key={day.day} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full flex items-end gap-0.5" style={{ height: '120px' }}>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${(day.uploads / 30) * 100}%` }}
                        transition={{ delay: index * 0.05, duration: 0.5 }}
                        className="flex-1 bg-[#FF2D92] rounded-t"
                        title={`${day.uploads} uploads`}
                      />
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${(day.downloads / 30) * 100}%` }}
                        transition={{ delay: index * 0.05 + 0.1, duration: 0.5 }}
                        className="flex-1 bg-[#3b82f6] rounded-t"
                        title={`${day.downloads} downloads`}
                      />
                    </div>
                    <span className="text-xs text-[#8b8b9e]">{day.day}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-6 mt-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-[#FF2D92] rounded" />
                  <span className="text-xs text-[#8b8b9e]">Uploads</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-[#3b82f6] rounded" />
                  <span className="text-xs text-[#8b8b9e]">Downloads</span>
                </div>
              </div>
            </motion.div>

            {/* Your Files */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#f0f0f5]">Your Recent Files</h3>
                <button className="text-sm text-[#FF2D92] hover:underline flex items-center gap-1">
                  View All <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3">
                {userFiles.slice(0, 5).map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-4 p-3 bg-[#1a1a24] rounded hover:bg-[#1a1a24]/80 transition-colors"
                  >
                    <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                      <FileText className="w-5 h-5 text-[#FF2D92]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#f0f0f5] truncate">{file.name}</p>
                      <p className="text-xs text-[#8b8b9e]">
                        {(file.size / (1024 * 1024)).toFixed(1)} MB • {file.views} views
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 text-xs font-medium rounded ${
                      file.status === 'ready' ? 'bg-green-500/10 text-green-500' :
                      file.status === 'processing' ? 'bg-yellow-500/10 text-yellow-500' :
                      file.status === 'failed' ? 'bg-red-500/10 text-red-500' :
                      'bg-gray-500/10 text-gray-500'
                    }`}>
                      {file.status}
                    </span>
                  </div>
                ))}
                {userFiles.length === 0 && (
                  <p className="text-center text-[#8b8b9e] py-8">No files uploaded yet</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}

        {activeTab === 'security' && (
          <motion.div
            key="security"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Security Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 flex items-center justify-center bg-green-500/10 rounded">
                    <Lock className="w-5 h-5 text-green-500" />
                  </div>
                  <div>
                    <p className="text-xs text-[#8b8b9e]">Password</p>
                    <p className="text-sm font-medium text-[#f0f0f5]">Strong</p>
                  </div>
                </div>
                <button className="w-full py-2 text-xs text-[#FF2D92] border border-[#FF2D92]/20 rounded hover:bg-[#FF2D92]/10 transition-colors">
                  Change Password
                </button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="p-5 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 flex items-center justify-center bg-green-500/10 rounded">
                    <Smartphone className="w-5 h-5 text-green-500" />
                  </div>
                  <div>
                    <p className="text-xs text-[#8b8b9e]">2FA</p>
                    <p className="text-sm font-medium text-[#f0f0f5]">Enabled</p>
                  </div>
                </div>
                <button className="w-full py-2 text-xs text-[#8b8b9e] border border-[#FF2D92]/20 rounded hover:bg-[#FF2D92]/10 hover:text-[#f0f0f5] transition-colors">
                  Manage 2FA
                </button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="p-5 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 flex items-center justify-center bg-yellow-500/10 rounded">
                    <Key className="w-5 h-5 text-yellow-500" />
                  </div>
                  <div>
                    <p className="text-xs text-[#8b8b9e]">API Keys</p>
                    <p className="text-sm font-medium text-[#f0f0f5]">2 Active</p>
                  </div>
                </div>
                <button className="w-full py-2 text-xs text-[#FF2D92] border border-[#FF2D92]/20 rounded hover:bg-[#FF2D92]/10 transition-colors">
                  Manage Keys
                </button>
              </motion.div>
            </div>

            {/* Active Sessions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-[#f0f0f5]">Active Sessions</h3>
                <button 
                  onClick={handleEndAllSessions}
                  className="text-xs text-red-400 hover:text-red-300 transition-colors"
                >
                  End All Other Sessions
                </button>
              </div>
              <div className="space-y-3">
                {activeSessions.map((session, index) => (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + index * 0.1 }}
                    className={`flex items-center gap-4 p-4 rounded border ${
                      session.isCurrent 
                        ? 'bg-[#FF2D92]/5 border-[#FF2D92]/30' 
                        : 'bg-[#1a1a24] border-transparent'
                    }`}
                  >
                    <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                      <Globe className="w-5 h-5 text-[#FF2D92]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[#f0f0f5]">{session.device}</p>
                        {session.isCurrent && (
                          <span className="px-2 py-0.5 text-[10px] font-medium bg-[#FF2D92] text-white rounded">
                            CURRENT
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#8b8b9e]">
                        {session.browser} • {session.location} • {session.ip}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-[#8b8b9e]">{session.lastActive}</p>
                      {!session.isCurrent && (
                        <button
                          onClick={() => handleEndSession(session.id)}
                          className="text-xs text-red-400 hover:text-red-300 transition-colors mt-1"
                        >
                          End Session
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Security Recommendations */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
            >
              <h3 className="text-lg font-semibold text-[#f0f0f5] mb-4">Security Checklist</h3>
              <div className="space-y-3">
                {[
                  { label: 'Strong password set', completed: true },
                  { label: 'Two-factor authentication enabled', completed: true },
                  { label: 'Recovery email verified', completed: true },
                  { label: 'Recovery phone added', completed: false },
                  { label: 'Security questions set', completed: false },
                ].map((item, index) => (
                  <div key={index} className="flex items-center gap-3">
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                    )}
                    <span className={`text-sm ${item.completed ? 'text-[#8b8b9e]' : 'text-[#f0f0f5]'}`}>
                      {item.label}
                    </span>
                    {!item.completed && (
                      <button className="ml-auto text-xs text-[#FF2D92] hover:underline">
                        Set up
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}

        {activeTab === 'activity' && (
          <motion.div
            key="activity"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Activity Log */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
            >
              <h3 className="text-lg font-semibold text-[#f0f0f5] mb-6">Recent Activity</h3>
              <div className="space-y-4">
                {recentActivity.map((activity, index) => {
                  const Icon = getActivityIcon(activity.type);
                  const color = getActivityColor(activity.type);
                  
                  return (
                    <motion.div
                      key={activity.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start gap-4 pb-4 border-b border-[#FF2D92]/10 last:border-0 last:pb-0"
                    >
                      <div 
                        className="w-10 h-10 flex items-center justify-center rounded flex-shrink-0"
                        style={{ backgroundColor: `${color}15` }}
                      >
                        <Icon className="w-5 h-5" style={{ color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#f0f0f5]">{activity.action}</p>
                        <p className="text-xs text-[#8b8b9e]">{activity.detail}</p>
                      </div>
                      <span className="text-xs text-[#8b8b9e] whitespace-nowrap">{activity.time}</span>
                    </motion.div>
                  );
                })}
              </div>
              <button className="w-full mt-4 py-2 text-sm text-[#FF2D92] border border-[#FF2D92]/20 rounded hover:bg-[#FF2D92]/10 transition-colors">
                Load More Activity
              </button>
            </motion.div>

            {/* Notification Preferences */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
            >
              <h3 className="text-lg font-semibold text-[#f0f0f5] mb-6">Notification Preferences</h3>
              <div className="space-y-4">
                {[
                  { label: 'Email notifications', description: 'Receive emails about your account activity', enabled: true },
                  { label: 'Security alerts', description: 'Get notified about suspicious activity', enabled: true },
                  { label: 'Product updates', description: 'Learn about new features and improvements', enabled: false },
                  { label: 'Weekly digest', description: 'Summary of your weekly activity', enabled: true },
                ].map((pref, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b border-[#FF2D92]/10 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-[#f0f0f5]">{pref.label}</p>
                      <p className="text-xs text-[#8b8b9e]">{pref.description}</p>
                    </div>
                    <button
                      className={`w-11 h-6 rounded-full transition-colors relative ${
                        pref.enabled ? 'bg-[#FF2D92]' : 'bg-[#1a1a24]'
                      }`}
                    >
                      <div
                        className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                          pref.enabled ? 'left-6' : 'left-1'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
