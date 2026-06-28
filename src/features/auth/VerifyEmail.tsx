import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import Button from '../../components/ui/Button';
import { Dumbbell, Loader2, CheckCircle, XCircle } from 'lucide-react';

export const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = React.useState<'loading' | 'success' | 'error'>('loading');

  React.useEffect(() => {
    const performVerification = async () => {
      if (!token) {
        setStatus('error');
        return;
      }
      try {
        await api.post('/auth/verify-email', { token });
        setStatus('success');
        toast.success('Email verified successfully!');
      } catch (error) {
        setStatus('error');
        toast.error('Email verification failed. The link may have expired or is invalid.');
      }
    };
    performVerification();
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070b19] relative overflow-hidden px-4">
      {/* Background gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="glass border border-slate-800/80 rounded-2xl p-8 shadow-2xl flex flex-col gap-6 items-center text-center">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-primary to-violet-500 flex items-center justify-center shadow-lg shadow-primary/20">
            <Dumbbell className="w-6 h-6 text-white" />
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white">
            Email Verification
          </h2>

          {status === 'loading' && (
            <div className="flex flex-col items-center gap-3 py-6">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-slate-400">Verifying your email address, please wait...</p>
            </div>
          )}

          {status === 'success' && (
            <div className="flex flex-col items-center gap-4 py-4 w-full">
              <CheckCircle className="w-12 h-12 text-emerald-500" />
              <p className="text-sm text-slate-300">
                Your email has been verified successfully. You can now access all features.
              </p>
              <Link to="/login" className="w-full mt-2">
                <Button className="w-full">Sign In to Continue</Button>
              </Link>
            </div>
          )}

          {status === 'error' && (
            <div className="flex flex-col items-center gap-4 py-4 w-full">
              <XCircle className="w-12 h-12 text-rose-500" />
              <p className="text-sm text-slate-300">
                Verification failed. The token is either invalid, missing, or has expired.
              </p>
              <Link to="/login" className="w-full mt-2">
                <Button variant="outline" className="w-full">
                  Return to Login
                </Button>
              </Link>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default VerifyEmail;
