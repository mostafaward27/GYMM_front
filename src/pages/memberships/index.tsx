import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import { useTranslation } from '../../utils/translations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import {
  CreditCard,
  Plus,
  Trash2,
  Sparkles,
  Info,
  Clock,
  Infinity as InfinityIcon,
  Loader2,
} from 'lucide-react';

const planFormSchema = z.object({
  name: z.string().min(3, 'Plan name must be at least 3 characters'),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  durationInDays: z.coerce.number().int().min(1, 'Duration must be at least 1 day'),
  discount: z.coerce.number().min(0).default(0),
  includedServices: z.string().transform((val) => val.split(',').map((s) => s.trim()).filter(Boolean)),
  freezeLimitDays: z.coerce.number().int().min(0).default(0),
  maxVisits: z.coerce.number().int().min(1).nullable().optional(),
});

type PlanFormValues = z.infer<typeof planFormSchema>;

export const MembershipsPage: React.FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  // Fetch plans
  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['plans'],
    queryFn: async () => {
      const res = await api.get('/plans');
      return res.data.data;
    },
  });

  // Form Setup
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema),
    defaultValues: {
      discount: 0,
      freezeLimitDays: 0,
    },
  });

  // Create Plan Mutation
  const createPlanMutation = useMutation({
    mutationFn: async (values: PlanFormValues) => {
      return api.post('/plans', values);
    },
    onSuccess: () => {
      toast.success('Membership Plan added successfully');
      setIsOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to create plan');
    },
  });

  // Delete Plan Mutation (Soft-delete)
  const deletePlanMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/plans/${id}`);
    },
    onSuccess: () => {
      toast.success('Membership Plan deleted');
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to delete plan');
    },
  });

  const onSubmit = (values: PlanFormValues) => {
    createPlanMutation.mutate(values);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('memberships')}</h1>
            <p className="text-sm text-slate-400">Configure and schedule membership packages</p>
          </div>
        </div>

        <Button onClick={() => setIsOpen(true)} className="gap-2 self-start sm:self-auto">
          <Plus className="w-4 h-4" /> Create New Plan
        </Button>
      </div>

      {/* Catalog Grid */}
      {isLoading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : plans.length === 0 ? (
        <div className="glass border border-slate-800/80 rounded-2xl p-16 text-center text-slate-500">
          No plans registered yet. Click "Create New Plan" to populate the catalog.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan: any) => (
            <div
              key={plan.id}
              className="glass border border-slate-800/85 hover:border-primary/30 transition-all rounded-2xl p-6 shadow-xl flex flex-col gap-5 relative overflow-hidden"
            >
              {/* Plan Pricing header */}
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className="font-bold text-lg text-white">{plan.name}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    <Clock className="w-3.5 h-3.5" /> {plan.durationInDays} days duration
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-primary">EGP {plan.price - plan.discount}</p>
                  {Number(plan.discount) > 0 && (
                    <span className="text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded mt-1 inline-block">
                      Saved EGP {plan.discount}
                    </span>
                  )}
                </div>
              </div>

              {/* Service details */}
              <div className="flex flex-col gap-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">Included Services</p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {plan.includedServices?.map((srv: string, idx: number) => (
                    <span
                      key={idx}
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[10px] font-medium text-slate-300 flex items-center gap-1"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-primary" /> {srv}
                    </span>
                  ))}
                  {(!plan.includedServices || plan.includedServices.length === 0) && (
                    <span className="text-xs text-slate-500">No custom service attributes.</span>
                  )}
                </div>
              </div>

              {/* Business Rules details */}
              <div className="grid grid-cols-2 gap-3 text-xs border-t border-slate-900 pt-4 mt-2">
                <div className="flex items-center gap-2 text-slate-400">
                  <Info className="w-4 h-4 text-slate-500" />
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Freeze Limit</p>
                    <p className="font-medium text-slate-200 mt-0.5">{plan.freezeLimitDays} days</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-slate-400">
                  <InfinityIcon className="w-4 h-4 text-slate-500" />
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-semibold">Visits Cap</p>
                    <p className="font-medium text-slate-200 mt-0.5">
                      {plan.maxVisits ? `${plan.maxVisits} entries` : 'Unlimited'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="border-t border-slate-900 pt-4 mt-auto flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (confirm('Are you sure you want to soft delete this plan?')) {
                      deletePlanMutation.mutate(plan.id);
                    }
                  }}
                  className="text-rose-400 hover:text-rose-300 hover:bg-rose-950/20"
                >
                  <Trash2 className="w-4 h-4" /> Remove Plan
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Plan Modal */}
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Create Membership Plan" size="md">
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input label="Plan Name" placeholder="e.g. 3 Months Gold Membership" error={errors.name?.message} {...register('name')} />

          <div className="grid grid-cols-2 gap-4">
            <Input label="Price (EGP)" type="number" placeholder="1500" error={errors.price?.message} {...register('price')} />
            <Input label="Discount (EGP)" type="number" placeholder="100" error={errors.discount?.message} {...register('discount')} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Duration (Days)"
              type="number"
              placeholder="90"
              error={errors.durationInDays?.message}
              {...register('durationInDays')}
            />
            <Input
              label="Freeze Limit (Days)"
              type="number"
              placeholder="15"
              error={errors.freezeLimitDays?.message}
              {...register('freezeLimitDays')}
            />
          </div>

          <Input
            label="Visits Limit (Optional)"
            type="number"
            placeholder="Unlimited if empty"
            error={errors.maxVisits?.message}
            {...register('maxVisits')}
          />

          <Input
            label="Included Services (Comma separated)"
            placeholder="e.g. Gym Access, 3 PT Sessions, Sauna"
            error={errors.includedServices?.message}
            {...register('includedServices')}
          />

          <Button type="submit" isLoading={createPlanMutation.isPending} className="w-full mt-2">
            Publish Membership Package
          </Button>
        </form>
      </Modal>
    </div>
  );
};

export default MembershipsPage;
