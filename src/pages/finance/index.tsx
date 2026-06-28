import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';
import { toast } from '../../store/toastStore';
import { useTranslation } from '../../utils/translations';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import {
  AreaChart as RechartsAreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  CircleDollarSign,
  TrendingUp,
  TrendingDown,
  Download,
  Plus,
  Wrench,
  Receipt,
  Loader2,
} from 'lucide-react';

export const FinancePage: React.FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [expenseCategory, setExpenseCategory] = useState('');
  const [expenseAmount, setExpenseAmount] = useState(0);
  const [expenseNotes, setExpenseNotes] = useState('');

  // Fetch Financial summary data
  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ['financialSummary'],
    queryFn: async () => {
      const res = await api.get('/finance/summary');
      return res.data.data;
    },
  });

  // Fetch recent expense logs
  const { data: expenses = [] } = useQuery({
    queryKey: ['expensesList'],
    queryFn: async () => {
      const res = await api.get('/finance/expenses');
      return res.data.data;
    },
  });

  // Create Expense Mutation
  const createExpenseMutation = useMutation({
    mutationFn: async (body: any) => {
      return api.post('/finance/expenses', body);
    },
    onSuccess: () => {
      toast.success('Expense recorded successfully');
      setIsExpenseOpen(false);
      setExpenseCategory('');
      setExpenseAmount(0);
      setExpenseNotes('');
      queryClient.invalidateQueries({ queryKey: ['financialSummary'] });
      queryClient.invalidateQueries({ queryKey: ['expensesList'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to record expense');
    },
  });

  // Tally/Trigger Monthly Payroll Mutation
  const triggerPayrollMutation = useMutation({
    mutationFn: async () => {
      return api.post('/finance/payroll');
    },
    onSuccess: (res) => {
      toast.success(res.data.message || 'Payroll executed successfully');
      queryClient.invalidateQueries({ queryKey: ['financialSummary'] });
      queryClient.invalidateQueries({ queryKey: ['expensesList'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Failed to execute payroll calculations');
    },
  });

  const handleExportCSV = async () => {
    try {
      const res = await api.get('/finance/export', {
        params: { format: 'CSV' },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `financial-ledger-${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('CSV ledger file downloaded');
    } catch {
      toast.error('Failed to export CSV report');
    }
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseCategory || expenseAmount <= 0) {
      toast.error('Category and positive amount are required');
      return;
    }
    createExpenseMutation.mutate({
      category: expenseCategory,
      amount: expenseAmount,
      notes: expenseNotes,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <CircleDollarSign className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{t('finance')}</h1>
            <p className="text-sm text-slate-400">Tally revenues, schedule payrolls, and track expenditures</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleExportCSV} className="gap-2 border-slate-800">
            <Download className="w-4 h-4" /> Export CSV Report
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (confirm('Run payroll calculator logic for the active branch? This will log base salary and commission expenses.')) {
                triggerPayrollMutation.mutate();
              }
            }}
            isLoading={triggerPayrollMutation.isPending}
            className="gap-2 border-slate-800"
          >
            <Wrench className="w-4 h-4" /> Run Payroll calculations
          </Button>
          <Button onClick={() => setIsExpenseOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Add Expense
          </Button>
        </div>
      </div>

      {/* Metrics Cards */}
      {summaryLoading ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-2 shadow-xl">
            <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Gross Revenues
            </span>
            <p className="text-2xl font-black text-white">EGP {summaryData?.totalRevenue?.toFixed(2)}</p>
          </div>

          <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-2 shadow-xl">
            <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5 text-rose-400" /> Recorded Expenditures
            </span>
            <p className="text-2xl font-black text-white">EGP {summaryData?.totalExpense?.toFixed(2)}</p>
          </div>

          <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-2 shadow-xl">
            <span className="text-xs text-slate-400 font-semibold">Net Operational Income</span>
            <p className={`text-2xl font-black ${summaryData?.netProfit >= 0 ? 'text-primary' : 'text-rose-500'}`}>
              EGP {summaryData?.netProfit?.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {/* Cash Flow Chart */}
      {summaryData?.dailyChartData && summaryData.dailyChartData.length > 0 && (
        <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
          <h2 className="text-md font-semibold text-slate-200">Revenues vs. Expenditures cash flow</h2>
          <div className="h-64 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsAreaChart data={summaryData.dailyChartData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#475569" fontSize={10} />
                <YAxis stroke="#475569" fontSize={10} />
                <RechartsTooltip
                  contentStyle={{ background: '#0f172a', border: '1px solid #1e293b' }}
                  labelStyle={{ color: '#fff', fontSize: 11 }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="hsl(var(--primary))"
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  stroke="#f43f5e"
                  fillOpacity={1}
                  fill="url(#colorExpense)"
                />
              </RechartsAreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Expense ledger log */}
      <div className="glass border border-slate-800/80 rounded-2xl p-6 flex flex-col gap-4 shadow-xl">
        <h2 className="text-md font-semibold text-slate-200">Expenses Log Directory</h2>
        {expenses.length === 0 ? (
          <p className="text-slate-500 text-xs text-center py-6">No expenditures logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/60 font-bold border-b border-slate-900">
                <tr>
                  <th className="px-4 py-3">Receipt Invoice</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Expenditure Description</th>
                  <th className="px-4 py-3">Log Date</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/60">
                {expenses.map((exp: any) => (
                  <tr key={exp.id} className="hover:bg-slate-900/25">
                    <td className="px-4 py-3 font-mono text-[10px] text-slate-400 flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-rose-500" /> {exp.invoiceNumber}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-950/30 text-rose-300 font-bold uppercase">
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{exp.details}</td>
                    <td className="px-4 py-3">{new Date(exp.transactionDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-right font-black text-rose-400">EGP {Number(exp.amount).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      <Modal isOpen={isExpenseOpen} onClose={() => setIsExpenseOpen(false)} title="Record expenditure" size="sm">
        <form onSubmit={handleExpenseSubmit} className="flex flex-col gap-4">
          <Input
            label="Expense Category"
            placeholder="e.g. Rent, Utilities, Equipment Maintenance"
            value={expenseCategory}
            onChange={(e) => setExpenseCategory(e.target.value)}
          />

          <Input
            label="Amount (EGP)"
            type="number"
            value={expenseAmount}
            onChange={(e) => setExpenseAmount(Number(e.target.value))}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-400">Expense Notes / description</label>
            <textarea
              className="w-full bg-slate-950 border border-slate-900 rounded-xl p-3 text-sm text-foreground outline-none focus:border-primary/50 h-20"
              placeholder="Operational descriptions..."
              value={expenseNotes}
              onChange={(e) => setExpenseNotes(e.target.value)}
            />
          </div>

          <Button type="submit" isLoading={createExpenseMutation.isPending} className="w-full mt-2">
            Log Expense Record
          </Button>
        </form>
      </Modal>
    </div>
  );
};

export default FinancePage;
