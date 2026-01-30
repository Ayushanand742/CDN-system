import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminTopBar from '@/components/admin/AdminTopBar';
import { Toaster } from 'sonner';

export default function AdminLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
      
      <AdminSidebar 
        isCollapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      
      <motion.div
        animate={{ marginLeft: sidebarCollapsed ? 80 : 256 }}
        className="min-h-screen transition-default"
      >
        <AdminTopBar />
        <main className="p-6">
          <Outlet />
        </main>
      </motion.div>
    </div>
  );
}
