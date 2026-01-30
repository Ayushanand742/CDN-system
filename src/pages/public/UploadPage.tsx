import { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, 
  X, 
  File, 
  Video, 
  FileText, 
  Image as ImageIcon,
  CheckCircle,
  AlertCircle,
  Loader,
  Copy,
  Cloud,
  ArrowLeft,
  Lock,
  LogIn
} from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { uploadFile } from '@/services/storage';
import { logSecurityEvent } from '@/services/database';

type FileStatus = 'pending' | 'uploading' | 'processing' | 'ready' | 'failed';

interface UploadFile {
  id: string;
  file: File;
  status: FileStatus;
  progress: number;
  chunksUploaded: number;
  totalChunks: number;
  shareUrl?: string;
}

const getFileIcon = (type: string) => {
  if (type.startsWith('video/')) return Video;
  if (type.startsWith('image/')) return ImageIcon;
  if (type.includes('pdf') || type.includes('document')) return FileText;
  return File;
};

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const statusConfig: Record<FileStatus, { color: string; label: string; Icon: typeof CheckCircle }> = {
  pending: { color: 'text-[#8b8b9e]', label: 'Pending', Icon: File },
  uploading: { color: 'text-[#FF2D92]', label: 'Uploading', Icon: Loader },
  processing: { color: 'text-yellow-500', label: 'Processing', Icon: Loader },
  ready: { color: 'text-green-500', label: 'Ready', Icon: CheckCircle },
  failed: { color: 'text-red-500', label: 'Failed', Icon: AlertCircle },
};

export default function UploadPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // If user is not logged in, show authentication required message
  if (!user) {
    return (
      <div className="min-h-screen bg-[#030304]">
        <Toaster 
          position="top-right" 
          toastOptions={{
            style: {
              background: '#0d0d12',
              border: '1px solid rgba(255, 45, 146, 0.2)',
              color: '#f0f0f5',
            },
          }}
        />

        {/* Navigation */}
        <nav className="border-b border-[#FF2D92]/20 bg-[#030304]">
          <div className="mx-auto max-w-5xl px-6 py-4">
            <div className="flex items-center justify-between">
              <Link to="/" className="flex items-center gap-2">
                <Cloud className="h-8 w-8 text-[#FF2D92]" />
                <span className="text-xl font-bold text-[#f0f0f5]">CloudVault</span>
              </Link>
              <Link
                to="/"
                className="flex items-center gap-2 text-[#8b8b9e] hover:text-[#f0f0f5] transition-default"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </Link>
            </div>
          </div>
        </nav>

        <main className="mx-auto max-w-2xl px-6 py-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            {/* Lock Icon */}
            <div className="w-24 h-24 mx-auto mb-8 flex items-center justify-center rounded-full bg-[#FF2D92]/10 border border-[#FF2D92]/20">
              <Lock className="w-12 h-12 text-[#FF2D92]" />
            </div>

            <h1 className="text-3xl md:text-4xl font-bold text-[#f0f0f5] mb-4">
              Authentication Required
            </h1>
            <p className="text-[#8b8b9e] mb-8 max-w-md mx-auto">
              You need to be logged in to upload files. Please sign in to your account to continue.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/signin')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#FF2D92] text-white font-medium rounded hover:bg-[#FF2D92]/90 transition-default"
              >
                <LogIn className="w-5 h-5" />
                Sign In
              </button>
              <Link
                to="/"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-[#FF2D92]/40 text-[#FF2D92] font-medium rounded hover:bg-[#FF2D92]/10 transition-default"
              >
                <ArrowLeft className="w-5 h-5" />
                Back to Home
              </Link>
            </div>

            {/* Additional Info */}
            <div className="mt-12 p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg">
              <h3 className="text-lg font-semibold text-[#f0f0f5] mb-4">Why sign in?</h3>
              <ul className="text-left text-sm text-[#8b8b9e] space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>Track your uploaded files and manage them from your dashboard</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>Get up to 50GB of storage space for your files</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>Generate shareable links with custom expiration dates</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>Access analytics and download statistics for your content</span>
                </li>
              </ul>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  const performUpload = async (uploadFile: UploadFile) => {
    // Authentication check
    if (!user?.id) {
      toast.error('Authentication required to upload files');
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id ? { ...f, status: 'failed' } : f
      ));
      
      // Log failed upload attempt
      await logSecurityEvent(null, 'file_upload_failed', {
        file_name: uploadFile.file.name,
        file_size: uploadFile.file.size,
        reason: 'Authentication required',
      });
      return;
    }

    // File size validation (50MB limit per requirements)
    const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB in bytes
    if (uploadFile.file.size > MAX_FILE_SIZE) {
      toast.error(`File size exceeds the maximum limit of 50MB`);
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id ? { ...f, status: 'failed' } : f
      ));
      
      // Log failed upload attempt
      await logSecurityEvent(user.id, 'file_upload_failed', {
        file_name: uploadFile.file.name,
        file_size: uploadFile.file.size,
        reason: 'File size exceeds 50MB limit',
      });
      return;
    }

    try {
      // Set status to uploading
      setFiles(prev => prev.map(f => 
        f.id === uploadFile.id 
          ? { ...f, status: 'uploading', progress: 0 }
          : f
      ));

      // Simulate progress for better UX (actual upload happens in one call)
      const progressInterval = setInterval(() => {
        setFiles(prev => prev.map(f => {
          if (f.id === uploadFile.id && f.progress < 90) {
            return { ...f, progress: f.progress + 10 };
          }
          return f;
        }));
      }, 200);

      // Perform actual upload to Supabase
      const { file: createdFile, storagePath } = await uploadFile(
        uploadFile.file,
        user.id
      );

      clearInterval(progressInterval);

      // Set to processing
      setFiles(prev => prev.map(f =>
        f.id === uploadFile.id 
          ? { ...f, status: 'processing', progress: 100 } 
          : f
      ));

      // Simulate brief processing time
      await new Promise(resolve => setTimeout(resolve, 500));

      // Generate share URL (using file ID for now)
      const shareUrl = `${window.location.origin}/file/${createdFile.id}`;

      // Set to ready
      setFiles(prev => prev.map(f =>
        f.id === uploadFile.id
          ? {
              ...f,
              status: 'ready',
              shareUrl,
            }
          : f
      ));

      // Log successful upload security event
      await logSecurityEvent(user.id, 'file_upload', {
        file_id: createdFile.id,
        file_name: createdFile.name,
        file_size: createdFile.size,
        storage_path: storagePath,
      });

      toast.success(`${uploadFile.file.name} uploaded successfully!`);
    } catch (error) {
      console.error('Upload error:', error);
      
      setFiles(prev => prev.map(f =>
        f.id === uploadFile.id ? { ...f, status: 'failed' } : f
      ));

      // Provide user-friendly error message
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'An unexpected error occurred during upload';
      
      toast.error(`Failed to upload ${uploadFile.file.name}: ${errorMessage}`);
      
      // Log failed upload security event
      await logSecurityEvent(user.id, 'file_upload_failed', {
        file_name: uploadFile.file.name,
        file_size: uploadFile.file.size,
        mime_type: uploadFile.file.type,
        error: errorMessage,
      });
    }
  };

  const handleFiles = useCallback((newFiles: FileList) => {
    const uploadFiles: UploadFile[] = Array.from(newFiles).map(file => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file,
      status: 'pending',
      progress: 0,
      chunksUploaded: 0,
      totalChunks: 0,
    }));

    setFiles(prev => [...prev, ...uploadFiles]);
    uploadFiles.forEach(performUpload);
  }, [user]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const copyShareUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success('Link copied to clipboard!');
  };

  const retryUpload = (uploadFile: UploadFile) => {
    setFiles(prev => prev.map(f =>
      f.id === uploadFile.id ? { ...f, status: 'pending', progress: 0 } : f
    ));
    performUpload(uploadFile);
  };

  return (
    <div className="min-h-screen bg-[#030304]">
      <Toaster 
        position="top-right" 
        toastOptions={{
          style: {
            background: '#0d0d12',
            border: '1px solid rgba(255, 45, 146, 0.2)',
            color: '#f0f0f5',
          },
        }}
      />

      {/* Navigation */}
      <nav className="border-b border-[#FF2D92]/20 bg-[#030304]">
        <div className="mx-auto max-w-5xl px-6 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <Cloud className="h-8 w-8 text-[#FF2D92]" />
              <span className="text-xl font-bold text-[#f0f0f5]">CloudVault</span>
            </Link>
            <Link
              to="/"
              className="flex items-center gap-2 text-[#8b8b9e] hover:text-[#f0f0f5] transition-default"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-6 py-12">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-[#f0f0f5] mb-4">
            Upload Your Files
          </h1>
          <p className="text-[#8b8b9e]">
            Drag and drop files or click to browse. Up to 50MB per file.
          </p>
        </div>

        {/* Drop Zone */}
        <motion.div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          animate={{
            scale: isDragging ? 1.02 : 1,
            borderColor: isDragging ? '#FF2D92' : 'rgba(255, 45, 146, 0.3)',
          }}
          className="relative p-12 border-2 border-dashed rounded-lg bg-[#0d0d12] cursor-pointer transition-default"
        >
          <input
            type="file"
            multiple
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="flex flex-col items-center text-center">
            <div className={`w-16 h-16 flex items-center justify-center rounded-full mb-6 transition-default ${
              isDragging ? 'bg-[#FF2D92]/20' : 'bg-[#FF2D92]/10'
            }`}>
              <Upload className={`w-8 h-8 transition-default ${isDragging ? 'text-[#FF2D92]' : 'text-[#8b8b9e]'}`} />
            </div>
            <p className="text-lg font-medium text-[#f0f0f5] mb-2">
              {isDragging ? 'Drop files here' : 'Drag & drop files here'}
            </p>
            <p className="text-sm text-[#8b8b9e]">
              or <span className="text-[#FF2D92]">click to browse</span>
            </p>
          </div>
        </motion.div>

        {/* File Queue */}
        <AnimatePresence>
          {files.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mt-8"
            >
              <h2 className="text-lg font-semibold text-[#f0f0f5] mb-4">
                Upload Queue ({files.length})
              </h2>
              <div className="space-y-3">
                {files.map((uploadFile) => {
                  const FileIcon = getFileIcon(uploadFile.file.type);
                  const status = statusConfig[uploadFile.status];
                  const StatusIcon = status.Icon;

                  return (
                    <motion.div
                      key={uploadFile.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="p-4 bg-[#0d0d12] border border-[#FF2D92]/20 rounded"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                          <FileIcon className="w-5 h-5 text-[#FF2D92]" />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium text-[#f0f0f5] truncate">
                              {uploadFile.file.name}
                            </span>
                            <span className={`flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded ${status.color}`}>
                              <StatusIcon className={`w-3 h-3 ${uploadFile.status === 'uploading' || uploadFile.status === 'processing' ? 'animate-spin' : ''}`} />
                              {status.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-[#8b8b9e]">
                            <span>{formatFileSize(uploadFile.file.size)}</span>
                            {uploadFile.status === 'uploading' && (
                              <span>
                                Chunk {uploadFile.chunksUploaded}/{uploadFile.totalChunks}
                              </span>
                            )}
                          </div>
                          
                          {(uploadFile.status === 'uploading' || uploadFile.status === 'processing') && (
                            <div className="mt-2 h-1.5 bg-[#1a1a24] rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${uploadFile.progress}%` }}
                                className="h-full bg-[#FF2D92] rounded-full"
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {uploadFile.status === 'ready' && uploadFile.shareUrl && (
                            <button
                              onClick={() => copyShareUrl(uploadFile.shareUrl!)}
                              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#FF2D92] border border-[#FF2D92]/50 rounded hover:bg-[#FF2D92]/10 transition-default"
                            >
                              <Copy className="w-3 h-3" />
                              Copy Link
                            </button>
                          )}
                          {uploadFile.status === 'failed' && (
                            <button
                              onClick={() => retryUpload(uploadFile)}
                              className="px-3 py-1.5 text-xs font-medium text-[#FF2D92] border border-[#FF2D92]/50 rounded hover:bg-[#FF2D92]/10 transition-default"
                            >
                              Retry
                            </button>
                          )}
                          <button
                            onClick={() => removeFile(uploadFile.id)}
                            className="p-1.5 text-[#8b8b9e] hover:text-red-500 hover:bg-red-500/10 rounded transition-default"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
