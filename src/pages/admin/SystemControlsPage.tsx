import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  HardDrive,
  Clock,
  RefreshCw,
  AlertTriangle,
  Save,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { SystemSettings } from '@/types';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';

export default function SystemControlsPage() {
  const { hasPermission } = useAuth();
  const [settings, setSettings] = useState<SystemSettings>(mockSystemSettings);
  const [isPurging, setIsPurging] = useState(false);
  const [showPurgeConfirm, setShowPurgeConfirm] = useState(false);

  const canManage = hasPermission('systemControls');

  const handleToggle = (key: keyof SystemSettings) => {
    if (!canManage) return;
    const newValue = !settings[key];
    setSettings({ ...settings, [key]: newValue });
    toast.success(`${key === 'uploadsEnabled' ? 'Uploads' : key} ${newValue ? 'enabled' : 'disabled'}`);
  };

  const handleInputChange = (key: keyof SystemSettings, value: number) => {
    if (!canManage) return;
    setSettings({ ...settings, [key]: value });
  };

  const handleSaveSettings = () => {
    toast.success('Settings saved successfully');
  };

  const handlePurgeCache = async () => {
    setIsPurging(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsPurging(false);
    setShowPurgeConfirm(false);
    toast.success('CDN cache purged successfully');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#f0f0f5]">System Controls</h1>
          <p className="text-sm text-[#8b8b9e]">Configure system-wide settings and limits</p>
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

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upload Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
              <Upload className="w-5 h-5 text-[#FF2D92]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#f0f0f5]">Upload Settings</h2>
              <p className="text-xs text-[#8b8b9e]">Control file upload behavior</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#f0f0f5]">Enable Uploads</p>
                <p className="text-xs text-[#8b8b9e]">Allow users to upload files</p>
              </div>
              <Switch
                checked={settings.uploadsEnabled}
                onCheckedChange={() => handleToggle('uploadsEnabled')}
                disabled={!canManage}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#f0f0f5] mb-2">
                Max Upload Size (MB)
              </label>
              <input
                type="number"
                value={settings.maxUploadSize}
                onChange={(e) => handleInputChange('maxUploadSize', parseInt(e.target.value) || 0)}
                disabled={!canManage}
                className="w-full px-4 py-2.5 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] focus:outline-none focus:border-[#FF2D92] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-[#8b8b9e] mt-1">Current: {settings.maxUploadSize}MB ({(settings.maxUploadSize / 1024).toFixed(1)}GB)</p>
            </div>
          </div>
        </motion.div>

        {/* Storage Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
              <HardDrive className="w-5 h-5 text-[#FF2D92]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#f0f0f5]">Storage Settings</h2>
              <p className="text-xs text-[#8b8b9e]">Configure storage and expiry</p>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-[#f0f0f5] mb-2">
                File Expiry (Days)
              </label>
              <input
                type="number"
                value={settings.fileExpiryDays}
                onChange={(e) => handleInputChange('fileExpiryDays', parseInt(e.target.value) || 0)}
                disabled={!canManage}
                className="w-full px-4 py-2.5 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] focus:outline-none focus:border-[#FF2D92] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-[#8b8b9e] mt-1">Files will auto-delete after {settings.fileExpiryDays} days. Set to 0 for no expiry.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#f0f0f5] mb-2">
                Signed URL Expiry (Hours)
              </label>
              <input
                type="number"
                value={settings.signedUrlExpiry}
                onChange={(e) => handleInputChange('signedUrlExpiry', parseInt(e.target.value) || 0)}
                disabled={!canManage}
                className="w-full px-4 py-2.5 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] focus:outline-none focus:border-[#FF2D92] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-[#8b8b9e] mt-1">Download links expire after {settings.signedUrlExpiry} hours</p>
            </div>
          </div>
        </motion.div>

        {/* Rate Limiting */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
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
                Rate Limit (requests/minute)
              </label>
              <input
                type="number"
                value={settings.rateLimit}
                onChange={(e) => handleInputChange('rateLimit', parseInt(e.target.value) || 0)}
                disabled={!canManage}
                className="w-full px-4 py-2.5 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] focus:outline-none focus:border-[#FF2D92] transition-default disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-[#8b8b9e] mt-1">Maximum {settings.rateLimit} requests per minute per user</p>
            </div>
          </div>
        </motion.div>

        {/* Danger Zone */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-6 bg-[#0d0d12] border border-red-500/30 rounded-lg"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 flex items-center justify-center bg-red-500/10 rounded">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#f0f0f5]">Danger Zone</h2>
              <p className="text-xs text-red-400">Destructive actions - use with caution</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-4 bg-red-500/5 border border-red-500/20 rounded">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#f0f0f5]">Purge CDN Cache</p>
                  <p className="text-xs text-[#8b8b9e]">Clear all cached files from CDN edges</p>
                </div>
                <button
                  onClick={() => setShowPurgeConfirm(true)}
                  disabled={!canManage || isPurging}
                  className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition-default disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw className={`w-4 h-4 ${isPurging ? 'animate-spin' : ''}`} />
                  {isPurging ? 'Purging...' : 'Purge Cache'}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Purge Confirmation Modal */}
      <AnimatePresence>
        {showPurgeConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setShowPurgeConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md p-6 bg-[#0d0d12] border border-red-500/30 rounded-lg shadow-lg"
            >
              <div className="w-12 h-12 flex items-center justify-center bg-red-500/10 rounded-full mx-auto mb-4">
                <AlertTriangle className="w-6 h-6 text-red-500" />
              </div>
              <h2 className="text-xl font-bold text-[#f0f0f5] text-center mb-2">Purge CDN Cache</h2>
              <p className="text-sm text-[#8b8b9e] text-center mb-6">
                This will clear all cached files from CDN edge servers globally. This action may temporarily increase origin load.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowPurgeConfirm(false)}
                  className="flex-1 py-2.5 border border-[#FF2D92]/50 text-[#f0f0f5] rounded hover:bg-[#FF2D92]/10 transition-default"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePurgeCache}
                  disabled={isPurging}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-500 text-white rounded hover:bg-red-600 transition-default disabled:opacity-50"
                >
                  {isPurging ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Purging...
                    </>
                  ) : (
                    'Confirm Purge'
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
