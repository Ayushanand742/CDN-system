import { useState, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Cloud, 
  ArrowLeft, 
  Copy, 
  Download, 
  Play, 
  Pause, 
  Volume2, 
  VolumeX,
  Maximize,
  SkipBack,
  SkipForward,
  Calendar,
  Eye,
  HardDrive,
  User
} from 'lucide-react';
import { toast, Toaster } from 'sonner';

const mockFile = {
  id: 'abc12345',
  name: 'project-demo.mp4',
  size: 256000000,
  type: 'video/mp4',
  uploadedBy: 'Alex Chen',
  uploadedAt: '2024-12-20T10:30:00',
  views: 1250,
  downloads: 142,
  duration: '5:32',
  resolution: '1920x1080',
  url: 'https://images.unsplash.com/photo-1618609378039-b572f64c5b42?w=1920&q=80',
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
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function FileAccessPage() {
  const { fileId } = useParams();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState('0:00');
  const videoRef = useRef<HTMLVideoElement>(null);

  const shareUrl = `https://vault.example.com/f/${fileId || mockFile.id}`;

  const copyShareUrl = () => {
    navigator.clipboard.writeText(shareUrl);
    toast.success('Link copied to clipboard!');
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const _handleTimeUpdate = () => {
    if (videoRef.current) {
      const progressPercent = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      setProgress(progressPercent);
      const mins = Math.floor(videoRef.current.currentTime / 60);
      const secs = Math.floor(videoRef.current.currentTime % 60);
      setCurrentTime(`${mins}:${secs.toString().padStart(2, '0')}`);
    }
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (videoRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const width = rect.width;
      const percentage = clickX / width;
      videoRef.current.currentTime = percentage * videoRef.current.duration;
    }
  };

  const isVideo = mockFile.type.startsWith('video/');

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
        <div className="mx-auto max-w-6xl px-6 py-4">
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

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Video Player / Preview */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg overflow-hidden"
            >
              {isVideo ? (
                <div className="relative aspect-video bg-black">
                  {/* Using image as placeholder since we don't have actual video */}
                  <img
                    src={mockFile.url}
                    alt={mockFile.name}
                    className="w-full h-full object-cover"
                  />
                  
                  {/* Video Controls Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 hover:opacity-100 transition-opacity">
                    {/* Play Button Overlay */}
                    <button
                      onClick={togglePlay}
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 flex items-center justify-center bg-[#FF2D92] rounded-full hover:scale-110 transition-transform"
                    >
                      {isPlaying ? (
                        <Pause className="w-6 h-6 text-white" />
                      ) : (
                        <Play className="w-6 h-6 text-white ml-1" />
                      )}
                    </button>

                    {/* Bottom Controls */}
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      {/* Progress Bar */}
                      <div
                        onClick={handleProgressClick}
                        className="h-1 bg-white/20 rounded-full cursor-pointer mb-4"
                      >
                        <div
                          className="h-full bg-[#FF2D92] rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <button onClick={togglePlay} className="text-white hover:text-[#FF2D92] transition-colors">
                            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                          </button>
                          <button className="text-white hover:text-[#FF2D92] transition-colors">
                            <SkipBack className="w-5 h-5" />
                          </button>
                          <button className="text-white hover:text-[#FF2D92] transition-colors">
                            <SkipForward className="w-5 h-5" />
                          </button>
                          <button onClick={toggleMute} className="text-white hover:text-[#FF2D92] transition-colors">
                            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                          </button>
                          <span className="text-sm text-white/80">
                            {currentTime} / {mockFile.duration}
                          </span>
                        </div>
                        <button className="text-white hover:text-[#FF2D92] transition-colors">
                          <Maximize className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="aspect-video flex items-center justify-center bg-[#1a1a24]">
                  <div className="text-center">
                    <Download className="w-16 h-16 text-[#8b8b9e] mx-auto mb-4" />
                    <p className="text-[#8b8b9e]">Preview not available</p>
                  </div>
                </div>
              )}
            </motion.div>

            {/* File Title */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mt-6"
            >
              <h1 className="text-2xl font-bold text-[#f0f0f5] mb-4">{mockFile.name}</h1>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={copyShareUrl}
                  className="flex items-center gap-2 px-4 py-2 bg-[#FF2D92] text-white rounded hover:bg-[#FF2D92]/90 transition-default btn-press"
                >
                  <Copy className="w-4 h-4" />
                  Copy Link
                </button>
                <button className="flex items-center gap-2 px-4 py-2 border border-[#FF2D92]/50 text-[#f0f0f5] rounded hover:bg-[#FF2D92]/10 transition-default">
                  <Download className="w-4 h-4" />
                  Download
                </button>
              </div>
            </motion.div>
          </div>

          {/* File Metadata */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            <div className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg">
              <h2 className="text-lg font-semibold text-[#f0f0f5] mb-4">File Details</h2>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                    <HardDrive className="w-5 h-5 text-[#FF2D92]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#8b8b9e] uppercase tracking-wider">Size</p>
                    <p className="text-sm font-medium text-[#f0f0f5]">{formatFileSize(mockFile.size)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                    <User className="w-5 h-5 text-[#FF2D92]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#8b8b9e] uppercase tracking-wider">Uploaded By</p>
                    <p className="text-sm font-medium text-[#f0f0f5]">{mockFile.uploadedBy}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                    <Calendar className="w-5 h-5 text-[#FF2D92]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#8b8b9e] uppercase tracking-wider">Uploaded</p>
                    <p className="text-sm font-medium text-[#f0f0f5]">{formatDate(mockFile.uploadedAt)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 flex items-center justify-center bg-[#FF2D92]/10 rounded">
                    <Eye className="w-5 h-5 text-[#FF2D92]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#8b8b9e] uppercase tracking-wider">Views</p>
                    <p className="text-sm font-medium text-[#f0f0f5]">{mockFile.views.toLocaleString()}</p>
                  </div>
                </div>

                {isVideo && (
                  <>
                    <div className="border-t border-[#FF2D92]/10 pt-4">
                      <p className="text-xs text-[#8b8b9e] uppercase tracking-wider mb-2">Video Info</p>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-[#8b8b9e]">Duration</p>
                          <p className="text-[#f0f0f5]">{mockFile.duration}</p>
                        </div>
                        <div>
                          <p className="text-[#8b8b9e]">Resolution</p>
                          <p className="text-[#f0f0f5]">{mockFile.resolution}</p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Share URL */}
            <div className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg">
              <h2 className="text-lg font-semibold text-[#f0f0f5] mb-4">Share Link</h2>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 px-3 py-2 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-sm text-[#f0f0f5] focus:outline-none focus:border-[#FF2D92]"
                />
                <button
                  onClick={copyShareUrl}
                  className="p-2 text-[#FF2D92] hover:bg-[#FF2D92]/10 rounded transition-default"
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
