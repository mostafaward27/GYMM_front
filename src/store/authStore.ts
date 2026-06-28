import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  email: string;
  emailVerified: boolean;
  role: string;
  branchId?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  currentBranchId: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  setAccessToken: (token: string) => void;
  setCurrentBranchId: (branchId: string | null) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      currentBranchId: null,
      isAuthenticated: false,
      setAuth: (user, token) =>
        set({
          user,
          accessToken: token,
          currentBranchId: user.branchId || null,
          isAuthenticated: true,
        }),
      setAccessToken: (token) => set({ accessToken: token }),
      setCurrentBranchId: (branchId) => set({ currentBranchId: branchId }),
      clearAuth: () =>
        set({
          user: null,
          accessToken: null,
          currentBranchId: null,
          isAuthenticated: false,
        }),
    }),
    {
      name: 'aura-auth-storage',
    }
  )
);
