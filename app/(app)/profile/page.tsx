"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { LogOut, User, Lock, HardDrive, Calendar, ShieldCheck, ShieldAlert } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBytes } from "@/lib/config";
import { authClient, signOut, useSession } from "@/lib/auth-client";
import { useStorage } from "@/hooks/useStorage";

type UserWithStorage = {
  storageUsed?: number;
  storageLimit?: number;
};

export default function ProfilePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { data: storage } = useStorage();
  const user = session?.user as
    | ({
        id: string;
        name: string;
        email: string;
        emailVerified: boolean;
        createdAt: Date | string;
      } & UserWithStorage)
    | undefined;

  const [name, setName] = useState(user?.name ?? "");
  const [editingName, setEditingName] = useState(false);
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  if (!user) return null;

  const initials = user.name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  async function handleSaveName() {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Name cannot be empty");
      return;
    }
    setSavingName(true);
    try {
      const { error } = await authClient.updateUser({ name: trimmed });
      if (error) {
        toast.error(error.message || "Failed to update name");
        return;
      }
      toast.success("Profile updated");
      setEditingName(false);
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword() {
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }
    setChangingPassword(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });
      if (error) {
        setPasswordError(
          error.status === 401
            ? "Current password is incorrect"
            : error.message || "Failed to change password",
        );
        return;
      }
      toast.success("Password changed");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setChangingPassword(false);
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleLogout() {
    await signOut();
    toast.success("Logged out");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account information, security, and credentials.
        </p>
      </div>

      {/* Main User Info Card */}
      <Card className="border-border/50 shadow-sm transition-all hover:shadow-md">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div className="flex items-center gap-4">
            <Avatar className="size-16 ring-2 ring-primary/10">
              <AvatarFallback className="bg-primary/5 text-primary text-lg font-semibold">{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <CardTitle className="truncate text-xl">{user.name}</CardTitle>
                {user.emailVerified ? (
                  <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border-0 gap-1">
                    <ShieldCheck className="size-3.5" /> Verified
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 border-0 gap-1">
                    <ShieldAlert className="size-3.5" /> Unverified
                  </Badge>
                )}
              </div>
              <CardDescription className="truncate">{user.email}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 pt-2">
          <div className="rounded-xl border border-border/70 bg-muted/30 p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <HardDrive className="size-3.5 text-primary" />
              <span>Storage Used</span>
            </div>
            <p className="text-lg font-semibold tabular-nums text-foreground">
              {formatBytes(storage?.used ?? 0)}
              <span className="text-xs font-normal text-muted-foreground ml-1">
                / {formatBytes(storage?.limit ?? 0)}
              </span>
            </p>
            <p className="text-xs text-muted-foreground pt-0.5">
              {storage ? `${storage.percent}% · Images ${formatBytes(storage.images)} · Videos ${formatBytes(storage.videos)}` : "Loading storage info…"}
            </p>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/30 p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Calendar className="size-3.5 text-primary" />
              <span>Member Since</span>
            </div>
            <p className="text-lg font-semibold text-foreground">
              {new Date(user.createdAt).toLocaleDateString(undefined, {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
            <p className="text-xs text-muted-foreground pt-0.5">
              Active account status
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Edit Profile Card */}
      <Card className="border-border/50 shadow-sm transition-all hover:shadow-md">
        <CardHeader className="flex flex-row items-center gap-3 pb-4">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <User className="size-5" />
          </div>
          <div>
            <CardTitle className="text-lg">Edit Profile</CardTitle>
            <CardDescription>Update your public display name.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="profile-name">Display Name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="max-w-md"
            />
          </div>
          <Button onClick={handleSaveName} disabled={savingName || editingName} className="shadow-xs">
            {savingName ? "Saving changes..." : "Save Changes"}
          </Button>
        </CardContent>
      </Card>

      {/* Security Card */}
      <Card className="border-border/50 shadow-sm transition-all hover:shadow-md">
        <CardHeader className="flex flex-row items-center gap-3 pb-4">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Lock className="size-5" />
          </div>
          <div>
            <CardTitle className="text-lg">Security</CardTitle>
            <CardDescription>Change your account password securely.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 max-w-md">
          <div className="space-y-2">
            <Label htmlFor="current-password">Current Password</Label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New Password</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-new-password">Confirm New Password</Label>
            <Input
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            {passwordError && (
              <p className="text-xs font-medium text-destructive mt-1">{passwordError}</p>
            )}
          </div>
          <Button
            onClick={handleChangePassword}
            disabled={changingPassword}
            variant="outline"
            className="shadow-xs"
          >
            {changingPassword ? "Updating password..." : "Change Password"}
          </Button>
        </CardContent>
      </Card>

      {/* Logout Card */}
      <Card className="border-border/50 shadow-sm transition-all hover:shadow-md">
        <CardContent className="flex items-center justify-between gap-4 py-5">
          <div>
            <p className="font-semibold text-foreground">Sign out of session</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              End your active session securely on this device.
            </p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive" size="sm" className="flex items-center gap-2 shadow-xs">
                <LogOut className="size-4" aria-hidden="true" />
                Logout
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Log out of MediaVault?</DialogTitle>
                <DialogDescription>
                  You will need to re-authenticate with your credentials to access your secure files and storage.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2 sm:gap-0">
                <DialogTrigger asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogTrigger>
                <DialogTrigger asChild>
                  <Button variant="destructive" onClick={handleLogout}>
                    Logout
                  </Button>
                </DialogTrigger>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}