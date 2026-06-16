"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/types";
import api from "@/lib/api";

const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;

  setAuth: (user: User, accessToken: string) => void;
  setUser: (user: User) => void;
  setAccessToken: (token: string) => void;
  clearAuth: () => void;

  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<string | null>;
  initialize: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,
      isInitialized: false,

      setAuth: (user, accessToken) =>
        set({
          user,
          accessToken,
          isAuthenticated: true,
        }),

      setUser: (user) => set({ user }),

      setAccessToken: (accessToken) => set({ accessToken }),

      clearAuth: () =>
        set({
          user: null,
          accessToken: null,
          isAuthenticated: false,
        }),

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await api.auth.login({ email, password });
          set({
            user: res.data.user,
            accessToken: res.data.accessToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      register: async (email, password, fullName) => {
        set({ isLoading: true });
        try {
          const res = await api.auth.register({
            email,
            password,
            fullName,
          });
          set({
            user: res.data.user,
            accessToken: res.data.accessToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: async () => {
        try {
          await api.auth.logout();
        } finally {
          set({
            user: null,
            accessToken: null,
            isAuthenticated: false,
          });
        }
      },

      refreshToken: async () => {
        try {
          const res = await api.auth.refresh();
          const token = res.data.accessToken;
          set({ accessToken: token });
          return token;
        } catch {
          set({
            user: null,
            accessToken: null,
            isAuthenticated: false,
          });
          return null;
        }
      },

      initialize: async () => {
        const { accessToken } = get();

        // Short timeout — bail fast if server is down
        const timeout = setTimeout(() => {
          if (!get().isInitialized) {
            set({ isInitialized: true, isAuthenticated: false });
          }
        }, 4000);

        try {
          if (!accessToken) {
            set({ isInitialized: true, isAuthenticated: false, isLoading: false });
            return;
          }

          // Try refresh first via direct fetch (no Bearer header = no 401 noise)
          try {
            const controller = new AbortController();
            const tid = setTimeout(() => controller.abort(), 3000);
            const refreshRes = await fetch(`${apiBase}/auth/refresh`, {
              method: "POST",
              credentials: "include",
              signal: controller.signal,
            });
            clearTimeout(tid);
            if (refreshRes.ok) {
              const refreshData = await refreshRes.json();
              const newToken = refreshData.data.accessToken;
              set({ accessToken: newToken });

              const meRes = await fetch(`${apiBase}/auth/me`, {
                headers: { Authorization: `Bearer ${newToken}` },
                signal: AbortSignal.timeout(3000),
              });
              if (meRes.ok) {
                const meData = await meRes.json();
                clearTimeout(timeout);
                set({
                  user: meData.data,
                  isAuthenticated: true,
                  isInitialized: true,
                  isLoading: false,
                });
                return;
              }
            }
          } catch {
            // refresh failed — fall through
          }

          // Fallback: try stored token directly via api client
          try {
            const res = await api.auth.getMe();
            clearTimeout(timeout);
            set({
              user: res.data,
              isAuthenticated: true,
              isInitialized: true,
              isLoading: false,
            });
          } catch {
            set({
              user: null,
              accessToken: null,
              isAuthenticated: false,
              isInitialized: true,
              isLoading: false,
            });
          }
        } finally {
          clearTimeout(timeout);
        }
      },

      updateProfile: async (data) => {
        const res = await api.auth.updateProfile(data);
        set({ user: res.data });
      },
    }),
    {
      name: "saw-auth-storage",
      partialize: (state) => ({
        accessToken: state.accessToken,
      }),
    }
  )
);