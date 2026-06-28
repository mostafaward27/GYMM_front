import React from 'react';
import { useAuthStore } from '../../store/authStore';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import Button from '../../components/ui/Button';
import { LogOut, Dumbbell, Shield, Building, User } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await api.post('/auth/logout');
      clearAuth();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch (error) {
      toast.error('Logout failed, clearing local session.');
      clearAuth();
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b19] text-white flex flex-col">
      {/* Top Header Navigation */}
      <header className="border-b border-slate-800 bg-slate-950/40 px-6 py-4 flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <Dumbbell className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-primary to-violet-400 bg-clip-text text-transparent">
            AURA SAAS
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          isLoading={isLoggingOut}
          className="gap-2 border-slate-800 hover:bg-slate-900 text-slate-300"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </header>

      {/* Main Body */}
      <main className="flex-1 p-6 md:p-10 flex flex-col gap-6 max-w-4xl mx-auto w-full">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Gym Management Console
          </h1>
          <p className="text-slate-400 text-sm">
            Core session initialized. Welcome to the dashboard.
          </p>
        </div>

        {/* User profile details card */}
        <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
          <h2 className="text-lg font-semibold text-slate-200 border-b border-slate-800/80 pb-3 flex items-center gap-2">
            <User className="w-5 h-5 text-primary" /> Active Operator Session
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mt-2">
            <div className="flex items-center gap-3 p-3 bg-slate-900/40 rounded-xl border border-slate-800/40">
              <User className="w-5 h-5 text-slate-500" />
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase">Email Account</p>
                <p className="text-slate-200 font-medium mt-0.5">{user?.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-900/40 rounded-xl border border-slate-800/40">
              <Shield className="w-5 h-5 text-slate-500" />
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase">RBAC Role</p>
                <p className="text-primary font-semibold mt-0.5">{user?.role}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-900/40 rounded-xl border border-slate-800/40 sm:col-span-2">
              <Building className="w-5 h-5 text-slate-500" />
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase">Assigned Branch Context ID</p>
                <p className="text-slate-200 font-mono mt-0.5 text-xs">{user?.branchId || 'Global / Unassigned'}</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
