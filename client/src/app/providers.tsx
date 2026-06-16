"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { isDarkTheme } from "@/lib/themes";

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const { initialize, isInitialized, isAuthenticated } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    initialize();
  }, [initialize]);

  // Handle root page redirect after initialization
  useEffect(() => {
    if (!isInitialized) return;
    if (pathname === "/") {
      router.replace(isAuthenticated ? "/dashboard" : "/auth/login");
    }
  }, [isInitialized, isAuthenticated, pathname, router]);

  if (!isInitialized && pathname === "/") {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return <>{children}</>;
}

function ThemeSync() {
  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    const effective = theme === "system" ? resolvedTheme : theme;
    if (effective === "light" || (theme && !isDarkTheme(theme))) {
      root.classList.remove("dark");
      root.classList.add("light");
    } else {
      root.classList.remove("light");
      root.classList.add("dark");
    }
  }, [theme, resolvedTheme, mounted]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="data-theme"
        defaultTheme="dark"
        enableSystem={true}
        disableTransitionOnChange
      >
        <ThemeSync />
        <AuthInitializer>{children}</AuthInitializer>
        <Toaster
          position="bottom-right"
          toastOptions={{
            className: "sonner-toast",
            duration: 4000,
          }}
          richColors
        />
      </ThemeProvider>
    </QueryClientProvider>
  );
}