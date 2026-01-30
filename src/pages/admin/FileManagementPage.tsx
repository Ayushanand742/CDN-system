import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Filter,
  ChevronDown,
  Eye,
  Download,
  Trash2,
  Video,
  File,
  FileText,
  Image as ImageIcon,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAllFiles, useDeleteFile } from '@/hooks/useFiles';
import { useUsers } from '@/hooks/useUsers';
import type { File as DBFile } from '@/types/database';
import { toast } from 'sonner';

// For this implementation, all files are considered 'ready' since we don't have a status column
type FileStatus = 'ready';

const getFileIcon = (mimeType: string) => {
  if (mimeType.startsWith('video/')) return Video;
  if (mimeType.startsWith('image/')) return ImageIcon;
  if (mimeType.includes('pdf') || mimeType.includes('document')) return FileText;
  return File;
};

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const statusConfig: Record<FileStatus, { color: string; bg: string; Icon: typeof CheckCircle }> = {
  ready: { color: 'text-green-500', bg: 'bg-green-500/10', Icon: CheckCircle },
};

export default function FileManagementPage() {
  const { hasPermission } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [selectedFile, setSelectedFile] = useState<DBFile | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(0); // 0-indexed for API
  const itemsPerPage = 50;

  // Fetch files and users from Supabase
  const { data: files = [], isLoading: filesLoading, error: filesError } = useAllFiles(currentPage, itemsPerPage);
  const { data: users = [], isLoading: usersLoading, error: usersError } = useUsers(0, 1000); // Fetch enough users
  const deleteFileMutation = useDeleteFile();

  const canDelete = hasPermission('deleteFiles');

  // Create a map of user IDs to names for quick lookup
  const userMap = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach(user => {
      map.set(user.id, user.full_name);
    });
    return map;
  }, [users]);

  // Filter files based on search query
  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      const matchesSearch = file.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [files, searchQuery]);

  const handleDelete = async () => {
    if (!selectedFile || !canDelete) return;
    
    try {
      await deleteFileMutation.mutateAsync(selectedFile.id);
      setShowDeleteModal(false);
      setSelectedFile(null);
      toast.success('File deleted successfully');
    } catch (error) {
      console.error('Error deleting file:', error);
      toast.error('Failed to delete file');
    }
  };

  const getUserName = (userId: string) => {
    return userMap.get(userId) || 'Unknown';
  };

  // Loading state
  if (filesLoading || usersLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#f0f0f5]">File Management</h1>
          <p className="text-sm text-[#8b8b9e]">Manage all uploaded files in the system</p>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3 text-[#8b8b9e]">
            <div className="w-5 h-5 border-2 border-[#FF2D92] border-t-transparent rounded-full animate-spin" />
            <span>Loading files...</span>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (filesError || usersError) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#f0f0f5]">File Management</h1>
          <p className="text-sm text-[#8b8b9e]">Manage all uploaded files in the system</p>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3 text-red-500">
            <AlertCircle className="w-5 h-5" />
            <span>Error loading files: {filesError?.message || usersError?.message}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#f0f0f5]">File Management</h1>
        <p className="text-sm text-[#8b8b9e]">Manage all uploaded files in the system</p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8b8b9e]" />
          <input
            type="text"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-[#0d0d12] border border-[#FF2D92]/20 rounded text-sm text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] transition-default"
          />
        </div>
      </div>

      {/* Table */}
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
                  File
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  Size
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  Uploaded By
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  Date
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  Stats
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[#8b8b9e]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D92]/5">
              {filteredFiles.map((file) => {
                const FileIcon = getFileIcon(file.mime_type);
                const status = statusConfig['ready'];
                const StatusIcon = status.Icon;

                return (
                  <motion.tr
                    key={file.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-[#1a1a24] transition-default group"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                          <FileIcon className="w-5 h-5 text-[#FF2D92]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#f0f0f5] truncate max-w-[200px]">
                            {file.name}
                          </p>
                          <p className="text-xs text-[#8b8b9e]">{file.mime_type}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-[#f0f0f5]">{formatFileSize(file.size)}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${status.bg} ${status.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        <span className="capitalize">ready</span>
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-[#f0f0f5]">{getUserName(file.owner_id)}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-[#8b8b9e]">{formatDate(file.upload_date)}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-4 text-xs text-[#8b8b9e]">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {file.access_count}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {canDelete && (
                          <button
                            onClick={() => {
                              setSelectedFile(file);
                              setShowDeleteModal(true);
                            }}
                            className="p-1.5 text-red-500 hover:bg-red-500/10 rounded transition-default"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-[#FF2D92]/10">
          <p className="text-sm text-[#8b8b9e]">
            Showing {filteredFiles.length > 0 ? currentPage * itemsPerPage + 1 : 0} to{' '}
            {Math.min((currentPage + 1) * itemsPerPage, filteredFiles.length)} of {filteredFiles.length} files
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
              Page {currentPage + 1}
            </span>
            <button
              onClick={() => setCurrentPage(currentPage + 1)}
              disabled={filteredFiles.length < itemsPerPage}
              className="p-2 text-[#8b8b9e] hover:text-[#f0f0f5] hover:bg-[#1a1a24] rounded disabled:opacity-50 disabled:cursor-not-allowed transition-default"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && selectedFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setShowDeleteModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-lg"
            >
              <div className="w-12 h-12 flex items-center justify-center bg-red-500/10 rounded-full mx-auto mb-4">
                <Trash2 className="w-6 h-6 text-red-500" />
              </div>
              <h2 className="text-xl font-bold text-[#f0f0f5] text-center mb-2">Delete File</h2>
              <p className="text-sm text-[#8b8b9e] text-center mb-6">
                Are you sure you want to delete <strong className="text-[#f0f0f5]">{selectedFile.name}</strong>? This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2.5 border border-[#FF2D92]/50 text-[#f0f0f5] rounded hover:bg-[#FF2D92]/10 transition-default"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 py-2.5 bg-red-500 text-white rounded hover:bg-red-600 transition-default"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
