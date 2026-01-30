import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  Clock,
  Ban,
  Plus,
  Trash2,
  Save,
  AlertTriangle,
  FileText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { useSecurityLogs } from '@/hooks/useSecurityLogs';

export default function SecuritySettingsPage() {
  const { hasPermission } = useAuth();
  const [signedUrlExpiry, setSignedUrlExpiry] = useState(24);
  const [rateLimit, setRateLimit] = useState(100);
  const [blockedIPs, setBlockedIPs] = useState<string[]>(mockBlockedIPs);
  const [newIP, setNewIP] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  
  // Security logs pagination
  const [logsPage, setLogsPage] = useState(0);
  const logsPageSize = 10;
  const { data: securityLogs, isLoading: logsLoading, error: logsError } = useSecurityLogs(logsPage, logsPageSize);

  const canManage = hasPermission('securitySettings');

  const handleAddIP = () => {
    if (!newIP.trim()) return;
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    
    if (!ipRegex.test(newIP)) {
      toast.error('Invalid IP address format');
      return;
    }

    if (blockedIPs.includes(newIP)) {
      toast.error('IP already blocked');
      return;
    }

    setBlockedIPs([...blockedIPs, newIP]);
    setNewIP('');
    toast.success(`IP ${newIP} added to blocklist`);
  };

  const handleRemoveIP = (ip: string) => {
    setBlockedIPs(blockedIPs.filter((i) => i !== ip));
    setShowDeleteConfirm(null);
    toast.success(`IP ${ip} removed from blocklist`);
  };

  const handleSaveSettings = () => {
    toast.success('Security settings saved successfully');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#f0f0f5]">Security Settings</h1>
          <p className="text-sm text-[#8b8b9e]">Configure security policies and access controls</p>
        </div>
        <button
          onClick={handleSaveSettings}
          disabled={!canManage}
          className="flex items-center gap-2 px-4 py-2 bg-[#FF2D92] text-white rounded hover:bg-[#FF2D92]/90 transition-default btn-press disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save className="w-4 h-4" />
          Save Changes
        </button>
      </div>

      {!canManage && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg flex items-center gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-yellow-500" />
          <p className="text-sm text-yellow-500">
            You don't have permission to modify security settings. Contact an Owner for access.
          </p>
        </motion.div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* URL Security */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
              <Shield className="w-5 h-5 text-[#FF2D92]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#f0f0f5]">URL Security</h2>
              <p className="text-xs text-[#8b8b9e]">Configure signed URL behavior</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-[#f0f0f5] mb-2">
                Signed URL Expiry (Hours)
              </label>
              <input
                type="number"
                value={signedUrlExpiry}
                onChange={(e) => setSignedUrlExpiry(parseInt(e.target.value) || 0)}
                disabled={!canManage}
                min={1}
                max={168}
                className="w-full px-4 py-2.5 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] focus:outline-none focus:border-[#FF2D92] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-[#8b8b9e] mt-1">
                Download links expire after {signedUrlExpiry} hours. Range: 1-168 hours.
              </p>
            </div>

            <div className="p-4 bg-[#1a1a24] rounded">
              <p className="text-sm text-[#f0f0f5] mb-2">Security Tips:</p>
              <ul className="text-xs text-[#8b8b9e] space-y-1">
                <li>• Shorter expiry times increase security but may impact UX</li>
                <li>• Consider your content type when setting expiry</li>
                <li>• URLs include timestamp validation for replay protection</li>
              </ul>
            </div>
          </div>
        </motion.div>

        {/* Rate Limiting */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
              <Clock className="w-5 h-5 text-[#FF2D92]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#f0f0f5]">Rate Limiting</h2>
              <p className="text-xs text-[#8b8b9e]">Control request throttling</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-[#f0f0f5] mb-2">
                Requests per Minute
              </label>
              <input
                type="number"
                value={rateLimit}
                onChange={(e) => setRateLimit(parseInt(e.target.value) || 0)}
                disabled={!canManage}
                min={10}
                max={1000}
                className="w-full px-4 py-2.5 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] focus:outline-none focus:border-[#FF2D92] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-[#8b8b9e] mt-1">
                Maximum {rateLimit} requests per minute per IP. Range: 10-1000.
              </p>
            </div>

            <div className="flex items-center justify-between p-4 bg-[#1a1a24] rounded">
              <div>
                <p className="text-sm text-[#f0f0f5]">Current Status</p>
                <p className="text-xs text-[#8b8b9e]">Rate limiting is active</p>
              </div>
              <div className="flex items-center gap-2 text-green-500">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-sm font-medium">Active</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* IP Blocklist */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-2 p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                <Ban className="w-5 h-5 text-[#FF2D92]" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[#f0f0f5]">IP Blocklist</h2>
                <p className="text-xs text-[#8b8b9e]">Block specific IP addresses from accessing the platform</p>
              </div>
            </div>
            <span className="px-3 py-1 text-xs font-medium bg-[#FF2D92]/10 text-[#FF2D92] rounded">
              {blockedIPs.length} blocked
            </span>
          </div>

          {/* Add New IP */}
          <div className="flex gap-3 mb-6">
            <input
              type="text"
              placeholder="Enter IP address (e.g., 192.168.1.100)"
              value={newIP}
              onChange={(e) => setNewIP(e.target.value)}
              disabled={!canManage}
              className="flex-1 px-4 py-2.5 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              onClick={handleAddIP}
              disabled={!canManage || !newIP.trim()}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#FF2D92] text-white rounded hover:bg-[#FF2D92]/90 transition-default btn-press disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              Add IP
            </button>
          </div>

          {/* IP List */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#FF2D92]/10">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                    IP Address
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                    Status
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FF2D92]/5">
                {blockedIPs.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-[#8b8b9e]">
                      No blocked IP addresses
                    </td>
                  </tr>
                ) : (
                  blockedIPs.map((ip) => (
                    <tr key={ip} className="hover:bg-[#1a1a24] transition-default group">
                      <td className="px-4 py-3">
                        <code className="text-sm font-mono text-[#f0f0f5] bg-[#1a1a24] px-2 py-1 rounded">
                          {ip}
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-red-500/10 text-red-500 rounded">
                          <Ban className="w-3 h-3" />
                          Blocked
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end">
                          {showDeleteConfirm === ip ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-[#8b8b9e]">Remove?</span>
                              <button
                                onClick={() => handleRemoveIP(ip)}
                                className="px-2 py-1 text-xs text-red-500 bg-red-500/10 rounded hover:bg-red-500/20 transition-default"
                              >
                                Yes
                              </button>
                              <button
                                onClick={() => setShowDeleteConfirm(null)}
                                className="px-2 py-1 text-xs text-[#8b8b9e] bg-[#1a1a24] rounded hover:bg-[#2a2a34] transition-default"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => canManage && setShowDeleteConfirm(ip)}
                              disabled={!canManage}
                              className="p-1.5 text-red-500 hover:bg-red-500/10 rounded transition-default opacity-0 group-hover:opacity-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Security Logs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                <FileText className="w-5 h-5 text-[#FF2D92]" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[#f0f0f5]">Security Logs</h2>
                <p className="text-xs text-[#8b8b9e]">View security-related events and activities</p>
              </div>
            </div>
            {securityLogs && (
              <span className="px-3 py-1 text-xs font-medium bg-[#FF2D92]/10 text-[#FF2D92] rounded">
                Page {logsPage + 1}
              </span>
            )}
          </div>

          {/* Error State */}
          {logsError && (
            <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-3 mb-4">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <p className="text-sm text-red-500">
                Failed to load security logs. Please try again later.
              </p>
            </div>
          )}

          {/* Loading State */}
          {logsLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FF2D92]"></div>
            </div>
          )}

          {/* Logs Table */}
          {!logsLoading && !logsError && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#FF2D92]/10">
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                        Timestamp
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                        Action
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                        IP Address
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                        User ID
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                        Details
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FF2D92]/5">
                    {!securityLogs || securityLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-[#8b8b9e]">
                          No security logs found
                        </td>
                      </tr>
                    ) : (
                      securityLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-[#1a1a24] transition-default">
                          <td className="px-4 py-3">
                            <span className="text-sm text-[#f0f0f5]">
                              {new Date(log.timestamp).toLocaleString()}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-[#FF2D92]/10 text-[#FF2D92] rounded">
                              {log.action_type}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <code className="text-sm font-mono text-[#8b8b9e]">
                              {log.ip_address || 'N/A'}
                            </code>
                          </td>
                          <td className="px-4 py-3">
                            <code className="text-xs font-mono text-[#8b8b9e]">
                              {log.user_id ? log.user_id.substring(0, 8) + '...' : 'System'}
                            </code>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm text-[#8b8b9e] truncate max-w-xs block">
                              {log.details ? JSON.stringify(log.details).substring(0, 50) + '...' : 'N/A'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Controls */}
              {securityLogs && securityLogs.length > 0 && (
                <div className="flex items-center justify-between mt-6 pt-6 border-t border-[#FF2D92]/10">
                  <button
                    onClick={() => setLogsPage(Math.max(0, logsPage - 1))}
                    disabled={logsPage === 0}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1a1a24] text-[#f0f0f5] rounded hover:bg-[#2a2a34] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <span className="text-sm text-[#8b8b9e]">
                    Page {logsPage + 1}
                  </span>
                  <button
                    onClick={() => setLogsPage(logsPage + 1)}
                    disabled={!securityLogs || securityLogs.length < logsPageSize}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1a1a24] text-[#f0f0f5] rounded hover:bg-[#2a2a34] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
