import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Files,
  HardDrive,
  Activity,
  Users,
  Upload,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Clock,
  Shield,
  AlertTriangle,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAuth } from '@/contexts/AuthContext';

interface StatCardProps {
  label: string;
  value: string | number;
  change: number;
  icon: typeof Files;
  delay?: number;
}

function StatCard({ label, value, change, icon: Icon, delay = 0 }: StatCardProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const isPositive = change >= 0;

  useEffect(() => {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    const duration = 1000;
    const steps = 60;
    const increment = numValue / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= numValue) {
        setDisplayValue(numValue);
        clearInterval(timer);
      } else {
        setDisplayValue(current);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg hover:border-[#FF2D92]/40 transition-default"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-12 h-12 flex items-center justify-center bg-[#FF2D92]/10 rounded">
          <Icon className="w-6 h-6 text-[#FF2D92]" />
        </div>
        <div className={`flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${
          isPositive ? 'text-green-500 bg-green-500/10' : 'text-red-500 bg-red-500/10'
        }`}>
          {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {Math.abs(change)}%
        </div>
      </div>
      <p className="text-xs font-medium uppercase tracking-wider text-[#8b8b9e] mb-1">{label}</p>
      <p className="text-3xl font-bold text-[#f0f0f5]">
        {typeof value === 'string' ? value : displayValue.toLocaleString(undefined, { maximumFractionDigits: 1 })}
      </p>
    </motion.div>
  );
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: TooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-3 bg-[#0d0d12] border border-[#FF2D92]/30 rounded shadow-lg">
        <p className="text-sm font-medium text-[#f0f0f5]">{label}</p>
        <p className="text-xs text-[#FF2D92]">{payload[0].value} uploads</p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 bg-gradient-to-r from-[#0d0d12] to-[#FF2D92]/10 border border-[#FF2D92]/20 rounded-lg relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF2D92]/10 rounded-full blur-[100px] translate-x-1/2 -translate-y-1/2" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#f0f0f5] mb-1">
              {getGreeting()}, {user?.name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-[#8b8b9e]">
              Here's what's happening with your platform today.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm text-[#8b8b9e]">{currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
              <p className="text-lg font-bold text-[#f0f0f5] tabular-nums">
                {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
            </div>
            <div className="w-12 h-12 flex items-center justify-center bg-[#FF2D92]/20 rounded-lg">
              <Clock className="w-6 h-6 text-[#FF2D92]" />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        {[
          { label: 'View Files', icon: Files, color: '#FF2D92', path: '/admin/files' },
          { label: 'Manage Users', icon: Users, color: '#3b82f6', path: '/admin/users' },
          { label: 'System Settings', icon: Zap, color: '#22c55e', path: '/admin/system' },
          { label: 'Security', icon: Shield, color: '#8b5cf6', path: '/admin/security' },
        ].map((action, index) => (
          <button
            key={action.label}
            onClick={() => navigate(action.path)}
            className="group p-4 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg hover:border-[#FF2D92]/40 transition-all duration-300"
          >
            <div className="flex items-center gap-3">
              <div 
                className="w-10 h-10 flex items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110"
                style={{ backgroundColor: `${action.color}15` }}
              >
                <action.icon className="w-5 h-5" style={{ color: action.color }} />
              </div>
              <span className="text-sm font-medium text-[#f0f0f5] group-hover:text-[#FF2D92] transition-colors">
                {action.label}
              </span>
            </div>
          </button>
        ))}
      </motion.div>

      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#f0f0f5]">System Overview</h2>
          <p className="text-sm text-[#8b8b9e]">Monitor your platform performance and activity</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Total Files"
          value={mockSystemStats.totalFiles}
          change={mockSystemStats.uploadsChange}
          icon={Files}
          delay={0}
        />
        <StatCard
          label="Storage Used"
          value={`${mockSystemStats.totalStorage}TB`}
          change={mockSystemStats.storageChange}
          icon={HardDrive}
          delay={0.1}
        />
        <StatCard
          label="Bandwidth Used"
          value={`${mockSystemStats.bandwidthUsed}TB`}
          change={mockSystemStats.bandwidthChange}
          icon={Activity}
          delay={0.2}
        />
        <StatCard
          label="Active Users"
          value={mockSystemStats.activeUsers}
          change={12.3}
          icon={Users}
          delay={0.3}
        />
      </div>

      {/* Charts Section */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Upload Activity Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-[#f0f0f5]">Upload Activity</h2>
              <p className="text-sm text-[#8b8b9e]">Files uploaded this week</p>
            </div>
            <div className="flex items-center gap-2 text-[#FF2D92]">
              <Upload className="w-4 h-4" />
              <span className="text-sm font-medium">{mockSystemStats.uploadsToday} today</span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockUploadStats}>
                <defs>
                  <linearGradient id="colorUploads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF2D92" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#FF2D92" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  stroke="#8b8b9e"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#8b8b9e"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="uploads"
                  stroke="#FF2D92"
                  strokeWidth={2}
                  fill="url(#colorUploads)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Quick Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <h2 className="text-lg font-semibold text-[#f0f0f5] mb-6">System Status</h2>
          <div className="space-y-4">
            {[
              { label: 'API Response Time', value: '45ms', status: 'good' },
              { label: 'CDN Health', value: '99.9%', status: 'good' },
              { label: 'Queue Processing', value: '12 jobs', status: 'warning' },
              { label: 'Database Load', value: '23%', status: 'good' },
            ].map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between py-3 border-b border-[#FF2D92]/10 last:border-0"
              >
                <span className="text-sm text-[#8b8b9e]">{item.label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#f0f0f5]">{item.value}</span>
                  <div
                    className={`w-2 h-2 rounded-full ${
                      item.status === 'good' ? 'bg-green-500' : 'bg-yellow-500'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-[#f0f0f5]">Recent Activity</h2>
          <button className="text-sm text-[#FF2D92] hover:underline flex items-center gap-1">
            View All <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-4">
          {[
            { action: 'File uploaded', user: 'Alex Chen', detail: 'project-demo.mp4', time: '2 minutes ago' },
            { action: 'User banned', user: 'Sarah Johnson', detail: 'james.b@example.com', time: '15 minutes ago' },
            { action: 'Storage limit increased', user: 'System', detail: 'mike.w@company.com to 50GB', time: '1 hour ago' },
            { action: 'Chat message deleted', user: 'Mike Wilson', detail: 'Conv #conv-2', time: '2 hours ago' },
            { action: 'CDN cache purged', user: 'Alex Chen', detail: 'All regions', time: '3 hours ago' },
          ].map((activity, index) => (
            <div
              key={index}
              className="flex items-center gap-4 py-3 border-b border-[#FF2D92]/10 last:border-0"
            >
              <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                <Activity className="w-5 h-5 text-[#FF2D92]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#f0f0f5]">{activity.action}</p>
                <p className="text-xs text-[#8b8b9e]">
                  {activity.user} • {activity.detail}
                </p>
              </div>
              <span className="text-xs text-[#8b8b9e] whitespace-nowrap">{activity.time}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Alerts & Warnings */}
      <div className="grid md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <h2 className="text-lg font-semibold text-[#f0f0f5] mb-4">Active Alerts</h2>
          <div className="space-y-3">
            {[
              { type: 'warning', message: 'Storage at 80% capacity', detail: 'Consider upgrading your plan' },
              { type: 'warning', message: '12 pending jobs in queue', detail: 'Processing delayed by 15 minutes' },
              { type: 'success', message: 'SSL certificate renewed', detail: 'Valid for 365 days' },
            ].map((alert, index) => (
              <div
                key={index}
                className={`flex items-start gap-3 p-3 rounded border ${
                  alert.type === 'warning' 
                    ? 'bg-yellow-500/5 border-yellow-500/20' 
                    : 'bg-green-500/5 border-green-500/20'
                }`}
              >
                {alert.type === 'warning' ? (
                  <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-medium text-[#f0f0f5]">{alert.message}</p>
                  <p className="text-xs text-[#8b8b9e]">{alert.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <h2 className="text-lg font-semibold text-[#f0f0f5] mb-4">Team Online</h2>
          <div className="space-y-3">
            {mockUsers.filter(u => u.status === 'active').slice(0, 4).map((teamMember) => (
              <div
                key={teamMember.id}
                className="flex items-center gap-3 p-2 rounded hover:bg-[#1a1a24] transition-colors"
              >
                <div className="relative">
                  {teamMember.avatar ? (
                    <img
                      src={teamMember.avatar}
                      alt={teamMember.name}
                      className="w-10 h-10 rounded-full object-cover border border-[#FF2D92]/20"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#FF2D92]/20 flex items-center justify-center">
                      <span className="text-sm font-medium text-[#FF2D92]">
                        {teamMember.name.charAt(0)}
                      </span>
                    </div>
                  )}
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#0d0d12]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#f0f0f5] truncate">{teamMember.name}</p>
                  <p className="text-xs text-[#8b8b9e] capitalize">{teamMember.role}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
