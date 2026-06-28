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
import { Dumbbell, User, Mail, Lock, Building } from 'lucide-react';

const registerOwnerSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  branchName: z.string().min(3, 'Branch name must be at least 3 characters'),
  branchCode: z.string().min(2, 'Branch code must be at least 2 characters'),
});

type RegisterFormValues = z.infer<typeof registerOwnerSchema>;

export const RegisterOwner: React.FC = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [isLoading, setIsLoading] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerOwnerSchema),
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setIsLoading(true);
    try {
      const response = await api.post('/auth/register-owner', data);
      const { user, accessToken } = response.data.data;
      
      setAuth(user, accessToken);
      toast.success('System bootstrapped successfully! Welcome to AURA.');
      navigate('/dashboard');
    } catch (error: any) {
      const message = error.response?.data?.message || 'Bootstrap failed. Email or Branch Code might be in use.';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070b19] relative overflow-hidden px-4 py-12">
      {/* Background gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-500/10 rounded-full blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <div className="glass border border-slate-800/80 rounded-2xl p-8 shadow-2xl flex flex-col gap-6">
          {/* Header & Logo */}
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-primary to-violet-500 flex items-center justify-center shadow-lg shadow-primary/20">
              <Dumbbell className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white mt-2">
              Bootstrap Gym Owner
            </h2>
            <p className="text-sm text-slate-400">
              Initialize the database, configure default roles, and map the primary branch.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative">
                <Input
                  label="First Name"
                  type="text"
                  placeholder="John"
                  error={errors.firstName?.message}
                  className="pl-10"
                  {...register('firstName')}
                />
                <User className="absolute left-3.5 top-[38px] w-4 h-4 text-slate-500" />
              </div>

              <div className="relative">
                <Input
                  label="Last Name"
                  type="text"
                  placeholder="Doe"
                  error={errors.lastName?.message}
                  className="pl-10"
                  {...register('lastName')}
                />
                <User className="absolute left-3.5 top-[38px] w-4 h-4 text-slate-500" />
              </div>
            </div>

            <div className="relative">
              <Input
                label="Email Address"
                type="email"
                placeholder="owner@gym.com"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-800/80 pt-4 mt-2">
              <div className="relative">
                <Input
                  label="Primary Branch Name"
                  type="text"
                  placeholder="Downtown Branch"
                  error={errors.branchName?.message}
                  className="pl-10"
                  {...register('branchName')}
                />
                <Building className="absolute left-3.5 top-[38px] w-4 h-4 text-slate-500" />
              </div>

              <div className="relative">
                <Input
                  label="Branch Code"
                  type="text"
                  placeholder="DT-01"
                  error={errors.branchCode?.message}
                  className="pl-10"
                  {...register('branchCode')}
                />
                <Building className="absolute left-3.5 top-[38px] w-4 h-4 text-slate-500" />
              </div>
            </div>

            <Button type="submit" isLoading={isLoading} className="w-full mt-4">
              Create SaaS Account
            </Button>
          </form>

          {/* Footer */}
          <div className="text-center text-xs text-slate-400 border-t border-slate-800/80 pt-4">
            Already initialized?{' '}
            <Link
              to="/login"
              className="text-primary hover:underline font-semibold"
            >
              Sign In Instead
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default RegisterOwner;
