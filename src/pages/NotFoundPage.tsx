import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Cloud, Home, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#030304] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center max-w-md"
      >
        <div className="mb-8">
          <Link to="/" className="inline-flex items-center gap-2">
            <Cloud className="h-10 w-10 text-[#FF2D92]" />
            <span className="text-2xl font-bold text-[#f0f0f5]">CloudVault</span>
          </Link>
        </div>

        <motion.div
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1 }}
          className="text-9xl font-bold text-[#FF2D92] mb-4"
        >
          404
        </motion.div>

        <h1 className="text-2xl font-bold text-[#f0f0f5] mb-4">Page Not Found</h1>
        <p className="text-[#8b8b9e] mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 px-6 py-3 bg-[#FF2D92] text-white rounded hover:bg-[#FF2D92]/90 transition-default btn-press"
          >
            <Home className="w-4 h-4" />
            Go to Home
          </Link>
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-2 px-6 py-3 border border-[#FF2D92]/50 text-[#f0f0f5] rounded hover:bg-[#FF2D92]/10 transition-default"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </div>
      </motion.div>
    </div>
  );
}
