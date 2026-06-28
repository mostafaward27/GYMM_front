import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import { useTranslation } from '../../utils/translations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import {
  UserCog,
  Plus,
  Star,
  Sparkles,
  Loader2,
  CalendarDays,
  CheckCircle,
} from 'lucide-react';

export const EmployeesPage: React.FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Modal controls
  const [isCoachModalOpen, setIsCoachModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);

  // Form Fields
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [commissionRate, setCommissionRate] = useState(10);
  const [specialtyInput, setSpecialtyInput] = useState('');
  const [bio, setBio] = useState('');

  const [bookingMemberId, setBookingMemberId] = useState('');
  const [bookingCoachId, setBookingCoachId] = useState('');
  const [totalSessions, setTotalSessions] = useState(10);
  
  const [activeBookingId, setActiveBookingId] = useState('');
  const [feedbackText, setFeedbackText] = useState('');

  // Fetch Coaches List
  const { data: coaches = [], isLoading: coachesLoading } = useQuery({
    queryKey: ['coaches'],
    queryFn: async () => {
      const res = await api.get('/coaches');
      return res.data.data;
    },
  });

  // Fetch Members to link booking
  const [memberSearch, setMemberSearch] = useState('');
  const { data: members = [] } = useQuery({
    queryKey: ['members', memberSearch],
    queryFn: async () => {
      if (!memberSearch) return [];
      const res = await api.get('/members', { params: { search: memberSearch, limit: 5 } });
      return res.data.data.members;
    },
    enabled: memberSearch.length > 2,
  });

  // Mock list of general employees (for register coach dropdown selection)
  const { data: employees = [] } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      // In a full employee CRUD system, this queries `/employees`. For now we resolve default lists or employees.
      // Let's call the database user context, or fallback to mock list.
      try {
        const res = await api.get('/coaches'); // we can resolve from DB
        return res.data.data.map((c: any) => c.employee) || [];
      } catch {
        return [];
      }
    },
  });

  // Create Coach Mutation
  const createCoachMutation = useMutation({
    mutationFn: async (body: any) => {
      return api.post('/coaches', body);
    },
    onSuccess: () => {
      toast.success('Coach registered successfully');
      setIsCoachModalOpen(false);
      setSelectedEmployeeId('');
      setSpecialtyInput('');
      setBio('');
      queryClient.invalidateQueries({ queryKey: ['coaches'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to create coach');
    },
  });

  // Book PT Mutation
  const bookPTMutation = useMutation({
    mutationFn: async ({ coachId, body }: { coachId: string; body: any }) => {
      return api.post(`/coaches/${coachId}/pt-bookings`, body);
    },
    onSuccess: () => {
      toast.success('PT package booked successfully');
      setIsBookingModalOpen(false);
      setBookingMemberId('');
      setBookingCoachId('');
      setMemberSearch('');
      queryClient.invalidateQueries({ queryKey: ['coaches'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to book PT session');
    },
  });

  // Log PT Session Mutation
  const logSessionMutation = useMutation({
    mutationFn: async (body: any) => {
      return api.post('/coaches/pt-sessions', body);
    },
    onSuccess: () => {
      toast.success('PT Session checked-in successfully');
      setIsSessionModalOpen(false);
      setFeedbackText('');
      queryClient.invalidateQueries({ queryKey: ['coaches'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to log session');
    },
  });

  const handleRegisterCoach = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId) {
      toast.error('Please select an employee profile');
      return;
    }
    const specialties = specialtyInput.split(',').map((s) => s.trim()).filter(Boolean);
    createCoachMutation.mutate({
      employeeId: selectedEmployeeId,
      commissionRate,
      specialty: specialties,
      bio,
    });
  };

  const handleBookPT = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingCoachId || !bookingMemberId) {
      toast.error('Coach and Member selection are required');
      return;
    }
    bookPTMutation.mutate({
      coachId: bookingCoachId,
      body: {
        memberId: bookingMemberId,
        totalSessions,
      },
    });
  };

  const handleLogSessionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logSessionMutation.mutate({
      bookingId: activeBookingId,
      sessionDate: new Date().toISOString(),
      feedback: feedbackText,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <UserCog className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('employees')}</h1>
            <p className="text-sm text-slate-400">Manage coach specialties, PT bookings, and session history</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setIsBookingModalOpen(true)} className="gap-2 border-slate-800">
            <CalendarDays className="w-4 h-4" /> Book PT Package
          </Button>
          <Button onClick={() => setIsCoachModalOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Register Coach Profile
          </Button>
        </div>
      </div>

      {/* Coaches Listing Grid */}
      {coachesLoading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      ) : coaches.length === 0 ? (
        <div className="glass border border-slate-800/80 rounded-2xl p-16 text-center text-slate-500">
          No active coaches profiles found in directory. Click "Register Coach Profile" to allocate staff.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {coaches.map((coach: any) => (
            <div
              key={coach.id}
              className="glass border border-slate-800/85 rounded-2xl p-6 shadow-xl flex flex-col gap-4 relative overflow-hidden"
            >
              {/* Profile Details */}
              <div className="flex gap-4 items-center">
                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-lg">
                  {coach.employee?.firstName?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-white leading-tight">
                    {coach.employee?.firstName} {coach.employee?.lastName}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1 text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span className="text-xs font-bold">{Number(coach.rating).toFixed(1)} Rating</span>
                  </div>
                </div>
              </div>

              {/* Bio */}
              {coach.bio && <p className="text-xs text-slate-400 italic bg-slate-900/20 p-2.5 rounded-lg">{coach.bio}</p>}

              {/* Specialty pills */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Trainer Specialties</span>
                <div className="flex flex-wrap gap-1.5 mt-0.5">
                  {coach.specialty?.map((s: string, idx: number) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-slate-950 border border-slate-900 text-[10px] font-medium text-slate-300 flex items-center gap-1"
                    >
                      <Sparkles className="w-2.5 h-2.5 text-primary" /> {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Rules & Ledger */}
              <div className="grid grid-cols-2 gap-3 text-xs border-t border-slate-900 pt-4 mt-2">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-semibold">Comm. Rate</p>
                  <p className="font-bold text-white mt-0.5">{coach.commissionRate}% per session</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-semibold">Base Salary</p>
                  <p className="font-bold text-white mt-0.5">EGP {coach.employee?.salary || 0}</p>
                </div>
              </div>

              {/* PT Session Log Quick Actions */}
              <div className="border-t border-slate-900 pt-4 mt-2 flex justify-between items-center">
                <span className="text-[10px] text-slate-500 font-semibold uppercase">Quick Log Session</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // For demo/logging: select a booking to log a session
                    // We can ask them to enter booking ID or select from active logs
                    const bookingId = prompt('Please enter the PT Booking UUID:');
                    if (bookingId) {
                      setActiveBookingId(bookingId);
                      setIsSessionModalOpen(true);
                    }
                  }}
                  className="rounded-lg text-xs"
                >
                  Log check-in
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Register Coach Modal */}
      <Modal isOpen={isCoachModalOpen} onClose={() => setIsCoachModalOpen(false)} title="Register Coach Profile" size="sm">
        <form onSubmit={handleRegisterCoach} className="flex flex-col gap-4">
          <p className="text-xs text-slate-400 leading-relaxed">
            Select an existing active gym employee profile to allocate trainer and commission settings.
          </p>

          <div>
            <label className="text-xs font-semibold text-slate-400">Select Employee</label>
            <select
              className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-3 text-sm text-foreground outline-none mt-1.5 focus:border-primary/50"
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
            >
              <option value="">Choose Employee...</option>
              {employees.length === 0 ? (
                <option value="" disabled>No employees registered yet. Run owner register first.</option>
              ) : (
                employees.map((emp: any) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.firstName} {emp.lastName} ({emp.employeeId})
                  </option>
                ))
              )}
            </select>
          </div>

          <Input
            label="Trainer Commission Rate (%)"
            type="number"
            value={commissionRate}
            onChange={(e) => setCommissionRate(Number(e.target.value))}
          />

          <Input
            label="Specialties (Comma separated)"
            placeholder="e.g. Bodybuilding, Yoga, Crossfit"
            value={specialtyInput}
            onChange={(e) => setSpecialtyInput(e.target.value)}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-400">Trainer Biography</label>
            <textarea
              className="w-full bg-slate-950 border border-slate-900 rounded-xl p-3 text-sm text-foreground outline-none focus:border-primary/50 h-20"
              placeholder="Brief professional trainer statement..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <Button type="submit" isLoading={createCoachMutation.isPending} className="w-full mt-2">
            Confirm Registration
          </Button>
        </form>
      </Modal>

      {/* Book PT Session Modal */}
      <Modal isOpen={isBookingModalOpen} onClose={() => setIsBookingModalOpen(false)} title="Book Personal Training Package" size="sm">
        <form onSubmit={handleBookPT} className="flex flex-col gap-4">
          <p className="text-xs text-slate-400 leading-relaxed">
            Link a gym member to a private coach training package.
          </p>

          <div className="relative">
            <span className="text-xs font-semibold text-slate-400">Link Gym Member</span>
            <Input
              placeholder="Search member by name..."
              value={memberSearch}
              onChange={(e) => {
                setMemberSearch(e.target.value);
                if (!e.target.value) setBookingMemberId('');
              }}
              className="mt-1.5"
            />
            {members.length > 0 && memberSearch && (
              <div className="absolute top-[68px] inset-x-0 bg-slate-950 border border-slate-900 rounded-xl p-1.5 z-10 shadow-2xl flex flex-col gap-1">
                {members.map((m: any) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setBookingMemberId(m.id);
                      setMemberSearch(`${m.firstName} ${m.lastName}`);
                    }}
                    className="text-left w-full px-3 py-2 text-xs text-slate-300 hover:bg-slate-900 rounded-lg font-medium"
                  >
                    {m.firstName} {m.lastName} ({m.phone})
                  </button>
                ))}
              </div>
            )}
            {bookingMemberId && (
              <span className="text-xs text-emerald-400 font-medium mt-1 block">✓ Member selected</span>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400">Select Coach</label>
            <select
              className="w-full bg-slate-950 border border-slate-900 rounded-xl px-4 py-3 text-sm text-foreground outline-none mt-1.5 focus:border-primary/50"
              value={bookingCoachId}
              onChange={(e) => setBookingCoachId(e.target.value)}
            >
              <option value="">Choose Coach...</option>
              {coaches.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.employee?.firstName} {c.employee?.lastName}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Total Package Sessions"
            type="number"
            value={totalSessions}
            onChange={(e) => setTotalSessions(Number(e.target.value))}
          />

          <Button type="submit" isLoading={bookPTMutation.isPending} className="w-full mt-2">
            Confirm Booking
          </Button>
        </form>
      </Modal>

      {/* Log Session Modal */}
      <Modal isOpen={isSessionModalOpen} onClose={() => setIsSessionModalOpen(false)} title="Verify PT Session Check-In" size="sm">
        <form onSubmit={handleLogSessionSubmit} className="flex flex-col gap-4">
          <p className="text-xs text-slate-400 leading-relaxed">
            Deduct a completed personal training session from the client's booking package.
          </p>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-400">Trainer feedback / Notes</label>
            <textarea
              className="w-full bg-slate-950 border border-slate-900 rounded-xl p-3 text-sm text-foreground outline-none focus:border-primary/50 h-20"
              placeholder="Session targets, progress logs, details..."
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
            />
          </div>

          <Button type="submit" isLoading={logSessionMutation.isPending} className="w-full mt-2 gap-2">
            <CheckCircle className="w-4 h-4" /> Verify Session Attendance
          </Button>
        </form>
      </Modal>
    </div>
  );
};

export default EmployeesPage;
