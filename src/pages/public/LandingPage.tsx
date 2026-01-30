import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Upload, 
  Shield, 
  Zap, 
  Globe, 
  Cloud,
  ArrowRight,
  Play,
  Check,
  LogIn
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const features = [
  {
    icon: Upload,
    title: 'Direct Uploads',
    description: 'Chunked uploads with progress tracking. Handle files of any size.',
  },
  {
    icon: Globe,
    title: 'CDN Delivery',
    description: 'Global edge network ensures fast access from anywhere.',
  },
  {
    icon: Shield,
    title: 'Secure Links',
    description: 'Signed URLs with expiry. Full control over access.',
  },
  {
    icon: Zap,
    title: 'Infinite Scale',
    description: 'Auto-scaling infrastructure handles any load.',
  },
];

const pricingTiers = [
  {
    name: 'Starter',
    price: '$0',
    period: '/mo',
    features: ['5GB Storage', '10GB Bandwidth', 'Basic Support', 'Public Links'],
    cta: 'Get Started',
    featured: false,
  },
  {
    name: 'Pro',
    price: '$29',
    period: '/mo',
    features: ['100GB Storage', '500GB Bandwidth', 'Priority Support', 'Private Links', 'Custom Domains'],
    cta: 'Start Trial',
    featured: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    features: ['Unlimited Storage', 'Unlimited Bandwidth', 'Dedicated Support', 'SLA', 'Custom Integration'],
    cta: 'Contact Sales',
    featured: false,
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#030304]">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-[#FF2D92]/20 bg-[#030304]/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cloud className="h-8 w-8 text-[#FF2D92]" />
              <span className="text-xl font-bold text-[#f0f0f5]">CloudVault</span>
            </div>
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-[#8b8b9e] hover:text-[#f0f0f5] transition-default">Features</a>
              <a href="#pricing" className="text-[#8b8b9e] hover:text-[#f0f0f5] transition-default">Pricing</a>
              <Link to="/upload" className="text-[#8b8b9e] hover:text-[#f0f0f5] transition-default">Upload</Link>
              <Link to="/support" className="text-[#8b8b9e] hover:text-[#f0f0f5] transition-default">Support</Link>
            </div>
            <div className="flex items-center gap-4">
              {user ? (
                <>
                  <Link
                    to="/admin"
                    className="px-4 py-2 text-[#8b8b9e] hover:text-[#f0f0f5] transition-default"
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/upload"
                    className="px-4 py-2 bg-[#FF2D92] text-white rounded hover:bg-[#FF2D92]/90 transition-default btn-press"
                  >
                    Upload Files
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/signin"
                    className="px-4 py-2 text-[#8b8b9e] hover:text-[#f0f0f5] transition-default"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signin"
                    className="px-4 py-2 bg-[#FF2D92] text-white rounded hover:bg-[#FF2D92]/90 transition-default btn-press"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#FF2D92]/20 rounded-full blur-[128px]" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-[#FF2D92]/10 rounded-full blur-[96px]" />
        </div>
        
        <div className="relative mx-auto max-w-5xl text-center">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-block px-4 py-1.5 mb-6 text-xs font-medium uppercase tracking-wider text-[#FF2D92] bg-[#FF2D92]/10 border border-[#FF2D92]/30 rounded"
          >
            New Release v2.0
          </motion.span>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-6xl lg:text-7xl font-bold text-[#f0f0f5] leading-tight mb-6"
          >
            Fast, Secure Cloud
            <br />
            <span className="text-[#FF2D92]">File & Video Hosting</span>
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg md:text-xl text-[#8b8b9e] max-w-2xl mx-auto mb-10"
          >
            Enterprise-grade cloud storage with chunked uploads, CDN delivery, and granular access control. 
            Built for teams who need AWS-level power with modern UX.
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            {user ? (
              <Link
                to="/upload"
                className="group flex items-center gap-2 px-8 py-4 bg-[#FF2D92] text-white text-lg font-medium rounded hover:bg-[#FF2D92]/90 transition-default btn-press shadow-lg shadow-[#FF2D92]/30"
              >
                Start Uploading
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            ) : (
              <Link
                to="/signin"
                className="group flex items-center gap-2 px-8 py-4 bg-[#FF2D92] text-white text-lg font-medium rounded hover:bg-[#FF2D92]/90 transition-default btn-press shadow-lg shadow-[#FF2D92]/30"
              >
                <LogIn className="w-5 h-5" />
                Sign In to Upload
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
            <button className="flex items-center gap-2 px-8 py-4 border border-[#FF2D92]/50 text-[#f0f0f5] text-lg font-medium rounded hover:bg-[#FF2D92]/10 transition-default">
              <Play className="w-5 h-5" />
              Watch Demo
            </button>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-6 border-t border-[#FF2D92]/10">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <span className="text-xs font-medium uppercase tracking-wider text-[#FF2D92]">Features</span>
            <h2 className="text-3xl md:text-4xl font-bold text-[#f0f0f5] mt-4">
              Everything you need to scale
            </h2>
            <p className="text-[#8b8b9e] mt-4 max-w-xl mx-auto">
              Built for developers and enterprises who need reliable, fast, and secure file hosting.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="p-6 bg-[#0d0d12] border border-[#FF2D92]/20 rounded hover:border-[#FF2D92]/40 transition-default group"
              >
                <div className="w-12 h-12 flex items-center justify-center bg-[#FF2D92]/10 rounded mb-4 group-hover:bg-[#FF2D92]/20 transition-default">
                  <feature.icon className="w-6 h-6 text-[#FF2D92]" />
                </div>
                <h3 className="text-lg font-semibold text-[#f0f0f5] mb-2">{feature.title}</h3>
                <p className="text-sm text-[#8b8b9e]">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-6 bg-[#0d0d12]/50">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <span className="text-xs font-medium uppercase tracking-wider text-[#FF2D92]">Pricing</span>
            <h2 className="text-3xl md:text-4xl font-bold text-[#f0f0f5] mt-4">
              Simple, transparent pricing
            </h2>
            <p className="text-[#8b8b9e] mt-4">
              Start free, scale as you grow. No hidden fees.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            {pricingTiers.map((tier, index) => (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className={`relative p-6 rounded ${
                  tier.featured
                    ? 'bg-[#0d0d12] border-2 border-[#FF2D92] shadow-lg shadow-[#FF2D92]/20'
                    : 'bg-[#0d0d12] border border-[#FF2D92]/20'
                }`}
              >
                {tier.featured && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 text-xs font-medium bg-[#FF2D92] text-white rounded">
                    Most Popular
                  </span>
                )}
                <h3 className="text-xl font-semibold text-[#f0f0f5] mb-2">{tier.name}</h3>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-4xl font-bold text-[#f0f0f5]">{tier.price}</span>
                  <span className="text-[#8b8b9e]">{tier.period}</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm text-[#8b8b9e]">
                      <Check className="w-4 h-4 text-[#FF2D92]" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <button
                  className={`w-full py-3 rounded font-medium transition-default btn-press ${
                    tier.featured
                      ? 'bg-[#FF2D92] text-white hover:bg-[#FF2D92]/90'
                      : 'border border-[#FF2D92]/50 text-[#f0f0f5] hover:bg-[#FF2D92]/10'
                  }`}
                >
                  {tier.cta}
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-[#FF2D92]/10">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <Cloud className="h-6 w-6 text-[#FF2D92]" />
              <span className="font-semibold text-[#f0f0f5]">CloudVault</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-[#8b8b9e]">
              <a href="#" className="hover:text-[#f0f0f5] transition-default">Privacy Policy</a>
              <a href="#" className="hover:text-[#f0f0f5] transition-default">Terms of Service</a>
              <Link to="/support" className="hover:text-[#f0f0f5] transition-default">Support</Link>
              <Link to="/admin/login" className="hover:text-[#f0f0f5] transition-default">Admin</Link>
            </div>
            <p className="text-sm text-[#8b8b9e]">
              © 2024 CloudVault. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
