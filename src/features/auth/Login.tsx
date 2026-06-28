import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { Dumbbell, Lock, Mail } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [isLoading, setIsLoading] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    try {
      const response = await api.post('/auth/login', data);
      const { user, accessToken } = response.data.data;
      
      setAuth(user, accessToken);
      toast.success('Successfully logged in! Welcome back.');
      navigate('/dashboard');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Login failed. Please verify credentials.';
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
              Welcome to <span className="bg-gradient-to-r from-primary to-violet-400 bg-clip-text text-transparent">AURA</span>
            </h2>
            <p className="text-sm text-slate-400">
              Log in to manage your gym ecosystem
            </p>
          </div>

          {/* Form */}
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

            <div className="relative">
              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                error={errors.password?.message}
                className="pl-10"
                {...register('password')}
              />
              <Lock className="absolute left-3.5 top-[38px] w-4 h-4 text-slate-500" />
            </div>

            <div className="flex items-center justify-between text-xs mt-1">
              <label className="flex items-center gap-2 text-slate-400 hover:text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="rounded border-slate-800 bg-slate-900 text-primary focus:ring-primary/20"
                />
                Remember me
              </label>
              <Link
                to="/forgot-password"
                className="text-primary hover:text-primary/80 transition-colors font-medium"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" isLoading={isLoading} className="w-full mt-2">
              Sign In
            </Button>
          </form>

          {/* Setup / Bootstrap Helper */}
          <div className="text-center text-xs text-slate-400 border-t border-slate-800/80 pt-4">
            New system deployment?{' '}
            <Link
              to="/register-owner"
              className="text-primary hover:underline font-semibold"
            >
              Bootstrap Gym Owner
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
