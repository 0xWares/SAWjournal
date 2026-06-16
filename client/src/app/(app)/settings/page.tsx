"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  User,
  Globe,
  Palette,
  Lock,
  AlertTriangle,
  Loader2,
  LogOut,
  Check,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import api from "@/lib/api";
import { cn } from "@/lib/utils";
import { THEMES, THEME_GROUPS, getThemeLabel } from "@/lib/themes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/Dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import type { Account } from "@/types";

// ─── Zod Schemas ────────────────────────────────────────────────────────────

const profileSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  timezone: z.string().optional(),
  preferredCurrency: z.string().optional(),
});

const preferencesSchema = z.object({
  theme: z.string().optional(),
  defaultAccount: z.string().optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128)
      .regex(/[A-Z]/, "Must contain an uppercase letter")
      .regex(/[a-z]/, "Must contain a lowercase letter")
      .regex(/[0-9]/, "Must contain a number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Password is required to delete your account"),
});

type ProfileFormData = z.infer<typeof profileSchema>;
type PreferencesFormData = z.infer<typeof preferencesSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;
type DeleteAccountFormData = z.infer<typeof deleteAccountSchema>;

// ─── Constants ──────────────────────────────────────────────────────────────

const TIMEZONES = Intl.supportedValuesOf
  ? Intl.supportedValuesOf("timeZone")
  : [
      "America/New_York",
      "America/Chicago",
      "America/Denver",
      "America/Los_Angeles",
      "Europe/London",
      "Europe/Berlin",
      "Europe/Paris",
      "Asia/Tokyo",
      "Asia/Shanghai",
      "Asia/Singapore",
      "Australia/Sydney",
      "Pacific/Auckland",
      "UTC",
    ];

const CURRENCIES = [
  { value: "USD", label: "USD ($)" },
  { value: "EUR", label: "EUR (€)" },
  { value: "GBP", label: "GBP (£)" },
  { value: "JPY", label: "JPY (¥)" },
  { value: "AUD", label: "AUD (A$)" },
  { value: "CAD", label: "CAD (C$)" },
  { value: "CHF", label: "CHF (Fr)" },
  { value: "NZD", label: "NZD (NZ$)" },
  { value: "SGD", label: "SGD (S$)" },
];

// ─── Section Header ─────────────────────────────────────────────────────────

function SectionHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, updateProfile, logout } = useAuthStore();

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // ── Fetch accounts for default account selector ──────────────────────────

  const { data: accountsData } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => {
      const res = await api.accounts.list();
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
  });

  const accounts = accountsData || [];

  // ── Profile Form ─────────────────────────────────────────────────────────

  const profileForm = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      timezone: user?.timezone || "",
      preferredCurrency: user?.preferredCurrency || "USD",
    },
    values: {
      fullName: user?.fullName || "",
      timezone: user?.timezone || "",
      preferredCurrency: user?.preferredCurrency || "USD",
    },
  });

  const profileMutation = useMutation({
    mutationFn: (data: ProfileFormData) => api.auth.updateProfile(data),
    onSuccess: (res) => {
      updateProfile(res.data);
      toast.success("Profile updated successfully");
      queryClient.invalidateQueries({ queryKey: ["user"] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to update profile");
    },
  });

  // ── Preferences Form ─────────────────────────────────────────────────────

  const { theme: currentTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const preferencesForm = useForm<PreferencesFormData>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: {
      theme: user?.preferences?.theme || "dark",
      defaultAccount: user?.preferences?.defaultAccount || "",
    },
    values: {
      theme: user?.preferences?.theme || "dark",
      defaultAccount: user?.preferences?.defaultAccount || "",
    },
  });

  const preferencesMutation = useMutation({
    mutationFn: (data: PreferencesFormData) =>
      api.auth.updateProfile({ preferences: data }),
    onSuccess: (res) => {
      updateProfile(res.data);
      toast.success("Preferences updated");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to update preferences");
    },
  });

  const handleThemeChange = (themeId: string) => {
    setTheme(themeId);
    preferencesForm.setValue("theme", themeId, { shouldDirty: true });
  };

  // ── Password Form ────────────────────────────────────────────────────────

  const passwordForm = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const passwordMutation = useMutation({
    mutationFn: (data: {
      currentPassword: string;
      newPassword: string;
    }) =>
      api.auth.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      }),
    onSuccess: () => {
      toast.success("Password changed successfully");
      passwordForm.reset();
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to change password");
    },
  });

  // ── Delete Account Form ──────────────────────────────────────────────────

  const deleteForm = useForm<DeleteAccountFormData>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: "" },
  });

  const deleteMutation = useMutation({
    mutationFn: (data: DeleteAccountFormData) =>
      api.auth.deleteAccount({ password: data.password }),
    onSuccess: () => {
      toast.success("Account deleted. Goodbye!");
      setDeleteDialogOpen(false);
      logout();
      router.replace("/auth/login");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to delete account");
    },
  });

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("Logged out successfully");
      router.replace("/auth/login");
    } catch {
      toast.error("Failed to log out");
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="animate-fade-in space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your profile, preferences, and account security.
        </p>
      </div>

      {/* ─── Profile ──────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-4">
          <SectionHeader
            icon={User}
            title="Profile"
            description="Your display name and email address"
          />
        </CardHeader>
        <CardContent>
          <form
            onSubmit={profileForm.handleSubmit((data) =>
              profileMutation.mutate(data)
            )}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                {...profileForm.register("fullName")}
                placeholder="John Doe"
              />
              {profileForm.formState.errors.fullName && (
                <p className="text-xs text-destructive">
                  {profileForm.formState.errors.fullName.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                value={user?.email || ""}
                disabled
                className="cursor-not-allowed opacity-60"
              />
              <p className="text-xs text-muted-foreground">
                Email cannot be changed. Contact support if needed.
              </p>
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={profileMutation.isPending}
              >
                {profileMutation.isPending && (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                )}
                Save Profile
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ─── Regional ──────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-4">
          <SectionHeader
            icon={Globe}
            title="Regional Settings"
            description="Timezone and preferred currency"
          />
        </CardHeader>
        <CardContent>
          <form
            onSubmit={profileForm.handleSubmit((data) =>
              profileMutation.mutate(data)
            )}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="timezone">Timezone</Label>
                <Select
                  value={profileForm.watch("timezone") || ""}
                  onValueChange={(v) =>
                    profileForm.setValue("timezone", v, {
                      shouldDirty: true,
                    })
                  }
                >
                  <SelectTrigger id="timezone" className="w-full">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="preferredCurrency">Preferred Currency</Label>
                <Select
                  value={profileForm.watch("preferredCurrency") || "USD"}
                  onValueChange={(v) =>
                    profileForm.setValue("preferredCurrency", v, {
                      shouldDirty: true,
                    })
                  }
                >
                  <SelectTrigger id="preferredCurrency" className="w-full">
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((cur) => (
                      <SelectItem key={cur.value} value={cur.value}>
                        {cur.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={profileMutation.isPending}
              >
                {profileMutation.isPending && (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                )}
                Save Regional
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ─── Preferences ───────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-4">
          <SectionHeader
            icon={Palette}
            title="Preferences"
            description="Theme and default account"
          />
        </CardHeader>
        <CardContent>
          <form
            onSubmit={preferencesForm.handleSubmit((data) =>
              preferencesMutation.mutate(data)
            )}
            className="space-y-4"
          >
            <div className="space-y-3">
              <Label>Theme</Label>
              <div className="max-h-[420px] overflow-y-auto rounded-lg border p-3">
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                  {THEME_GROUPS.map((group) => (
                    <div key={group.name} className="space-y-1">
                      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        {group.name}
                      </p>
                      {group.ids.map((themeId) => {
                        const def = THEMES.find((t) => t.id === themeId);
                        if (!def) return null;
                        const selected = mounted && currentTheme === themeId;
                        return (
                          <button
                            key={themeId}
                            type="button"
                            onClick={() => handleThemeChange(themeId)}
                            className={cn(
                              "flex w-full items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition-all",
                              selected
                                ? "border-primary bg-primary/10 ring-1 ring-primary"
                                : "border-border hover:border-primary/40 hover:bg-secondary/50"
                            )}
                          >
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-border"
                              style={{ backgroundColor: def.color }}
                            />
                            <div className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-medium">
                                {def.label}
                              </span>
                            </div>
                            {selected && (
                              <Check className="h-3 w-3 shrink-0 text-primary" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="defaultAccount">Default Account</Label>
                <Select
                  value={
                    preferencesForm.watch("defaultAccount") || "__none__"
                  }
                  onValueChange={(v) =>
                    preferencesForm.setValue(
                      "defaultAccount",
                      v === "__none__" ? "" : v,
                      { shouldDirty: true }
                    )
                  }
                >
                  <SelectTrigger id="defaultAccount" className="w-full">
                    <SelectValue placeholder="None selected" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">None</SelectItem>
                    {accounts.map((acc: Account) => (
                      <SelectItem key={acc._id} value={acc._id}>
                        {acc.accountName}{" "}
                        <span className="text-muted-foreground">
                          ({acc.brokerName})
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Default account for quick trade entry.
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={preferencesMutation.isPending}
              >
                {preferencesMutation.isPending && (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                )}
                Save Preferences
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ─── Change Password ───────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-4">
          <SectionHeader
            icon={Lock}
            title="Change Password"
            description="Update your account password"
          />
        </CardHeader>
        <CardContent>
          <form
            onSubmit={passwordForm.handleSubmit((data) =>
              passwordMutation.mutate({
                currentPassword: data.currentPassword,
                newPassword: data.newPassword,
              })
            )}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                {...passwordForm.register("currentPassword")}
                placeholder="Enter current password"
              />
              {passwordForm.formState.errors.currentPassword && (
                <p className="text-xs text-destructive">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  {...passwordForm.register("newPassword")}
                  placeholder="Min. 8 characters"
                />
                {passwordForm.formState.errors.newPassword && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  {...passwordForm.register("confirmPassword")}
                  placeholder="Re-enter new password"
                />
                {passwordForm.formState.errors.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                disabled={passwordMutation.isPending}
              >
                {passwordMutation.isPending && (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                )}
                Change Password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ─── Danger Zone ───────────────────────────────────────────────────── */}
      <Card className="border-destructive/30">
        <CardHeader className="pb-4">
          <SectionHeader
            icon={AlertTriangle}
            title="Danger Zone"
            description="Irreversible account actions"
          />
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Delete Account */}
          <div className="flex items-center justify-between rounded-lg border border-destructive/20 p-4">
            <div>
              <p className="text-sm font-medium">Delete Account</p>
              <p className="text-xs text-muted-foreground">
                Permanently delete your account, trades, and all data. This
                action cannot be undone.
              </p>
            </div>
            <Dialog
              open={deleteDialogOpen}
              onOpenChange={setDeleteDialogOpen}
            >
              <DialogTrigger asChild>
                <Button
                  variant="destructive"
                  size="sm"
                  className="shrink-0"
                >
                  Delete Account
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    Delete Account
                  </DialogTitle>
                  <DialogDescription className="pt-2">
                    This will permanently delete your account and all associated
                    data including trades, journal entries, strategies, and
                    accounts. This action is irreversible.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={deleteForm.handleSubmit((data) =>
                    deleteMutation.mutate(data)
                  )}
                  className="space-y-4 pt-2"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="deletePassword">
                      Enter your password to confirm
                    </Label>
                    <Input
                      id="deletePassword"
                      type="password"
                      {...deleteForm.register("password")}
                      placeholder="Your current password"
                    />
                    {deleteForm.formState.errors.password && (
                      <p className="text-xs text-destructive">
                        {deleteForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDeleteDialogOpen(false);
                        deleteForm.reset();
                      }}
                      disabled={deleteMutation.isPending}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="destructive"
                      size="sm"
                      disabled={deleteMutation.isPending}
                    >
                      {deleteMutation.isPending && (
                        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                      )}
                      Yes, Delete My Account
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Logout */}
          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div>
              <p className="text-sm font-medium">Sign Out</p>
              <p className="text-xs text-muted-foreground">
                Sign out from this device. You can always sign back in.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}