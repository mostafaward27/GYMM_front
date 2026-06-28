import React, { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import { useTranslation } from '../../utils/translations';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import { useLangStore } from '../../store/langStore';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import {
  Settings as SettingsIcon,
  Building,
  Shield,
  Globe,
  Sun,
  Moon,
  User,
  Info,
  DollarSign
} from 'lucide-react';

const branchSettingsSchema = z.object({
  name: z.string().min(2, 'Branch name must be at least 2 characters'),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email('Invalid email').or(z.literal('')),
});

type BranchSettingsFormValues = z.infer<typeof branchSettingsSchema>;

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const { lang: currentLang, setLang } = useLangStore();

  const isRTL = currentLang === 'ar';

  const canEdit =
    user?.role?.toLowerCase() === 'owner' || user?.role?.toLowerCase() === 'manager';

  // 1. Query current branch details
  const { data: branchResponse, isLoading } = useQuery({
    queryKey: ['currentBranch'],
    queryFn: async () => {
      const res = await api.get('/branches/current');
      return res.data.data;
    },
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<BranchSettingsFormValues>({
    resolver: zodResolver(branchSettingsSchema),
  });

  // 2. Populate form when branch data loads
  useEffect(() => {
    if (branchResponse) {
      reset({
        name: branchResponse.name || '',
        address: branchResponse.address || '',
        phone: branchResponse.phone || '',
        email: branchResponse.email || '',
      });
    }
  }, [branchResponse, reset]);

  // 3. Mutation to update branch details
  const updateBranchMutation = useMutation({
    mutationFn: async (values: BranchSettingsFormValues) => {
      const payload = {
        name: values.name,
        address: values.address || null,
        phone: values.phone || null,
        email: values.email || null,
      };
      return api.put('/branches/current', payload);
    },
    onSuccess: () => {
      toast.success(t('successUpdate'));
      queryClient.invalidateQueries({ queryKey: ['currentBranch'] });
      queryClient.invalidateQueries({ queryKey: ['branches'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || t('failedUpdate'));
    },
  });

  const onSubmit = (values: BranchSettingsFormValues) => {
    updateBranchMutation.mutate(values);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <SettingsIcon className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('settings')}</h1>
          <p className="text-sm text-slate-400">
            {isRTL 
              ? 'إعدادات الفرع الجاري، خيارات المظهر واللغة وتفضيلات النظام' 
              : 'Configure current branch coordinates, theme preferences, and general system settings'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Branch Coordinates Form */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-6 relative overflow-hidden"
          >
            {/* Background design elements */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800/60">
              <Building className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-slate-200">{t('branchSettings')}</h2>
            </div>

            {!canEdit && (
              <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs">
                <Info className="w-4 h-4 shrink-0" />
                <span>
                  {isRTL 
                    ? 'الحساب الخاص بك لا يملك الصلاحية لتعديل بيانات الفرع. العرض فقط متاح.' 
                    : 'Your account does not have permissions to modify branch settings. Renders as read-only.'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label={t('branchName')}
                placeholder="Cairo Elite Gym"
                disabled={!canEdit}
                error={errors.name?.message}
                {...register('name')}
              />

              <div className="w-full flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-400 select-none">
                  {t('branchCode')}
                </label>
                <div className="bg-slate-900/40 border border-slate-800/50 rounded-xl px-4 py-3 text-sm text-slate-500 cursor-not-allowed select-none">
                  {isLoading ? '...' : branchResponse?.code || 'N/A'}
                </div>
                <span className="text-[10px] text-slate-500 mt-0.5">
                  {isRTL 
                    ? 'معرف فريد للفرع لا يمكن تعديله بعد الإنشاء.' 
                    : 'System branch code context identifier. Read-only.'}
                </span>
              </div>
            </div>

            <Input
              label={t('address')}
              placeholder="90th Street, Fifth Settlement, Cairo"
              disabled={!canEdit}
              error={errors.address?.message}
              {...register('address')}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label={t('phone')}
                placeholder="+20 100 123 4567"
                disabled={!canEdit}
                error={errors.phone?.message}
                {...register('phone')}
              />

              <Input
                label={t('email')}
                placeholder="cairo@aura-gym.com"
                disabled={!canEdit}
                error={errors.email?.message}
                {...register('email')}
              />
            </div>

            {canEdit && (
              <div className="flex justify-end pt-4 border-t border-slate-800/40">
                <Button
                  type="submit"
                  isLoading={updateBranchMutation.isPending}
                  disabled={isLoading}
                >
                  {t('saveChanges')}
                </Button>
              </div>
            )}
          </form>
        </div>

        {/* Right Side: Theme, Language Preferences & User Profile */}
        <div className="flex flex-col gap-6">
          {/* App Preferences */}
          <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-5 relative overflow-hidden">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800/60">
              <Globe className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-slate-200">{t('appPreferences')}</h2>
            </div>

            {/* Language Selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-slate-400">{t('language')}</span>
              <div className="grid grid-cols-2 gap-2 bg-slate-950/40 p-1 rounded-xl border border-slate-800/40">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                    currentLang === 'en'
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  🇺🇸 {t('english')}
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ar')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                    currentLang === 'ar'
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  🇪🇬 {t('arabic')}
                </button>
              </div>
            </div>

            {/* Theme Selector */}
            <div className="flex flex-col gap-2 mt-1">
              <span className="text-xs font-semibold text-slate-400">{t('theme')}</span>
              <div className="grid grid-cols-2 gap-2 bg-slate-950/40 p-1 rounded-xl border border-slate-800/40">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                    theme === 'light'
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  {t('lightMode')}
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                    theme === 'dark'
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/10'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  {t('darkMode')}
                </button>
              </div>
            </div>

            {/* Default Settings Meta */}
            <div className="mt-2 p-3 bg-slate-900/30 border border-slate-800/40 rounded-xl flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                <span>{isRTL ? 'العملة الافتراضية:' : 'Default Currency:'}</span>
              </div>
              <span className="font-bold text-slate-300">EGP (جنيه مصري)</span>
            </div>
          </div>

          {/* Active Session & User Info */}
          <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-5 relative overflow-hidden">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800/60">
              <Shield className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-slate-200">{t('operatorSession')}</h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-primary font-bold text-lg">
                {user?.email?.charAt(0).toUpperCase() || <User className="w-5 h-5" />}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-slate-200 truncate">
                  {user?.email}
                </span>
                <span className="text-xs text-slate-400 mt-0.5">
                  {t('rbacRole')}: <strong className="text-primary font-medium">{user?.role}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 p-3 bg-slate-900/40 border border-slate-800/50 rounded-xl text-xs">
              <span className="text-slate-400 font-semibold">{t('assignedBranch')}:</span>
              <span className="text-[10px] text-slate-500 font-mono select-all truncate">
                {user?.branchId || t('noBranch')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
