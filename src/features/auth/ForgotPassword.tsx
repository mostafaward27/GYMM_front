import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { Dumbbell, Mail, ArrowLeft } from 'lucide-react';

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

type ForgotFormValues = z.infer<typeof forgotPasswordSchema>;

export const ForgotPassword: React.FC = () => {
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSent, setIsSent] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotFormValues) => {
    setIsLoading(true);
    try {
      await api.post('/auth/forgot-password', data);
      toast.success('Password reset email dispatched.');
      setIsSent(true);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Something went wrong. Please check email address.';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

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
        <div className="glass border border-slate-800/80 rounded-2xl p-8 shadow-2xl flex flex-col gap-6">
          {/* Header & Logo */}
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-primary to-violet-500 flex items-center justify-center shadow-lg shadow-primary/20">
              <Dumbbell className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white mt-2">
              Recover Password
            </h2>
            <p className="text-sm text-slate-400">
              Enter your email and we'll send you recovery details
            </p>
          </div>

          {isSent ? (
            <div className="text-center py-4 flex flex-col gap-4">
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-xl text-sm leading-relaxed">
                Instructions have been dispatched to your email inbox. Please check your spam folder if it doesn't arrive within a few minutes.
              </div>
              <Link to="/login">
                <Button variant="outline" className="w-full gap-2">
                  <ArrowLeft className="w-4 h-4" /> Back to Log In
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
              <div className="relative">
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="name@gym.com"
                  error={errors.email?.message}
                  className="pl-10"
                  {...register('email')}
                />
                <Mail className="absolute left-3.5 top-[38px] w-4 h-4 text-slate-500" />
              </div>

              <Button type="submit" isLoading={isLoading} className="w-full mt-2">
                Send Reset Link
              </Button>

              <Link
                to="/login"
                className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors mt-2"
              >
                <ArrowLeft className="w-4.5 h-4.5" /> Back to Sign In
              </Link>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
