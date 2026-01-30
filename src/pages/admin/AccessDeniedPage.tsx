import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldX, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function AccessDeniedPage() {
  const { role } = useAuth();

  return (
    <div className="min-h-screen bg-[#030304] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center max-w-md"
      >
        <div className="w-20 h-20 flex items-center justify-center bg-red-500/10 border border-red-500/30 rounded-full mx-auto mb-6">
          <ShieldX className="w-10 h-10 text-red-500" />
        </div>
        
        <h1 className="text-3xl font-bold text-[#f0f0f5] mb-4">Access Denied</h1>
        <p className="text-[#8b8b9e] mb-6">
          You don't have permission to access this page. Your current role is{' '}
          <span className="text-[#FF2D92] font-medium capitalize">{role || 'Unknown'}</span>.
        </p>
        
        <p className="text-sm text-[#8b8b9e] mb-8">
          If you believe this is an error, please contact your administrator.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/admin"
            className="flex items-center gap-2 px-6 py-3 bg-[#FF2D92] text-white rounded hover:bg-[#FF2D92]/90 transition-default btn-press"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
          <Link
            to="/"
            className="px-6 py-3 border border-[#FF2D92]/50 text-[#f0f0f5] rounded hover:bg-[#FF2D92]/10 transition-default"
          >
            Go to Home
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
