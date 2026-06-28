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
  Users,
  Search,
  Plus,
  Calendar,
  Phone,
  Loader2,
  Trash2,
  Maximize2,
  Image as ImageIcon,
} from 'lucide-react';

// Form Schemas
const addMemberSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  gender: z.enum(['male', 'female', 'other']),
  birthday: z.string().optional(),
  phone: z.string().min(5, 'Phone number is required'),
  email: z.string().email('Invalid email').or(z.literal('')),
  address: z.string().optional(),
  nationalId: z.string().optional(),
  height: z.coerce.number().optional(),
  weight: z.coerce.number().optional(),
  medicalConditions: z.string().optional(),
  emergencyName: z.string().optional(),
  emergencyPhone: z.string().optional(),
  initialPlanId: z.string().optional(),
  startDate: z.string().optional(),
});

type AddMemberFormValues = z.infer<typeof addMemberSchema>;

export const MembersPage: React.FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Filters & State
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);

  // Plan actions modal states
  const [isFreezeOpen, setIsFreezeOpen] = useState(false);
  const [isRenewOpen, setIsRenewOpen] = useState(false);
  const [freezeDays, setFreezeDays] = useState(15);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [renewPrice, setRenewPrice] = useState(0);

  // Fetch Member plans for initial selection dropdown
  const { data: plansData } = useQuery({
    queryKey: ['plans'],
    queryFn: async () => {
      const res = await api.get('/plans');
      return res.data.data;
    },
  });

  // Fetch Members directory list
  const { data, isLoading } = useQuery({
    queryKey: ['members', search, status, page, limit],
    queryFn: async () => {
      const res = await api.get('/members', {
        params: { search, status, page, limit },
      });
      return res.data.data;
    },
  });

  const members = data?.members || [];
  const pagination = data?.pagination || { total: 0, totalPages: 1 };

  // Form Setup
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddMemberFormValues>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: {
      gender: 'male',
      email: '',
    },
  });

  // Create Member Mutation (using FormData for file uploads)
  const createMemberMutation = useMutation({
    mutationFn: async (values: AddMemberFormValues) => {
      const formData = new FormData();
      Object.entries(values).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          formData.append(key, String(val));
        }
      });
      if (selectedPhoto) {
        formData.append('photo', selectedPhoto);
      }
      return api.post('/members', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: () => {
      toast.success('Member created successfully');
      setIsAddOpen(false);
      reset();
      setSelectedPhoto(null);
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to create member');
    },
  });

  // Delete Member Mutation (Soft-delete)
  const deleteMemberMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/members/${id}`);
    },
    onSuccess: () => {
      toast.success('Member profile soft deleted');
      setIsDetailOpen(false);
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });

  // Subscription action mutations
  const freezeMutation = useMutation({
    mutationFn: async ({ memberId, days }: { memberId: string; days: number }) => {
      return api.post(`/members/${memberId}/freeze`, { freezeDays: days });
    },
    onSuccess: () => {
      toast.success('Membership subscription frozen successfully');
      setIsFreezeOpen(false);
      refetchMemberDetails();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Freeze failed');
    },
  });

  const unfreezeMutation = useMutation({
    mutationFn: async (memberId: string) => {
      return api.post(`/members/${memberId}/unfreeze`);
    },
    onSuccess: () => {
      toast.success('Membership subscription unfrozen successfully');
      refetchMemberDetails();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (memberId: string) => {
      return api.post(`/members/${memberId}/cancel`);
    },
    onSuccess: () => {
      toast.success('Membership subscription cancelled');
      refetchMemberDetails();
    },
  });

  const renewMutation = useMutation({
    mutationFn: async ({
      memberId,
      planId,
      price,
    }: {
      memberId: string;
      planId: string;
      price: number;
    }) => {
      return api.post(`/members/${memberId}/subscribe`, {
        planId,
        startDate: new Date().toISOString(),
        pricePaid: price,
      });
    },
    onSuccess: () => {
      toast.success('Subscription renewed successfully');
      setIsRenewOpen(false);
      refetchMemberDetails();
    },
  });

  const refetchMemberDetails = async () => {
    if (selectedMember) {
      const res = await api.get(`/members/${selectedMember.id}`);
      setSelectedMember(res.data.data);
      queryClient.invalidateQueries({ queryKey: ['members'] });
    }
  };

  const handleOpenDetail = (member: any) => {
    setSelectedMember(member);
    setIsDetailOpen(true);
    // Fetch deep details including history
    api.get(`/members/${member.id}`).then((res) => {
      setSelectedMember(res.data.data);
    });
  };

  const onSubmitAdd = (values: AddMemberFormValues) => {
    createMemberMutation.mutate(values);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedPhoto(e.target.files[0]);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'FROZEN':
        return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
      case 'EXPIRED':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'SUSPENDED':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default:
        return 'bg-slate-800 text-slate-400 border-slate-700';
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('members')}</h1>
            <p className="text-sm text-slate-400">Manage member directory profiles and renewals</p>
          </div>
        </div>

        <Button onClick={() => setIsAddOpen(true)} className="gap-2 self-start sm:self-auto">
          <Plus className="w-4 h-4" /> Add New Member
        </Button>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Search */}
        <div className="md:col-span-2 relative">
          <Input
            placeholder="Search by name, ID, phone, barcode..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-10"
          />
          <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
        </div>

        {/* Status Filter */}
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground outline-none transition-all focus:border-primary/50 focus:ring-2 focus:ring-primary/20"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active Members</option>
          <option value="FROZEN">Frozen Subscriptions</option>
          <option value="EXPIRED">Expired plans</option>
          <option value="SUSPENDED">Suspended accounts</option>
        </select>
      </div>

      {/* Directory Table Grid */}
      {isLoading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : members.length === 0 ? (
        <div className="glass border border-slate-800/80 rounded-2xl p-16 text-center text-slate-500">
          No members found matching parameters.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="glass border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="bg-slate-950/60 text-xs font-bold text-slate-400 border-b border-slate-900">
                  <tr>
                    <th className="px-6 py-4">Member Info</th>
                    <th className="px-6 py-4">Member ID</th>
                    <th className="px-6 py-4">Active Plan</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900">
                  {members.map((member: any) => {
                    const latestSub = member.subscriptions?.[0];
                    return (
                      <tr key={member.id} className="hover:bg-slate-900/25 transition-colors">
                        <td className="px-6 py-4 flex items-center gap-3">
                          {member.photoUrl ? (
                            <img
                              src={member.photoUrl}
                              alt=""
                              className="w-10 h-10 rounded-full object-cover border border-slate-800"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-primary">
                              {member.firstName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-white">
                              {member.firstName} {member.lastName}
                            </p>
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3" /> {member.phone}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs">{member.memberId}</td>
                        <td className="px-6 py-4">
                          {latestSub ? (
                            <div>
                              <p className="font-medium text-slate-200">{latestSub.plan?.name}</p>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                Expires: {new Date(latestSub.endDate).toLocaleDateString()}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">No active package</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusStyle(
                              member.status
                            )}`}
                          >
                            {member.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenDetail(member)}
                            className="gap-1.5 border-slate-800 hover:bg-slate-900"
                          >
                            <Maximize2 className="w-3.5 h-3.5" /> Details
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-end gap-2 mt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page === pagination.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Add Member Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Register New Member" size="lg">
        <form onSubmit={handleSubmit(onSubmitAdd)} className="flex flex-col gap-5">
          {/* Form Content */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="First Name" placeholder="John" error={errors.firstName?.message} {...register('firstName')} />
            <Input label="Last Name" placeholder="Doe" error={errors.lastName?.message} {...register('lastName')} />

            <div>
              <label className="text-xs font-semibold text-slate-400">Gender</label>
              <select
                className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground outline-none mt-1.5 focus:border-primary/50"
                {...register('gender')}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <Input label="Phone Number" placeholder="01012345678" error={errors.phone?.message} {...register('phone')} />
            <Input label="Email Address" type="email" placeholder="member@gmail.com" error={errors.email?.message} {...register('email')} />
            <Input label="National ID / Passport" placeholder="29901012345678" error={errors.nationalId?.message} {...register('nationalId')} />
            <Input label="Address" placeholder="123 Street Name, Area" error={errors.address?.message} {...register('address')} />
            <Input label="Birthday" type="date" error={errors.birthday?.message} {...register('birthday')} />

            <div className="grid grid-cols-2 gap-2">
              <Input label="Height (cm)" type="number" step="0.1" placeholder="175" error={errors.height?.message} {...register('height')} />
              <Input label="Weight (kg)" type="number" step="0.1" placeholder="70" error={errors.weight?.message} {...register('weight')} />
            </div>

            <Input
              label="Medical Conditions"
              placeholder="e.g. Asthma, High blood pressure"
              error={errors.medicalConditions?.message}
              {...register('medicalConditions')}
            />

            <div className="grid grid-cols-2 gap-2">
              <Input label="Emergency Contact Name" placeholder="Father" error={errors.emergencyName?.message} {...register('emergencyName')} />
              <Input label="Emergency Contact Phone" placeholder="01234567890" error={errors.emergencyPhone?.message} {...register('emergencyPhone')} />
            </div>

            {/* Profile Photo selector */}
            <div className="sm:col-span-2 border border-dashed border-slate-800 rounded-xl p-4 flex flex-col gap-2 bg-slate-900/10">
              <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-primary" /> Profile Photo (Optional)
              </span>
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="text-xs text-slate-400 mt-1" />
              {selectedPhoto && (
                <span className="text-xs text-emerald-400 font-medium">✓ Selected: {selectedPhoto.name}</span>
              )}
            </div>

            {/* Optional Plan Linkage */}
            <div className="sm:col-span-2 border-t border-slate-900 pt-4 mt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-400">Initialize Membership Plan</label>
                <select
                  className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground outline-none mt-1.5 focus:border-primary/50"
                  {...register('initialPlanId')}
                >
                  <option value="">No Subscription plan</option>
                  {plansData?.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.name} - EGP {p.price} ({p.durationInDays} days)
                    </option>
                  ))}
                </select>
              </div>

              <Input label="Membership Start Date" type="date" error={errors.startDate?.message} {...register('startDate')} />
            </div>
          </div>

          <Button type="submit" isLoading={createMemberMutation.isPending} className="w-full mt-2">
            Register Member
          </Button>
        </form>
      </Modal>

      {/* Member Details Modal */}
      {selectedMember && (
        <Modal isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} title="Member Profile Console" size="xl">
          <div className="flex flex-col gap-6">
            {/* Main Info */}
            <div className="flex flex-col md:flex-row items-center gap-6 border-b border-slate-900 pb-6">
              {selectedMember.photoUrl ? (
                <img
                  src={selectedMember.photoUrl}
                  alt=""
                  className="w-24 h-24 rounded-2xl object-cover border border-slate-800"
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-3xl text-primary">
                  {selectedMember.firstName.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-col md:flex-row md:items-center gap-2">
                  <h2 className="text-2xl font-bold text-white">
                    {selectedMember.firstName} {selectedMember.lastName}
                  </h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border max-w-max mx-auto md:mx-0 ${getStatusStyle(selectedMember.status)}`}>
                    {selectedMember.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-mono mt-1">ID: {selectedMember.memberId}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-xs font-semibold text-slate-400">
                  <span className="flex items-center gap-1.5 justify-center md:justify-start">
                    <Phone className="w-4 h-4 text-slate-500" /> {selectedMember.phone}
                  </span>
                  <span className="flex items-center gap-1.5 justify-center md:justify-start">
                    <Calendar className="w-4 h-4 text-slate-500" /> Joined: {new Date(selectedMember.joinDate).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div className="flex flex-wrap gap-2">
              {selectedMember.status === 'FROZEN' ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="border-sky-500/30 text-sky-400 hover:bg-sky-500/10"
                  onClick={() => unfreezeMutation.mutate(selectedMember.id)}
                >
                  Unfreeze Plan
                </Button>
              ) : selectedMember.status === 'ACTIVE' ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => setIsFreezeOpen(true)}>
                    Freeze Plan
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-rose-500/30 text-rose-400 hover:bg-rose-500/10"
                    onClick={() => cancelMutation.mutate(selectedMember.id)}
                  >
                    Cancel Membership
                  </Button>
                </>
              ) : null}

              <Button variant="primary" size="sm" onClick={() => setIsRenewOpen(true)}>
                Renew / Subscribe
              </Button>

              <Button
                variant="danger"
                size="sm"
                className="gap-1.5 ml-auto"
                onClick={() => {
                  if (confirm('Are you sure you want to soft delete this member?')) {
                    deleteMemberMutation.mutate(selectedMember.id);
                  }
                }}
              >
                <Trash2 className="w-4 h-4" /> Delete Member
              </Button>
            </div>

            {/* Plan History & Parameters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Profile Details */}
              <div className="md:col-span-1 flex flex-col gap-4 bg-slate-950/40 p-4 border border-slate-900 rounded-xl">
                <h4 className="text-sm font-bold text-slate-300 border-b border-slate-900 pb-2">Measurements & Medical</h4>
                <div className="flex flex-col gap-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Height / Weight</span>
                    <span className="text-slate-300 font-medium">
                      {selectedMember.height || '-'} cm / {selectedMember.weight || '-'} kg
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-slate-500">Medical Conditions</span>
                    <span className="text-slate-300 bg-slate-950/80 p-2 rounded-lg leading-relaxed">
                      {selectedMember.medicalConditions || 'No registered conditions.'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 border-t border-slate-900 pt-2 mt-1">
                    <span className="text-slate-500">Emergency Contact</span>
                    <span className="text-slate-300 font-medium">
                      {selectedMember.emergencyName || 'None'} ({selectedMember.emergencyPhone || '-'})
                    </span>
                  </div>
                </div>
              </div>

              {/* Subscriptions Log */}
              <div className="md:col-span-2 flex flex-col gap-4 bg-slate-950/40 p-4 border border-slate-900 rounded-xl">
                <h4 className="text-sm font-bold text-slate-300 border-b border-slate-900 pb-2">Plan History</h4>
                <div className="flex flex-col gap-2 overflow-y-auto max-h-[220px]">
                  {selectedMember.subscriptions?.length === 0 ? (
                    <span className="text-xs text-slate-500 p-2 text-center">No subscriptions history.</span>
                  ) : (
                    selectedMember.subscriptions?.map((sub: any) => (
                      <div key={sub.id} className="flex items-center justify-between p-3 bg-slate-900/40 border border-slate-900 rounded-xl text-xs">
                        <div>
                          <p className="font-semibold text-slate-200">{sub.plan?.name}</p>
                          <p className="text-[10px] text-slate-500 mt-1">
                            {new Date(sub.startDate).toLocaleDateString()} - {new Date(sub.endDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-200">EGP {sub.pricePaid}</p>
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold mt-1 ${
                            sub.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-950 text-slate-500'
                          }`}>
                            {sub.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Freeze Duration Modal */}
      {selectedMember && (
        <Modal isOpen={isFreezeOpen} onClose={() => setIsFreezeOpen(false)} title="Freeze Membership Subscription" size="sm">
          <div className="flex flex-col gap-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              This will suspend member check-ins for the specified duration and extend their subscription expiry date.
            </p>
            <Input
              label="Freeze Duration (Days)"
              type="number"
              value={freezeDays}
              onChange={(e) => setFreezeDays(parseInt(e.target.value, 10))}
            />
            <Button
              className="w-full mt-2"
              onClick={() =>
                freezeMutation.mutate({ memberId: selectedMember.id, days: freezeDays })
              }
              isLoading={freezeMutation.isPending}
            >
              Confirm Freeze
            </Button>
          </div>
        </Modal>
      )}

      {/* Renew Subscription Modal */}
      {selectedMember && (
        <Modal isOpen={isRenewOpen} onClose={() => setIsRenewOpen(false)} title="Subscribe Member to Package" size="sm">
          <div className="flex flex-col gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400">Select Plan</label>
              <select
                className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-3 text-sm text-foreground outline-none mt-1.5 focus:border-primary/50"
                value={selectedPlanId}
                onChange={(e) => {
                  setSelectedPlanId(e.target.value);
                  const plan = plansData.find((p: any) => p.id === e.target.value);
                  if (plan) setRenewPrice(Number(plan.price) - Number(plan.discount));
                }}
              >
                <option value="">Choose a plan...</option>
                {plansData?.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.name} - EGP {p.price} ({p.durationInDays} days)
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Price Paid (EGP)"
              type="number"
              value={renewPrice}
              onChange={(e) => setRenewPrice(Number(e.target.value))}
            />

            <Button
              className="w-full mt-2"
              disabled={!selectedPlanId}
              onClick={() =>
                renewMutation.mutate({
                  memberId: selectedMember.id,
                  planId: selectedPlanId,
                  price: renewPrice,
                })
              }
              isLoading={renewMutation.isPending}
            >
              Subscribe Operator
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default MembersPage;
