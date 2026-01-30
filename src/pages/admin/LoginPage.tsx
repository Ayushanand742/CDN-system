import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Cloud, 
  Mail, 
  Lock, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  Shield, 
  Fingerprint,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Globe,
  Smartphone
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { toast, Toaster } from 'sonner';

type LoginStep = 'credentials' | '2fa' | 'device-verification';

interface LoginAttempt {
  ip: string;
  location: string;
  device: string;
  time: string;
  success: boolean;
}

const recentAttempts: LoginAttempt[] = [
  { ip: '192.168.1.45', location: 'San Francisco, CA', device: 'Chrome on MacOS', time: '2 hours ago', success: true },
  { ip: '10.0.0.23', location: 'Unknown', device: 'Firefox on Windows', time: '1 day ago', success: false },
  { ip: '192.168.1.45', location: 'San Francisco, CA', device: 'Chrome on MacOS', time: '2 days ago', success: true },
];

// Filter only admin and owner users for this page
const adminUsers = mockUsers.filter((u) => u.role === 'owner' || u.role === 'admin');

export default function LoginPage() {
  const [email, setEmail] = useState('alex.chen@company.com');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [step, setStep] = useState<LoginStep>('credentials');
  const [twoFactorCode, setTwoFactorCode] = useState(['', '', '', '', '', '']);
  const [pendingUser, setPendingUser] = useState<typeof mockUsers[0] | null>(null);
  const [showAttempts, setShowAttempts] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const navigate = useNavigate();
  const { user, login } = useAuth();

  // Redirect if already logged in
  useEffect(() => {
    if (user && (user.role === 'owner' || user.role === 'admin')) {
      navigate('/admin', { replace: true });
    } else if (user) {
      // Regular users redirect to upload page
      navigate('/upload', { replace: true });
    }
  }, [user, navigate]);

  // Calculate password strength
  useEffect(() => {
    let strength = 0;
    if (password.length >= 8) strength += 25;
    if (password.match(/[a-z]/) && password.match(/[A-Z]/)) strength += 25;
    if (password.match(/[0-9]/)) strength += 25;
    if (password.match(/[^a-zA-Z0-9]/)) strength += 25;
    setPasswordStrength(strength);
  }, [password]);

  const getStrengthColor = () => {
    if (passwordStrength <= 25) return 'bg-red-500';
    if (passwordStrength <= 50) return 'bg-orange-500';
    if (passwordStrength <= 75) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getStrengthLabel = () => {
    if (passwordStrength <= 25) return 'Weak';
    if (passwordStrength <= 50) return 'Fair';
    if (passwordStrength <= 75) return 'Good';
    return 'Strong';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Only allow admin/owner users on this page
    const user = mockUsers.find((u) => u.email === email && (u.role === 'owner' || u.role === 'admin'));
    if (user) {
      setPendingUser(user);
      // Always require 2FA for admin/owner roles
      setStep('2fa');
      toast.info('2FA verification required', {
        description: 'A code has been sent to your authenticator app.',
      });
    } else {
      // Check if user exists but is not admin/owner
      const regularUser = mockUsers.find((u) => u.email === email);
      if (regularUser) {
        toast.error('Access Denied', {
          description: 'This login is for administrators only. Please use the regular sign-in page.',
          action: {
            label: 'Go to Sign In',
            onClick: () => navigate('/signin'),
          },
        });
      } else {
        toast.error('Invalid credentials', {
          description: 'Please check your email and password.',
        });
      }
    }

    setIsLoading(false);
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    await new Promise((resolve) => setTimeout(resolve, 800));

    const code = twoFactorCode.join('');
    // Accept any 6-digit code for demo
    if (code.length === 6 && pendingUser) {
      completeLogin(pendingUser);
    } else {
      toast.error('Invalid verification code');
    }

    setIsLoading(false);
  };

  const completeLogin = (user: typeof mockUsers[0]) => {
    login(user.id);
    toast.success(`Welcome back, ${user.name}!`, {
      description: `Last login: ${new Date().toLocaleString()}`,
    });
    navigate('/admin');
  };

  const handleCodeChange = (index: number, value: string) => {
    if (value.length <= 1 && /^[0-9]*$/.test(value)) {
      const newCode = [...twoFactorCode];
      newCode[index] = value;
      setTwoFactorCode(newCode);

      // Auto-focus next input
      if (value && index < 5) {
        const nextInput = document.getElementById(`code-${index + 1}`);
        nextInput?.focus();
      }
    }
  };

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !twoFactorCode[index] && index > 0) {
      const prevInput = document.getElementById(`code-${index - 1}`);
      prevInput?.focus();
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
            Admin Console
          </h1>
          <p className="text-[#8b8b9e] mb-8">
            Manage your cloud infrastructure, users, and files from a single powerful dashboard.
          </p>

          {/* Security Features */}
          <div className="space-y-4 text-left">
            {[
              { icon: Shield, text: 'Enterprise-grade security' },
              { icon: Fingerprint, text: 'Two-factor authentication' },
              { icon: Globe, text: 'IP-based access control' },
            ].map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center gap-3 text-[#8b8b9e]"
              >
                <feature.icon className="w-5 h-5 text-[#FF2D92]" />
                <span className="text-sm">{feature.text}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <AnimatePresence mode="wait">
          {step === 'credentials' ? (
            <motion.div
              key="credentials"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-md"
            >
              <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
                <Cloud className="h-8 w-8 text-[#FF2D92]" />
                <span className="text-xl font-bold text-[#f0f0f5]">CloudVault</span>
              </div>

              <div className="p-8 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-[0_0_40px_rgba(255,45,146,0.1)]">
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-[#f0f0f5] mb-2">Sign In</h2>
                  <p className="text-[#8b8b9e]">Access your admin dashboard</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wider text-[#8b8b9e] mb-2">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8b8b9e]" />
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
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8b8b9e]" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-11 pr-11 py-3 bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] placeholder-[#8b8b9e] focus:outline-none focus:border-[#FF2D92] focus:shadow-[0_0_0_3px_rgba(255,45,146,0.1)] transition-all duration-200"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b8b9e] hover:text-[#f0f0f5] transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>

                    {/* Password Strength Indicator */}
                    {password && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="mt-2"
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1 bg-[#1a1a24] rounded overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${passwordStrength}%` }}
                              className={`h-full ${getStrengthColor()} transition-all duration-300`}
                            />
                          </div>
                          <span className="text-xs text-[#8b8b9e]">{getStrengthLabel()}</span>
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Remember Me & Forgot Password */}
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <div
                        onClick={() => setRememberMe(!rememberMe)}
                        className={`w-4 h-4 border rounded transition-all duration-200 flex items-center justify-center ${
                          rememberMe 
                            ? 'bg-[#FF2D92] border-[#FF2D92]' 
                            : 'border-[#FF2D92]/30 group-hover:border-[#FF2D92]/60'
                        }`}
                      >
                        {rememberMe && (
                          <motion.svg 
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="w-3 h-3 text-white" 
                            fill="none" 
                            viewBox="0 0 24 24" 
                            stroke="currentColor"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </motion.svg>
                        )}
                      </div>
                      <span className="text-sm text-[#8b8b9e] group-hover:text-[#f0f0f5] transition-colors">
                        Remember me
                      </span>
                    </label>
                    <button
                      type="button"
                      className="text-sm text-[#FF2D92] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-[#FF2D92] text-white font-medium rounded hover:bg-[#FF2D92]/90 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(255,45,146,0.3)]"
                  >
                    {isLoading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        Sign In
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Recent Login Attempts */}
                <div className="mt-6 pt-6 border-t border-[#FF2D92]/10">
                  <button
                    type="button"
                    onClick={() => setShowAttempts(!showAttempts)}
                    className="flex items-center justify-between w-full text-xs text-[#8b8b9e] hover:text-[#f0f0f5] transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Recent login attempts
                    </span>
                    <motion.span animate={{ rotate: showAttempts ? 180 : 0 }}>▾</motion.span>
                  </button>

                  <AnimatePresence>
                    {showAttempts && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-3 space-y-2 overflow-hidden"
                      >
                        {recentAttempts.map((attempt, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-3 p-2 bg-[#1a1a24] rounded text-xs"
                          >
                            {attempt.success ? (
                              <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-[#f0f0f5] truncate">{attempt.device}</p>
                              <p className="text-[#8b8b9e]">{attempt.location} • {attempt.time}</p>
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Demo Accounts - Only Admin/Owner */}
                <div className="mt-6 pt-6 border-t border-[#FF2D92]/10">
                  <p className="text-xs text-[#8b8b9e] text-center mb-4">Quick admin access:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {adminUsers.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => {
                          setEmail(user.email);
                          login(user.id);
                          toast.success(`Logged in as ${user.name}`);
                          navigate('/admin');
                        }}
                        className="group relative px-3 py-2 text-xs text-[#8b8b9e] bg-[#1a1a24] border border-[#FF2D92]/10 rounded hover:border-[#FF2D92]/30 hover:text-[#f0f0f5] transition-all duration-200 overflow-hidden"
                      >
                        <span className="relative z-10 flex items-center justify-center gap-1">
                          <span className="capitalize font-medium">{user.role}</span>
                          {(user.role === 'owner' || user.role === 'admin') && (
                            <Shield className="w-3 h-3 text-[#FF2D92]" />
                          )}
                        </span>
                        <div className="absolute inset-0 bg-gradient-to-r from-[#FF2D92]/0 via-[#FF2D92]/5 to-[#FF2D92]/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-center text-sm text-[#8b8b9e] mt-6">
                Not an admin?{' '}
                <Link to="/signin" className="text-[#FF2D92] hover:underline">
                  User Sign In
                </Link>
                {' | '}
                <Link to="/" className="text-[#FF2D92] hover:underline">
                  ← Back to Home
                </Link>
              </p>
            </motion.div>
          ) : step === '2fa' ? (
            <motion.div
              key="2fa"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-md"
            >
              <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
                <Cloud className="h-8 w-8 text-[#FF2D92]" />
                <span className="text-xl font-bold text-[#f0f0f5]">CloudVault</span>
              </div>

              <div className="p-8 bg-[#0d0d12] border border-[#FF2D92]/20 rounded-lg shadow-[0_0_40px_rgba(255,45,146,0.1)]">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 mx-auto mb-4 bg-[#FF2D92]/10 rounded-full flex items-center justify-center">
                    <Smartphone className="w-8 h-8 text-[#FF2D92]" />
                  </div>
                  <h2 className="text-2xl font-bold text-[#f0f0f5] mb-2">Two-Factor Authentication</h2>
                  <p className="text-[#8b8b9e]">Enter the 6-digit code from your authenticator app</p>
                </div>

                <form onSubmit={handle2FASubmit} className="space-y-6">
                  <div className="flex justify-center gap-2">
                    {twoFactorCode.map((digit, index) => (
                      <input
                        key={index}
                        id={`code-${index}`}
                        type="text"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleCodeChange(index, e.target.value)}
                        onKeyDown={(e) => handleCodeKeyDown(index, e)}
                        className="w-12 h-14 text-center text-xl font-bold bg-[#1a1a24] border border-[#FF2D92]/20 rounded text-[#f0f0f5] focus:outline-none focus:border-[#FF2D92] focus:shadow-[0_0_0_3px_rgba(255,45,146,0.1)] transition-all duration-200"
                        autoFocus={index === 0}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2 p-3 bg-[#1a1a24] rounded text-xs text-[#8b8b9e]">
                    <AlertCircle className="w-4 h-4 text-[#FF2D92] flex-shrink-0" />
                    <span>For demo purposes, enter any 6-digit code (e.g., 123456)</span>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || twoFactorCode.some(d => !d)}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-[#FF2D92] text-white font-medium rounded hover:bg-[#FF2D92]/90 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(255,45,146,0.3)]"
                  >
                    {isLoading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        Verify & Sign In
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStep('credentials');
                      setTwoFactorCode(['', '', '', '', '', '']);
                    }}
                    className="w-full text-center text-sm text-[#8b8b9e] hover:text-[#f0f0f5] transition-colors"
                  >
                    ← Back to login
                  </button>
                </form>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
