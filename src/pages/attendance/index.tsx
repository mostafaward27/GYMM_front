import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import { useTranslation } from '../../utils/translations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  CalendarCheck,
  CheckCircle,
  XCircle,
  ScanLine,
  Clock,
  Loader2,
} from 'lucide-react';

export const AttendancePage: React.FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Search/Scan states
  const [identifier, setIdentifier] = useState('');
  const [method, setMethod] = useState<'QR' | 'BARCODE' | 'ID' | 'PHONE'>('BARCODE');
  
  // Feedback popup state
  const [scanResult, setScanResult] = useState<any>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // Fetch Attendance Log history
  const { data: logsData, isLoading: logsLoading } = useQuery({
    queryKey: ['attendanceLogs'],
    queryFn: async () => {
      const res = await api.get('/attendance');
      return res.data.data.logs;
    },
  });

  // Fetch Metrics (Peak Hours)
  const { data: metricsData } = useQuery({
    queryKey: ['attendanceMetrics'],
    queryFn: async () => {
      const res = await api.get('/attendance/metrics');
      return res.data.data;
    },
  });

  // Trigger check-in mutation
  const checkInMutation = useMutation({
    mutationFn: async (body: { identifier: string; method: string }) => {
      return api.post('/attendance/check-in', body);
    },
    onSuccess: (res) => {
      setScanResult(res.data.data);
      setScanError(null);
      setIdentifier('');
      toast.success(res.data.message);
      
      // Invalidate queries to refresh lists
      queryClient.invalidateQueries({ queryKey: ['attendanceLogs'] });
      queryClient.invalidateQueries({ queryKey: ['attendanceMetrics'] });
    },
    onError: (err: any) => {
      setScanResult(null);
      const message = err.response?.data?.message || 'Check-in denied';
      setScanError(message);
      toast.error(message);
    },
  });

  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    checkInMutation.mutate({ identifier, method });
  };

  // Auto-dismiss scan results feedback cards after 8 seconds
  useEffect(() => {
    if (scanResult || scanError) {
      const timer = setTimeout(() => {
        setScanResult(null);
        setScanError(null);
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [scanResult, scanError]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
          <CalendarCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('attendance')}</h1>
          <p className="text-sm text-slate-400">Scan members or employees check-in credentials</p>
        </div>
      </div>

      {/* Main Grid: Left Scanner & Feedback / Right Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scanner Panel */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-5 shadow-xl relative">
            <h2 className="text-md font-semibold text-slate-200 flex items-center gap-2">
              <ScanLine className="w-5 h-5 text-primary animate-pulse" /> Access Control Console
            </h2>

            {/* Scan Method selection */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              {(['BARCODE', 'QR', 'ID', 'PHONE'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMethod(m)}
                  className={`px-3 py-2.5 rounded-xl border font-bold uppercase transition-colors ${
                    method === m
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Input scanning fields */}
            <form onSubmit={handleScanSubmit} className="flex flex-col gap-3">
              <Input
                placeholder={
                  method === 'PHONE'
                    ? 'Enter Phone number...'
                    : method === 'ID'
                    ? 'Enter Member / Employee ID...'
                    : 'Scan Barcode / QR token...'
                }
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoFocus
              />
              <Button type="submit" isLoading={checkInMutation.isPending} className="w-full">
                Verify Check-In
              </Button>
            </form>
          </div>

          {/* Dynamic feedback panel (Success / Expiry Alerts) */}
          {(scanResult || scanError) && (
            <div className="glass border border-slate-800/80 rounded-2xl p-6 shadow-xl flex flex-col gap-4">
              {scanResult ? (
                <div className="flex flex-col items-center text-center gap-3">
                  <CheckCircle className="w-12 h-12 text-emerald-500" />
                  <div>
                    <h3 className="font-bold text-lg text-white">ACCESS GRANTED</h3>
                    <p className="text-sm text-slate-300 font-semibold mt-1">{scanResult.name}</p>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">{scanResult.memberId || scanResult.employeeId}</p>
                  </div>
                  {scanResult.photoUrl && (
                    <img
                      src={scanResult.photoUrl}
                      alt=""
                      className="w-20 h-20 rounded-full object-cover border-2 border-emerald-500/20 shadow-md mt-1"
                    />
                  )}
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-2">
                    <Clock className="w-3.5 h-3.5" /> Checked in at:{' '}
                    {new Date(scanResult.checkInTime).toLocaleTimeString()}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center gap-3">
                  <XCircle className="w-12 h-12 text-rose-500" />
                  <div>
                    <h3 className="font-bold text-lg text-white">ACCESS DENIED</h3>
                    <p className="text-sm text-rose-300 font-medium leading-relaxed mt-2">{scanError}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Check-In Logs list */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
            <h2 className="text-md font-semibold text-slate-200">Real-time Check-In Log</h2>

            {logsLoading ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="w-6 h-6 text-primary animate-spin" />
              </div>
            ) : !logsData || logsData.length === 0 ? (
              <p className="text-slate-500 text-xs text-center py-6">No check-ins logged today yet.</p>
            ) : (
              <div className="overflow-x-auto max-h-[300px]">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950/60 font-bold border-b border-slate-900">
                    <tr>
                      <th className="px-4 py-3">Operator / Member</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Scan Mode</th>
                      <th className="px-4 py-3">Check-In Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/60">
                    {logsData.map((log: any) => {
                      const person = log.member || log.employee;
                      return (
                        <tr key={log.id} className="hover:bg-slate-900/25">
                          <td className="px-4 py-3 flex items-center gap-2">
                            {person?.photoUrl ? (
                              <img
                                src={person.photoUrl}
                                alt=""
                                className="w-6 h-6 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-[9px] text-primary">
                                {person?.firstName?.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <span className="font-semibold text-white">
                              {person?.firstName} {person?.lastName}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              log.type === 'MEMBER' ? 'bg-primary/10 text-primary' : 'bg-secondary/10 text-secondary-foreground'
                            }`}>
                              {log.type}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 font-bold uppercase">{log.method}</td>
                          <td className="px-4 py-3 font-mono text-[10px]">
                            {new Date(log.checkInTime).toLocaleTimeString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Peak Hours Charts */}
          {metricsData?.peakHoursChart && (
            <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
              <h2 className="text-md font-semibold text-slate-200">Peak Hours Check-In Trends (Today)</h2>
              <div className="h-64 mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsBarChart data={metricsData.peakHoursChart}>
                    <XAxis dataKey="hour" stroke="#475569" fontSize={10} />
                    <YAxis stroke="#475569" fontSize={10} allowDecimals={false} />
                    <RechartsTooltip
                      contentStyle={{ background: '#0f172a', border: '1px solid #1e293b' }}
                      labelStyle={{ color: '#fff', fontSize: 11 }}
                    />
                    <Bar dataKey="checkIns" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </RechartsBarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendancePage;
