import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Cloud, 
  Mail, 
  Lock, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  User,
  Upload,
  Shield,
  Zap
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast, Toaster } from 'sonner';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const navigate = useNavigate();
  const { user, signUp } = useAuth();

  useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/upload', { replace: true });
      }
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!agreedToTerms) {
      toast.error('Terms Required', {
        description: 'Please agree to the terms and conditions.',
      });
      return;
    }

    setIsLoading(true);

    try {
      await signUp(email, password, fullName);
      
      toast.success('Account Created!', {
        description: 'Welcome to CloudVault. You can now start uploading files.',
      });
    } catch (error: any) {
      console.error('Sign up error:', error);
      
      if (error.message?.includes('check your email')) {
        toast.info('Check Your Email', {
          description: 'We sent you a confirmation email. Please check your inbox and confirm your account.',
          duration: 8000,
        });
      } else if (error.message?.includes('already registered') || error.message?.includes('already been registered')) {
        toast.error('Email Already Registered', {
          description: 'This email is already in use. Try signing in instead.',
        });
      } else if (error.message?.includes('Password')) {
        toast.error('Weak Password', {
          description: 'Password must be at least 6 characters long.',
        });
      } else if (error.message?.includes('only request this after')) {
        toast.error('Too Many Requests', {
          description: 'Please wait a moment before trying again.',
        });
      } else {
        toast.error('Registration Failed', {
          description: error.message || 'An error occurred during registration.',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030304] flex">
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

      {/* Left Side - Branding */}
      <div className="hidden lg:flex flex-1 items-center justify-center p-12 border-r border-[#FF2D92]/10 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/3 left-1/3 w-96 h-96 bg-[#FF2D92]/20 rounded-full blur-[128px]" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-[#FF2D92]/10 rounded-full blur-[96px]" />
        </div>
        <div className="relative text-center max-w-md">
          <Link to="/" className="inline-flex items-center gap-3 mb-8">
            <Cloud className="h-12 w-12 text-[#FF2D92]" />
            <span className="text-3xl font-bold text-[#f0f0f5]">CloudVault</span>
          </Link>
          <h1 className="text-2xl font-bold text-[#f0f0f5] mb-4">
            Join CloudVault Today
          </h1>
          <p className="text-[#8b8b9e] mb-8">
            Create your account and start storing your files securely in the cloud.
          </p>

          <div className="space-y-4 text-left">
            {[
              { icon: Upload, text: 'Unlimited file uploads' },
              { icon: Shield, text: 'Secure cloud storage' },
              { icon: Zap, text: 'Lightning-fast transfers' },
            ].map((feature, index) => (
              <div
                key={index}
                className="flex items-center gap-3 text-[#8b8b9e]"
              >
                <feature.icon className="w-5 h-5 text-[#FF2D92]" />
                <span className="text-sm">{feature.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Registration Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
            <Cloud className="h-8 w-8 text-[#FF2D92]" />
            <span className="text-xl font-bold text-[#f0f0f5]">CloudVault</span>
          </div>

          <div className="p-8 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-[0_0_40px_rgba(255,45,146,0.1)]">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-[#f0f0f5] mb-2">Create Account</h2>
              <p className="text-[#8b8b9e]">Sign up to get started with CloudVault</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#8b8b9e] mb-2">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8b8b9e] pointer-events-none" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] focus:shadow-[0_0_0_3px_rgba(255,45,146,0.1)] transition-all duration-200"
                    placeholder="John Doe"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#8b8b9e] mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8b8b9e] pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] focus:shadow-[0_0_0_3px_rgba(255,45,146,0.1)] transition-all duration-200"
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#8b8b9e] mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8b8b9e] pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-12 py-3 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] focus:shadow-[0_0_0_3px_rgba(255,45,146,0.1)] transition-all duration-200"
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b8b9e] hover:text-[#f0f0f5] transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-[#8b8b9e]">Must be at least 6 characters</p>
              </div>

              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  id="terms"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-[#FF2D92]/20 bg-[#1a1a24] text-[#FF2D92] focus:ring-[#FF2D92] focus:ring-offset-0"
                />
                <label htmlFor="terms" className="text-sm text-[#8b8b9e]">
                  I agree to the{' '}
                  <Link to="/terms" className="text-[#FF2D92] hover:underline">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="text-[#FF2D92] hover:underline">
                    Privacy Policy
                  </Link>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-[#FF2D92] text-white font-medium rounded hover:bg-[#FF2D92]/90 transition-all duration-200 shadow-lg shadow-[#FF2D92]/30 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    Create Account
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-[#8b8b9e] text-sm">
            Already have an account?{' '}
            <Link to="/signin" className="text-[#FF2D92] hover:underline">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
